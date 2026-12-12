import { AvatarCatalogItem, AvatarConfig } from '../types/roblox';

export const AVATAR_CATALOG: AvatarCatalogItem[] = [
  // Accessories
  {
    key: 'acc:cap',
    name: 'Studio Cap',
    description: 'Classic brimmed Robloxx builder cap.',
    category: 'Accessories',
    kind: 'accessory',
    value: 'cap',
    price: 0,
    swatchColor: '#00b06f',
  },
  {
    key: 'acc:shades',
    name: 'Dark Shades',
    description: 'Reflective tinted studio visor frames.',
    category: 'Accessories',
    kind: 'accessory',
    value: 'shades',
    price: 25,
    swatchColor: '#18181b',
  },
  {
    key: 'acc:headphones',
    name: 'Dev Headphones',
    description: 'Over-ear studio monitor headset with emerald trim.',
    category: 'Accessories',
    kind: 'accessory',
    value: 'headphones',
    price: 50,
    swatchColor: '#00b06f',
  },
  {
    key: 'acc:backpack',
    name: 'Creator Pack',
    description: 'Rear utility studio backpack for builders.',
    category: 'Accessories',
    kind: 'accessory',
    value: 'backpack',
    price: 100,
    swatchColor: '#26292e',
  },
  {
    key: 'acc:tophat',
    name: 'Classic Top Hat',
    description: 'Sleek charcoal top hat with silver band.',
    category: 'Accessories',
    kind: 'accessory',
    value: 'tophat',
    price: 150,
    swatchColor: '#27272a',
  },
  {
    key: 'acc:crown',
    name: 'Golden Studio Crown',
    description: 'Metallic gold blocky crown for top creators.',
    category: 'Accessories',
    kind: 'accessory',
    value: 'crown',
    price: 250,
    swatchColor: '#f5b800',
  },

  // Shirts
  {
    key: 'shirt:#27272a',
    name: 'Charcoal Studio Tee',
    description: 'Standard dark studio torso finish.',
    category: 'Clothing',
    kind: 'shirt',
    value: '#27272a',
    price: 0,
    swatchColor: '#27272a',
  },
  {
    key: 'shirt:#0d69ac',
    name: 'Classic Azure Hoodie',
    description: 'Bright 2006 azure blue studio shirt.',
    category: 'Clothing',
    kind: 'shirt',
    value: '#0d69ac',
    price: 0,
    swatchColor: '#0d69ac',
  },
  {
    key: 'shirt:#00b06f',
    name: 'Robloxx Emerald Jacket',
    description: 'Signature emerald green creator top.',
    category: 'Clothing',
    kind: 'shirt',
    value: '#00b06f',
    price: 40,
    swatchColor: '#00b06f',
  },
  {
    key: 'shirt:#c4281c',
    name: 'Crimson Blox Blazer',
    description: 'Bold crimson arena team jersey.',
    category: 'Clothing',
    kind: 'shirt',
    value: '#c4281c',
    price: 60,
    swatchColor: '#c4281c',
  },
  {
    key: 'shirt:#3f51b5',
    name: 'Cobalt Dev Pullover',
    description: 'Indigo slate builder pullover.',
    category: 'Clothing',
    kind: 'shirt',
    value: '#3f51b5',
    price: 45,
    swatchColor: '#3f51b5',
  },
  {
    key: 'shirt:#e4e4e7',
    name: 'Crisp Studio White',
    description: 'Minimalist bright white studio tee.',
    category: 'Clothing',
    kind: 'shirt',
    value: '#e4e4e7',
    price: 30,
    swatchColor: '#e4e4e7',
  },

  // Pants
  {
    key: 'pants:#18181b',
    name: 'Obsidian Slacks',
    description: 'Clean dark obsidian studio pants.',
    category: 'Clothing',
    kind: 'pants',
    value: '#18181b',
    price: 0,
    swatchColor: '#18181b',
  },
  {
    key: 'pants:#a89f91',
    name: 'Classic Sand Cargo',
    description: 'Retro sandbox khaki pants.',
    category: 'Clothing',
    kind: 'pants',
    value: '#a89f91',
    price: 0,
    swatchColor: '#a89f91',
  },
  {
    key: 'pants:#0d69ac',
    name: 'Azure Denim',
    description: 'Bright blue blocky denim jeans.',
    category: 'Clothing',
    kind: 'pants',
    value: '#0d69ac',
    price: 35,
    swatchColor: '#0d69ac',
  },

  // Body / Skin Tones
  {
    key: 'skin:#d4d4d8',
    name: 'Light Stone Grey',
    description: 'Classic studio dummy stone tone.',
    category: 'Body',
    kind: 'skin',
    value: '#d4d4d8',
    price: 0,
    swatchColor: '#d4d4d8',
  },
  {
    key: 'skin:#f5cd30',
    name: 'Bright Yellow (2006)',
    description: 'Iconic classic yellow minifig tone.',
    category: 'Body',
    kind: 'skin',
    value: '#f5cd30',
    price: 0,
    swatchColor: '#f5cd30',
  },
  {
    key: 'skin:#eab892',
    name: 'Warm Peach',
    description: 'Soft warm studio skin tone.',
    category: 'Body',
    kind: 'skin',
    value: '#eab892',
    price: 0,
    swatchColor: '#eab892',
  },
  {
    key: 'skin:#cc8e69',
    name: 'Nougat',
    description: 'Warm tan nougat skin tone.',
    category: 'Body',
    kind: 'skin',
    value: '#cc8e69',
    price: 0,
    swatchColor: '#cc8e69',
  },

  // Animations
  {
    key: 'anim:idle',
    name: 'Idle Stance',
    description: 'Subtle standing breathing motion.',
    category: 'Animations',
    kind: 'animation',
    value: 'idle',
    price: 0,
    swatchColor: '#52555a',
  },
  {
    key: 'anim:run',
    name: 'Sprint Cycle',
    description: 'Rhythmic R6/R15 studio sprint animation.',
    category: 'Animations',
    kind: 'animation',
    value: 'run',
    price: 0,
    swatchColor: '#00b06f',
  },
  {
    key: 'anim:wave',
    name: 'Friendly Wave',
    description: 'Raised-arm greeting emote animation.',
    category: 'Animations',
    kind: 'animation',
    value: 'wave',
    price: 35,
    swatchColor: '#3b82f6',
  },
  {
    key: 'anim:jump',
    name: 'Studio Hop',
    description: 'Energetic vertical studio jump cycle.',
    category: 'Animations',
    kind: 'animation',
    value: 'jump',
    price: 75,
    swatchColor: '#f59e0b',
  },
];

