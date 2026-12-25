import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useLoad } from '../api';
import { Btn, Empty, Err, Loading, Progress } from '../ui.jsx';

export default function StudentDashboard() {
  const { data, loading, error, reload } = useLoad(() => api('/courses'));
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const join = async (e) => {
    e.preventDefault(); setMsg(''); setBusy(true);
    try { await api('/courses/join', { method: 'POST', body: { joinCode: code } }); setCode(''); reload(); }
    catch (x) { setMsg(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-display text-3xl font-extrabold">My courses</h1>
        <form onSubmit={join} className="flex gap-2">
          <input className="input" placeholder="Course join code" aria-label="Course join code" value={code} onChange={(e) => setCode(e.target.value)} required />
          <Btn loading={busy}>Join</Btn>
        </form>
      </div>
      <Err msg={msg || error} />
      {loading ? <Loading /> : !data.courses.length ? <Empty>You're not enrolled yet. Ask your professor for a join code.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.courses.map((c, i) => (
            <Link key={c.id} to={`/student/courses/${c.id}`} style={{ animationDelay: `${i * 60}ms` }}
              className="panel animate-rise flex flex-col gap-3 transition hover:-translate-y-0.5 hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
              <div>
                <p className="text-sm font-semibold text-ink/60">{c.code} · {c.professor_name}</p>
                <h2 className="font-display text-xl font-bold">{c.title}</h2>
              </div>
              <Progress value={c.done} total={c.assignments} label={`${c.done} of ${c.assignments} assignments acknowledged`} />
              {c.overdue > 0 && <p className="text-sm font-semibold text-late">{c.overdue} overdue</p>}
            </Link>))}
        </div>)}
    </div>
  );
}
