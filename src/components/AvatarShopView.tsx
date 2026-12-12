import React, { useState } from 'react';
import { Check, Eye, RotateCcw, ShoppingBag, Sparkles } from 'lucide-react';
import {
  AvatarCatalogCategory,
  AvatarCatalogItem,
  AvatarConfig,
  NavRoute,
} from '../types/roblox';
import {
  AVATAR_CATALOG,
  applyCatalogItemToConfig,
  isCatalogItemEquipped,
  isCatalogItemOwned,
} from '../data/avatarCatalog';
import { AvatarStage3D } from './AvatarStage3D';
import { GoldenRobuxIcon } from './RobloxIcons';

interface AvatarShopViewProps {
  config: AvatarConfig;
  robuxBalance: number;
  unlockedItems: string[];
  onChange: (next: AvatarConfig) => void;
  onUnlockItem: (itemKey: string, itemLabel: string, cost: number) => boolean;
  onNavigate: (route: NavRoute) => void;
}

const CATEGORIES: AvatarCatalogCategory[] = [
  'All',
  'Accessories',
  'Clothing',
  'Body',
  'Animations',
];

export const AvatarShopView: React.FC<AvatarShopViewProps> = ({
  config,
  robuxBalance,
  unlockedItems,
  onChange,
  onUnlockItem,
  onNavigate,
}) => {
  const [category, setCategory] = useState<AvatarCatalogCategory>('All');
  const [previewItem, setPreviewItem] = useState<AvatarCatalogItem | null>(
    null
  );
  const [shopAlert, setShopAlert] = useState<string | null>(null);

  const visibleItems =
    category === 'All'
      ? AVATAR_CATALOG
      : AVATAR_CATALOG.filter((item) => item.category === category);

  // Merge active try-on preview onto the 3D stage without saving unowned items
  const stageConfig = previewItem
    ? applyCatalogItemToConfig(previewItem, config)
    : config;

  const handleBuyOrEquip = (item: AvatarCatalogItem) => {
    setShopAlert(null);
    const owned = isCatalogItemOwned(item, unlockedItems);

    if (owned) {
      setPreviewItem(null);
      onChange(applyCatalogItemToConfig(item, config));
      return;
    }

    if (robuxBalance < item.price) {
      setShopAlert(
        `You need ${item.price} R$ to purchase ${item.name} (Current balance: ${robuxBalance.toLocaleString()} R$).`
      );
      return;
    }

    const ok = onUnlockItem(item.key, item.name, item.price);
    if (ok) {
      setPreviewItem(null);
      onChange(applyCatalogItemToConfig(item, config));
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white">
            Avatar Shop
          </h1>
          <p className="text-[13px] text-[#8a8d93] mt-0.5">
            Try on gear in 3D, unlock free or Robux items, and equip them directly to your avatar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('robux')}
            className="h-9 px-3.5 rounded-lg bg-[#191b1d] hover:bg-[#232527] border border-white/[0.1] text-[13px] font-bold text-white inline-flex items-center gap-2 cursor-pointer font-mono-tabular"
          >
            <GoldenRobuxIcon className="w-4 h-4" />
            <span>{robuxBalance.toLocaleString()} R$</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="h-9 px-3.5 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.1] text-[13px] font-semibold text-white cursor-pointer"
          >
            My Inventory
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`h-8 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              category === cat
                ? 'bg-white text-[#111214]'
                : 'bg-[#191b1d] text-[#bdbebf] border border-white/[0.08] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {shopAlert && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 flex flex-wrap items-center justify-between gap-3 text-[13px] text-amber-200">
          <span>{shopAlert}</span>
          <button
            type="button"
            onClick={() => onNavigate('robux')}
            className="h-8 px-4 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-white font-bold text-[12px] cursor-pointer"
          >
            Get Robux
          </button>
        </div>
      )}

      {/* Split Layout: Left Interactive 3D Character Preview, Right Catalog Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sticky 3D Preview Stage */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-3 lg:sticky lg:top-4">
          <div className="h-[310px] sm:h-[400px] lg:h-[440px]">
            <AvatarStage3D
              config={stageConfig}
              onToggleRig={(rig) => onChange({ ...config, rig })}
            />
          </div>

          {previewItem && (
            <div className="p-3 rounded-xl bg-[#191b1d] border border-[#00b06f]/40 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#00b06f]">
                  Previewing Item
                </p>
                <p className="text-[13px] font-semibold text-white truncate">
                  {previewItem.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="h-8 px-3 rounded-lg bg-[#232527] hover:bg-[#2c2e31] text-[12px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Catalog Grid */}
        <div className="lg:col-span-7 xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleItems.map((item) => {
            const owned = isCatalogItemOwned(item, unlockedItems);
            const equipped = isCatalogItemEquipped(item, config);
            const isPreviewing = previewItem?.key === item.key;

            return (
              <div
                key={item.key}
                className={`bg-[#191b1d] rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                  equipped
                    ? 'border-[#00b06f]/60'
                    : isPreviewing
                    ? 'border-white/50'
                    : 'border-white/[0.08]'
                }`}
              >
                <div className="space-y-3">
                  {/* Visual Swatch / Icon Thumbnail */}
                  <div className="aspect-[16/10] rounded-lg bg-[#111214] border border-white/[0.06] flex items-center justify-center relative overflow-hidden">
                    <div
                      className="w-14 h-14 rounded-xl border border-white/20 shadow-lg flex items-center justify-center"
                      style={{
                        backgroundColor: item.swatchColor || '#27272a',
                      }}
                    >
                      {item.kind === 'accessory' ? (
                        <Sparkles className="w-6 h-6 text-white drop-shadow" />
                      ) : (
                        <ShoppingBag className="w-6 h-6 text-white/90 drop-shadow" />
                      )}
                    </div>

                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] font-semibold text-[#bdbebf]">
                      {item.category}
                    </span>

                    {owned && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#00b06f]/20 text-[10px] font-bold text-[#00b06f]">
                        {item.price === 0 ? 'Free' : 'Owned'}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-[14px] font-bold text-white truncate">
                      {item.name}
                    </h2>
                    <p className="text-[12px] text-[#8a8d93] line-clamp-2 mt-0.5">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/[0.06] space-y-2.5">
                  <div className="flex items-center justify-between text-[13px] font-mono-tabular">
                    {item.price === 0 ? (
                      <span className="font-bold text-[#00b06f]">Free</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                        <GoldenRobuxIcon className="w-4 h-4" />
                        <span>{item.price.toLocaleString()}</span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setPreviewItem((prev) =>
                          prev?.key === item.key ? null : item
                        )
                      }
                      className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        isPreviewing
                          ? 'bg-white text-[#111214]'
                          : 'bg-[#232527] text-[#bdbebf] hover:text-white'
                      }`}
                    >
                      <Eye className="w-3 h-3" />
                      <span>{isPreviewing ? 'Previewing' : 'Try On'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleBuyOrEquip(item)}
                    className={`w-full h-9 rounded-lg text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      equipped
                        ? 'bg-[#232527] text-[#00b06f] border border-[#00b06f]/40'
                        : owned
                        ? 'bg-white text-[#111214] hover:bg-white/90'
                        : 'bg-[#00b06f] hover:bg-[#029d63] text-white'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Equipped</span>
                      </>
                    ) : owned ? (
                      <span>Equip</span>
                    ) : (
                      <span>Buy ({item.price} R$)</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