export function isCatalogItemOwned(
  item: AvatarCatalogItem,
  unlockedItems: string[]
): boolean {
  return item.price === 0 || unlockedItems.includes(item.key);
}

export function isCatalogItemEquipped(
  item: AvatarCatalogItem,
  config: AvatarConfig
): boolean {
  switch (item.kind) {
    case 'accessory':
      return config.accessory === item.value;
    case 'shirt':
      return config.shirtColor.toLowerCase() === item.value.toLowerCase();
    case 'pants':
      return config.pantsColor.toLowerCase() === item.value.toLowerCase();
    case 'skin':
      return config.skinColor.toLowerCase() === item.value.toLowerCase();
    case 'animation':
      return config.animation === item.value;
    default:
      return false;
  }
}

export function applyCatalogItemToConfig(
  item: AvatarCatalogItem,
  config: AvatarConfig
): AvatarConfig {
  switch (item.kind) {
    case 'accessory':
      return {
        ...config,
        accessory:
          config.accessory === item.value
            ? 'none'
            : (item.value as AvatarConfig['accessory']),
      };
    case 'shirt':
      return { ...config, shirtColor: item.value };
    case 'pants':
      return { ...config, pantsColor: item.value };
    case 'skin':
      return { ...config, skinColor: item.value };
    case 'animation':
      return {
        ...config,
        animation: item.value as AvatarConfig['animation'],
      };
    default:
      return config;
  }
}
