import { useCallback, useState } from 'react';
import { Building2, ClipboardList, HelpCircle, Home, Pill } from 'lucide-react';
import { EmptyState } from './components/Feedback';
import { Sidebar, type NavItem } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { CatalogView } from './features/catalog/CatalogView';
import { HomeView } from './features/catalog/HomeView';
import { MedicineModal } from './features/medicine/MedicineModal';
import type { MedicineTypeFilter, NavView } from './types';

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
  const [category, setCategory] = useState('');
  const [type, setType] = useState<MedicineTypeFilter>('all');

  const [medicineId, setMedicineId] = useState<number | null>(null);
  const closeMedicine = useCallback(() => setMedicineId(null), []);

  const search = (text: string) => {
    setQuery(text);
    setView('medicines');
  };

  const handleQueryChange = (text: string) => {
    setQuery(text);
    if (text.trim()) setView('medicines');
  };

  const renderView = () => {
    switch (view) {
      case 'home':
        return (
          <HomeView
            onSearch={search}
            onOpenMedicine={setMedicineId}
            onBrowseCategory={(id) => {
              setCategory(id);
              setView('medicines');
            }}
          />
        );
      case 'medicines':
        return (
          <CatalogView
            query={query}
            onClearQuery={() => setQuery('')}
            category={category}
            onCategoryChange={setCategory}
            type={type}
            onTypeChange={setType}
            onOpenMedicine={setMedicineId}
          />
        );
      default: {
        const current = NAV_ITEMS.find((item) => item.id === view) ?? NAV_ITEMS[0];
        return (
          <EmptyState
            icon={current.icon}
            title={current.label}
            text="This screen is being built. Its issue is on the project board."
          />
        );
      }
    }
  };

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
          onQueryChange={handleQueryChange}
          onSearchSubmit={() => setView('medicines')}
          onOpenMenu={() => setMenuOpen(true)}
        />
        <main className="flex-1 px-4 sm:px-6 lg:px-7 pt-5 max-w-[1400px] w-full mx-auto">{renderView()}</main>
      </div>

      <MedicineModal medicineId={medicineId} onClose={closeMedicine} onOpenMedicine={setMedicineId} />
    </div>
  );
}
