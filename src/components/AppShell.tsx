import React from 'react';
import { motion } from 'motion/react';
import {
  LayoutGrid,
  PenLine,
  BookOpen,
  TrendingUp,
  Compass,
  ShieldCheck,
  LogOut,
  ArrowUpRight,
} from 'lucide-react';
import { AppRoute, UserProfile } from '../types/moodmate';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  profile: UserProfile;
  onSignOut: () => void;
  hasLoggedToday: boolean;
  children: React.ReactNode;
}

interface NavItem {
  route: AppRoute;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    route: 'dashboard',
    label: 'Dashboard',
    mobileLabel: 'Home',
    icon: LayoutGrid,
  },
  {
    route: 'checkin',
    label: 'Today Check-in',
    mobileLabel: 'Check-in',
    icon: PenLine,
  },
  {
    route: 'journal',
    label: 'Journal',
    mobileLabel: 'Journal',
    icon: BookOpen,
  },
  {
    route: 'trends',
    label: 'Trends',
    mobileLabel: 'Trends',
    icon: TrendingUp,
  },
  {
    route: 'beyond',
    label: 'Beyond the Mood',
    mobileLabel: 'Beyond',
    icon: Compass,
  },
  {
    route: 'privacy',
    label: 'Privacy Settings',
    mobileLabel: 'Privacy',
    icon: ShieldCheck,
  },
];

export const BrandMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 28 28"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect width="28" height="28" rx="9" fill="#202C46" />
    <path
      d="M7.5 16.5C7.5 12.634 10.634 9.5 14.5 9.5C17.2 9.5 19.55 11.03 20.7 13.28"
      stroke="#74CCC8"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M9.5 18.5C11.1 19.9 13.4 20.3 15.6 19.4C17.8 18.5 19.3 16.5 19.6 14.2"
      stroke="#E99A85"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </svg>
);

export const AppShell: React.FC<AppShellProps> = ({
  activeRoute,
  onNavigate,
  profile,
  onSignOut,
  hasLoggedToday,
  children,
}) => {
  const initials =
    profile.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'MM';

  return (
    <div className="min-h-screen bg-[#F8F5EF] text-[#202C46] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[268px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-gradient-to-b from-[#F4EFE5] via-[#F2EDE4] to-[#EDE7EE]/70 border-r border-[#202C46]/10 px-5 py-7 justify-between">
        <div>
          <div className="px-2 mb-9">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2.5 text-left group whitespace-nowrap shrink-0"
            >
              <BrandMark className="transition-transform duration-200 group-hover:scale-105" />
              <span className="font-display text-xl font-bold tracking-tight text-[#202C46]">
                MoodMate
              </span>
            </button>
          </div>

          <nav aria-label="Workspace navigation" className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative min-h-[46px] w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-white'
                      : 'text-[#3A465C] hover:bg-white/65 hover:text-[#202C46]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-nav"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#202C46] to-[#2B3B5E] shadow-sm shadow-[#202C46]/15"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                        isActive ? 'text-[#7CD0CC]' : 'text-[#556175]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.route === 'checkin' && !hasLoggedToday && !isActive && (
                    <span className="relative z-10 text-[11px] font-semibold text-[#238783] shrink-0">
                      Open
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-8 pt-6 border-t border-[#202C46]/10 px-2">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="w-full flex items-center justify-between text-xs font-medium text-[#556175] hover:text-[#202C46] py-1.5 transition-colors group"
            >
              <span>View Landing Page</span>
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>

        <div className="pt-5 border-t border-[#202C46]/10">
          <div className="rounded-2xl bg-white/80 border border-[#202C46]/8 p-3 mb-2.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#238783] to-[#1A6A67] text-white font-display font-semibold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#202C46] truncate">
                {profile.name}
              </p>
              <p className="text-xs text-[#556175] truncate">
                {profile.role}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[40px] w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#556175] hover:bg-white/75 hover:text-[#202C46] transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header (52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-[#F8F5EF]/95 backdrop-blur-md border-b border-[#202C46]/10 px-4 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <BrandMark className="w-6 h-6" />
          <span className="font-display text-lg font-bold tracking-tight text-[#202C46]">
            MoodMate
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {activeRoute !== 'checkin' && (
            <button
              type="button"
              onClick={() => onNavigate('checkin')}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-[#238783] hover:bg-[#1A6A67] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {hasLoggedToday ? 'Edit Today' : 'Check-in'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            aria-label="Open profile and privacy settings"
            className="w-8 h-8 rounded-lg bg-[#202C46] text-white font-display text-xs font-semibold flex items-center justify-center shrink-0"
          >
            {initials}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 lg:py-9">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (64px) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#202C46]/10 pb-safe shadow-[0_-4px_20px_-8px_rgba(32,44,70,0.08)]"
      >
        <div className="grid grid-cols-6 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  isActive ? 'text-[#238783]' : 'text-[#556175]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-active-bar"
                    transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    className="absolute top-0 w-8 h-0.5 rounded-full bg-[#238783]"
                  />
                )}
                <span
                  className={`w-8 h-6 rounded-lg flex items-center justify-center transition-colors ${
                    isActive ? 'bg-[#E4F3F2]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <span
                  className={`text-[10px] tracking-tight whitespace-nowrap ${
                    isActive ? 'font-semibold text-[#202C46]' : 'font-medium'
                  }`}
                >
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
