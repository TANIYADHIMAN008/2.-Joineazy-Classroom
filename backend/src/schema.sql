-- Joineazy v2 schema (courses, enrollments, individual + group assignments)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student','professor')),
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  professor_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  join_code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS enrollments (
  course_id INT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  student_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (course_id, student_id)
);
CREATE TABLE IF NOT EXISTS groups (
  id SERIAL PRIMARY KEY,
  course_id INT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  leader_id INT NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
-- UNIQUE(course_id, student_id): a student is in at most one group per course
CREATE TABLE IF NOT EXISTS group_members (
  group_id INT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  student_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id, student_id),
  UNIQUE (course_id, student_id)
);
CREATE TABLE IF NOT EXISTS assignments (
  id SERIAL PRIMARY KEY,
  course_id INT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  due_date TIMESTAMPTZ NOT NULL,
  submission_type TEXT NOT NULL CHECK (submission_type IN ('individual','group')),
  onedrive_link TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
-- Individual assignment -> one row per student; group assignment -> one row per group (acknowledged by the leader)
CREATE TABLE IF NOT EXISTS submissions (
  id SERIAL PRIMARY KEY,
  assignment_id INT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id INT REFERENCES users(id) ON DELETE CASCADE,
  group_id INT REFERENCES groups(id) ON DELETE CASCADE,
  acknowledged_by INT NOT NULL REFERENCES users(id),
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  note TEXT DEFAULT '',
  CHECK ((student_id IS NOT NULL) <> (group_id IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS sub_student_uq ON submissions(assignment_id, student_id) WHERE student_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS sub_group_uq ON submissions(assignment_id, group_id) WHERE group_id IS NOT NULL;

-- One row per (assignment, enrolled student) with a computed status. Group acknowledgment
-- automatically shows for every member because the join goes through the group.
CREATE OR REPLACE VIEW student_assignment_status AS
SELECT a.id AS assignment_id, a.course_id, a.submission_type, a.due_date,
       u.id AS student_id, u.name AS student_name, u.email AS student_email,
       g.id AS group_id, g.name AS group_name, g.leader_id,
       s.id AS submission_id, s.acknowledged_at, s.acknowledged_by, au.name AS acknowledged_by_name, s.note,
       CASE WHEN s.id IS NOT NULL THEN 'acknowledged'
            WHEN a.due_date < now() THEN 'overdue' ELSE 'pending' END AS status
FROM assignments a
JOIN enrollments e ON e.course_id = a.course_id
JOIN users u ON u.id = e.student_id
LEFT JOIN group_members gm ON gm.student_id = u.id AND gm.course_id = a.course_id
LEFT JOIN groups g ON g.id = gm.group_id
LEFT JOIN submissions s ON s.assignment_id = a.id AND (
     (a.submission_type = 'individual' AND s.student_id = u.id) OR
     (a.submission_type = 'group' AND s.group_id = g.id))
LEFT JOIN users au ON au.id = s.acknowledged_by;
