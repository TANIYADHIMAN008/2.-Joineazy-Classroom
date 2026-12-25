export const Spinner = ({ dark }) => <span className={`inline-block h-4 w-4 animate-spin rounded-full border-2 ${dark ? 'border-ink/30 border-t-ink' : 'border-white/40 border-t-white'}`} aria-hidden />;
export const Loading = () => <div className="flex justify-center py-16" role="status" aria-label="Loading"><Spinner dark /></div>;
export const Btn = ({ loading, children, className = 'btn-primary', ...p }) => (
  <button className={className} disabled={loading || p.disabled} {...p}>{loading && <Spinner dark={className.includes('ghost')} />}{children}</button>
);
export const Err = ({ msg }) => msg ? <p role="alert" className="animate-rise rounded-md bg-late/10 px-3 py-2 text-sm text-late">{msg}</p> : null;
export const Empty = ({ children }) => <p className="rounded-lg border border-dashed border-line bg-white/60 p-6 text-center text-ink/70">{children}</p>;

export const Progress = ({ value, total, label }) => {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm"><span>{label ?? `${value} of ${total} done`}</span><span className="font-semibold">{pct}%</span></div>
      <div className="h-2.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100">
        <div className={`h-full rounded-full transition-all duration-700 ${pct === 100 ? 'bg-done' : 'bg-ink'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};
const KINDS = { acknowledged: ['bg-done/10 text-done', 'Acknowledged'], pending: ['bg-due/10 text-due', 'Pending'], overdue: ['bg-late/10 text-late', 'Overdue'], group: ['bg-ink/10 text-ink', 'Group'], individual: ['bg-ink/10 text-ink', 'Individual'] };
export const Badge = ({ kind, children }) => <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-semibold ${KINDS[kind][0]}`}>{children || KINDS[kind][1]}</span>;

export const Check = ({ size = 28 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className="animate-pop" role="img" aria-label="Done">
    <circle cx="12" cy="12" r="11" fill="#0F8F6F" />
    <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="14" strokeDashoffset="14" className="animate-draw" />
  </svg>
);
export function Donut({ done = 0, pending = 0, overdue = 0, size = 120 }) {
  const total = done + pending + overdue, r = 42, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`${done} acknowledged, ${pending} pending, ${overdue} overdue`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="#D5DDE8" strokeWidth="12" />
      {[[done, '#0F8F6F'], [pending, '#C98A04'], [overdue, '#C2410C']].map(([v, col], i) => {
        const len = total ? (v / total) * c : 0;
        const el = <circle key={i} cx="50" cy="50" r={r} fill="none" stroke={col} strokeWidth="12" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} transform="rotate(-90 50 50)" className="transition-all duration-700" />;
        off += len; return el;
      })}
      <text x="50" y="56" textAnchor="middle" fontSize="17" fontWeight="800" fill="#14213D">{total ? Math.round((done / total) * 100) : 0}%</text>
    </svg>
  );
}
export const Legend = () => (
  <div className="flex gap-3 text-sm">{[['bg-done', 'Acknowledged'], ['bg-due', 'Pending'], ['bg-late', 'Overdue']].map(([c, l]) => <span key={l} className="flex items-center gap-1.5"><i className={`h-2.5 w-2.5 rounded-full ${c}`} />{l}</span>)}</div>
);
