import { useNavigate, useLocation } from 'react-router-dom';
import { useState, type ReactNode } from 'react';
import { db } from '../lib/instant';

interface LayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: (isActive: boolean) => ReactNode;
  hint: string;
}

export function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user: currentUser } = db.useAuth();
  const [isNavOpen, setIsNavOpen] = useState(false);

  const navItems: NavItem[] = [
    {
      id: 'events',
      label: 'Events',
      path: '/events',
      hint: 'Manage',
      icon: (isActive) => (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className={`h-5 w-5 transition-colors duration-300 ${isActive ? 'text-primary-200' : 'text-slate-300/70'}`}
        >
          <rect x="3.75" y="4.5" width="16.5" height="15.75" rx="2.5" />
          <path d="M8 3.25v3.5M16 3.25v3.5M4 9.75h16" />
        </svg>
      ),
    },
    {
      id: 'dj-dashboard',
      label: 'DJ',
      path: '/dj',
      hint: 'Live',
      icon: (isActive) => (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className={`h-5 w-5 transition-colors duration-300 ${isActive ? 'text-primary-200' : 'text-slate-300/70'}`}
        >
          <circle cx="8.5" cy="12" r="4.25" />
          <circle cx="15.5" cy="12" r="4.25" />
          <path d="M8.5 12a.75.75 0 0 0 .75.75A.75.75 0 0 0 10 12" />
          <path d="M21 7c0-.83-.67-1.5-1.5-1.5h-15A1.5 1.5 0 0 0 3 7v10c0 .83.67 1.5 1.5 1.5h15c.83 0 1.5-.67 1.5-1.5V7Z" />
        </svg>
      ),
    },
    {
      id: 'profile',
      label: 'Profile',
      path: '/profile',
      hint: 'Identity',
      icon: (isActive) => (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className={`h-5 w-5 transition-colors duration-300 ${isActive ? 'text-primary-200' : 'text-slate-300/70'}`}
        >
          <circle cx="12" cy="9" r="3.5" />
          <path d="M5.75 18.25c.92-2.62 3.37-4.5 6.25-4.5s5.33 1.88 6.25 4.5" />
        </svg>
      ),
    },
    {
      id: 'settings',
      label: 'Settings',
      path: '/settings',
      hint: 'Controls',
      icon: (isActive) => (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className={`h-5 w-5 transition-colors duration-300 ${isActive ? 'text-primary-200' : 'text-slate-300/70'}`}
        >
          <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />
          <path d="m19.4 15-.63 1.09a1.9 1.9 0 0 0 .2 2.21l.06.06a1.9 1.9 0 0 1-2.69 2.69l-.06-.06a1.9 1.9 0 0 0-2.21-.2L13 20.9a1.9 1.9 0 0 1-2 0l-1.09-.63a1.9 1.9 0 0 0-2.21.2l-.06.06a1.9 1.9 0 0 1-2.69-2.69l.06-.06a1.9 1.9 0 0 0 .2-2.21L4.6 15a1.9 1.9 0 0 1 0-2l.63-1.09a1.9 1.9 0 0 0-.2-2.21l-.06-.06a1.9 1.9 0 0 1 2.69-2.69l.06.06a1.9 1.9 0 0 0 2.21.2L11 3.1a1.9 1.9 0 0 1 2 0l1.09.63a1.9 1.9 0 0 0 2.21-.2l.06-.06a1.9 1.9 0 0 1 2.69 2.69l-.06.06a1.9 1.9 0 0 0-.2 2.21L19.4 13a1.9 1.9 0 0 1 0 2Z" />
        </svg>
      ),
    },
  ];

  const handleLogout = async () => {
    try {
      await db.auth.signOut();
      navigate('/auth');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const isActivePath = (path: string) => {
    if (path === '/events' && location.pathname === '/') return true;
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const activeNavItem = navItems.find((item) => isActivePath(item.path));
  const profileLabel = currentUser?.email ?? 'Logged In';

  const shouldShowBackButton = () => {
    const currentPath = location.pathname;
    const mainPages = ['/events', '/dj', '/profile', '/settings'];
    const submissionPages = ['/dj/create-event', '/events/', '/join/'];

    if (mainPages.includes(currentPath)) return false;
    if (submissionPages.some((page) => currentPath.startsWith(page))) return false;

    return true;
  };

  const getBackPath = () => {
    const currentPath = location.pathname;

    if (currentPath.startsWith('/dj/dashboard/')) return '/events';
    if (currentPath.startsWith('/dj/edit-event/')) return '/events';
    if (currentPath.startsWith('/events/') && currentPath.includes('/requests')) return '/events';

    return '/events';
  };

  return (
    <div className="min-h-screen w-full text-slate-50">
      <div className="flex min-h-screen">
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col bg-gradient-to-b from-[rgba(10,18,36,0.95)] via-[rgba(6,12,26,0.92)] to-[rgba(4,8,18,0.92)] px-7 pb-10 pt-12 shadow-[0_30px_60px_rgba(3,7,18,0.65)] ring-1 ring-white/5 transition-transform duration-300 ease-out md:static md:w-[270px] md:px-6 md:pt-12 ${
            isNavOpen ? 'translate-x-0' : '-translate-x-full'
          } md:translate-x-0`}
          style={{ backdropFilter: 'blur(28px)' }}
        >
          <div className="flex h-full flex-col gap-8">
            <div className="flex items-center justify-between">
              <button
                onClick={() => {
                  navigate('/events');
                  setIsNavOpen(false);
                }}
                className="flex items-center gap-3 text-left text-slate-50 transition-opacity hover:opacity-90"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_30%_30%,rgba(99,102,241,0.85),rgba(14,165,233,0.6))] shadow-[0_12px_28px_rgba(68,102,255,0.35)]">
                  <span className="text-xl leading-none">♪</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs uppercase tracking-[0.32em] text-slate-400">Remember</span>
                  <span className="text-lg font-semibold text-slate-50">Soundstage</span>
                </div>
              </button>
              <button
                onClick={() => setIsNavOpen(false)}
                className="md:hidden rounded-full bg-white/[0.1] p-2 text-slate-300 transition hover:bg-white/[0.16]"
                style={{ border: '1px solid rgba(36, 58, 108, 0.32)' }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  className="h-4 w-4"
                >
                  <path d="M6 6l12 12M18 6l-12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl bg-white/[0.06] p-4" style={{ border: '1px solid rgba(32, 52, 96, 0.3)' }}>
                <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Navigation</p>
                <p className="mt-1 text-sm text-slate-300">
                  Move between hubs and dashboards without losing your flow.
                </p>
              </div>

              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const isActive = isActivePath(item.path);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        navigate(item.path);
                        setIsNavOpen(false);
                      }}
                      className={`group flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                        isActive
                          ? 'bg-gradient-to-r from-primary-500/20 to-primary-500/10 text-slate-50 shadow-[0_18px_32px_rgba(64,98,210,0.25)]'
                          : 'text-slate-300 hover:bg-white/[0.08] hover:text-slate-50'
                      }`}
                      style={{ border: isActive ? '1px solid rgba(93, 112, 220, 0.45)' : '1px solid rgba(30, 48, 90, 0.25)' }}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] shadow-inner shadow-black/20 transition group-hover:bg-white/[0.1]">
                        {item.icon(isActive)}
                      </span>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold tracking-wide">{item.label}</span>
                        <span className="text-xs font-medium uppercase tracking-[0.22em] text-slate-500/80">
                          {item.hint}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="rounded-2xl bg-white/[0.06] p-4 text-sm text-slate-300/90" style={{ border: '1px solid rgba(32, 52, 96, 0.3)' }}>
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Now listening</p>
              <p className="mt-2 text-sm text-slate-200">
                Curate the perfect queue and keep the room in sync.
              </p>
            </div>

            <div className="mt-auto space-y-4">
              <div className="rounded-2xl bg-white/[0.06] p-3" style={{ border: '1px solid rgba(32, 52, 96, 0.3)' }}>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Identity</p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500/45 to-secondary-500/35 text-base font-semibold text-primary-100">
                    {currentUser?.email ? currentUser.email.charAt(0).toUpperCase() : 'DJ'}
                  </div>
                  <div className="flex flex-col overflow-hidden">
                    <span className="truncate text-sm font-semibold text-slate-100">{profileLabel}</span>
                    <span className="truncate text-xs text-slate-400">
                      {currentUser?.email || 'Session active'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/[0.05] px-4 py-3 text-sm font-semibold text-slate-200 transition-all duration-200 hover:border-primary-500/35 hover:bg-primary-500/15 hover:text-white"
                style={{ border: '1px solid rgba(32, 52, 96, 0.3)' }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  className="h-5 w-5"
                >
                  <path d="M9 6.75V5.5C9 4.12 10.12 3 11.5 3h5A2.5 2.5 0 0 1 19 5.5v13A2.5 2.5 0 0 1 16.5 21h-5A2.5 2.5 0 0 1 9 18.5v-1.25" />
                  <path d="M15 12H4m0 0 3.25-3.25M4 12l3.25 3.25" />
                </svg>
                Exit Session
              </button>
            </div>
          </div>
        </aside>
        {isNavOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setIsNavOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm md:hidden"
          />
        )}

        <div className="flex min-h-screen flex-1 flex-col">
          <header
            className="sticky top-0 z-40 bg-[rgba(8,14,30,0.78)] backdrop-blur-2xl shadow-[0_20px_40px_rgba(6,10,22,0.45)]"
            style={{ borderBottom: '1px solid rgba(30, 48, 88, 0.35)' }}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-5">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  aria-label="Open navigation"
                  onClick={() => setIsNavOpen(true)}
                  className="md:hidden rounded-xl bg-white/[0.1] p-2 text-slate-300 transition hover:bg-white/[0.16]"
                  style={{ border: '1px solid rgba(36, 58, 108, 0.32)' }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    className="h-5 w-5"
                  >
                    <path d="M4 7h16M4 12h10M4 17h16" />
                  </svg>
                </button>
                {shouldShowBackButton() && (
                  <button
                    onClick={() => navigate(getBackPath())}
                    className="btn-back hidden sm:inline-flex"
                  >
                    <span className="text-base leading-none">←</span>
                    <span>Back</span>
                  </button>
                )}
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-500">
                    {activeNavItem ? `${activeNavItem.label} Hub` : 'Dashboard'}
                  </p>
                  <h1 className="mt-1 text-xl font-semibold text-slate-50">
                    {location.pathname === '/events'
                      ? 'Plan unforgettable nights'
                      : location.pathname.startsWith('/dj')
                      ? 'Control the room in real-time'
                      : 'Design your sound experience'}
                  </h1>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {location.pathname === '/events' && (
                  <button
                    onClick={() => navigate('/dj/create-event')}
                    className="hidden items-center gap-2 rounded-2xl border border-primary-500/40 bg-primary-500/15 px-4 py-2 text-sm font-semibold text-primary-100 transition hover:border-primary-500/55 hover:bg-primary-500/25 sm:flex"
                  >
                    <span className="text-lg leading-none">＋</span>
                    <span>Create Event</span>
                  </button>
                )}
                <button onClick={handleLogout} className="btn-ghost hidden sm:inline-flex">
                  <span className="text-base leading-none">⎋</span>
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto pb-24">
            <div className="mx-auto w-full max-w-6xl px-6 py-8">
              {shouldShowBackButton() && (
                <div className="mb-5 sm:hidden">
                  <button
                    onClick={() => navigate(getBackPath())}
                    className="btn-back w-full justify-center"
                  >
                    <span className="text-base leading-none">←</span>
                    <span>Back</span>
                  </button>
                </div>
              )}
              {children}
            </div>
          </main>
        </div>
      </div>

      <nav className="lg:hidden fixed bottom-5 left-0 right-0 z-50 px-4">
        <div
          className="mx-auto flex max-w-2xl items-center justify-between rounded-3xl bg-white/12 px-4 py-3 backdrop-blur-2xl"
          style={{ border: '1px solid rgba(36, 56, 100, 0.35)' }}
        >
                  {navItems.map((item) => {
                    const isActive = isActivePath(item.path);
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigate(item.path)}
                        className={`flex flex-1 flex-col items-center gap-1 rounded-2xl px-3 py-2 text-xs font-medium transition-all duration-300 ${
                          isActive ? 'text-slate-50' : 'text-slate-400'
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-300 ${
                            isActive ? 'border-primary-500/60 bg-primary-500/10' : 'bg-white/5'
                          }`}
                          style={{ border: isActive ? undefined : '1px solid rgba(36, 58, 108, 0.32)' }}
                        >
                          {item.icon(isActive)}
                        </span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
        </div>
      </nav>
    </div>
  );
}
