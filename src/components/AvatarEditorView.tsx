import React, { useState } from 'react';
import { Check, Lock, RotateCcw } from 'lucide-react';
import {
  AvatarAccessoryId,
  AvatarAnimId,
  AvatarConfig,
  AvatarEditorTab,
} from '../types/roblox';
import { AvatarStage3D } from './AvatarStage3D';
import { GoldenRobuxIcon } from './RobloxIcons';

interface AvatarEditorViewProps {
  config: AvatarConfig;
  robuxBalance: number;
  unlockedItems: string[];
  onChange: (next: AvatarConfig) => void;
  onUnlockItem: (itemKey: string, itemLabel: string, cost: number) => boolean;
  onOpenRobuxStore: () => void;
  onReset: () => void;
}

const EDITOR_TABS: AvatarEditorTab[] = [
  'Characters',
  'Body',
  'Accessories',
  'Clothing',
  'Animations',
];

const SKIN_SWATCHES = [
  { name: 'Medium Stone Grey', hex: '#a1a5a9' },
  { name: 'Light Stone Grey', hex: '#d4d4d8' },
  { name: 'Bright Yellow', hex: '#f5cd30' },
  { name: 'Warm Peach', hex: '#eab892' },
  { name: 'Nougat', hex: '#cc8e69' },
  { name: 'Brown', hex: '#8b5e3c' },
  { name: 'Robloxx Emerald', hex: '#00b06f' },
  { name: 'Bright Blue', hex: '#0d69ac' },
  { name: 'Crimson', hex: '#c4281c' },
  { name: 'Dark Slate', hex: '#27272a' },
];

const CLOTHING_SWATCHES = [
  { name: 'Charcoal', hex: '#27272a' },
  { name: 'Obsidian', hex: '#18181b' },
  { name: 'Bright Blue', hex: '#0d69ac' },
  { name: 'Robloxx Green', hex: '#00b06f' },
  { name: 'Crimson', hex: '#c4281c' },
  { name: 'Slate Blue', hex: '#3f51b5' },
  { name: 'Sand', hex: '#a89f91' },
  { name: 'White', hex: '#e4e4e7' },
];

const ACCESSORIES: {
  id: AvatarAccessoryId;
  label: string;
  desc: string;
  price: number;
}[] = [
  { id: 'none', label: 'None', desc: 'No hat or rear pack equipped', price: 0 },
  { id: 'cap', label: 'Studio Cap', desc: 'Classic brimmed builder cap', price: 0 },
  { id: 'shades', label: 'Dark Shades', desc: '3D sculpted tinted visor frames', price: 25 },
  { id: 'headphones', label: 'Dev Headphones', desc: 'Over-ear emerald studio headset', price: 50 },
  { id: 'backpack', label: 'Creator Pack', desc: 'Rear studio utility backpack', price: 100 },
  { id: 'tophat', label: 'Studio Top Hat', desc: 'Tailored dark felt top hat', price: 150 },
  { id: 'crown', label: 'Builder Crown', desc: 'Golden six-point builder crown', price: 250 },
];

const ANIMATIONS: {
  id: AvatarAnimId;
  label: string;
  desc: string;
  price: number;
}[] = [
  { id: 'idle', label: 'Idle', desc: 'Subtle standing breathing motion', price: 0 },
  { id: 'run', label: 'Run', desc: 'Rhythmic R6/R15 sprint cycle', price: 0 },
  { id: 'wave', label: 'Wave', desc: 'Friendly raised-arm greeting', price: 35 },
  { id: 'jump', label: 'Jump', desc: 'Classic vertical studio hop', price: 75 },
];

