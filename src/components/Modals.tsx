import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Globe,
  ImagePlus,
  Loader2,
  Lock,
  Search,
  Sparkles,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import {
  DiscoverCategory,
  Experience,
  ExperienceGenre,
  PublicUserProfile,
  RobloxSettings,
} from '../types/roblox';
import {
  isPresenceOnline,
  searchRegisteredUser,
} from '../auth/firebaseAuth';
import {
  buildGeneratedThumbnailToken,
  compressImageFileToDataUrl,
  resolveThumbnailSrc,
} from '../utils/thumbnailGenerator';
import { AvatarThumb } from './RobloxIcons';

export interface PublishSettingsModalData {
  title: string;
  description: string;
  genre: ExperienceGenre;
  category: DiscoverCategory;
  maxPlayers: number;
  thumbnailUrl: string;
  accentColor: string;
  externalUrl: string;
  isPublic: boolean;
}

interface PublishSettingsModalProps {
  open: boolean;
  defaultCreator: string;
  isEditing?: boolean;
  partCount?: number;
  initialData?: Partial<PublishSettingsModalData> | null;
  capturedThumbnailUrl?: string;
  onCaptureViewportThumbnail?: () => string | null;
  onClose: () => void;
  onPublish: (data: PublishSettingsModalData) => void;
}

const GENRES: ExperienceGenre[] = [
  'Obby',
  'Tycoon',
  'Simulator',
  'Roleplay',
  'Action',
];

const CATEGORIES: DiscoverCategory[] = [
  'Top Trending',
  'Up-and-Coming',
  'Most Engaging',
];

const ACCENT_COLORS = [
  '#00b06f',
  '#3b82f6',
  '#8b5cf6',
  '#f59e0b',
  '#ef4444',
  '#14b8a6',
];

