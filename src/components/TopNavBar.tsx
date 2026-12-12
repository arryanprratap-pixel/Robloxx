import React, { useEffect, useRef, useState } from 'react';
import { Bell, LogOut, Menu, Search, Settings, UserCog, X } from 'lucide-react';
import { NavRoute } from '../types/roblox';
import { GoldenRobuxIcon, RobloxLogoMark } from './RobloxIcons';

interface TopNavBarProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onToggleSidebar: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  robuxBalance: number;
  pendingRequestsCount?: number;
  onOpenSettings: () => void;
  onLogout: () => void;
}

const TOP_TABS: { id: NavRoute; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'avatar-shop', label: 'Avatar Shop' },
  { id: 'create', label: 'Create' },
  { id: 'robux', label: 'Robux' },
];

export const TopNavBar: React.FC<TopNavBarProps> = ({
  activeRoute,
  onNavigate,
  onToggleSidebar,
  searchQuery,
  onSearchChange,
  robuxBalance,
  pendingRequestsCount = 0,
  onOpenSettings,
  onLogout,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (
        settingsRef.current &&
        !settingsRef.current.contains(e.target as Node)
      ) {
        setSettingsOpen(false);
      }
    };
    if (notifOpen || settingsOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen, settingsOpen]);

  return (
    <header className="h-12 bg-[#191b1d] border-b border-white/[0.08] px-2.5 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 shrink-0 z-30">
      {/* Left Zone: Menu toggle, Tilted Roblox Logo, and Horizontal Tabs */}
      <div className="flex items-center gap-2 sm:gap-5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation sidebar"
          className="w-8 h-8 rounded-md flex items-center justify-center text-[#bdbebf] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-white"
        >
          <Menu className="w-5 h-5" strokeWidth={1.8} />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="Robloxx"
          className="flex items-center gap-2 text-white hover:opacity-85 transition-opacity cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-white rounded"
        >
          <RobloxLogoMark className="w-7 h-7" />
          <span className="text-[16px] font-extrabold tracking-tight text-white">
            Robloxx
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-1 lg:gap-2" aria-label="Primary navigation">
          {TOP_TABS.map((tab) => {
            const isActive = activeRoute === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                className={`relative px-3 h-12 flex items-center text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                  isActive
                    ? 'text-white'
                    : 'text-[#bdbebf] hover:text-white'
                }`}
              >
                {tab.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-3 right-3 h-[2px] bg-white rounded-t-full"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Center Zone: Rounded Dark Search Bar */}
      <div className="flex-1 max-w-[420px] min-w-[72px] sm:min-w-[120px]">
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-[#8a8d93] absolute left-3 pointer-events-none"
            strokeWidth={2}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (e.target.value.trim() && activeRoute !== 'discover' && activeRoute !== 'home') {
                onNavigate('discover');
              }
            }}
            placeholder="Search"
            aria-label="Search experiences and catalog"
            className="w-full h-8 pl-9 pr-8 bg-[#111214] border border-white/[0.1] rounded-full text-[13px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/30 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 text-[#8a8d93] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right Zone: Robux Balance, Notifications Bell, Settings Gear */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('robux')}
          title="Robux Store"
          aria-label={`Robux balance ${robuxBalance}. Open Robux Store`}
          className="h-8 px-2.5 rounded-md flex items-center gap-1.5 text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-white"
        >
          <GoldenRobuxIcon className="w-[18px] h-[18px]" />
          <span className="text-[13px] font-semibold font-mono-tabular whitespace-nowrap">
            {robuxBalance.toLocaleString()}
          </span>
        </button>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className={`relative w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
              notifOpen
                ? 'bg-white/[0.1] text-white'
                : 'text-[#bdbebf] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Bell className="w-[18px] h-[18px]" strokeWidth={1.8} />
            {pendingRequestsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#00b06f] text-white text-[10px] font-bold flex items-center justify-center font-mono-tabular">
                {pendingRequestsCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-24px)] bg-[#191b1d] border border-white/[0.12] rounded-lg shadow-2xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                <span className="text-[13px] font-bold text-white">Notifications</span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs text-[#8a8d93] hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              {pendingRequestsCount > 0 ? (
                <div className="p-4 space-y-3">
                  <p className="text-[13px] font-semibold text-white">
                    {pendingRequestsCount} Incoming Friend{' '}
                    {pendingRequestsCount === 1 ? 'Request' : 'Requests'}
                  </p>
                  <p className="text-[12px] text-[#8a8d93]">
                    Review pending friend requests to connect and chat in real time.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigate('friends');
                    }}
                    className="w-full h-8 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[12px] font-bold text-white cursor-pointer"
                  >
                    Open Friends Requests
                  </button>
                </div>
              ) : (
                <div className="px-4 py-8 text-center">
                  <Bell className="w-7 h-7 text-[#52555a] mx-auto mb-2" strokeWidth={1.5} />
                  <p className="text-[13px] font-medium text-[#bdbebf]">
                    No new notifications
                  </p>
                  <p className="text-[12px] text-[#8a8d93] mt-1">
                    Updates from your experiences and friends will appear here.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="relative" ref={settingsRef}>
          <button
            type="button"
            onClick={() => {
              setSettingsOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-label="Settings"
            aria-expanded={settingsOpen}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
              settingsOpen
                ? 'bg-white/[0.1] text-white'
                : 'text-[#bdbebf] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Settings className="w-[18px] h-[18px]" strokeWidth={1.8} />
          </button>

          {settingsOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-[#191b1d] border border-white/[0.12] rounded-lg shadow-2xl overflow-hidden py-1 z-50">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onOpenSettings();
                }}
                className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-[#bdbebf] hover:text-white hover:bg-white/[0.06] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <UserCog className="w-4 h-4" strokeWidth={1.8} />
                <span>Account Settings</span>
              </button>

              <div className="my-1 border-t border-white/[0.08]" />

              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onLogout();
                }}
                className="w-full px-3.5 py-2.5 text-left text-[13px] font-semibold text-red-400 hover:text-red-300 hover:bg-white/[0.06] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.8} />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
