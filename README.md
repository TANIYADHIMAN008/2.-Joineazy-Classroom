# Joineazy Classroom (Task 2)

Course-based assignment platform. **Students** join courses, open assignments, work in groups and acknowledge submissions. **Professors** run courses, create individual or group assignments and watch progress live. Group assignments can only be acknowledged by the **group leader**, and it shows for every member.

**Live:** `<your-vercel-url>` · **API:** `<your-render-url>/api/health` · **Demo video:** `<link>`

Stack: React 18 + Vite + Tailwind + React Router · Node.js + Express 5 · PostgreSQL · JWT · Docker

## Screenshots
| Login validation | Student dashboard | Course page |
|---|---|---|
| ![](docs/screenshots/auth_validation.png) | ![](docs/screenshots/s_dash.png) | ![](docs/screenshots/s_course.png) |
| Group assignment | Acknowledged (animated check) | Mobile |
| ![](docs/screenshots/s_asg.png) | ![](docs/screenshots/s_acked.png) | ![](docs/screenshots/s_mobile.png) |
| Professor dashboard | Professor course | Submissions + filters |
| ![](docs/screenshots/p_dash.png) | ![](docs/screenshots/p_course.png) | ![](docs/screenshots/p_asg.png) |

## UI/UX design choices
- **Role-based flow:** the API returns `redirect` on login/register (`/student` or `/professor`); `RequireRole` guards every route and bounces wrong-role users to their own home.
- **Forms:** inline validation on blur and submit, password strength bar, confirm-password, button spinner, server errors in an `aria-live` banner.
- **Course cards in a responsive grid** (1 / 2 / 3 columns). Course → assignment list → assignment page keeps each screen focused on one task.
- **Status is never colour-only:** every state has a text badge (Pending / Overdue / Acknowledged) plus progress bars; green is reserved for "done".
- **Two-step acknowledgment** (confirm you uploaded, then confirm irreversible) prevents accidental clicks. Success shows an animated check; the progress bar animates.
- **Group clarity:** non-leaders see "Waiting for your group leader, <name>" instead of a disabled button; members' statuses update automatically.
- Respects `prefers-reduced-motion`; keyboard focus rings; modal uses `role="dialog"`.

## Run locally
```bash
# Docker (everything)
docker compose up --build        # app http://localhost:5173, API http://localhost:4000

# or manually
cd backend && cp .env.example .env && npm install && npm run seed && npm run dev
cd frontend && cp .env.example .env && npm install && npm run dev
```
`npm run seed` creates demo data: `professor@test.com`, `student1..4@test.com`, password `password123`, join codes `DBMS101`, `WEB202`. Professor sign-up uses the `ADMIN_SIGNUP_CODE` env value.

**Upgrading a Task 1 database:** on first start the backend detects there is no `courses` table, drops the old Task 1 tables and creates the v2 schema (data from Task 1 is not kept).

## Database
```mermaid
erDiagram
  users ||--o{ courses : teaches
  courses ||--o{ enrollments : has
  users ||--o{ enrollments : "student enrolls"
  courses ||--o{ groups : has
  users ||--o{ groups : leads
  groups ||--o{ group_members : has
  users ||--o{ group_members : "belongs (1 per course)"
  courses ||--o{ assignments : has
  assignments ||--o{ submissions : receives
  users ||--o{ submissions : "student (individual)"
  groups ||--o{ submissions : "group (group assignment)"
  users ||--o{ submissions : acknowledges
```
- `users(role: student|professor)`, `courses(professor_id, join_code)`, `enrollments(course_id, student_id)`
- `groups(course_id, leader_id)`, `group_members` with `UNIQUE(course_id, student_id)` (one group per course)
- `assignments(course_id, submission_type: individual|group, due_date, onedrive_link)`
- `submissions`: one row per student (individual) **or** per group (group), enforced by a CHECK plus partial unique indexes. Stores `acknowledged_by` (the leader for groups), time and note.
- **View `student_assignment_status`:** one row per (assignment, enrolled student) with a computed `status` (`acknowledged` / `overdue` / `pending`). Group acknowledgments reach every member because the view joins through the group. All dashboards, filters and analytics read from it, so the logic lives in one place.

## API (`/api`, JWT in `Authorization: Bearer`)
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /auth/register, /auth/login | public | returns `{token,user,redirect}` |
| GET | /auth/me | any | current user |
| GET | /courses | any | student: enrolled + progress; professor: taught + analytics |
| POST | /courses | prof | create course (generates join code) |
| POST | /courses/join | student | `{joinCode}` |
| GET | /courses/:id | any | course (+stats for professor) |
| GET | /courses/:id/students | prof | enrolled students |
| POST | /courses/:id/enroll | prof | `{email}` |
| GET/POST | /courses/:id/assignments | any / prof | list (own status for students, stats for professor) / create |
| GET | /assignments/:id | any | details; student gets status, group, `canAcknowledge` |
| PUT/DELETE | /assignments/:id | prof | edit / delete |
| GET | /assignments/:id/submissions?status= | prof | per-student status, filter `pending\|overdue\|acknowledged` |
| POST | /assignments/:id/acknowledge | student | `{confirm:true, note?}`; group: leader only |
| GET | /courses/:id/groups/mine | student | my group |
| POST | /courses/:id/groups | student | create group (creator = leader) |
| POST/DELETE | /groups/:gid/members | leader | add / remove member |
| PUT | /groups/:gid/leader | leader | transfer leadership |
| DELETE | /groups/:gid | leader | delete (blocked after acknowledgment) |
| GET | /courses/:id/groups | prof | all groups |

Validation highlights: leader-only group acknowledgment (403 otherwise), duplicate acknowledgment (409), submission type locked once submissions exist, members must be enrolled and ungrouped, professors only touch their own courses.

## Component structure
```
App (routes + RequireRole + Shell)
├─ pages/Auth                       login + register
├─ pages/StudentDashboard           course card grid + join by code
│  ├─ StudentCourse                 assignments grid, course progress
│  │  └─ components/GroupPanel      create / manage group
│  └─ StudentAssignment             status, progress, ConfirmModal, group member list
└─ pages/ProfDashboard              totals + course cards with donut charts
   ├─ ProfCourse                    stats, assignment CRUD, enroll students
   └─ ProfAssignment                filter chips + student/group status table
ui.jsx: Progress, Badge, Check (animated), Donut, Spinner, Btn      auth.jsx: AuthProvider      api.js: fetch + useLoad
```

## Deployment
- **Backend (Render, Docker, root `backend`):** env `DATABASE_URL`, `JWT_SECRET`, `ADMIN_SIGNUP_CODE`, `CORS_ORIGIN=<vercel url>`, `PGSSL=true` if needed.
- **Frontend (Vercel, root `frontend`):** env `VITE_API_URL=<render url>/api`. `vercel.json` rewrites all paths to `index.html` for client-side routing.
