# Joineazy Classroom – Full Stack Assignment Management System

A course-based assignment management platform designed for students and professors. Students can enroll in courses, view assignments, manage groups, and acknowledge submissions. Professors can create courses, manage assignments, enroll students, and monitor submission progress.

**GitHub Repository:** https://github.com/TANIYADHIMAN008/2.-Joineazy-Classroom

**Live Demo:** [Add deployed frontend URL]

**Backend API:** [Add deployed backend URL]/api/health

**Demo Video:** [Add video link]

---

## Features

### Authentication
- Student and Professor registration and login.
- JWT-based authentication.
- Role-based dashboard redirection and protected routes.
- Form validation, password strength feedback, loading states, and error handling.

### Student Dashboard
- View all enrolled courses.
- Join courses using course codes.
- Open course assignments.
- View assignment deadlines and submission status.
- Create and manage assignment groups.

### Professor Dashboard
- Create and manage courses.
- Create, edit, and delete assignments.
- Enroll students using email addresses.
- Monitor student counts and submission analytics.
- Filter submissions by Pending, Overdue, and Acknowledged status.

### Assignment Management
- Individual and group assignment support.
- Assignment descriptions and deadlines.
- Submission acknowledgment tracking.
- Progress bars, status badges, and animated completion feedback.
- Only the group leader can acknowledge a group submission.
- Acknowledgment is reflected across all group members.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JSON Web Tokens (JWT) |
| Deployment | Vercel, Render |
| Containerization | Docker, Docker Compose |

---

## Screenshots

The following screenshots demonstrate the main application workflows.

| Feature | Screenshot |
|---|---|
| Login Validation | `docs/screenshots/auth_validation.png` |
| Student Dashboard | `docs/screenshots/s_dash.png` |
| Student Course Page | `docs/screenshots/s_course.png` |
| Group Assignment | `docs/screenshots/s_asg.png` |
| Acknowledgment Status | `docs/screenshots/s_acked.png` |
| Mobile Layout | `docs/screenshots/s_mobile.png` |
| Professor Dashboard | `docs/screenshots/p_dash.png` |
| Professor Course Page | `docs/screenshots/p_course.png` |
| Submission Management | `docs/screenshots/p_asg.png` |

---

## UI/UX Design Decisions

- **Responsive Layout:** Course cards use a responsive grid for different screen sizes.
- **Role-Based Navigation:** Students and professors have separate dashboards and protected routes.
- **Clear Status Indicators:** Text badges and progress bars communicate assignment status.
- **Form Feedback:** Validation messages, password strength indicators, and loading animations improve the authentication experience.
- **Group Assignment Clarity:** Only group leaders can acknowledge submissions. Other members can see the acknowledgment status.
- **Accessibility:** Keyboard focus indicators, semantic dialog roles, and reduced-motion support.

---

## Project Structure

```text
Joineazy-Classroom/
│
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── courses.js
│   │   │   ├── groups.js
│   │   │   └── assignments.js
│   │   ├── db.js
│   │   ├── schema.sql
│   │   ├── seed.js
│   │   ├── middleware.js
│   │   ├── helpers.js
│   │   └── index.js
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── App.jsx
│   │   ├── auth.jsx
│   │   ├── api.js
│   │   └── ui.jsx
│   └── Dockerfile
│
├── docs/
│   └── screenshots/
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## Database Design

The application uses PostgreSQL with relational tables and foreign-key relationships.

| Table / View | Purpose |
|---|---|
| `users` | Stores student and professor accounts |
| `courses` | Stores courses and professor ownership |
| `enrollments` | Connects students with courses |
| `groups` | Stores course-based assignment groups and leaders |
| `group_members` | Manages group memberships |
| `assignments` | Stores assignment details and submission types |
| `submissions` | Tracks individual and group acknowledgments |
| `student_assignment_status` | Provides calculated assignment status for each student |

The `student_assignment_status` view calculates Pending, Overdue, and Acknowledged statuses and reflects group acknowledgments for all group members.

---

## Running the Project Locally

### Option 1: Docker Compose

**Prerequisites:**
- Docker Desktop
- Git

Clone the repository:

```bash
git clone https://github.com/TANIYADHIMAN008/2.-Joineazy-Classroom.git
cd 2.-Joineazy-Classroom
```

Start the application:

```bash
docker compose up --build
```

Access the application:

- Frontend: http://localhost
