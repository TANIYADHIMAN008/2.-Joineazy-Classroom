const router = require('express').Router();
const { pool, query } = require('../db');
const { role } = require('../middleware');
const { courseFor, isId } = require('../helpers');

const base = (where) => `SELECT g.id, g.name, g.course_id, g.leader_id,
  COALESCE(json_agg(json_build_object('id',u.id,'name',u.name,'email',u.email,'is_leader',u.id=g.leader_id)
    ORDER BY (u.id=g.leader_id) DESC, u.name) FILTER (WHERE u.id IS NOT NULL),'[]') AS members
  FROM groups g LEFT JOIN group_members gm ON gm.group_id=g.id LEFT JOIN users u ON u.id=gm.student_id
  WHERE ${where} GROUP BY g.id`;
const myGroup = async (courseId, uid) =>
  (await query(base('g.course_id=$1 AND EXISTS (SELECT 1 FROM group_members m WHERE m.group_id=g.id AND m.student_id=$2)'), [courseId, uid])).rows[0] || null;

// Add an enrolled, ungrouped student by email or numeric ID. Returns an error string or null.
async function addMember(db, group, identifier) {
  const id = String(identifier).trim();
  const { rows } = /^\d+$/.test(id)
    ? await db.query("SELECT * FROM users WHERE id=$1 AND role='student'", [id])
    : await db.query("SELECT * FROM users WHERE email=$1 AND role='student'", [id.toLowerCase()]);
  const u = rows[0];
  if (!u) return `No student found for "${id}"`;
  const enr = await db.query('SELECT 1 FROM enrollments WHERE course_id=$1 AND student_id=$2', [group.course_id, u.id]);
  if (!enr.rowCount) return `${u.name} is not enrolled in this course`;
  const taken = await db.query('SELECT 1 FROM group_members WHERE course_id=$1 AND student_id=$2', [group.course_id, u.id]);
  if (taken.rowCount) return `${u.name} is already in a group for this course`;
  await db.query('INSERT INTO group_members(group_id,student_id,course_id) VALUES($1,$2,$3)', [group.id, u.id, group.course_id]);
  return null;
}

// Loads a group and checks the caller is its leader; sends the error response itself.
async function leaderGroup(req, res) {
  if (!isId(req.params.gid)) { res.status(404).json({ error: 'Group not found' }); return null; }
  const g = (await query('SELECT * FROM groups WHERE id=$1', [req.params.gid])).rows[0];
  if (!g) { res.status(404).json({ error: 'Group not found' }); return null; }
  if (g.leader_id !== req.user.id) { res.status(403).json({ error: 'Only the group leader can do this' }); return null; }
  return g;
}

router.get('/courses/:id/groups/mine', role('student'), async (req, res) => {
  const c = await courseFor(req.user, req.params.id);
  if (!c) return res.status(404).json({ error: 'Course not found' });
  res.json({ group: await myGroup(c.id, req.user.id) });
});

router.get('/courses/:id/groups', role('professor'), async (req, res) => {
  const c = await courseFor(req.user, req.params.id);
  if (!c) return res.status(404).json({ error: 'Course not found' });
  res.json({ groups: (await query(base('g.course_id=$1') + ' ORDER BY g.name', [c.id])).rows });
});

// Creating a group makes you its leader.
router.post('/courses/:id/groups', role('student'), async (req, res) => {
  const c = await courseFor(req.user, req.params.id);
  if (!c) return res.status(404).json({ error: 'Course not found' });
  if (!req.body.name?.trim()) return res.status(400).json({ error: 'Group name is required' });
  if (await myGroup(c.id, req.user.id)) return res.status(409).json({ error: 'You are already in a group for this course' });
  const db = await pool.connect();
  const warnings = [];
  try {
    await db.query('BEGIN');
    const g = (await db.query('INSERT INTO groups(course_id,name,leader_id) VALUES($1,$2,$3) RETURNING *', [c.id, req.body.name.trim(), req.user.id])).rows[0];
    await db.query('INSERT INTO group_members(group_id,student_id,course_id) VALUES($1,$2,$3)', [g.id, req.user.id, c.id]);
    for (const m of (req.body.members || []).filter(Boolean)) {
      const e = await addMember(db, g, m);
      if (e) warnings.push(e);
    }
    await db.query('COMMIT');
  } catch (e) { await db.query('ROLLBACK'); throw e; } finally { db.release(); }
  res.status(201).json({ group: await myGroup(c.id, req.user.id), warnings });
});

router.post('/groups/:gid/members', role('student'), async (req, res) => {
  const g = await leaderGroup(req, res); if (!g) return;
  const err = await addMember({ query }, g, req.body.identifier || '');
  if (err) return res.status(400).json({ error: err });
  res.json({ group: await myGroup(g.course_id, req.user.id) });
});

router.delete('/groups/:gid/members/:uid', role('student'), async (req, res) => {
  const g = await leaderGroup(req, res); if (!g) return;
  if (+req.params.uid === g.leader_id) return res.status(400).json({ error: 'Transfer leadership before removing the leader' });
  await query('DELETE FROM group_members WHERE group_id=$1 AND student_id=$2', [g.id, req.params.uid]);
  res.json({ group: await myGroup(g.course_id, req.user.id) });
});

router.put('/groups/:gid/leader', role('student'), async (req, res) => {
  const g = await leaderGroup(req, res); if (!g) return;
  const m = await query('SELECT 1 FROM group_members WHERE group_id=$1 AND student_id=$2', [g.id, req.body.userId]);
  if (!m.rowCount) return res.status(400).json({ error: 'New leader must be a group member' });
  await query('UPDATE groups SET leader_id=$1 WHERE id=$2', [req.body.userId, g.id]);
  res.json({ group: await myGroup(g.course_id, req.user.id) });
});

router.delete('/groups/:gid', role('student'), async (req, res) => {
  const g = await leaderGroup(req, res); if (!g) return;
  const s = await query('SELECT 1 FROM submissions WHERE group_id=$1', [g.id]);
  if (s.rowCount) return res.status(409).json({ error: 'This group already acknowledged an assignment and cannot be deleted' });
  await query('DELETE FROM groups WHERE id=$1', [g.id]);
  res.json({ group: null });
});

module.exports = router;
