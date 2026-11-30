import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';
import { GOVERNORATES } from '../../../shared/governorates';
import { ErrorState } from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { errorMessage } from '../../lib/api';
import type { User } from '../../types';
import { login, register } from './api';

const DEMO_PASSWORD = 'Demo@1234';
const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@demo.pharmalink' },
  { label: 'Pharmacist · Zayed', email: 'zayed@demo.pharmalink' },
  { label: 'Pharmacist · October', email: 'october@demo.pharmalink' },
];

interface AuthModalProps {
  open: boolean;
  /** Why we ask the user to sign in, e.g. "Sign in to reserve this medicine." */
  reason: string | null;
  onClose: () => void;
  onAuthenticated: (user: User) => void;
}

const inputClass =
  'mt-1 w-full h-11 rounded-xl border border-[#DCE6EC] bg-white px-3 text-[13.5px] text-[#0E2431] focus:outline-none focus:border-[#0B8D8B] focus:ring-2 focus:ring-[#0B8D8B]/15';
const labelClass = 'block text-[12.5px] font-semibold text-[#27404E]';

/** Log in and register (S-08, UC-04). */
export function AuthModal({ open, reason, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('Giza');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      setBusy(false);
    }
  }, [open]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register({ fullName, email, password, phone: phone || undefined, governorate });
      setPassword('');
      onAuthenticated(user);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title={mode === 'login' ? 'Sign in' : 'Create an account'} onClose={onClose}>
      {reason && (
        <p className="mb-4 rounded-xl bg-[#EAF6F6] px-3.5 py-2.5 text-[13px] text-[#05595A]">{reason}</p>
      )}

      <div className="mb-4 grid grid-cols-2 rounded-xl border border-[#DCE6EC] p-1" role="tablist">
        {(['login', 'register'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError('');
            }}
            className={`rounded-lg py-2 text-[13px] font-semibold ${
              mode === m ? 'bg-[#E3F4F4] text-[#05595A]' : 'text-[#5B7280]'
            }`}
          >
            {m === 'login' ? 'Sign in' : 'Register'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-3">
        {mode === 'register' && (
          <label className={labelClass}>
            Full name
            <input className={inputClass} value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} maxLength={80} autoComplete="name" />
          </label>
        )}
        <label className={labelClass}>
          Email
          <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label className={labelClass}>
          Password
          <input
            className={inputClass}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={mode === 'register' ? 8 : 1}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
          {mode === 'register' && <span className="mt-1 block text-[11.5px] font-normal text-[#647B8A]">At least 8 characters.</span>}
        </label>
        {mode === 'register' && (
          <>
            <label className={labelClass}>
              Phone (optional)
              <input className={inputClass} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} autoComplete="tel" />
            </label>
            <label className={labelClass}>
              Governorate
              <select className={inputClass} value={governorate} onChange={(e) => setGovernorate(e.target.value)}>
                {GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-[11.5px] text-[#647B8A]">
              We save only your name, email, phone and governorate, to manage your reservations.
            </p>
          </>
        )}

        {error && <ErrorState message={error} />}

        <button
          type="submit"
          disabled={busy}
          className="w-full h-11 rounded-xl bg-[#0E837D] text-white font-display text-[14px] font-bold hover:bg-[#0A6C67] disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
      </form>

      {mode === 'login' && (
        <div className="mt-5 rounded-2xl border border-dashed border-[#CFDCE3] p-3.5">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#27404E]">
            <KeyRound className="w-4 h-4 text-[#0B8D8B]" /> Demo accounts (password {DEMO_PASSWORD})
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(DEMO_PASSWORD);
                }}
                className="rounded-full border border-[#DCE6EC] px-3 py-1 text-[12px] text-[#27404E] hover:border-[#0B8D8B]/50"
              >
                {account.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
