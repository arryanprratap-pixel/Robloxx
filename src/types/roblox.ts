export type NavRoute =
  | 'home'
  | 'discover'
  | 'avatar-shop'
  | 'create'
  | 'robux'
  | 'profile'
  | 'messages'
  | 'friends'
  | 'avatar'
  | 'inventory'
  | 'trade'
  | 'groups'
  | 'blog';

export type DiscoverCategory =
  | 'All'
  | 'Top Trending'
  | 'Up-and-Coming'
  | 'Most Engaging';

export type ExperienceGenre =
  | 'All'
  | 'Adventure'
  | 'Building'
  | 'Obby'
  | 'Roleplay'
  | 'Simulation'
  | 'Social'
  | 'Strategy';

export interface Experience {
  id: string;
  title: string;
  description: string;
  creator: string;
  genre: ExperienceGenre;
  category: DiscoverCategory;
  thumbnailUrl: string;
  accentColor: string;
  externalUrl: string;
  isPublic: boolean;
  likes: number;
  dislikes: number;
  favorites: number;
  visits: number;
  activePlayers: number;
  isFavorited: boolean;
  userVote: 'up' | 'down' | null;
  createdAt: string;
  updatedAt: string;
}

export type AvatarRigType = 'R6' | 'R15';
export type AvatarAccessoryId = 'none' | 'cap' | 'shades' | 'headphones' | 'backpack';
export type AvatarAnimId = 'idle' | 'wave' | 'run' | 'jump';
export type AvatarEditorTab =
  | 'Characters'
  | 'Clothing'
  | 'Accessories'
  | 'Body'
  | 'Animations';

export interface AvatarConfig {
  rig: AvatarRigType;
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  showFace: boolean;
  accessory: AvatarAccessoryId;
  animation: AvatarAnimId;
  heightScale: number;
  widthScale: number;
  headScale: number;
}

export interface FriendItem {
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
}

export interface RobloxSettings {
  username: string;
  displayName: string;
  robuxBalance: number;
  isPremium: boolean;
  unlockedAvatarItems: string[];
  redeemedPromoCodes: string[];
  recoveryType?: 'phone' | 'google';
  recoveryPhone?: string;
  recoveryGoogleEmail?: string;
}

export interface RobuxPackage {
  id: string;
  robux: number;
  price: string;
  subtitle: string;
  badge?: string;
}

export type PaymentMethodType = 'card' | 'gpay' | 'upi' | 'giftcard';

export interface RobuxTransaction {
  id: string;
  txCode: string;
  date: string;
  packageTitle: string;
  robuxAmount: number;
  price: string;
  paymentMethod: string;
  type: 'purchase' | 'promo' | 'premium' | 'spend';
}
