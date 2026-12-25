import { Link, useParams } from 'react-router-dom';
import { api, fmt, timeLeft, useLoad } from '../api';
import { useAuth } from '../auth.jsx';
import GroupPanel from '../components/GroupPanel.jsx';
import { Badge, Empty, Err, Loading, Progress } from '../ui.jsx';

export default function StudentCourse() {
  const { id } = useParams();
  const { user } = useAuth();
  const course = useLoad(() => api(`/courses/${id}`), [id]);
  const list = useLoad(() => api(`/courses/${id}/assignments`), [id]);
  if (course.loading || list.loading) return <Loading />;
  if (course.error || list.error) return <Err msg={course.error || list.error} />;
  const items = list.data.assignments, c = course.data.course;
  const done = items.filter((a) => a.status === 'acknowledged').length;
  return (
    <div className="space-y-6">
      <Link to="/student" className="text-sm underline">← All courses</Link>
      <div><p className="text-sm font-semibold text-ink/60">{c.code} · {c.professor_name}</p><h1 className="font-display text-3xl font-extrabold">{c.title}</h1><p className="text-ink/70">{c.description}</p></div>
      <div className="panel"><Progress value={done} total={items.length} label={`Course progress: ${done} of ${items.length} acknowledged`} /></div>
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold">Assignments</h2>
        {!items.length && <Empty>No assignments yet.</Empty>}
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((a) => (
            <Link key={a.id} to={`/student/assignments/${a.id}`} className="panel flex flex-col gap-2 transition hover:-translate-y-0.5 hover:border-ink">
              <div className="flex flex-wrap gap-2"><Badge kind={a.submission_type} /><Badge kind={a.status} /></div>
              <h3 className="font-display text-lg font-bold">{a.title}</h3>
              <p className="text-sm text-ink/70">Due {fmt(a.due_date)} · {a.status === 'acknowledged' ? 'Done' : timeLeft(a.due_date)}</p>
            </Link>))}
        </div>
      </section>
      <GroupPanel courseId={id} userId={user.id} />
    </div>
  );
}
