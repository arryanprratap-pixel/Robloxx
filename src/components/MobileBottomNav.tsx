import React from 'react';
import { Compass, Home, PlusSquare, Shirt, Users } from 'lucide-react';
import { NavRoute } from '../types/roblox';

interface MobileBottomNavProps {
  activeRoute: NavRoute;
  pendingRequestsCount?: number;
  onNavigate: (route: NavRoute) => void;
}

const MOBILE_TABS: {
  id: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'home', label: 'Robloxx', icon: Home },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'avatar', label: 'Avatar', icon: Shirt },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'create', label: 'Create', icon: PlusSquare },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeRoute,
  pendingRequestsCount = 0,
  onNavigate,
}) => {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#191b1d] border-t border-white/[0.1] pb-safe"
    >
      <div className="grid grid-cols-5 h-14">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeRoute === tab.id;
          const showBadge = tab.id === 'friends' && pendingRequestsCount > 0;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
                isActive ? 'text-white' : 'text-[#8a8d93] active:text-white'
              }`}
            >
              <div className="relative">
                <Icon
                  className="w-5 h-5"
                  strokeWidth={isActive ? 2.2 : 1.75}
                />
                {showBadge && (
                  <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#00b06f] text-white text-[9px] font-bold flex items-center justify-center font-mono-tabular">
                    {pendingRequestsCount}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] leading-tight whitespace-nowrap ${
                  isActive ? 'font-bold text-white' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-[#00b06f] rounded-b-full"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