export const PublishSettingsModal: React.FC<PublishSettingsModalProps> = ({
  open,
  defaultCreator,
  isEditing = false,
  partCount = 0,
  initialData,
  capturedThumbnailUrl,
  onCaptureViewportThumbnail,
  onClose,
  onPublish,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState<ExperienceGenre>('Obby');
  const [category, setCategory] = useState<DiscoverCategory>('Up-and-Coming');
  const [maxPlayers, setMaxPlayers] = useState<number>(20);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [accentColor, setAccentColor] = useState('#00b06f');
  const [isPublic, setIsPublic] = useState(true);
  const [thumbBusy, setThumbBusy] = useState(false);
  const [thumbError, setThumbError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setThumbError('');
    setTitle(initialData?.title ?? '');
    setDescription(initialData?.description ?? '');
    setGenre(initialData?.genre ?? 'Obby');
    setCategory(initialData?.category ?? 'Up-and-Coming');
    setMaxPlayers(initialData?.maxPlayers ?? 20);
    setThumbnailUrl(capturedThumbnailUrl || initialData?.thumbnailUrl || '');
    setExternalUrl(initialData?.externalUrl ?? '');
    setAccentColor(initialData?.accentColor ?? '#00b06f');
    setIsPublic(initialData?.isPublic ?? true);
  }, [open, initialData, capturedThumbnailUrl]);

  if (!open) return null;

  const previewTitle = title.trim() || `${defaultCreator}'s ${genre}`;
  const previewSrc = resolveThumbnailSrc(
    thumbnailUrl,
    previewTitle,
    genre,
    accentColor
  );

  const handleCapture3DThumb = () => {
    if (!onCaptureViewportThumbnail) return;
    setThumbError('');
    const dataUrl = onCaptureViewportThumbnail();
    if (dataUrl) {
      setThumbnailUrl(dataUrl);
    } else {
      setThumbError('Could not capture 3D viewport.');
    }
  };

  const handleAutoGenerateThumb = () => {
    setThumbError('');
    const token = buildGeneratedThumbnailToken(
      previewTitle,
      genre,
      accentColor
    );
    setThumbnailUrl(token);
  };

  const handleUploadThumb = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setThumbError('Please select a valid PNG, JPG, or WebP image file.');
      return;
    }
    setThumbError('');
    setThumbBusy(true);
    try {
      const compactUrl = await compressImageFileToDataUrl(file);
      setThumbnailUrl(compactUrl);
    } catch (err) {
      setThumbError(
        err instanceof Error ? err.message : 'Failed to process image.'
      );
    } finally {
      setThumbBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const clampedPlayers = Math.max(
      1,
      Math.min(100, Number.isFinite(maxPlayers) ? Math.round(maxPlayers) : 20)
    );
    const finalThumb =
      thumbnailUrl.trim() ||
      onCaptureViewportThumbnail?.() ||
      buildGeneratedThumbnailToken(title.trim(), genre, accentColor);

    onPublish({
      title: title.trim().slice(0, 120),
      description: description.trim().slice(0, 1000),
      genre,
      category,
      maxPlayers: clampedPlayers,
      thumbnailUrl: finalThumb,
      accentColor,
      externalUrl: externalUrl.trim().slice(0, 500),
      isPublic,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-exp-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[580px] max-h-[92dvh] bg-[#191b1d] border-t sm:border border-white/[0.12] rounded-t-2xl sm:rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <div>
            <h2 id="publish-exp-title" className="text-[16px] font-bold text-white">
              {isEditing ? 'Update Published Experience' : 'Publish Settings'}
            </h2>
            <p className="text-[12px] text-[#8a8d93] mt-0.5">
              {partCount} 3D {partCount === 1 ? 'part' : 'parts'} built in Robloxx Studio
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close publish settings modal"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#bdbebf] hover:text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 pb-safe space-y-4 overflow-y-auto">
          {/* Live 16:9 Thumbnail Preview + Capture 3D / Upload / Auto-Generate */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#bdbebf]">
                16:9 Cover Thumbnail
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {onCaptureViewportThumbnail && (
                  <button
                    type="button"
                    onClick={handleCapture3DThumb}
                    className="h-8 px-2.5 rounded-lg bg-[#00b06f]/15 hover:bg-[#00b06f]/25 border border-[#00b06f]/40 text-[12px] font-semibold text-[#00b06f] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Capture 3D</span>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadThumb}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={thumbBusy}
                  className="h-8 px-2.5 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.1] text-[12px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {thumbBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Upload</span>
                </button>
                <button
                  type="button"
                  onClick={handleAutoGenerateThumb}
                  className="h-8 px-2.5 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.1] text-[12px] font-semibold text-[#bdbebf] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Auto</span>
                </button>
              </div>
            </div>

            <div className="w-full aspect-video rounded-lg bg-[#111214] border border-white/[0.1] overflow-hidden relative">
              {previewSrc ? (
                <img
                  src={previewSrc}
                  alt="16:9 thumbnail preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full flex flex-col items-center justify-center gap-1.5 px-4 text-center"
                  style={{
                    background: `linear-gradient(135deg, ${accentColor}38 0%, #191b1d 70%, #111214 100%)`,
                  }}
                >
                  <ImagePlus className="w-6 h-6 text-[#8a8d93]" />
                  <p className="text-[13px] font-bold text-white truncate max-w-full">
                    {previewTitle}
                  </p>
                  <p className="text-[11px] text-[#8a8d93]">
                    Click Capture 3D to snapshot your Studio scene or upload an image
                  </p>
                </div>
              )}
              {thumbnailUrl && (
                <button
                  type="button"
                  onClick={() => setThumbnailUrl('')}
                  className="absolute top-2 right-2 h-7 px-2.5 rounded-md bg-black/75 hover:bg-black text-[11px] font-semibold text-white cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {thumbError && (
              <p className="text-[12px] text-red-400">{thumbError}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="exp-title"
              className="block text-[13px] font-semibold text-[#bdbebf]"
            >
              Game Title
            </label>
            <input
              id="exp-title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`e.g., ${defaultCreator}'s Mega Obby`}
              className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="exp-desc"
              className="block text-[13px] font-semibold text-[#bdbebf]"
            >
              Description
            </label>
            <textarea
              id="exp-desc"
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe gameplay, goals, and rules for players..."
              className="w-full p-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="exp-genre"
                className="block text-[13px] font-semibold text-[#bdbebf]"
              >
                Genre
              </label>
              <select
                id="exp-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value as ExperienceGenre)}
                className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white focus:outline-none focus:border-white/40"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="exp-max-players"
                className="block text-[13px] font-semibold text-[#bdbebf]"
              >
                Max Players
              </label>
              <input
                id="exp-max-players"
                type="number"
                min={1}
                max={100}
                value={maxPlayers}
                onChange={(e) =>
                  setMaxPlayers(
                    Math.max(1, Math.min(100, Number(e.target.value) || 1))
                  )
                }
                className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] font-mono-tabular text-white focus:outline-none focus:border-white/40"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="exp-category"
                className="block text-[13px] font-semibold text-[#bdbebf]"
              >
                Discover Shelf
              </label>
              <select
                id="exp-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as DiscoverCategory)
                }
                className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white focus:outline-none focus:border-white/40"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="exp-url"
              className="block text-[13px] font-semibold text-[#bdbebf]"
            >
              External Play Link (optional)
            </label>
            <input
              id="exp-url"
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://..."
              className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40"
            />
          </div>

          {/* Accent Color + Public/Private Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="space-y-1.5">
              <span className="block text-[12px] font-semibold text-[#bdbebf]">
                Theme Accent
              </span>
              <div className="flex items-center gap-2">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAccentColor(c)}
                    aria-label={`Select accent color ${c}`}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                      accentColor === c
                        ? 'border-white scale-110'
                        : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[12px] font-semibold text-[#bdbebf]">
                Visibility
              </span>
              <div className="inline-flex rounded-lg bg-[#111214] p-1 border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`px-3 h-7 rounded-md text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isPublic
                      ? 'bg-[#232527] text-white'
                      : 'text-[#8a8d93] hover:text-white'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-[#00b06f]" />
                  <span>Public</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`px-3 h-7 rounded-md text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    !isPublic
                      ? 'bg-[#232527] text-white'
                      : 'text-[#8a8d93] hover:text-white'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Private</span>
                </button>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] text-[13px] font-semibold text-white cursor-pointer"
            >
              Back to Studio
            </button>
            <button
              type="submit"
              className="h-9 px-5 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[13px] font-bold text-white cursor-pointer"
            >
              {isEditing ? 'Save & Publish' : 'Publish Experience'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AddFriendModalProps {
  open: boolean;
  currentUid: string | null;
  existingFriendUids: string[];
  outgoingPendingUids: string[];
  onClose: () => void;
  onSendFriendRequest: (target: PublicUserProfile) => Promise<void>;
}

export const AddFriendModal: React.FC<AddFriendModalProps> = ({
  open,
  currentUid,
  existingFriendUids,
  outgoingPendingUids,
  onClose,
  onSendFriendRequest,
}) => {
  const [queryText, setQueryText] = useState('');
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchResult, setSearchResult] = useState<PublicUserProfile | null>(
    null
  );
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sentDone, setSentDone] = useState(false);

  useEffect(() => {
    if (open) {
      setQueryText('');
      setSearchResult(null);
      setHasSearched(false);
      setErrorMsg('');
      setSentDone(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setErrorMsg('');
    setSentDone(false);
    setSearching(true);
    setHasSearched(false);
    try {
      const profile = await searchRegisteredUser(trimmed);
      setSearchResult(profile);
      setHasSearched(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to search players.'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSend = async () => {
    if (!searchResult) return;
    setErrorMsg('');
    setSending(true);
    try {
      await onSendFriendRequest(searchResult);
      setSentDone(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to send friend request.'
      );
    } finally {
      setSending(false);
    }
  };

  const isSelf = Boolean(searchResult && currentUid === searchResult.uid);
  const isFriend = Boolean(
    searchResult && existingFriendUids.includes(searchResult.uid)
  );
  const isPending = Boolean(
    searchResult &&
      (outgoingPendingUids.includes(searchResult.uid) || sentDone)
  );
  const online = searchResult
    ? isPresenceOnline(searchResult.isOnline, searchResult.lastSeenMs)
    : false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-friend-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] max-h-[90vh] bg-[#191b1d] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <h2 id="add-friend-title" className="text-[16px] font-bold text-white">
            Find &amp; Add Friends
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add friend modal"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#bdbebf] hover:text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#8a8d93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="friend-username-search"
                type="text"
                required
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search exact username (e.g. @Player1)"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="h-10 px-4 rounded-lg bg-white text-[#111214] hover:bg-white/90 text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
            >
              {searching && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Search</span>
            </button>
          </form>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-500/12 border border-red-500/30 text-[12px] text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {hasSearched && !searchResult && !errorMsg && (
            <div className="p-5 rounded-lg bg-[#111214] border border-white/[0.08] text-center">
              <p className="text-[13px] font-semibold text-[#bdbebf]">
                No registered player found for &ldquo;{queryText.trim()}&rdquo;
              </p>
              <p className="text-[12px] text-[#8a8d93] mt-1">
                Search is case-insensitive — check the spelling of their username or display name.
              </p>
            </div>
          )}

          {searchResult && (
            <div className="p-4 rounded-xl bg-[#111214] border border-white/[0.1] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AvatarThumb
                  skinColor={searchResult.avatarColor}
                  shirtColor={searchResult.shirtColor}
                  size={44}
                  className="border border-white/15 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[14px] font-bold text-white truncate">
                      {searchResult.displayName}
                    </p>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                        online
                          ? 'bg-[#00b06f]/15 text-[#00b06f]'
                          : 'bg-white/[0.06] text-[#8a8d93]'
                      }`}
                    >
                      {online ? 'Online' : 'Offline'}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#8a8d93] truncate">
                    @{searchResult.username}
                  </p>
                </div>
              </div>

              {isSelf ? (
                <span className="text-[12px] font-semibold text-[#8a8d93] shrink-0">
                  That&apos;s You
                </span>
              ) : isFriend ? (
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#00b06f] shrink-0">
                  <Check className="w-3.5 h-3.5" />
                  <span>Friends</span>
                </span>
              ) : isPending ? (
                <span className="text-[12px] font-semibold text-amber-300 shrink-0">
                  Request Sent
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={sending}
                  className="h-9 px-3.5 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[12px] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                >
                  {sending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  <span>Add Friend</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface SettingsModalProps {
  open: boolean;
  settings: RobloxSettings;
  onClose: () => void;
  onSave: (next: RobloxSettings) => Promise<void> | void;
  onResetAll: () => void;
  onLinkGoogleRecovery?: () => Promise<string>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onClose,
  onSave,
  onResetAll,
  onLinkGoogleRecovery,
}) => {
  const [username, setUsername] = useState(settings.username);
  const [displayName, setDisplayName] = useState(settings.displayName);
  const [recoveryPhone, setRecoveryPhone] = useState(
    settings.recoveryPhone || ''
  );
  const [recoveryGoogleEmail, setRecoveryGoogleEmail] = useState(
    settings.recoveryGoogleEmail || ''
  );
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [linkError, setLinkError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (open) {
      setUsername(settings.username);
      setDisplayName(settings.displayName);
      setRecoveryPhone(settings.recoveryPhone || '');
      setRecoveryGoogleEmail(settings.recoveryGoogleEmail || '');
      setLinkError('');
      setSaveError('');
      setSaving(false);
    }
  }, [
    open,
    settings.username,
    settings.displayName,
    settings.recoveryPhone,
    settings.recoveryGoogleEmail,
  ]);

  if (!open) return null;

  const handleLinkGoogle = async () => {
    if (!onLinkGoogleRecovery) return;
    setLinkError('');
    setLinkingGoogle(true);
    try {
      const email = await onLinkGoogleRecovery();
      setRecoveryGoogleEmail(email);
    } catch (err) {
      setLinkError(
        err instanceof Error ? err.message : 'Could not link Google account.'
      );
    } finally {
      setLinkingGoogle(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = username.trim().replace(/^@/, '');
    const cleanDisplayName = displayName.trim();
    if (cleanDisplayName.length < 2) {
      setSaveError('Name must be at least 2 characters.');
      return;
    }
    if (cleanUsername.length < 3) {
      setSaveError('Username must be at least 3 characters.');
      return;
    }

    const cleanPhone = recoveryPhone.trim();
    const cleanGoogle = recoveryGoogleEmail.trim();
    setSaveError('');
    setSaving(true);
    try {
      await onSave({
        ...settings,
        username: cleanUsername,
        displayName: cleanDisplayName,
        recoveryPhone: cleanPhone || undefined,
        recoveryGoogleEmail: cleanGoogle || undefined,
        recoveryType: cleanGoogle
          ? 'google'
          : cleanPhone
          ? 'phone'
          : settings.recoveryType,
      });
      onClose();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Could not save account settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[90vh] bg-[#191b1d] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <h2
            id="settings-modal-title"
            className="text-[16px] font-bold text-white"
          >
            Account Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#bdbebf] hover:text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {saveError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg bg-red-500/12 border border-red-500/35 text-[13px] text-red-300 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{saveError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="settings-display"
              className="block text-[13px] font-semibold text-[#bdbebf]"
            >
              Name
            </label>
            <input
              id="settings-display"
              type="text"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (saveError) setSaveError('');
              }}
              disabled={saving}
              className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white focus:outline-none focus:border-white/40 disabled:opacity-60"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="settings-username"
              className="block text-[13px] font-semibold text-[#bdbebf]"
            >
              Username
            </label>
            <input
              id="settings-username"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (saveError) setSaveError('');
              }}
              disabled={saving}
              className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white focus:outline-none focus:border-white/40 disabled:opacity-60"
            />
          </div>

          {/* Account Recovery Settings */}
          <div className="pt-2 border-t border-white/[0.08] space-y-3">
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#8a8d93]">
              Account Recovery
            </p>

            <div className="space-y-1.5">
              <label
                htmlFor="settings-recovery-phone"
                className="block text-[13px] font-semibold text-[#bdbebf]"
              >
                Recovery Phone Number
              </label>
              <input
                id="settings-recovery-phone"
                type="tel"
                value={recoveryPhone}
                onChange={(e) => setRecoveryPhone(e.target.value)}
                placeholder="+1 555-019-2834"
                disabled={saving}
                className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40 disabled:opacity-60"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[13px] font-semibold text-[#bdbebf]">
                Recovery Google Account
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="email"
                  value={recoveryGoogleEmail}
                  onChange={(e) => setRecoveryGoogleEmail(e.target.value)}
                  placeholder="Not set"
                  disabled={saving}
                  className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40 disabled:opacity-60"
                />
                {onLinkGoogleRecovery && (
                  <button
                    type="button"
                    onClick={handleLinkGoogle}
                    disabled={linkingGoogle || saving}
                    className="h-10 px-3 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.12] text-[12px] font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    {linkingGoogle ? 'Linking...' : 'Set Google'}
                  </button>
                )}
              </div>
              {linkError && (
                <p className="text-[12px] text-red-400">{linkError}</p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                onResetAll();
                onClose();
              }}
              className="h-9 px-3 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-[12px] font-semibold cursor-pointer disabled:opacity-60"
            >
              Reset Blank Template
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="h-9 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] text-[13px] font-semibold text-white cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-white text-[#111214] hover:bg-white/90 text-[13px] font-bold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
