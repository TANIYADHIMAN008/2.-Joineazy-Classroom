import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fmt, useLoad } from '../api';
import { Badge, Donut, Empty, Err, Legend, Loading, Progress } from '../ui.jsx';

const FILTERS = [['', 'All'], ['acknowledged', 'Acknowledged'], ['pending', 'Pending'], ['overdue', 'Overdue']];

export default function ProfAssignment() {
  const { id } = useParams();
  const [status, setStatus] = useState('');
  const { data, loading, error } = useLoad(() => api(`/assignments/${id}/submissions${status ? `?status=${status}` : ''}`), [id, status]);
  if (!data && loading) return <Loading />;
  if (error) return <Err msg={error} />;
  const { assignment: a, counts, submissions } = data;
  return (
    <div className="space-y-6">
      <Link to={`/professor/courses/${a.course_id}`} className="text-sm underline">← {a.course_code} · {a.course_title}</Link>
      <section className="panel space-y-2">
        <div className="flex gap-2"><Badge kind={a.submission_type} /></div>
        <h1 className="font-display text-3xl font-extrabold">{a.title}</h1>
        <p className="text-ink/80">{a.description}</p>
        <p><b>Deadline:</b> {fmt(a.due_date)} · <a className="underline" href={a.onedrive_link} target="_blank" rel="noreferrer">OneDrive link ↗</a></p>
      </section>
      <section className="panel flex flex-wrap items-center gap-6">
        <Donut done={counts.acknowledged} pending={counts.pending} overdue={counts.overdue} />
        <div className="min-w-[220px] flex-1 space-y-3"><Progress value={counts.acknowledged} total={counts.total} label={`${counts.acknowledged} of ${counts.total} students acknowledged`} /><Legend /></div>
      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {FILTERS.map(([v, l]) => (
            <button key={v} onClick={() => setStatus(v)} aria-pressed={status === v}
              className={`rounded-full border px-3 py-1 font-semibold transition ${status === v ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:bg-paper'}`}>
              {l}{v ? ` (${counts[v]})` : ` (${counts.total})`}</button>))}
        </div>
        {!submissions.length ? <Empty>No students match this filter.</Empty> : (
          <div className="panel overflow-x-auto p-0">
            <table className="w-full text-left">
              <thead className="bg-paper text-sm text-ink/60"><tr><th className="p-3">Student</th><th className="p-3">Group</th><th className="p-3">Status</th><th className="p-3">Acknowledged</th></tr></thead>
              <tbody className="divide-y divide-line">{submissions.map((s) => (
                <tr key={s.student_id}>
                  <td className="p-3">{s.student_name}<br /><span className="text-sm text-ink/60">{s.student_email}</span></td>
                  <td className="p-3">{s.group_name ? <>{s.group_name}{s.is_leader && <span className="ml-1 rounded bg-due/10 px-1.5 text-sm font-semibold text-due">Leader</span>}</> : a.submission_type === 'group' ? <span className="text-late">No group</span> : '—'}</td>
                  <td className="p-3"><Badge kind={s.status} /></td>
                  <td className="p-3 text-sm">{s.acknowledged_at ? <>{fmt(s.acknowledged_at)}<br />by {s.acknowledged_by_name}{s.note && <><br /><i>"{s.note}"</i></>}</> : '—'}</td>
                </tr>))}</tbody>
            </table>
          </div>)}
      </section>
    </div>
  );
}
