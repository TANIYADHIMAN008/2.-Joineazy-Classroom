const { query } = require('./db');
const isId = (v) => /^\d+$/.test(String(v));

// Course the user may see: professor who teaches it, or an enrolled student.
exports.courseFor = async (user, id) => {
  if (!isId(id)) return null;
  const sql = user.role === 'professor'
    ? `SELECT c.*, p.name AS professor_name FROM courses c JOIN users p ON p.id=c.professor_id
       WHERE c.id=$1 AND c.professor_id=$2`
    : `SELECT c.*, p.name AS professor_name FROM courses c JOIN users p ON p.id=c.professor_id
       JOIN enrollments e ON e.course_id=c.id AND e.student_id=$2 WHERE c.id=$1`;
  return (await query(sql, [id, user.id])).rows[0] || null;
};

// Assignment plus its course, only if the user may see it.
exports.assignmentFor = async (user, id) => {
  if (!isId(id)) return null;
  const { rows } = await query(
    `SELECT a.*, c.title AS course_title, c.code AS course_code, c.professor_id FROM assignments a
     JOIN courses c ON c.id=a.course_id WHERE a.id=$1`, [id]);
  const a = rows[0];
  if (!a) return null;
  if (user.role === 'professor') return a.professor_id === user.id ? a : null;
  const e = await query('SELECT 1 FROM enrollments WHERE course_id=$1 AND student_id=$2', [a.course_id, user.id]);
  return e.rowCount ? a : null;
};
exports.isId = isId;
