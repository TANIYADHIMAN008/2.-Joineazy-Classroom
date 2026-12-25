import { useState } from 'react';
import { api, useLoad } from '../api';
import { Btn, Err, Loading } from '../ui.jsx';

// Student's group inside a course. Leader can manage; members get a read-only view.
export default function GroupPanel({ courseId, userId, onChange }) {
  const { data, loading, reload } = useLoad(() => api(`/courses/${courseId}/groups/mine`), [courseId]);
  const [name, setName] = useState('');
  const [invites, setInvites] = useState('');
  const [one, setOne] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (loading) return <Loading />;
  const g = data.group;

  const act = async (fn) => {
    setMsg(''); setBusy(true);
    try { const r = await fn(); if (r?.warnings?.length) setMsg(r.warnings.join('. ')); await reload(); onChange?.(); }
    catch (x) { setMsg(x.message); } finally { setBusy(false); }
  };
  const create = (e) => { e.preventDefault(); act(() => api(`/courses/${courseId}/groups`, { method: 'POST', body: { name, members: invites.split(/[,\n]/).map((s) => s.trim()) } })); };

  if (!g) return (
    <form onSubmit={create} className="panel space-y-3">
      <h2 className="font-display text-xl font-bold">Create your group</h2>
      <p className="text-ink/70">You'll become the group leader and acknowledge group submissions.</p>
      <label className="block">Group name<input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="block">Members (emails or IDs, comma separated)<textarea className="input" rows={2} value={invites} onChange={(e) => setInvites(e.target.value)} /></label>
      <Err msg={msg} /><Btn loading={busy}>Create group</Btn>
    </form>);

  const leader = g.leader_id === userId;
  return (
    <section className="panel">
      <h2 className="font-display text-xl font-bold">{g.name}</h2>
      <ul className="my-3 divide-y divide-line">
        {g.members.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span>{m.name} {m.is_leader && <span className="ml-1 rounded bg-due/10 px-1.5 text-sm font-semibold text-due">Leader</span>} <span className="text-sm text-ink/60">{m.email} · ID {m.id}</span></span>
            {leader && !m.is_leader && (
              <span className="flex gap-3 text-sm">
                <button className="underline" onClick={() => act(() => api(`/groups/${g.id}/leader`, { method: 'PUT', body: { userId: m.id } }))}>Make leader</button>
                <button className="underline" onClick={() => act(() => api(`/groups/${g.id}/members/${m.id}`, { method: 'DELETE' }))}>Remove</button>
              </span>)}
          </li>))}
      </ul>
      {leader ? (
        <form onSubmit={(e) => { e.preventDefault(); act(() => api(`/groups/${g.id}/members`, { method: 'POST', body: { identifier: one } })).then(() => setOne('')); }} className="flex gap-2">
          <input className="input" placeholder="Add a classmate by email or ID" value={one} onChange={(e) => setOne(e.target.value)} required />
          <Btn loading={busy}>Add</Btn>
        </form>) : <p className="text-sm text-ink/70">Only the group leader can manage members and acknowledge submissions.</p>}
      <div className="mt-2"><Err msg={msg} /></div>
    </section>
  );
}