export const AvatarEditorView: React.FC<AvatarEditorViewProps> = ({
  config,
  robuxBalance,
  unlockedItems,
  onChange,
  onUnlockItem,
  onOpenRobuxStore,
  onReset,
}) => {
  const [activeTab, setActiveTab] = useState<AvatarEditorTab>('Characters');
  const [shopNotice, setShopNotice] = useState<string | null>(null);

  const handleUnlockAndApply = (
    key: string,
    label: string,
    price: number,
    applyFn: () => void
  ) => {
    setShopNotice(null);
    const isUnlocked = price === 0 || unlockedItems.includes(key);
    if (isUnlocked) {
      applyFn();
      return;
    }
    if (robuxBalance < price) {
      setShopNotice(
        `Need ${price} R$ to unlock ${label} (you have ${robuxBalance.toLocaleString()} R$).`
      );
      return;
    }
    if (onUnlockItem(key, label, price)) {
      applyFn();
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white">
            Avatar Editor
          </h1>
          <p className="text-[13px] text-[#8a8d93] mt-0.5">
            Customize your interactive 3D Robloxx character and equip items from your inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="h-9 px-3.5 rounded-lg bg-[#191b1d] hover:bg-[#232527] border border-white/[0.1] text-[13px] font-medium text-[#bdbebf] hover:text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Avatar</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 3D Stage */}
        <div className="lg:col-span-5 xl:col-span-5 h-[320px] sm:h-[420px] lg:h-[580px]">
          <AvatarStage3D
            config={config}
            onToggleRig={(rig) => onChange({ ...config, rig })}
          />
        </div>

        {/* Right Controls */}
        <div className="lg:col-span-7 xl:col-span-7 bg-[#191b1d] border border-white/[0.08] rounded-xl flex flex-col overflow-hidden">
          <div
            className="flex items-center gap-1 px-4 pt-3 border-b border-white/[0.08] overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label="Avatar customization categories"
          >
            {EDITOR_TABS.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveTab(tab);
                    setShopNotice(null);
                  }}
                  className={`relative px-3.5 pb-3 pt-1.5 text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : 'text-[#8a8d93] hover:text-[#bdbebf]'
                  }`}
                >
                  {tab}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-3.5 right-3.5 h-[2px] bg-white rounded-t-full"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-6 flex-1 overflow-y-auto space-y-6">
            {shopNotice && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-[12px] text-amber-200">
                <span>{shopNotice}</span>
                <button
                  type="button"
                  onClick={onOpenRobuxStore}
                  className="h-7 px-3 rounded bg-[#00b06f] hover:bg-[#029d63] text-white font-bold cursor-pointer"
                >
                  Open Robux Store
                </button>
              </div>
            )}

            {activeTab === 'Characters' && (
              <>
                <div className="space-y-3">
                  <h2 className="text-[15px] font-bold text-white">
                    Avatar Rig Type
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(['R6', 'R15'] as const).map((rigType) => {
                      const selected = config.rig === rigType;
                      return (
                        <button
                          key={rigType}
                          type="button"
                          onClick={() => onChange({ ...config, rig: rigType })}
                          className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#232527] border-white/50 text-white'
                              : 'bg-[#111214] border-white/[0.08] text-[#bdbebf] hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[14px] font-bold text-white">
                              {rigType} Classic Rig
                            </span>
                            {selected && (
                              <Check className="w-4 h-4 text-[#00b06f]" />
                            )}
                          </div>
                          <p className="text-[12px] text-[#8a8d93] mt-1">
                            {rigType === 'R6'
                              ? '6 solid blocky parts — classic retro Robloxx proportions.'
                              : '15 articulated joints — separated elbows, knees, and hands.'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                  <h3 className="text-[14px] font-bold text-white">Face Expression</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onChange({ ...config, showFace: true })}
                      className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        config.showFace
                          ? 'bg-[#232527] border-white/50 text-white'
                          : 'bg-[#111214] border-white/[0.08] text-[#bdbebf]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold text-white">
                          Face Shown
                        </span>
                        {config.showFace && (
                          <Check className="w-4 h-4 text-[#00b06f]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#8a8d93] mt-0.5">
                        Classic Robloxx smile expression
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onChange({ ...config, showFace: false })}
                      className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        !config.showFace
                          ? 'bg-[#232527] border-white/50 text-white'
                          : 'bg-[#111214] border-white/[0.08] text-[#bdbebf]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold text-white">
                          Blank Head
                        </span>
                        {!config.showFace && (
                          <Check className="w-4 h-4 text-[#00b06f]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#8a8d93] mt-0.5">
                        Clean minimalist studio dummy head
                      </p>
                    </button>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'Body' && (
              <>
                <div className="space-y-3">
                  <h2 className="text-[15px] font-bold text-white">
                    Skin Tone
                  </h2>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5 pt-1">
                    {SKIN_SWATCHES.map((swatch) => {
                      const active =
                        config.skinColor.toLowerCase() ===
                        swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={swatch.name}
                          aria-label={`Skin tone ${swatch.name}`}
                          onClick={() =>
                            onChange({ ...config, skinColor: swatch.hex })
                          }
                          className={`aspect-square rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                            active
                              ? 'border-white scale-105'
                              : 'border-white/10 hover:border-white/40'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {active && (
                            <Check
                              className={`w-4 h-4 ${
                                swatch.hex === '#27272a' ||
                                swatch.hex === '#0d69ac' ||
                                swatch.hex === '#c4281c'
                                  ? 'text-white'
                                  : 'text-[#111214]'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-white/[0.08]">
                  <h3 className="text-[14px] font-bold text-white">
                    Body Proportions
                  </h3>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#bdbebf]">Height</span>
                      <span className="font-mono-tabular text-white">
                        {Math.round(config.heightScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.9"
                      max="1.1"
                      step="0.01"
                      value={config.heightScale}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          heightScale: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-[#00b06f] cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#bdbebf]">Width</span>
                      <span className="font-mono-tabular text-white">
                        {Math.round(config.widthScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.85"
                      max="1.15"
                      step="0.01"
                      value={config.widthScale}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          widthScale: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-[#00b06f] cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#bdbebf]">Head Scale</span>
                      <span className="font-mono-tabular text-white">
                        {Math.round(config.headScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.9"
                      max="1.15"
                      step="0.01"
                      value={config.headScale}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          headScale: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-[#00b06f] cursor-pointer"
                    />
                  </div>
                </div>
              </>
            )}

            {activeTab === 'Accessories' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[15px] font-bold text-white">
                    Hats &amp; 3D Accessories
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-mono-tabular text-[#bdbebf]">
                    <GoldenRobuxIcon className="w-4 h-4" />
                    <span>{robuxBalance.toLocaleString()} R$</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ACCESSORIES.map((acc) => {
                    const active = config.accessory === acc.id;
                    const key = `acc:${acc.id}`;
                    const isUnlocked =
                      acc.price === 0 || unlockedItems.includes(key);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() =>
                          handleUnlockAndApply(key, acc.label, acc.price, () =>
                            onChange({ ...config, accessory: acc.id })
                          )
                        }
                        className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#232527] border-white/50'
                            : 'bg-[#111214] border-white/[0.08] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-white">
                            {acc.label}
                          </span>
                          {active ? (
                            <Check className="w-4 h-4 text-[#00b06f]" />
                          ) : !isUnlocked ? (
                            <span className="inline-flex items-center gap-1 text-[12px] font-bold font-mono-tabular text-amber-300">
                              <Lock className="w-3 h-3" />
                              <span>{acc.price} R$</span>
                            </span>
                          ) : acc.price > 0 ? (
                            <span className="text-[11px] font-medium text-[#00b06f]">
                              Owned
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[12px] text-[#8a8d93] mt-1">
                          {acc.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'Clothing' && (
              <>
                <div className="space-y-3">
                  <h2 className="text-[15px] font-bold text-white">
                    Torso / Shirt Color
                  </h2>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                    {CLOTHING_SWATCHES.map((swatch) => {
                      const active =
                        config.shirtColor.toLowerCase() ===
                        swatch.hex.toLowerCase();
                      return (
                        <button
                          key={`shirt-${swatch.hex}`}
                          type="button"
                          title={swatch.name}
                          aria-label={`Shirt color ${swatch.name}`}
                          onClick={() =>
                            onChange({ ...config, shirtColor: swatch.hex })
                          }
                          className={`aspect-square rounded-lg border-2 transition-transform cursor-pointer flex items-center justify-center ${
                            active
                              ? 'border-white scale-105'
                              : 'border-white/10 hover:border-white/40'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {active && (
                            <Check
                              className={`w-4 h-4 ${
                                swatch.hex === '#e4e4e7'
                                  ? 'text-[#111214]'
                                  : 'text-white'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-white/[0.08]">
                  <h2 className="text-[15px] font-bold text-white">
                    Legs / Pants Color
                  </h2>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                    {CLOTHING_SWATCHES.map((swatch) => {
                      const active =
                        config.pantsColor.toLowerCase() ===
                        swatch.hex.toLowerCase();
                      return (
                        <button
                          key={`pants-${swatch.hex}`}
                          type="button"
                          title={swatch.name}
                          aria-label={`Pants color ${swatch.name}`}
                          onClick={() =>
                            onChange({
                              ...config,
                              pantsColor: swatch.hex,
                            })
                          }
                          className={`aspect-square rounded-lg border-2 transition-transform cursor-pointer flex items-center justify-center ${
                            active
                              ? 'border-white scale-105'
                              : 'border-white/10 hover:border-white/40'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {active && (
                            <Check
                              className={`w-4 h-4 ${
                                swatch.hex === '#e4e4e7'
                                  ? 'text-[#111214]'
                                  : 'text-white'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'Animations' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[15px] font-bold text-white">
                    Preview Animation
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-mono-tabular text-[#bdbebf]">
                    <GoldenRobuxIcon className="w-4 h-4" />
                    <span>{robuxBalance.toLocaleString()} R$</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ANIMATIONS.map((anim) => {
                    const active = config.animation === anim.id;
                    const key = `anim:${anim.id}`;
                    const isUnlocked =
                      anim.price === 0 || unlockedItems.includes(key);
                    return (
                      <button
                        key={anim.id}
                        type="button"
                        onClick={() =>
                          handleUnlockAndApply(
                            key,
                            `${anim.label} Animation`,
                            anim.price,
                            () => onChange({ ...config, animation: anim.id })
                          )
                        }
                        className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#232527] border-white/50'
                            : 'bg-[#111214] border-white/[0.08] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-white">
                            {anim.label}
                          </span>
                          {active ? (
                            <Check className="w-4 h-4 text-[#00b06f]" />
                          ) : !isUnlocked ? (
                            <span className="inline-flex items-center gap-1 text-[12px] font-bold font-mono-tabular text-amber-300">
                              <Lock className="w-3 h-3" />
                              <span>{anim.price} R$</span>
                            </span>
                          ) : anim.price > 0 ? (
                            <span className="text-[11px] font-medium text-[#00b06f]">
                              Owned
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[12px] text-[#8a8d93] mt-1">
                          {anim.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
