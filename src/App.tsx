import { useState } from 'react';
import { Building2, ClipboardList, HelpCircle, Home, Pill } from 'lucide-react';
import { EmptyState } from './components/Feedback';
import { Sidebar, type NavItem } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import type { NavView } from './types';

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'medicines', label: 'Medicines', icon: Pill },
  { id: 'pharmacies', label: 'Pharmacies', icon: Building2 },
  { id: 'reservations', label: 'My reservations', icon: ClipboardList },
  { id: 'help', label: 'Help', icon: HelpCircle },
];

export default function App() {
  const [view, setView] = useState<NavView>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');

  const current = NAV_ITEMS.find((item) => item.id === view) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-[#F5F8FA] text-[#0E2431]">
      <Sidebar
        items={NAV_ITEMS}
        active={view}
        onSelect={setView}
        isOpenMobile={menuOpen}
        onCloseMobile={() => setMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          query={query}
          onQueryChange={setQuery}
          onSearchSubmit={() => setView('medicines')}
          onOpenMenu={() => setMenuOpen(true)}
        />
        <main className="flex-1 px-4 sm:px-6 lg:px-7 pt-5 max-w-[1400px] w-full mx-auto">
          <EmptyState
            icon={current.icon}
            title={current.label}
            text="This screen is being built. Its issue is on the project board."
          />
        </main>
      </div>
    </div>
  );
}
