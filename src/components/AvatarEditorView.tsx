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
  'Clothing',
  'Accessories',
  'Body',
  'Animations',
];

const SKIN_SWATCHES = [
  { name: 'Medium Stone Grey', hex: '#a1a5a9' },
  { name: 'Light Stone Grey', hex: '#d4d4d8' },
  { name: 'Bright Yellow', hex: '#f5cd30' },
  { name: 'Light Orange', hex: '#eab892' },
  { name: 'Nougat', hex: '#cc8e69' },
  { name: 'Brown', hex: '#8b5e3c' },
  { name: 'Dark Brown', hex: '#543825' },
  { name: 'Cool Slate', hex: '#71717a' },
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
  { id: 'none', label: 'None', desc: 'Clean blank dummy silhouette', price: 0 },
  { id: 'cap', label: 'Studio Cap', desc: 'Classic brimmed builder cap', price: 0 },
  { id: 'shades', label: 'Dark Shades', desc: 'Reflective tinted visor frames', price: 25 },
  { id: 'headphones', label: 'Dev Headphones', desc: 'Over-ear studio monitor headset', price: 50 },
  { id: 'backpack', label: 'Creator Pack', desc: 'Rear studio utility backpack', price: 100 },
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

  const handleSelectAccessory = (acc: (typeof ACCESSORIES)[number]) => {
    setShopNotice(null);
    const key = `acc:${acc.id}`;
    const isUnlocked = acc.price === 0 || unlockedItems.includes(key);
    if (isUnlocked) {
      onChange({ ...config, accessory: acc.id });
      return;
    }
    if (robuxBalance < acc.price) {
      setShopNotice(
        `Need ${acc.price} R$ to unlock ${acc.label} (you have ${robuxBalance} R$).`
      );
      return;
    }
    if (onUnlockItem(key, acc.label, acc.price)) {
      onChange({ ...config, accessory: acc.id });
    }
  };

  const handleSelectAnimation = (anim: (typeof ANIMATIONS)[number]) => {
    setShopNotice(null);
    const key = `anim:${anim.id}`;
    const isUnlocked = anim.price === 0 || unlockedItems.includes(key);
    if (isUnlocked) {
      onChange({ ...config, animation: anim.id });
      return;
    }
    if (robuxBalance < anim.price) {
      setShopNotice(
        `Need ${anim.price} R$ to unlock ${anim.label} animation (you have ${robuxBalance} R$).`
      );
      return;
    }
    if (onUnlockItem(key, `${anim.label} Animation`, anim.price)) {
      onChange({ ...config, animation: anim.id });
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white">
            Avatar Editor
          </h1>
          <p className="text-[13px] text-[#8a8d93] mt-0.5">
            Customize your blank R6/R15 dummy rig in the 3D studio stage.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="h-9 px-3.5 rounded-lg bg-[#191b1d] hover:bg-[#232527] border border-white/[0.1] text-[13px] font-medium text-[#bdbebf] hover:text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Dummy</span>
        </button>
      </div>

      {/* Split Layout: Left 3D Stage, Right Customization Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: 3D Viewport Stage */}
        <div className="lg:col-span-5 xl:col-span-5 h-[440px] lg:h-[580px]">
          <AvatarStage3D
            config={config}
            onToggleRig={(rig) => onChange({ ...config, rig })}
          />
        </div>

        {/* Right: Category Tabs & Controls */}
        <div className="lg:col-span-7 xl:col-span-7 bg-[#191b1d] border border-white/[0.08] rounded-xl flex flex-col overflow-hidden">
          {/* Tabs Bar */}
          <div
            className="flex items-center gap-1 px-4 pt-3 border-b border-white/[0.08] overflow-x-auto"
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
                  onClick={() => setActiveTab(tab)}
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

          {/* Tab Panel Content */}
          <div className="p-5 sm:p-6 flex-1 overflow-y-auto space-y-6">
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
                          className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#232527] border-white/50 text-white'
                              : 'bg-[#111214] border-white/[0.08] text-[#bdbebf] hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[15px] font-bold text-white">
                              {rigType} Classic Dummy
                            </span>
                            {selected && (
                              <Check className="w-4 h-4 text-[#00b06f]" />
                            )}
                          </div>
                          <p className="text-[12px] text-[#8a8d93] mt-1">
                            {rigType === 'R6'
                              ? '6 solid blocky parts — classic retro Robloxx proportions.'
                              : '15 articulated joints — separated elbows, knees, waist, and hands.'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-[14px] font-bold text-white">
                        Classic Face Decal
                      </h3>
                      <p className="text-[12px] text-[#8a8d93]">
                        Toggle between classic smiley face and blank studio mannequin head.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({ ...config, showFace: !config.showFace })
                      }
                      aria-pressed={config.showFace}
                      className={`h-8 px-4 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                        config.showFace
                          ? 'bg-white text-[#111214]'
                          : 'bg-[#111214] text-[#bdbebf] border border-white/[0.12]'
                      }`}
                    >
                      {config.showFace ? 'Enabled' : 'Blank Head'}
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                  <h3 className="text-[14px] font-bold text-white">
                    Quick Presets
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...config,
                          skinColor: '#d4d4d8',
                          shirtColor: '#27272a',
                          pantsColor: '#18181b',
                          showFace: true,
                        })
                      }
                      className="h-8 px-3.5 rounded-lg bg-[#111214] border border-white/[0.1] hover:border-white/30 text-[12px] font-medium text-white cursor-pointer"
                    >
                      Studio Grey Dummy
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...config,
                          skinColor: '#f5cd30',
                          shirtColor: '#0d69ac',
                          pantsColor: '#a89f91',
                          showFace: true,
                        })
                      }
                      className="h-8 px-3.5 rounded-lg bg-[#111214] border border-white/[0.1] hover:border-white/30 text-[12px] font-medium text-white cursor-pointer"
                    >
                      Classic 2006 Preset
                    </button>
                  </div>
                </div>
              </>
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
                            onChange({ ...config, pantsColor: swatch.hex })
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

            {activeTab === 'Accessories' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[15px] font-bold text-white">
                    3D Equipped Accessory
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-mono-tabular text-[#bdbebf]">
                    <GoldenRobuxIcon className="w-4 h-4" />
                    <span>{robuxBalance.toLocaleString()} R$</span>
                  </span>
                </div>

                {shopNotice && (
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-[12px] text-amber-200">
                    <span>{shopNotice}</span>
                    <button
                      type="button"
                      onClick={onOpenRobuxStore}
                      className="h-7 px-3 rounded bg-[#00b06f] hover:bg-[#029d63] text-white font-bold cursor-pointer"
                    >
                      Buy Robux
                    </button>
                  </div>
                )}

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
                        onClick={() => handleSelectAccessory(acc)}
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

            {activeTab === 'Body' && (
              <>
                <div className="space-y-3">
                  <h2 className="text-[15px] font-bold text-white">
                    Skin Tone Swatches
                  </h2>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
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
                            <Check className="w-4 h-4 text-[#111214]" />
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

                {shopNotice && (
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-[12px] text-amber-200">
                    <span>{shopNotice}</span>
                    <button
                      type="button"
                      onClick={onOpenRobuxStore}
                      className="h-7 px-3 rounded bg-[#00b06f] hover:bg-[#029d63] text-white font-bold cursor-pointer"
                    >
                      Buy Robux
                    </button>
                  </div>
                )}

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
                        onClick={() => handleSelectAnimation(anim)}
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
