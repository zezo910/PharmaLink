import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, ClipboardList, HelpCircle, Home, Pill, Store } from 'lucide-react';
import { EmptyState } from './components/Feedback';
import { Sidebar, type NavItem } from './components/Sidebar';
import { Toast } from './components/Toast';
import { TopBar } from './components/TopBar';
import { AccountMenu } from './features/auth/AccountMenu';
import { AuthModal } from './features/auth/AuthModal';
import { SignInPrompt } from './features/auth/SignInPrompt';
import { fetchCurrentUser, logout } from './features/auth/api';
import { CatalogView } from './features/catalog/CatalogView';
import { HomeView } from './features/catalog/HomeView';
import { MedicineModal } from './features/medicine/MedicineModal';
import { PharmacistDashboard } from './features/pharmacy/PharmacistDashboard';
import { MyReservationsView } from './features/reservations/MyReservationsView';
import { ReserveDialog, type ReserveTarget } from './features/reservations/ReserveDialog';
import { getToken, setToken } from './lib/api';
import type { Availability, MedicineDetail, MedicineTypeFilter, NavView, User } from './types';

function navItemsFor(user: User | null): NavItem[] {
  const items: NavItem[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'medicines', label: 'Medicines', icon: Pill },
    { id: 'pharmacies', label: 'Pharmacies', icon: Building2 },
  ];
  if (user?.role === 'PHARMACIST') {
    items.push({ id: 'dashboard', label: 'Pharmacy dashboard', icon: Store });
  } else {
    items.push({ id: 'reservations', label: 'My reservations', icon: ClipboardList });
  }
  items.push({ id: 'help', label: 'Help', icon: HelpCircle });
  return items;
}

export default function App() {
  const [view, setView] = useState<NavView>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState<MedicineTypeFilter>('all');
  const [medicineId, setMedicineId] = useState<number | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [reserveTarget, setReserveTarget] = useState<ReserveTarget | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Keep the user signed in after a page reload.
  useEffect(() => {
    if (!getToken()) return;
    fetchCurrentUser()
      .then(setUser)
      .catch(() => setToken(null));
  }, []);

  const navItems = useMemo(() => navItemsFor(user), [user]);
  const closeMedicine = useCallback(() => setMedicineId(null), []);
  const closeAuth = useCallback(() => setAuthOpen(false), []);
  const closeReserve = useCallback(() => setReserveTarget(null), []);
  const closeToast = useCallback(() => setToast(null), []);

  const openSignIn = (reason: string | null) => {
    setAuthReason(reason);
    setAuthOpen(true);
  };

  const search = (text: string) => {
    setQuery(text);
    setView('medicines');
  };

  const handleQueryChange = (text: string) => {
    setQuery(text);
    if (text.trim()) setView('medicines');
  };

  const handleAuthenticated = (signedIn: User) => {
    setUser(signedIn);
    setAuthOpen(false);
    setToast(`Welcome, ${signedIn.fullName.split(' ')[0]}!`);
    if (signedIn.role === 'PHARMACIST') {
      setMedicineId(null);
      setView('dashboard');
    }
  };

  const handleSignOut = async () => {
    await logout().catch(() => undefined);
    setUser(null);
    setView('home');
    setToast('You are signed out.');
  };

  const handleReserve = (medicine: MedicineDetail, availability: Availability) => {
    if (!user) {
      openSignIn('Sign in or create an account to reserve this medicine.');
      return;
    }
    setReserveTarget({ medicine, availability });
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
      case 'reservations':
        return user?.role === 'CUSTOMER' ? (
          <MyReservationsView onBrowse={() => setView('medicines')} />
        ) : (
          <SignInPrompt text="Sign in with a customer account to see your reservations." onSignIn={() => openSignIn(null)} />
        );
      case 'dashboard':
        return user?.role === 'PHARMACIST' ? (
          <PharmacistDashboard user={user} />
        ) : (
          <SignInPrompt text="Sign in with a pharmacist account to open the dashboard." onSignIn={() => openSignIn(null)} />
        );
    }
    const current = navItems.find((item) => item.id === view) ?? navItems[0];
    return (
      <EmptyState
        icon={current.icon}
        title={current.label}
        text="This screen is being built. Its issue is on the project board."
      />
    );
  };

  return (
    <div className="min-h-screen flex bg-[#F5F8FA] text-[#0E2431]">
      <Sidebar
        items={navItems}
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
          rightSlot={
            <AccountMenu
              user={user}
              onSignIn={() => openSignIn(null)}
              onSignOut={() => void handleSignOut()}
              onNavigate={setView}
            />
          }
        />
        <main className="flex-1 px-4 sm:px-6 lg:px-7 pt-5 max-w-[1400px] w-full mx-auto">{renderView()}</main>
      </div>

      <MedicineModal
        medicineId={medicineId}
        onClose={closeMedicine}
        onOpenMedicine={setMedicineId}
        onReserve={user?.role === 'PHARMACIST' ? undefined : handleReserve}
      />
      <ReserveDialog
        target={reserveTarget}
        onClose={closeReserve}
        onViewReservations={() => {
          setReserveTarget(null);
          setMedicineId(null);
          setView('reservations');
        }}
      />
      <AuthModal open={authOpen} reason={authReason} onClose={closeAuth} onAuthenticated={handleAuthenticated} />
      <Toast message={toast} onClose={closeToast} />
    </div>
  );
}
