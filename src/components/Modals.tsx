import React, { useEffect, useState } from 'react';
import { AlertCircle, Globe, Loader2, Lock, X } from 'lucide-react';
import {
  DiscoverCategory,
  Experience,
  ExperienceGenre,
  RobloxSettings,
} from '../types/roblox';

interface CreateExperienceModalProps {
  open: boolean;
  defaultCreator: string;
  onClose: () => void;
  onCreate: (
    data: Pick<
      Experience,
      | 'title'
      | 'description'
      | 'genre'
      | 'category'
      | 'thumbnailUrl'
      | 'accentColor'
      | 'externalUrl'
      | 'isPublic'
    >
  ) => void;
}

const GENRES: ExperienceGenre[] = [
  'All',
  'Adventure',
  'Building',
  'Obby',
  'Roleplay',
  'Simulation',
  'Social',
  'Strategy',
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

export const CreateExperienceModal: React.FC<CreateExperienceModalProps> = ({
  open,
  defaultCreator,
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState<ExperienceGenre>('Building');
  const [category, setCategory] = useState<DiscoverCategory>('Up-and-Coming');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [accentColor, setAccentColor] = useState('#00b06f');
  const [isPublic, setIsPublic] = useState(true);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate({
      title: title.trim(),
      description: description.trim(),
      genre,
      category,
      thumbnailUrl: thumbnailUrl.trim(),
      accentColor,
      externalUrl: externalUrl.trim(),
      isPublic,
    });
    setTitle('');
    setDescription('');
    setThumbnailUrl('');
    setExternalUrl('');
    setIsPublic(true);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-exp-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] bg-[#191b1d] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2 id="create-exp-title" className="text-[16px] font-bold text-white">
            Create Experience
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create experience modal"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#bdbebf] hover:text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="exp-title"
              className="block text-[13px] font-semibold text-[#bdbebf]"
            >
              Title
            </label>
            <input
              id="exp-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`e.g., ${defaultCreator}'s Place`}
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
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your custom experience..."
              className="w-full p-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="exp-thumb"
                className="block text-[13px] font-semibold text-[#bdbebf]"
              >
                Thumbnail Image URL (optional)
              </label>
              <input
                id="exp-thumb"
                type="url"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40"
              />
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
          </div>

          {/* Accent Color + Public/Private Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="space-y-1.5">
              <span className="block text-[12px] font-semibold text-[#bdbebf]">
                Banner Accent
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
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-5 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[13px] font-bold text-white cursor-pointer"
            >
              Create Experience
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AddFriendModalProps {
  open: boolean;
  onClose: () => void;
  onAddFriend: (username: string, displayName: string) => void;
}

export const AddFriendModal: React.FC<AddFriendModalProps> = ({
  open,
  onClose,
  onAddFriend,
}) => {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    onAddFriend(
      username.trim().replace(/^@/, ''),
      displayName.trim() || username.trim().replace(/^@/, '')
    );
    setUsername('');
    setDisplayName('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-friend-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] bg-[#191b1d] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2 id="add-friend-title" className="text-[16px] font-bold text-white">
            Add Friend Slot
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="friend-username"
              className="block text-[13px] font-semibold text-[#bdbebf]"
            >
              Username
            </label>
            <input
              id="friend-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="@BuilderFriend"
              className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="friend-display"
              className="block text-[13px] font-semibold text-[#bdbebf]"
            >
              Display Name (optional)
            </label>
            <input
              id="friend-display"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Builder"
              className="w-full h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[14px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] text-[13px] font-semibold text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-white text-[#111214] hover:bg-white/90 text-[13px] font-bold cursor-pointer"
            >
              Add Friend
            </button>
          </div>
        </form>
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
  const [recoveryPhone, setRecoveryPhone] = useState(settings.recoveryPhone || '');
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] bg-[#191b1d] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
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
                  className="flex-1 h-10 px-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40 disabled:opacity-60"
                />
                {onLinkGoogleRecovery && (
                  <button
                    type="button"
                    onClick={handleLinkGoogle}
                    disabled={linkingGoogle || saving}
                    className="h-10 px-3 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.12] text-[12px] font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-60"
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

          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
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
