import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fmt, toLocalInput, useLoad } from '../api';
import { Badge, Btn, Donut, Empty, Err, Legend, Loading, Progress } from '../ui.jsx';

const blank = { title: '', description: '', due_date: '', onedrive_link: '', submission_type: 'individual' };

function AssignmentForm({ courseId, initial, onSaved, onCancel }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const body = { ...f, due_date: new Date(f.due_date).toISOString() };
      await (f.id ? api(`/assignments/${f.id}`, { method: 'PUT', body }) : api(`/courses/${courseId}/assignments`, { method: 'POST', body }));
      onSaved();
    } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <form onSubmit={save} className="panel animate-rise space-y-3">
      <h2 className="font-display text-xl font-bold">{f.id ? 'Edit assignment' : 'New assignment'}</h2>
      <label className="block">Title<input className="input" required value={f.title} onChange={set('title')} /></label>
      <label className="block">Description<textarea className="input" rows={3} value={f.description} onChange={set('description')} /></label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">Deadline<input type="datetime-local" className="input" required value={f.due_date} onChange={set('due_date')} /></label>
        <label className="block">Submission type<select className="input" value={f.submission_type} onChange={set('submission_type')}><option value="individual">Individual</option><option value="group">Group</option></select></label>
        <label className="block">OneDrive link<input type="url" className="input" required value={f.onedrive_link} onChange={set('onedrive_link')} /></label>
      </div>
      <Err msg={err} />
      <div className="flex gap-2"><Btn loading={busy}>Save assignment</Btn><button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

export default function ProfCourse() {
  const { id } = useParams();
  const course = useLoad(() => api(`/courses/${id}`), [id]);
  const list = useLoad(() => api(`/courses/${id}/assignments`), [id]);
  const students = useLoad(() => api(`/courses/${id}/students`), [id]);
  const [form, setForm] = useState(null);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const refresh = () => { course.reload(); list.reload(); students.reload(); };

  if (course.loading || list.loading || students.loading) return <Loading />;
  if (course.error) return <Err msg={course.error} />;
  const c = course.data.course, st = c.stats;

  const enroll = async (e) => {
    e.preventDefault(); setMsg('');
    try { await api(`/courses/${id}/enroll`, { method: 'POST', body: { email } }); setEmail(''); refresh(); } catch (x) { setMsg(x.message); }
  };
  const remove = async (a) => {
    if (!window.confirm(`Delete "${a.title}" and its submissions?`)) return;
    try { await api(`/assignments/${a.id}`, { method: 'DELETE' }); refresh(); } catch (x) { setMsg(x.message); }
  };
  const copy = () => { navigator.clipboard?.writeText(c.join_code); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  return (
    <div className="space-y-6">
      <Link to="/professor" className="text-sm underline">← All courses</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-sm font-semibold text-ink/60">{c.code}</p><h1 className="font-display text-3xl font-extrabold">{c.title}</h1><p className="text-ink/70">{c.description}</p></div>
        <button className="btn-ghost" onClick={copy} aria-label="Copy join code">Join code: <b className="tracking-widest">{c.join_code}</b> {copied ? '✓ Copied' : '⧉'}</button>
      </div>
      <section className="grid gap-3 md:grid-cols-3">
        <div className="panel flex items-center gap-4"><Donut done={st.acknowledged} pending={st.pending} overdue={st.overdue} /><div className="space-y-1"><p className="font-display text-lg font-bold">Submissions</p><Legend /></div></div>
        <div className="panel"><p className="font-display text-3xl font-extrabold">{st.students}</p><p className="text-ink/70">Enrolled students</p></div>
        <div className="panel"><p className="font-display text-3xl font-extrabold">{st.assignments}</p><p className="text-ink/70">Assignments</p></div>
      </section>
      <Err msg={msg} />
      {form ? <AssignmentForm courseId={id} initial={form} onCancel={() => setForm(null)} onSaved={() => { setForm(null); refresh(); }} />
        : <button className="btn-primary" onClick={() => setForm(blank)}>New assignment</button>}

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold">Assignments</h2>
        {!list.data.assignments.length && <Empty>No assignments yet.</Empty>}
        {list.data.assignments.map((a) => (
          <article key={a.id} className="panel space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><div className="mb-1 flex gap-2"><Badge kind={a.submission_type} />{a.overdue > 0 && <Badge kind="overdue">{a.overdue} overdue</Badge>}</div>
                <h3 className="font-display text-lg font-bold">{a.title}</h3><p className="text-sm">Due {fmt(a.due_date)}</p></div>
              <div className="flex flex-wrap gap-2">
                <Link className="btn-primary" to={`/professor/assignments/${a.id}`}>Submissions</Link>
                <button className="btn-ghost" onClick={() => setForm({ ...a, due_date: toLocalInput(a.due_date) })}>Edit</button>
                <button className="btn-danger" onClick={() => remove(a)}>Delete</button>
              </div>
            </div>
            <Progress value={a.acknowledged} total={a.expected} label={`${a.acknowledged} of ${a.expected} students acknowledged`} />
          </article>))}
      </section>

      <section className="panel space-y-3">
        <h2 className="font-display text-xl font-bold">Students ({students.data.students.length})</h2>
        <form onSubmit={enroll} className="flex gap-2"><input type="email" className="input" placeholder="Enroll a student by email" value={email} onChange={(e) => setEmail(e.target.value)} required /><button className="btn-primary">Enroll</button></form>
        <div className="overflow-x-auto"><table className="w-full text-left">
          <thead className="text-sm text-ink/60"><tr><th className="py-1 pr-3">Name</th><th className="pr-3">Email</th><th className="pr-3">Group</th><th>Done</th></tr></thead>
          <tbody className="divide-y divide-line">{students.data.students.map((s) => (
            <tr key={s.id}><td className="py-2 pr-3">{s.name}</td><td className="pr-3 text-ink/70">{s.email}</td><td className="pr-3">{s.group_name || '—'}</td><td>{s.done}/{st.assignments}</td></tr>))}</tbody>
        </table></div>
      </section>
    </div>
  );
}
