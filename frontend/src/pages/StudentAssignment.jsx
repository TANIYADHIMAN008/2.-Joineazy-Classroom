import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fmt, timeLeft, useLoad } from '../api';
import { useAuth } from '../auth.jsx';
import GroupPanel from '../components/GroupPanel.jsx';
import { Badge, Btn, Check, Err, Loading, Progress } from '../ui.jsx';

function ConfirmModal({ a, group, onClose, onDone }) {
  const [step, setStep] = useState(1);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async () => {
    setBusy(true);
    try { await api(`/assignments/${a.id}/acknowledge`, { method: 'POST', body: { confirm: true, note } }); onDone(); }
    catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-10 grid place-items-center bg-ink/50 p-4" role="dialog" aria-modal="true">
      <div className="panel animate-pop w-full max-w-md space-y-4">
        {step === 1 ? (<>
          <h3 className="font-display text-xl font-bold">Have you submitted?</h3>
          <p>Confirm that {group ? 'your group has' : 'you have'} uploaded the work for <b>{a.title}</b> to the OneDrive link.</p>
          <textarea className="input" rows={2} placeholder="Optional note for your professor" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex gap-2"><button className="btn-primary" onClick={() => setStep(2)}>Yes, I have submitted</button><button className="btn-ghost" onClick={onClose}>Not yet</button></div>
        </>) : (<>
          <h3 className="font-display text-xl font-bold">{group ? `Acknowledge for all ${group.members.length} members` : 'Final confirmation'}</h3>
          <p>This can't be undone{group ? ' and will show as acknowledged for every member of your group' : ''}.</p>
          <Err msg={err} />
          <div className="flex gap-2"><Btn loading={busy} onClick={go}>Confirm acknowledgment</Btn><button className="btn-ghost" onClick={onClose}>Cancel</button></div>
        </>)}
      </div>
    </div>
  );
}

export default function StudentAssignment() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useLoad(() => api(`/assignments/${id}`), [id]);
  const [open, setOpen] = useState(false);
  if (loading) return <Loading />;
  if (error) return <Err msg={error} />;
  const { assignment: a, me, group, isLeader, canAcknowledge } = data;
  const isGroup = a.submission_type === 'group';
  const acked = me.status === 'acknowledged';
  const total = isGroup ? (group?.members.length || 1) : 1;
  const value = acked ? total : 0;

  return (
    <div className="space-y-6">
      <Link to={`/student/courses/${a.course_id}`} className="text-sm underline">← {a.course_code} · {a.course_title}</Link>
      <section className="panel space-y-4">
        <div className="flex flex-wrap items-center gap-2"><Badge kind={a.submission_type} /><Badge kind={me.status} /></div>
        <h1 className="font-display text-3xl font-extrabold">{a.title}</h1>
        <p className="whitespace-pre-line text-ink/80">{a.description || 'No description provided.'}</p>
        <p><b>Deadline:</b> {fmt(a.due_date)} <span className={me.status === 'overdue' ? 'font-semibold text-late' : 'text-ink/60'}>({acked ? 'completed' : timeLeft(a.due_date)})</span></p>
        <a className="btn-ghost" href={a.onedrive_link} target="_blank" rel="noreferrer">Open OneDrive submission link ↗</a>
      </section>

      <section className="panel space-y-4" aria-live="polite">
        <h2 className="font-display text-xl font-bold">Submission status</h2>
        <Progress value={value} total={total} label={isGroup ? `${value} of ${total} group members acknowledged` : acked ? 'Acknowledged' : 'Not acknowledged yet'} />
        {acked ? (
          <div className="flex items-center gap-3 rounded-lg bg-done/10 p-4"><Check size={36} />
            <p><b className="text-done">Submission acknowledged</b><br /><span className="text-sm">By {me.acknowledged_by_name} on {fmt(me.acknowledged_at)}{me.note && ` · "${me.note}"`}</span></p></div>
        ) : canAcknowledge ? (
          <div><p className="mb-3">Uploaded your work? Let your professor know.</p><button className="btn-primary" onClick={() => setOpen(true)}>Acknowledge submission</button></div>
        ) : isGroup && !group ? (
          <p className="rounded-lg bg-due/10 p-4">This is a group assignment. Create a group below to continue.</p>
        ) : (
          <p className="rounded-lg bg-due/10 p-4">Waiting for your group leader, <b>{group.members.find((m) => m.is_leader)?.name}</b>, to acknowledge. It will appear here automatically.</p>
        )}
      </section>

      {isGroup && group && (
        <section className="panel">
          <h2 className="mb-2 font-display text-xl font-bold">{group.name}</h2>
          <ul className="divide-y divide-line">
            {group.members.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-2">
                <span>{m.name}{m.id === user.id && ' (you)'} {m.is_leader && <span className="ml-1 rounded bg-due/10 px-1.5 text-sm font-semibold text-due">Leader</span>}</span>
                {m.status === 'acknowledged' ? <Check size={22} /> : <Badge kind={m.status} />}
              </li>))}
          </ul>
        </section>)}
      {isGroup && !group && <GroupPanel courseId={a.course_id} userId={user.id} onChange={reload} />}
      {isGroup && group && <p className="text-sm text-ink/70">Manage members or change leader on the <Link className="underline" to={`/student/courses/${a.course_id}`}>course page</Link>.</p>}
      {open && <ConfirmModal a={a} group={isLeader ? group : null} onClose={() => setOpen(false)} onDone={() => { setOpen(false); reload(); }} />}
    </div>
  );
}
