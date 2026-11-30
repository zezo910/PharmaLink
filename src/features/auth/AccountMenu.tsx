import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ClipboardList, LogIn, LogOut, Store } from 'lucide-react';
import type { NavView, User } from '../../types';

interface AccountMenuProps {
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onNavigate: (view: NavView) => void;
}

export function AccountMenu({ user, onSignIn, onSignOut, onNavigate }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  if (!user) {
    return (
      <button
        type="button"
        onClick={onSignIn}
        className="h-10 px-4 rounded-xl bg-[#0E837D] text-white text-[13.5px] font-semibold hover:bg-[#0A6C67] inline-flex items-center gap-2"
      >
        <LogIn className="w-4 h-4" /> Sign in
      </button>
    );
  }

  const go = (view: NavView) => {
    onNavigate(view);
    setOpen(false);
  };

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full hover:bg-[#F4F7F9]"
      >
        <span className="w-8 h-8 rounded-full bg-[#0B5A7E] text-white font-display text-[13.5px] font-bold flex items-center justify-center">
          {user.fullName.charAt(0).toUpperCase()}
        </span>
        <span className="hidden sm:inline text-[13.5px] font-semibold text-[#0E2431] max-w-[140px] truncate">
          {user.fullName}
        </span>
        <ChevronDown className="w-4 h-4 text-[#6B808E] hidden sm:inline" />
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-64 bg-white rounded-2xl border border-[#DCE6EC] shadow-xl z-40 p-2">
          <div className="px-3 py-2.5 border-b border-[#EEF3F6]">
            <p className="font-display text-[13.5px] font-bold text-[#0E2431] truncate">{user.fullName}</p>
            <p className="text-[12px] text-[#647B8A] truncate">{user.email}</p>
            <p className="mt-1 text-[11.5px] font-semibold text-[#0B8D8B]">
              {user.role === 'PHARMACIST' ? `Pharmacist · ${user.pharmacy?.name ?? ''}` : 'Customer'}
            </p>
          </div>
          <div className="py-1">
            {user.role === 'CUSTOMER' ? (
              <button type="button" onClick={() => go('reservations')} className="w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-[13px] text-[#27404E] hover:bg-[#F4F8FA]">
                <ClipboardList className="w-4 h-4 text-[#0B8D8B]" /> My reservations
              </button>
            ) : (
              <button type="button" onClick={() => go('dashboard')} className="w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-[13px] text-[#27404E] hover:bg-[#F4F8FA]">
                <Store className="w-4 h-4 text-[#0B8D8B]" /> Pharmacy dashboard
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              className="w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-[13px] text-[#8A1C2B] hover:bg-[#FFF5F5]"
            >
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
