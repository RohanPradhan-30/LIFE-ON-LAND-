import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppView, UserProfile } from '../types/models.ts';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  onSignOut: () => void;
}

export function Navbar({
  activeView,
  onNavigate,
  userProfile,
  isAdmin,
  onSignOut,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'awareness', label: 'Awareness' },
    { id: 'progress', label: 'Progress' },
    { id: 'plantations', label: 'Plantations' },
    ...(isAdmin ? [{ id: 'admin' as AppView, label: 'Admin' }] : []),
  ];

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F5F9F4]/95 backdrop-blur-md border-b border-[#D8E4D5]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="font-display text-xl font-bold tracking-tight text-[#14532D] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#16A34A]"
        >
          Life on Land
        </button>

        {/* Zone 2: 4–5 single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#16A34A] ${
                  active
                    ? 'text-[#14532D]'
                    : 'text-[#46604E] hover:text-[#14532D]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#16A34A] transition-opacity duration-200 ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {userProfile ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 rounded-lg border border-[#14532D]/25 bg-white text-[#14532D] text-sm font-medium hover:bg-[#DCFCE7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={`Signed in as ${userProfile.fullName}`}
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelect('auth')}
              className="px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#16A34A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden p-2 rounded-lg text-[#14532D] hover:bg-[#DCFCE7] transition-colors cursor-pointer shrink-0"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="md:hidden border-t border-[#D8E4D5] bg-white px-6 py-4 space-y-2">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`block w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#DCFCE7] text-[#14532D]'
                    : 'text-[#46604E] hover:bg-[#F5F9F4] hover:text-[#14532D]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#D8E4D5]">
            {userProfile ? (
              <div className="space-y-2">
                <p className="text-xs text-[#46604E] px-3">
                  Signed in as {userProfile.fullName}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSignOut();
                  }}
                  className="w-full py-2.5 px-4 rounded-lg border border-[#14532D]/25 text-[#14532D] text-sm font-medium hover:bg-[#DCFCE7] transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleSelect('auth')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#16A34A] transition-colors cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
