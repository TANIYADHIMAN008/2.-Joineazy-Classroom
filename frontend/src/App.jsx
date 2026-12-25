import { Navigate, Outlet, Route, Routes, Link } from 'react-router-dom';
import { useAuth, homeFor } from './auth.jsx';
import { Loading } from './ui.jsx';
import Auth from './pages/Auth.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import StudentCourse from './pages/StudentCourse.jsx';
import StudentAssignment from './pages/StudentAssignment.jsx';
import ProfDashboard from './pages/ProfDashboard.jsx';
import ProfCourse from './pages/ProfCourse.jsx';
import ProfAssignment from './pages/ProfAssignment.jsx';

function Shell() {
  const { user, logout } = useAuth();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <header className="flex items-center justify-between py-5">
        <Link to={homeFor(user)} className="font-display text-2xl font-extrabold">Joineazy <span className="font-semibold text-ink/60">Classroom</span></Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm sm:block">{user.name} · {user.role === 'professor' ? 'Professor' : 'Student'}</span>
          <button className="btn-ghost" onClick={logout}>Log out</button>
        </div>
      </header>
      <main className="animate-rise"><Outlet /></main>
    </div>
  );
}

// Gate: must be logged in with the right role, otherwise bounce to the right place.
function RequireRole({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return <Shell />;
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? homeFor(user) : '/login'} replace />} />
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/register" element={<Auth mode="register" />} />
      <Route element={<RequireRole role="student" />}>
        <Route path="/student" element={<StudentDashboard />} />
        <Route path="/student/courses/:id" element={<StudentCourse />} />
        <Route path="/student/assignments/:id" element={<StudentAssignment />} />
      </Route>
      <Route element={<RequireRole role="professor" />}>
        <Route path="/professor" element={<ProfDashboard />} />
        <Route path="/professor/courses/:id" element={<ProfCourse />} />
        <Route path="/professor/assignments/:id" element={<ProfAssignment />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
