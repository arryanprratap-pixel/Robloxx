import React from 'react';
import {
  ArrowLeftRight,
  Backpack,
  Home,
  Mail,
  Newspaper,
  Shirt,
  User,
  Users,
  UsersRound,
} from 'lucide-react';
import { AvatarConfig, NavRoute } from '../types/roblox';
import { AvatarThumb, PremiumBadgeIcon } from './RobloxIcons';

interface SideNavProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  username: string;
  displayName: string;
  isPremium: boolean;
  avatarConfig: AvatarConfig;
  pendingRequestsCount?: number;
}

const SIDEBAR_ITEMS: {
  id: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'home', label: 'Robloxx', icon: Home },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'messages', label: 'Messages', icon: Mail },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'avatar', label: 'Avatar', icon: Shirt },
  { id: 'inventory', label: 'Inventory', icon: Backpack },
  { id: 'trade', label: 'Trade', icon: ArrowLeftRight },
  { id: 'groups', label: 'Groups', icon: UsersRound },
  { id: 'blog', label: 'Blog', icon: Newspaper },
];

export const SideNav: React.FC<SideNavProps> = ({
  activeRoute,
  onNavigate,
  collapsed,
  mobileOpen,
  onCloseMobile,
  username,
  displayName,
  isPremium,
  avatarConfig,
  pendingRequestsCount = 0,
}) => {
  const handleSelect = (route: NavRoute) => {
    onNavigate(route);
    onCloseMobile();
  };

  const navContent = (isCompact: boolean) => (
    <div className="h-full flex flex-col bg-[#191b1d] border-r border-white/[0.08] select-none">
      {/* User Avatar + Username header */}
      <button
        type="button"
        onClick={() => handleSelect('profile')}
        title={displayName}
        className={`flex items-center gap-2.5 px-3 py-3 mx-1.5 mt-2 rounded-md transition-colors cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-white ${
          activeRoute === 'profile'
            ? 'bg-white/[0.08] text-white'
            : 'hover:bg-white/[0.05] text-white'
        }`}
      >
        <AvatarThumb
          skinColor={avatarConfig.skinColor}
          shirtColor={avatarConfig.shirtColor}
          size={28}
          className="border border-white/15 shrink-0"
        />
        {!isCompact && (
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-[13px] font-semibold text-white truncate leading-tight">
                {displayName}
              </p>
              {isPremium && <PremiumBadgeIcon className="w-3.5 h-3.5 shrink-0" />}
            </div>
            <p className="text-[11px] text-[#8a8d93] truncate leading-tight mt-0.5">
              @{username}
            </p>
          </div>
        )}
      </button>

      <div className="mx-3 my-2 border-t border-white/[0.08]" />

      {/* Primary Sidebar Menu */}
      <nav
        className="flex-1 overflow-y-auto px-1.5 space-y-0.5 pb-4"
        aria-label="Sidebar navigation"
      >
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.id;
          const showBadge = item.id === 'friends' && pendingRequestsCount > 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={isCompact ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 h-9 rounded-md text-[14px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                isActive
                  ? 'bg-white/[0.09] text-white font-semibold'
                  : 'text-[#bdbebf] hover:text-white hover:bg-white/[0.05] font-medium'
              } ${isCompact ? 'justify-center px-0 relative' : ''}`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
              {!isCompact && (
                <span className="truncate whitespace-nowrap flex-1 text-left">
                  {item.label}
                </span>
              )}
              {showBadge && (
                <span
                  className={`${
                    isCompact
                      ? 'absolute top-1 right-1 min-w-[16px] h-4 px-1 text-[10px]'
                      : 'min-w-[20px] h-5 px-1.5 text-[11px]'
                  } rounded-full bg-[#00b06f] text-white font-bold inline-flex items-center justify-center font-mono-tabular`}
                >
                  {pendingRequestsCount}
                </span>
              )}
            </button>
          );
        })}

        {/* Mobile-only quick access to top tabs when screen < md */}
        <div className="md:hidden pt-3 mt-3 border-t border-white/[0.08] space-y-0.5">
          {[
            { id: 'discover' as NavRoute, label: 'Discover' },
            { id: 'avatar-shop' as NavRoute, label: 'Avatar Shop' },
            { id: 'create' as NavRoute, label: 'Create' },
            { id: 'robux' as NavRoute, label: 'Robux' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelect(tab.id)}
              className={`w-full flex items-center px-3 h-9 rounded-md text-[14px] transition-colors cursor-pointer ${
                activeRoute === tab.id
                  ? 'bg-white/[0.09] text-white font-semibold'
                  : 'text-[#bdbebf] hover:text-white hover:bg-white/[0.05] font-medium'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden sm:block shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[60px]' : 'w-[208px]'
        }`}
      >
        {navContent(collapsed)}
      </aside>

      {/* Smooth Slide-Over Mobile Drawer */}
      <div
        aria-hidden={!mobileOpen}
        className={`sm:hidden fixed inset-0 z-40 flex transition-visibility duration-200 ${
          mobileOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
        }`}
      >
        <div
          className={`fixed inset-0 bg-black/65 transition-opacity duration-200 ease-out ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={onCloseMobile}
        />
        <aside
          className={`relative w-[236px] max-w-[82vw] h-full z-50 transition-transform duration-200 ease-out will-change-transform ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {navContent(false)}
        </aside>
      </div>
    </>
  );
};
