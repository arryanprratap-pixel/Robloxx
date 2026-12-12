import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Backpack,
  Check,
  Newspaper,
  ShoppingBag,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import {
  AvatarCatalogCategory,
  AvatarCatalogItem,
  AvatarConfig,
  Experience,
  FriendItem,
  NavRoute,
  RobloxSettings,
} from '../types/roblox';
import {
  AVATAR_CATALOG,
  applyCatalogItemToConfig,
  isCatalogItemEquipped,
  isCatalogItemOwned,
} from '../data/avatarCatalog';
import { AvatarStage3D } from './AvatarStage3D';
import { AvatarThumb, PremiumBadgeIcon } from './RobloxIcons';
import { PopulatedExperienceCard } from './ExperienceCard';

interface SecondaryViewProps {
  route: Exclude<
    NavRoute,
    | 'home'
    | 'discover'
    | 'avatar-shop'
    | 'create'
    | 'avatar'
    | 'robux'
    | 'friends'
    | 'messages'
  >;
  settings: RobloxSettings;
  avatarConfig: AvatarConfig;
  experiences: Experience[];
  friends: FriendItem[];
  onNavigate: (route: NavRoute) => void;
  onSelectExperience: (exp: Experience) => void;
  onAvatarChange: (next: AvatarConfig) => void;
}

const INVENTORY_CATEGORIES: AvatarCatalogCategory[] = [
  'All',
  'Accessories',
  'Clothing',
  'Body',
  'Animations',
];

export const SecondaryViews: React.FC<SecondaryViewProps> = ({
  route,
  settings,
  avatarConfig,
  experiences,
  friends,
  onNavigate,
  onSelectExperience,
  onAvatarChange,
}) => {
  const [invCategory, setInvCategory] = useState<AvatarCatalogCategory>('All');

  if (route === 'profile') {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <AvatarThumb
              skinColor={avatarConfig.skinColor}
              shirtColor={avatarConfig.shirtColor}
              size={72}
              className="border border-white/15 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[24px] font-bold text-white leading-tight truncate">
                  {settings.displayName}
                </h1>
                {settings.isPremium && (
                  <PremiumBadgeIcon className="w-5 h-5 shrink-0" />
                )}
              </div>
              <p className="text-[13px] text-[#8a8d93] truncate">
                @{settings.username}
              </p>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-[13px] text-[#bdbebf] font-mono-tabular">
                <span>{friends.length} Friends</span>
                <span>{experiences.length} Experiences</span>
                <span>{settings.unlockedAvatarItems.length} Purchased Items</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('avatar')}
            className="h-9 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.1] text-[13px] font-semibold text-white cursor-pointer shrink-0"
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

  if (route === 'inventory') {
    const ownedItems = AVATAR_CATALOG.filter((item) =>
      isCatalogItemOwned(item, settings.unlockedAvatarItems)
    );
    const filteredOwned =
      invCategory === 'All'
        ? ownedItems
        : ownedItems.filter((item) => item.category === invCategory);

    const handleEquip = (item: AvatarCatalogItem) => {
      onAvatarChange(applyCatalogItemToConfig(item, avatarConfig));
    };

    return (
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold text-white">
              Inventory ({ownedItems.length})
            </h1>
            <p className="text-[13px] text-[#8a8d93] mt-0.5">
              Equip your owned accessories, clothing, skin tones, and animations in 3D.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('avatar-shop')}
            className="h-9 px-4 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[13px] font-bold text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Browse Avatar Shop</span>
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 h-[310px] sm:h-[400px] lg:h-[440px]">
            <AvatarStage3D
              config={avatarConfig}
              onToggleRig={(rig) => onAvatarChange({ ...avatarConfig, rig })}
            />
          </div>

          <div className="lg:col-span-8">
            {filteredOwned.length === 0 ? (
              <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-16 text-center">
                <Backpack
                  className="w-8 h-8 text-[#52555a] mx-auto mb-2"
                  strokeWidth={1.6}
                />
                <p className="text-[14px] font-semibold text-[#bdbebf]">
                  No owned items in {invCategory}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredOwned.map((item) => {
                  const equipped = isCatalogItemEquipped(item, avatarConfig);
                  return (
                    <div
                      key={item.key}
                      className={`bg-[#191b1d] rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                        equipped ? 'border-[#00b06f]/60' : 'border-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-11 h-11 rounded-lg border border-white/20 flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: item.swatchColor || '#27272a',
                          }}
                        >
                          <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold text-white truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#8a8d93]">
                            {item.category}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleEquip(item)}
                        className={`w-full h-9 rounded-lg text-[13px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          equipped
                            ? 'bg-[#232527] text-[#00b06f] border border-[#00b06f]/40'
                            : 'bg-white text-[#111214] hover:bg-white/90'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Equipped</span>
                          </>
                        ) : (
                          <span>Equip</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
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
