// Demo data: node src/seed.js   (professor@test.com / student1..4@test.com, password: password123)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool, query, init } = require('./db');
(async () => {
  await init();
  await query('TRUNCATE users RESTART IDENTITY CASCADE');
  const h = await bcrypt.hash('password123', 10);
  const mk = async (n, e, r) => (await query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id', [n, e, h, r])).rows[0].id;
  const prof = await mk('Prof. Sharma', 'professor@test.com', 'professor');
  const st = [];
  for (const [i, n] of ['Aarav', 'Diya', 'Kabir', 'Meera'].entries()) st.push(await mk(n, `student${i + 1}@test.com`, 'student'));
  const course = async (c, t, j) => (await query('INSERT INTO courses(code,title,description,professor_id,join_code) VALUES($1,$2,$3,$4,$5) RETURNING id', [c, t, `${t} - Autumn 2026`, prof, j])).rows[0].id;
  const c1 = await course('CS301', 'Database Systems', 'DBMS101'), c2 = await course('CS320', 'Web Engineering', 'WEB202');
  for (const s of st) await query('INSERT INTO enrollments VALUES($1,$2)', [c1, s]);
  for (const s of st.slice(0, 2)) await query('INSERT INTO enrollments VALUES($1,$2)', [c2, s]);
  const g = (await query('INSERT INTO groups(course_id,name,leader_id) VALUES($1,$2,$3) RETURNING id', [c1, 'Query Masters', st[0]])).rows[0].id;
  for (const s of st.slice(0, 2)) await query('INSERT INTO group_members VALUES($1,$2,$3)', [g, s, c1]);
  const link = 'https://onedrive.live.com/';
  const asg = async (c, t, d, days, type) => (await query(`INSERT INTO assignments(course_id,title,description,due_date,submission_type,onedrive_link) VALUES($1,$2,$3,now()+($4||' days')::interval,$5,$6) RETURNING id`, [c, t, d, days, type, link])).rows[0].id;
  const a1 = await asg(c1, 'ER Diagram', 'Design an ER diagram for a library.', 5, 'individual');
  await asg(c1, 'SQL Mini Project', 'Build and query a database as a team.', 9, 'group');
  await asg(c1, 'Normalization Worksheet', 'Normalize to 3NF.', -2, 'individual');
  await asg(c2, 'React Portfolio', 'Build a responsive portfolio.', 7, 'individual');
  await query('INSERT INTO submissions(assignment_id,student_id,acknowledged_by) VALUES($1,$2,$2)', [a1, st[2]]);
  console.log('Seeded. Join codes: DBMS101, WEB202');
  await pool.end();
})();
