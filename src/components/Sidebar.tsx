import type { ComponentType } from 'react';
import { Info, X } from 'lucide-react';
import type { NavView } from '../types';
import { PharmaLinkLogo } from './BrandMark';

export interface NavItem {
  id: NavView;
  label: string;
  icon: ComponentType<{ className?: string }>;
  badge?: number;
}

interface SidebarProps {
  items: NavItem[];
  active: NavView;
  onSelect: (view: NavView) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ items, active, onSelect, isOpenMobile, onCloseMobile }: SidebarProps) {
  const select = (view: NavView) => {
    onSelect(view);
    onCloseMobile();
  };

  const body = (
    <div className="flex flex-col h-full w-[240px] bg-[#04333D] text-white select-none">
      <div className="relative px-5 pt-6 pb-5 flex items-center justify-center border-b border-white/10">
        <button
          type="button"
          onClick={() => select('home')}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] rounded-lg"
          aria-label="PharmaLink home"
        >
          <PharmaLinkLogo />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close menu"
          className="lg:hidden absolute right-3 top-4 p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => select(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors ${
                isActive
                  ? 'bg-gradient-to-r from-[#0FA39C] to-[#0B7D7D] text-white shadow-sm'
                  : 'text-[#CBE3E8] hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-[17px] h-[17px] shrink-0 ${isActive ? 'text-white' : 'text-[#89BCC6]'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-white/15 text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3.5">
        <div className="rounded-2xl bg-[#0A4E5B] border border-[#1E6C7A]/70 p-4">
          <p className="flex items-center gap-2 font-display text-[13px] font-bold">
            <Info className="w-4 h-4 text-[#5EEAD4]" />
            Course demo
          </p>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#A8D5DE]">
            Pharmacies, prices and stock are demo data for CSCI313. Not medical advice.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0 z-30">{body}</aside>
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#041F26]/55" onClick={onCloseMobile} />
          <aside className="relative z-10 h-full shadow-2xl">{body}</aside>
        </div>
      )}
    </>
  );
}
