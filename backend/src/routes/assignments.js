const router = require('express').Router();
const { query } = require('../db');
const { role } = require('../middleware');
const { courseFor, assignmentFor } = require('../helpers');

const V = 'student_assignment_status';

function validate(b) {
  if (!b.title?.trim() || !b.due_date || !b.onedrive_link?.trim()) return 'Title, due date and OneDrive link are required';
  if (!['individual', 'group'].includes(b.submission_type)) return 'Submission type must be individual or group';
  if (isNaN(new Date(b.due_date))) return 'Invalid due date';
  try { new URL(b.onedrive_link); } catch { return 'OneDrive link must be a valid URL'; }
  return null;
}

router.get('/courses/:id/assignments', async (req, res) => {
  const c = await courseFor(req.user, req.params.id);
  if (!c) return res.status(404).json({ error: 'Course not found' });
  if (req.user.role === 'professor') {
    const { rows } = await query(
      `SELECT a.*,
        (SELECT count(*) FROM ${V} v WHERE v.assignment_id=a.id)::int AS expected,
        (SELECT count(*) FROM ${V} v WHERE v.assignment_id=a.id AND v.status='acknowledged')::int AS acknowledged,
        (SELECT count(*) FROM ${V} v WHERE v.assignment_id=a.id AND v.status='overdue')::int AS overdue
       FROM assignments a WHERE a.course_id=$1 ORDER BY a.due_date`, [c.id]);
    return res.json({ assignments: rows });
  }
  const { rows } = await query(
    `SELECT a.id,a.title,a.description,a.due_date,a.submission_type,v.status,v.acknowledged_at,v.group_name
     FROM assignments a JOIN ${V} v ON v.assignment_id=a.id AND v.student_id=$2
     WHERE a.course_id=$1 ORDER BY a.due_date`, [c.id, req.user.id]);
  res.json({ assignments: rows });
});

