const router = require('express').Router();
const { query } = require('../db');
const { role } = require('../middleware');
const { courseFor } = require('../helpers');

const V = 'student_assignment_status';
const code = () => Math.random().toString(36).slice(2, 8).toUpperCase();

// Student: enrolled courses with personal progress. Professor: taught courses with analytics.
router.get('/', async (req, res) => {
  if (req.user.role === 'professor') {
    const { rows } = await query(
      `SELECT c.*,
        (SELECT count(*) FROM enrollments WHERE course_id=c.id)::int AS students,
        (SELECT count(*) FROM assignments WHERE course_id=c.id)::int AS assignments,
        (SELECT count(*) FROM ${V} v WHERE v.course_id=c.id)::int AS expected,
        (SELECT count(*) FROM ${V} v WHERE v.course_id=c.id AND v.status='acknowledged')::int AS acknowledged,
        (SELECT count(*) FROM ${V} v WHERE v.course_id=c.id AND v.status='pending')::int AS pending,
        (SELECT count(*) FROM ${V} v WHERE v.course_id=c.id AND v.status='overdue')::int AS overdue
       FROM courses c WHERE c.professor_id=$1 ORDER BY c.created_at DESC`, [req.user.id]);
    return res.json({ courses: rows });
  }
  const { rows } = await query(
    `SELECT c.id, c.code, c.title, c.description, p.name AS professor_name,
      (SELECT count(*) FROM assignments WHERE course_id=c.id)::int AS assignments,
      (SELECT count(*) FROM ${V} v WHERE v.course_id=c.id AND v.student_id=$1 AND v.status='acknowledged')::int AS done,
      (SELECT count(*) FROM ${V} v WHERE v.course_id=c.id AND v.student_id=$1 AND v.status='overdue')::int AS overdue
     FROM enrollments e JOIN courses c ON c.id=e.course_id JOIN users p ON p.id=c.professor_id
     WHERE e.student_id=$1 ORDER BY c.title`, [req.user.id]);
  res.json({ courses: rows });
});

router.post('/', role('professor'), async (req, res) => {
  const { code: cc, title, description = '' } = req.body;
  if (!cc?.trim() || !title?.trim()) return res.status(400).json({ error: 'Course code and title are required' });
  const { rows } = await query(
    'INSERT INTO courses(code,title,description,professor_id,join_code) VALUES($1,$2,$3,$4,$5) RETURNING *',
    [cc.trim().toUpperCase(), title.trim(), description, req.user.id, code()]);
  res.status(201).json({ course: rows[0] });
});

router.post('/join', role('student'), async (req, res) => {
  const { rows } = await query('SELECT id,code,title FROM courses WHERE join_code=$1', [(req.body.joinCode || '').trim().toUpperCase()]);
  if (!rows[0]) return res.status(404).json({ error: 'No course found for that join code' });
  const r = await query('INSERT INTO enrollments(course_id,student_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [rows[0].id, req.user.id]);
  if (!r.rowCount) return res.status(409).json({ error: 'You are already enrolled in this course' });
  res.status(201).json({ course: rows[0] });
});

router.get('/:id', async (req, res) => {
  const c = await courseFor(req.user, req.params.id);
  if (!c) return res.status(404).json({ error: 'Course not found' });
  if (req.user.role === 'professor') {
    const s = await query(
      `SELECT (SELECT count(*) FROM enrollments WHERE course_id=$1)::int AS students,
        (SELECT count(*) FROM assignments WHERE course_id=$1)::int AS assignments,
        count(*) FILTER (WHERE status='acknowledged')::int AS acknowledged,
        count(*) FILTER (WHERE status='pending')::int AS pending,
        count(*) FILTER (WHERE status='overdue')::int AS overdue
       FROM ${V} WHERE course_id=$1`, [c.id]);
    c.stats = s.rows[0];
  } else delete c.join_code;
  res.json({ course: c });
});

router.get('/:id/students', role('professor'), async (req, res) => {
  const c = await courseFor(req.user, req.params.id);
  if (!c) return res.status(404).json({ error: 'Course not found' });
  const { rows } = await query(
    `SELECT u.id,u.name,u.email,g.name AS group_name,
       (SELECT count(*) FROM ${V} v WHERE v.course_id=$1 AND v.student_id=u.id AND v.status='acknowledged')::int AS done
     FROM enrollments e JOIN users u ON u.id=e.student_id
     LEFT JOIN group_members gm ON gm.student_id=u.id AND gm.course_id=e.course_id
     LEFT JOIN groups g ON g.id=gm.group_id WHERE e.course_id=$1 ORDER BY u.name`, [c.id]);
  res.json({ students: rows });
});

router.post('/:id/enroll', role('professor'), async (req, res) => {
  const c = await courseFor(req.user, req.params.id);
  if (!c) return res.status(404).json({ error: 'Course not found' });
  const u = await query("SELECT id,name FROM users WHERE email=$1 AND role='student'", [(req.body.email || '').toLowerCase().trim()]);
  if (!u.rows[0]) return res.status(404).json({ error: 'No student with that email' });
  const r = await query('INSERT INTO enrollments(course_id,student_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [c.id, u.rows[0].id]);
  if (!r.rowCount) return res.status(409).json({ error: `${u.rows[0].name} is already enrolled` });
  res.status(201).json({ student: u.rows[0] });
});

module.exports = router;
