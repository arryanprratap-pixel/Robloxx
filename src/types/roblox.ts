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
  | 'Obby'
  | 'Tycoon'
  | 'Simulator'
  | 'Roleplay'
  | 'Action'
  | 'Adventure'
  | 'Building'
  | 'Simulation'
  | 'Social'
  | 'Strategy';

export type StudioPartType =
  | 'Block'
  | 'Sphere'
  | 'Wedge'
  | 'Ramp'
  | 'Cylinder'
  | 'SpawnLocation'
  | 'KillBrick'
  | 'Checkpoint'
  | 'Coin';

export type StudioMaterialType =
  | 'Plastic'
  | 'Neon'
  | 'Grass'
  | 'Wood'
  | 'Metal';

export interface StudioPart {
  id: string;
  name: string;
  type: StudioPartType;
  position: [number, number, number];
  scale: [number, number, number];
  rotation: [number, number, number];
  color: string;
  material: StudioMaterialType;
  anchored: boolean;
  canCollide: boolean;
}

export interface Experience {
  id: string;
  ownerId?: string;
  title: string;
  description: string;
  creator: string;
  genre: ExperienceGenre;
  category: DiscoverCategory;
  maxPlayers: number;
  thumbnailUrl: string;
  accentColor: string;
  externalUrl: string;
  sceneData?: string;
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
export type AvatarAccessoryId =
  | 'none'
  | 'cap'
  | 'shades'
  | 'headphones'
  | 'backpack'
  | 'crown'
  | 'tophat';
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

export type AvatarCatalogCategory =
  | 'All'
  | 'Accessories'
  | 'Clothing'
  | 'Body'
  | 'Animations';

export interface AvatarCatalogItem {
  key: string;
  name: string;
  description: string;
  category: Exclude<AvatarCatalogCategory, 'All'>;
  kind: 'accessory' | 'shirt' | 'pants' | 'skin' | 'animation';
  value: string;
  price: number;
  swatchColor?: string;
}

export interface FriendItem {
  id: string;
  uid?: string;
  pairId?: string;
  username: string;
  displayName: string;
  avatarColor: string;
  shirtColor?: string;
  isOnline?: boolean;
  lastSeenMs?: number;
}

export interface PublicUserProfile {
  uid: string;
  username: string;
  displayName: string;
  avatarColor: string;
  shirtColor: string;
  isOnline: boolean;
  lastSeenMs: number;
}

export interface FriendRequestItem {
  id: string;
  fromUid: string;
  fromUsername: string;
  fromDisplayName: string;
  fromAvatarColor: string;
  toUid: string;
  toUsername: string;
  toDisplayName: string;
  toAvatarColor: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAtMs: number;
}

export interface DirectMessageItem {
  id: string;
  pairId: string;
  senderId: string;
  senderUsername: string;
  senderDisplayName: string;
  text: string;
  createdAtMs: number;
  timeLabel: string;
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