router.post('/courses/:id/assignments', role('professor'), async (req, res) => {
  const c = await courseFor(req.user, req.params.id);
  if (!c) return res.status(404).json({ error: 'Course not found' });
  const err = validate(req.body);
  if (err) return res.status(400).json({ error: err });
  const b = req.body;
  const { rows } = await query(
    `INSERT INTO assignments(course_id,title,description,due_date,submission_type,onedrive_link)
     VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
    [c.id, b.title.trim(), b.description || '', b.due_date, b.submission_type, b.onedrive_link.trim()]);
  res.status(201).json({ assignment: rows[0] });
});

router.put('/assignments/:id', role('professor'), async (req, res) => {
  const a = await assignmentFor(req.user, req.params.id);
  if (!a) return res.status(404).json({ error: 'Assignment not found' });
  const err = validate(req.body);
  if (err) return res.status(400).json({ error: err });
  const b = req.body;
  if (b.submission_type !== a.submission_type) {
    const s = await query('SELECT 1 FROM submissions WHERE assignment_id=$1', [a.id]);
    if (s.rowCount) return res.status(409).json({ error: 'Submission type cannot change after students have acknowledged' });
  }
  const { rows } = await query(
    `UPDATE assignments SET title=$1,description=$2,due_date=$3,submission_type=$4,onedrive_link=$5
     WHERE id=$6 RETURNING *`,
    [b.title.trim(), b.description || '', b.due_date, b.submission_type, b.onedrive_link.trim(), a.id]);
  res.json({ assignment: rows[0] });
});

router.delete('/assignments/:id', role('professor'), async (req, res) => {
  const a = await assignmentFor(req.user, req.params.id);
  if (!a) return res.status(404).json({ error: 'Assignment not found' });
  await query('DELETE FROM assignments WHERE id=$1', [a.id]);
  res.json({ ok: true });
});

router.get('/assignments/:id', async (req, res) => {
  const a = await assignmentFor(req.user, req.params.id);
  if (!a) return res.status(404).json({ error: 'Assignment not found' });
  if (req.user.role === 'professor') return res.json({ assignment: a });
  const me = (await query(`SELECT * FROM ${V} WHERE assignment_id=$1 AND student_id=$2`, [a.id, req.user.id])).rows[0];
  let group = null;
  if (a.submission_type === 'group' && me.group_id) {
    const m = await query(
      `SELECT student_id AS id, student_name AS name, status, acknowledged_at FROM ${V}
       WHERE assignment_id=$1 AND group_id=$2 ORDER BY (student_id=$3) DESC, student_name`, [a.id, me.group_id, me.leader_id]);
    group = { id: me.group_id, name: me.group_name, leader_id: me.leader_id,
      members: m.rows.map((x) => ({ ...x, is_leader: x.id === me.leader_id })) };
  }
  const isLeader = !!group && group.leader_id === req.user.id;
  res.json({
    assignment: a, me, group, isLeader,
    canAcknowledge: me.status !== 'acknowledged' && (a.submission_type === 'individual' || isLeader),
  });
});

// Professor: every enrolled student's status, optionally filtered (?status=pending|overdue|acknowledged)
router.get('/assignments/:id/submissions', role('professor'), async (req, res) => {
  const a = await assignmentFor(req.user, req.params.id);
  if (!a) return res.status(404).json({ error: 'Assignment not found' });
  const { status } = req.query;
  if (status && !['pending', 'overdue', 'acknowledged'].includes(status)) return res.status(400).json({ error: 'Invalid status filter' });
  const counts = await query(
    `SELECT count(*)::int AS total, count(*) FILTER (WHERE status='acknowledged')::int AS acknowledged,
      count(*) FILTER (WHERE status='pending')::int AS pending, count(*) FILTER (WHERE status='overdue')::int AS overdue
     FROM ${V} WHERE assignment_id=$1`, [a.id]);
  const { rows } = await query(
    `SELECT student_id,student_name,student_email,group_id,group_name,(leader_id=student_id) AS is_leader,
       status,acknowledged_at,acknowledged_by_name,note
     FROM ${V} WHERE assignment_id=$1 AND ($2::text IS NULL OR status=$2) ORDER BY group_name NULLS LAST, student_name`,
    [a.id, status || null]);
  res.json({ assignment: a, counts: counts.rows[0], submissions: rows });
});

// Individual: the student acknowledges. Group: only the leader can; it applies to every member.
router.post('/assignments/:id/acknowledge', role('student'), async (req, res) => {
  if (req.body.confirm !== true) return res.status(400).json({ error: 'Confirmation required' });
  const a = await assignmentFor(req.user, req.params.id);
  if (!a) return res.status(404).json({ error: 'Assignment not found' });
  const me = (await query(`SELECT * FROM ${V} WHERE assignment_id=$1 AND student_id=$2`, [a.id, req.user.id])).rows[0];
  const note = (req.body.note || '').slice(0, 500);
  let r;
  if (a.submission_type === 'individual') {
    r = await query(
      `INSERT INTO submissions(assignment_id,student_id,acknowledged_by,note) VALUES($1,$2,$2,$3)
       ON CONFLICT DO NOTHING RETURNING acknowledged_at`, [a.id, req.user.id, note]);
  } else {
    if (!me.group_id) return res.status(400).json({ error: 'Create or join a group before acknowledging a group assignment' });
    if (me.leader_id !== req.user.id) return res.status(403).json({ error: 'Only the group leader can acknowledge a group submission' });
    r = await query(
      `INSERT INTO submissions(assignment_id,group_id,acknowledged_by,note) VALUES($1,$2,$3,$4)
       ON CONFLICT DO NOTHING RETURNING acknowledged_at`, [a.id, me.group_id, req.user.id, note]);
  }
  if (!r.rowCount) return res.status(409).json({ error: 'Already acknowledged' });
  res.status(201).json({ acknowledged_at: r.rows[0].acknowledged_at });
});

module.exports = router;
