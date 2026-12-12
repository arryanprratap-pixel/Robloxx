import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Backpack,
  Mail,
  Newspaper,
  Plus,
  ShoppingBag,
  Trash2,
  Users,
  UsersRound,
} from 'lucide-react';
import {
  AvatarConfig,
  Experience,
  FriendItem,
  NavRoute,
  RobloxSettings,
} from '../types/roblox';
import { AvatarThumb, PremiumBadgeIcon, RobuxIcon } from './RobloxIcons';
import { PopulatedExperienceCard } from './ExperienceCard';

interface SecondaryViewProps {
  route: Exclude<NavRoute, 'home' | 'discover' | 'create' | 'avatar' | 'robux'>;
  settings: RobloxSettings;
  avatarConfig: AvatarConfig;
  experiences: Experience[];
  friends: FriendItem[];
  onNavigate: (route: NavRoute) => void;
  onOpenAddFriendModal: () => void;
  onRemoveFriend: (id: string) => void;
  onSelectExperience: (exp: Experience) => void;
}

const SHOP_CATEGORIES = ['All', 'Accessories', 'Clothing', 'Body Parts', 'Animations'];
const INVENTORY_CATEGORIES = ['Accessories', 'Clothing', 'Emotes', 'Passes', 'Models'];

export const SecondaryViews: React.FC<SecondaryViewProps> = ({
  route,
  settings,
  avatarConfig,
  experiences,
  friends,
  onNavigate,
  onOpenAddFriendModal,
  onRemoveFriend,
  onSelectExperience,
}) => {
  const [shopCategory, setShopCategory] = useState('All');
  const [invCategory, setInvCategory] = useState('Accessories');
  const [msgTab, setMsgTab] = useState<'Inbox' | 'Sent' | 'Archive'>('Inbox');

  if (route === 'avatar-shop') {
    return (
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white">
            Avatar Shop
          </h1>
          <button
            type="button"
            onClick={() => onNavigate('avatar')}
            className="h-9 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.1] text-[13px] font-semibold text-white cursor-pointer"
          >
            Open 3D Avatar Editor
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {SHOP_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setShopCategory(cat)}
              className={`h-8 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                shopCategory === cat
                  ? 'bg-white text-[#111214]'
                  : 'bg-[#191b1d] text-[#bdbebf] border border-white/[0.08] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-square rounded-lg bg-[#191b1d] border border-dashed border-white/[0.12] flex flex-col items-center justify-center gap-1.5 text-[#52555a]">
                <ShoppingBag className="w-6 h-6" strokeWidth={1.5} />
                <span className="text-[11px] text-[#8a8d93]">Empty Slot</span>
              </div>
              <div className="space-y-0.5">
                <p className="text-[13px] font-semibold text-[#bdbebf] truncate">
                  No Item Yet
                </p>
                <p className="text-[12px] text-[#8a8d93] font-mono-tabular inline-flex items-center gap-1">
                  <RobuxIcon className="w-3.5 h-3.5" />
                  <span>0</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (route === 'profile') {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <AvatarThumb
              skinColor={avatarConfig.skinColor}
              shirtColor={avatarConfig.shirtColor}
              size={72}
              className="border border-white/15"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[24px] font-bold text-white leading-tight">
                  {settings.displayName}
                </h1>
                {settings.isPremium && (
                  <PremiumBadgeIcon className="w-5 h-5" />
                )}
              </div>
              <p className="text-[13px] text-[#8a8d93]">@{settings.username}</p>
              <div className="flex items-center gap-4 mt-2 text-[13px] text-[#bdbebf] font-mono-tabular">
                <span>{friends.length} Friends</span>
                <span>0 Followers</span>
                <span>0 Following</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('avatar')}
            className="h-9 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.1] text-[13px] font-semibold text-white cursor-pointer"
          >
            Edit Avatar
          </button>
        </div>

        <div className="space-y-3">
          <h2 className="text-[18px] font-bold text-white">
            Creations ({experiences.length})
          </h2>
          {experiences.length === 0 ? (
            <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-12 text-center">
              <p className="text-[14px] font-semibold text-[#bdbebf]">
                No creations published yet
              </p>
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="mt-4 h-9 px-4 rounded-lg bg-white text-[#111214] text-[13px] font-semibold cursor-pointer"
              >
                Go to Create
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {experiences.map((exp) => (
                <PopulatedExperienceCard
                  key={exp.id}
                  experience={exp}
                  onSelect={onSelectExperience}
                  gridMode
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (route === 'friends') {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[28px] font-bold text-white">
            Friends ({friends.length})
          </h1>
          <button
            type="button"
            onClick={onOpenAddFriendModal}
            className="h-9 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.1] text-[13px] font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Friend Slot</span>
          </button>
        </div>

        {friends.length === 0 ? (
          <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-16 text-center">
            <Users className="w-8 h-8 text-[#52555a] mx-auto mb-2" strokeWidth={1.6} />
            <p className="text-[15px] font-semibold text-[#bdbebf]">
              No friends added yet
            </p>
            <p className="text-[13px] text-[#8a8d93] mt-1">
              Use the Add Friend button to populate friend slots on your Robloxx screen.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {friends.map((friend) => (
              <div
                key={friend.id}
                className="bg-[#191b1d] border border-white/[0.08] rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarThumb
                    skinColor={friend.avatarColor}
                    shirtColor="#232527"
                    size={44}
                  />
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-white truncate">
                      {friend.displayName}
                    </p>
                    <p className="text-[12px] text-[#8a8d93] truncate">
                      @{friend.username}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveFriend(friend.id)}
                  aria-label={`Remove ${friend.displayName}`}
                  className="w-8 h-8 rounded-md hover:bg-red-500/15 text-[#8a8d93] hover:text-red-400 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (route === 'messages') {
    return (
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <h1 className="text-[28px] font-bold text-white">Messages</h1>
        <div className="flex items-center gap-1 border-b border-white/[0.08]">
          {(['Inbox', 'Sent', 'Archive'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMsgTab(tab)}
              className={`relative px-5 py-2.5 text-[14px] font-semibold cursor-pointer ${
                msgTab === tab ? 'text-white' : 'text-[#8a8d93] hover:text-white'
              }`}
            >
              {tab}
              {msgTab === tab && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-white" />
              )}
            </button>
          ))}
        </div>
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-16 text-center">
          <Mail className="w-8 h-8 text-[#52555a] mx-auto mb-2" strokeWidth={1.6} />
          <p className="text-[14px] font-semibold text-[#bdbebf]">
            No messages in {msgTab}
          </p>
        </div>
      </div>
    );
  }

  if (route === 'inventory') {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <h1 className="text-[28px] font-bold text-white">Inventory</h1>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {INVENTORY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setInvCategory(cat)}
              className={`h-8 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                invCategory === cat
                  ? 'bg-white text-[#111214]'
                  : 'bg-[#191b1d] text-[#bdbebf] border border-white/[0.08] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-16 text-center">
          <Backpack className="w-8 h-8 text-[#52555a] mx-auto mb-2" strokeWidth={1.6} />
          <p className="text-[14px] font-semibold text-[#bdbebf]">
            No {invCategory.toLowerCase()} in inventory
          </p>
        </div>
      </div>
    );
  }

  if (route === 'trade') {
    return (
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <h1 className="text-[28px] font-bold text-white">Trade</h1>
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-16 text-center">
          <ArrowLeftRight
            className="w-8 h-8 text-[#52555a] mx-auto mb-2"
            strokeWidth={1.6}
          />
          <p className="text-[15px] font-semibold text-[#bdbebf]">
            No active trades
          </p>
          <p className="text-[13px] text-[#8a8d93] mt-1">
            Inbound and outbound item trades will appear here.
          </p>
        </div>
      </div>
    );
  }

  if (route === 'groups') {
    return (
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <h1 className="text-[28px] font-bold text-white">Groups</h1>
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-16 text-center">
          <UsersRound
            className="w-8 h-8 text-[#52555a] mx-auto mb-2"
            strokeWidth={1.6}
          />
          <p className="text-[15px] font-semibold text-[#bdbebf]">
            Not a member of any groups yet
          </p>
          <p className="text-[13px] text-[#8a8d93] mt-1">
            Community studios and groups you join or create will appear here.
          </p>
        </div>
      </div>
    );
  }

  // Blog view
  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <h1 className="text-[28px] font-bold text-white">Blog</h1>
      <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-16 text-center">
        <Newspaper
          className="w-8 h-8 text-[#52555a] mx-auto mb-2"
          strokeWidth={1.6}
        />
        <p className="text-[15px] font-semibold text-[#bdbebf]">
          No platform announcements yet
        </p>
        <p className="text-[13px] text-[#8a8d93] mt-1">
          Custom release notes and community updates can be linked in this slot.
        </p>
      </div>
    </div>
  );
};
