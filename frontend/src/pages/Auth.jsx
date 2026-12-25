import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../auth.jsx';
import { Btn, Err } from '../ui.jsx';

const rules = {
  name: (v) => (v.trim().length < 2 ? 'Enter your full name' : ''),
  email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter a valid email address'),
  password: (v) => (v.length < 6 ? 'Use at least 6 characters' : ''),
};
const strength = (p) => [p.length >= 8, /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;

function Field({ label, error, children }) {
  return <label className="block">{label}{children}{error && <span role="alert" className="mt-1 block animate-rise text-sm text-late">{error}</span>}</label>;
}

export default function Auth({ mode }) {
  const reg = mode === 'register';
  const { user, authenticate } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', role: 'student', adminCode: '' });
  const [errs, setErrs] = useState({});
  const [serverErr, setServerErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={homeFor(user)} replace />;

  const validate = (k, v = f[k]) => {
    let e = rules[k]?.(v) || '';
    if (k === 'confirm' && v !== f.password) e = 'Passwords do not match';
    if (k === 'adminCode' && f.role === 'professor' && !v.trim()) e = 'Professor access code is required';
    setErrs((p) => ({ ...p, [k]: e })); return e;
  };
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (errs[k]) validate(k, e.target.value); };
  const bind = (k) => ({ value: f[k], onChange: set(k), onBlur: () => validate(k), className: `input ${errs[k] ? 'input-bad' : ''}`, 'aria-invalid': !!errs[k] });

  const submit = async (e) => {
    e.preventDefault(); setServerErr('');
    const keys = reg ? ['name', 'email', 'password', 'confirm', 'adminCode'] : ['email', 'password'];
    if (keys.map((k) => validate(k)).some(Boolean)) return;
    setBusy(true);
    try {
      nav(await authenticate(reg ? 'register' : 'login', f), { replace: true });
    } catch (x) { setServerErr(x.message); } finally { setBusy(false); }
  };
  const s = strength(f.password);

  return (
    <main className="mx-auto grid min-h-screen max-w-5xl items-center gap-10 px-4 py-10 md:grid-cols-2">
      <div className="animate-rise">
        <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Courses, assignments and teamwork in one place.</h1>
        <p className="mt-4 max-w-md text-lg text-ink/70">Join your courses, work in groups, and let your group leader acknowledge submissions. Professors see progress live.</p>
      </div>
      <form onSubmit={submit} noValidate className="panel animate-rise space-y-3">
        <h2 className="font-display text-2xl font-bold">{reg ? 'Create your account' : 'Welcome back'}</h2>
        {reg && <Field label="Full name" error={errs.name}><input {...bind('name')} autoComplete="name" /></Field>}
        {reg && (
          <Field label="I am a">
            <select className="input" value={f.role} onChange={set('role')}><option value="student">Student</option><option value="professor">Professor</option></select>
          </Field>)}
        {reg && f.role === 'professor' && <Field label="Professor access code" error={errs.adminCode}><input {...bind('adminCode')} /></Field>}
        <Field label="Email" error={errs.email}><input type="email" {...bind('email')} autoComplete="email" /></Field>
        <Field label="Password" error={errs.password}><input type="password" {...bind('password')} autoComplete={reg ? 'new-password' : 'current-password'} /></Field>
        {reg && f.password && (
          <div aria-hidden className="flex gap-1">{[1, 2, 3, 4].map((i) => <i key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= s ? (s < 3 ? 'bg-due' : 'bg-done') : 'bg-line'}`} />)}</div>)}
        {reg && <Field label="Confirm password" error={errs.confirm}><input type="password" {...bind('confirm')} autoComplete="new-password" /></Field>}
        <Err msg={serverErr} />
        <Btn loading={busy} className="btn-primary w-full">{busy ? 'Please wait…' : reg ? 'Create account' : 'Log in'}</Btn>
        <p className="text-center text-sm">{reg ? 'Have an account?' : 'New here?'} <Link className="font-semibold underline" to={reg ? '/login' : '/register'}>{reg ? 'Log in' : 'Create an account'}</Link></p>
      </form>
    </main>
  );
}
