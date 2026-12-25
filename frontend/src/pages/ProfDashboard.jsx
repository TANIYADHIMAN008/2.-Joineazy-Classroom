import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useLoad } from '../api';
import { Btn, Donut, Empty, Err, Legend, Loading, Progress } from '../ui.jsx';

function NewCourse({ onSaved, onCancel }) {
  const [f, setF] = useState({ code: '', title: '', description: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await api('/courses', { method: 'POST', body: f }); onSaved(); } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <form onSubmit={save} className="panel animate-rise space-y-3">
      <h2 className="font-display text-xl font-bold">New course</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">Code<input className="input" required placeholder="CS301" value={f.code} onChange={set('code')} /></label>
        <label className="block sm:col-span-2">Title<input className="input" required value={f.title} onChange={set('title')} /></label>
      </div>
      <label className="block">Description<textarea className="input" rows={2} value={f.description} onChange={set('description')} /></label>
      <Err msg={err} />
      <div className="flex gap-2"><Btn loading={busy}>Create course</Btn><button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

export default function ProfDashboard() {
  const { data, loading, error, reload } = useLoad(() => api('/courses'));
  const [adding, setAdding] = useState(false);
  if (loading) return <Loading />;
  if (error) return <Err msg={error} />;
  const cs = data.courses;
  const sum = (k) => cs.reduce((n, c) => n + c[k], 0);
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h1 className="font-display text-3xl font-extrabold">Courses I teach</h1>
        {!adding && <button className="btn-primary" onClick={() => setAdding(true)}>New course</button>}</div>
      {adding && <NewCourse onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      {cs.length > 0 && (
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[['Courses', cs.length], ['Enrollments', sum('students')], ['Assignments', sum('assignments')], ['Acknowledged', sum('acknowledged')]].map(([l, v]) => (
            <div key={l} className="panel"><p className="font-display text-3xl font-extrabold">{v}</p><p className="text-ink/70">{l}</p></div>))}
        </section>)}
      {!cs.length ? <Empty>Create your first course to get started.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cs.map((c, i) => (
            <Link key={c.id} to={`/professor/courses/${c.id}`} style={{ animationDelay: `${i * 60}ms` }} className="panel animate-rise space-y-3 transition hover:-translate-y-0.5 hover:border-ink">
              <div><p className="text-sm font-semibold text-ink/60">{c.code}</p><h2 className="font-display text-xl font-bold">{c.title}</h2>
                <p className="text-sm text-ink/70">{c.students} students · {c.assignments} assignments</p></div>
              <div className="flex items-center gap-4"><Donut done={c.acknowledged} pending={c.pending} overdue={c.overdue} size={84} />
                <div className="flex-1"><Progress value={c.acknowledged} total={c.expected} label={`${c.acknowledged} of ${c.expected} acknowledged`} />
                  {c.overdue > 0 && <p className="mt-1 text-sm font-semibold text-late">{c.overdue} overdue</p>}</div></div>
            </Link>))}
        </div>)}
      {cs.length > 0 && <Legend />}
    </div>
  );
}
