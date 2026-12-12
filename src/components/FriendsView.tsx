import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  MessageSquare,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  FriendItem,
  FriendRequestItem,
  PublicUserProfile,
} from '../types/roblox';
import {
  isPresenceOnline,
  searchRegisteredUser,
} from '../auth/firebaseAuth';
import { AvatarThumb } from './RobloxIcons';

interface FriendsViewProps {
  currentUid: string | null;
  friends: FriendItem[];
  presenceMap: Record<string, PublicUserProfile>;
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
  onSendFriendRequest: (target: PublicUserProfile) => Promise<void>;
  onRespondRequest: (
    req: FriendRequestItem,
    action: 'accepted' | 'declined'
  ) => Promise<void>;
  onCancelRequest: (requestId: string) => Promise<void>;
  onRemoveFriend: (friend: FriendItem) => Promise<void> | void;
  onMessageFriend: (friend: FriendItem) => void;
}

export const FriendsView: React.FC<FriendsViewProps> = ({
  currentUid,
  friends,
  presenceMap,
  incomingRequests,
  outgoingRequests,
  onSendFriendRequest,
  onRespondRequest,
  onCancelRequest,
  onRemoveFriend,
  onMessageFriend,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const [searchResult, setSearchResult] = useState<PublicUserProfile | null>(
    null
  );
  const [searchError, setSearchError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const existingFriendUids = friends.map((f) => f.uid || f.id);
  const outgoingUids = outgoingRequests.map((r) => r.toUid);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) return;
    setSearchError('');
    setSearching(true);
    setSearchedOnce(false);
    try {
      const found = await searchRegisteredUser(trimmed);
      setSearchResult(found);
      setSearchedOnce(true);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Unable to search usernames.'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSend = async (target: PublicUserProfile) => {
    setSearchError('');
    setBusyId(target.uid);
    try {
      await onSendFriendRequest(target);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Failed to send friend request.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRespond = async (
    req: FriendRequestItem,
    action: 'accepted' | 'declined'
  ) => {
    setBusyId(req.id);
    try {
      await onRespondRequest(req, action);
    } finally {
      setBusyId(null);
    }
  };

  const resultOnline = searchResult
    ? isPresenceOnline(searchResult.isOnline, searchResult.lastSeenMs)
    : false;
  const resultIsSelf = Boolean(searchResult && searchResult.uid === currentUid);
  const resultIsFriend = Boolean(
    searchResult && existingFriendUids.includes(searchResult.uid)
  );
  const resultIsPending = Boolean(
    searchResult && outgoingUids.includes(searchResult.uid)
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div>
        <h1 className="text-[28px] font-bold text-white">
          Friends ({friends.length})
        </h1>
        <p className="text-[13px] text-[#8a8d93] mt-0.5">
          Search registered Robloxx usernames, manage friend requests, and jump into direct chat.
        </p>
      </div>

      {/* Username Search Box */}
      <section className="bg-[#191b1d] border border-white/[0.08] rounded-xl p-4 sm:p-5 space-y-4">
        <h2 className="text-[15px] font-bold text-white">Add Friends by Username</h2>
        <form
          onSubmit={handleSearch}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#8a8d93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Enter exact username (case-insensitive, e.g. @Player1)"
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !searchInput.trim()}
            className="h-10 px-5 rounded-lg bg-white text-[#111214] hover:bg-white/90 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
          >
            {searching && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Search Player</span>
          </button>
        </form>

        {searchError && (
          <div className="p-3 rounded-lg bg-red-500/12 border border-red-500/30 text-[12px] text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{searchError}</span>
          </div>
        )}

        {searchedOnce && !searchResult && !searchError && (
          <div className="p-4 rounded-lg bg-[#111214] border border-white/[0.08] text-[13px] text-[#bdbebf]">
            No registered Robloxx player matched{' '}
            <span className="font-semibold text-white">
              &ldquo;{searchInput.trim()}&rdquo;
            </span>
            .
          </div>
        )}

        {searchResult && (
          <div className="p-4 rounded-lg bg-[#111214] border border-white/[0.1] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AvatarThumb
                skinColor={searchResult.avatarColor}
                shirtColor={searchResult.shirtColor}
                size={46}
                className="border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[14px] font-bold text-white truncate">
                    {searchResult.displayName}
                  </p>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      resultOnline
                        ? 'bg-[#00b06f]/15 text-[#00b06f]'
                        : 'bg-white/[0.06] text-[#8a8d93]'
                    }`}
                  >
                    {resultOnline ? 'Online' : 'Offline'}
                  </span>
                </div>
                <p className="text-[12px] text-[#8a8d93] truncate">
                  @{searchResult.username}
                </p>
              </div>
            </div>

            {resultIsSelf ? (
              <span className="text-[12px] text-[#8a8d93] font-medium">
                Your Account
              </span>
            ) : resultIsFriend ? (
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#00b06f]">
                <Check className="w-4 h-4" />
                <span>Already Friends</span>
              </span>
            ) : resultIsPending ? (
              <span className="text-[12px] font-semibold text-amber-300">
                Request Pending
              </span>
            ) : (
              <button
                type="button"
                onClick={() => handleSend(searchResult)}
                disabled={busyId === searchResult.uid}
                className="h-9 px-4 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[13px] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {busyId === searchResult.uid ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>Send Friend Request</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Incoming Friend Requests */}
      {incomingRequests.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[17px] font-bold text-white flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#00b06f]" />
            <span>Incoming Requests ({incomingRequests.length})</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {incomingRequests.map((req) => (
              <div
                key={req.id}
                className="bg-[#191b1d] border border-[#00b06f]/35 rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarThumb
                    skinColor={req.fromAvatarColor}
                    shirtColor="#232527"
                    size={42}
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-white truncate">
                      {req.fromDisplayName}
                    </p>
                    <p className="text-[12px] text-[#8a8d93] truncate">
                      @{req.fromUsername}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => handleRespond(req, 'accepted')}
                    className="h-8 px-3 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[12px] font-bold text-white cursor-pointer disabled:opacity-60"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => handleRespond(req, 'declined')}
                    aria-label={`Decline ${req.fromDisplayName}`}
                    className="w-8 h-8 rounded-lg bg-[#232527] hover:bg-red-500/20 text-[#bdbebf] hover:text-red-300 flex items-center justify-center cursor-pointer disabled:opacity-60"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Outgoing Pending Requests */}
      {outgoingRequests.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[15px] font-bold text-[#bdbebf]">
            Sent Requests ({outgoingRequests.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {outgoingRequests.map((req) => (
              <div
                key={req.id}
                className="bg-[#191b1d] border border-white/[0.08] rounded-xl p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarThumb
                    skinColor={req.toAvatarColor}
                    shirtColor="#232527"
                    size={38}
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-white truncate">
                      {req.toDisplayName}
                    </p>
                    <p className="text-[12px] text-[#8a8d93] truncate">
                      @{req.toUsername} · Pending
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onCancelRequest(req.id)}
                  className="h-8 px-3 rounded-lg bg-[#232527] hover:bg-white/[0.1] text-[12px] font-semibold text-[#bdbebf] hover:text-white cursor-pointer shrink-0"
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Friends List */}
      <section className="space-y-3">
        <h2 className="text-[17px] font-bold text-white">
          My Friends ({friends.length})
        </h2>
        {friends.length === 0 ? (
          <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-14 px-4 text-center">
            <Users
              className="w-8 h-8 text-[#52555a] mx-auto mb-2"
              strokeWidth={1.6}
            />
            <p className="text-[15px] font-semibold text-[#bdbebf]">
              No friends connected yet
            </p>
            <p className="text-[13px] text-[#8a8d93] mt-1">
              Search a friend&apos;s username above to send a real-time friend request.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {friends.map((friend) => {
              const live = friend.uid ? presenceMap[friend.uid] : undefined;
              const online = live
                ? isPresenceOnline(live.isOnline, live.lastSeenMs)
                : Boolean(friend.isOnline);
              const displayName = live?.displayName || friend.displayName;
              const username = live?.username || friend.username;
              const avatarColor = live?.avatarColor || friend.avatarColor;
              const shirtColor = live?.shirtColor || friend.shirtColor || '#232527';

              return (
                <div
                  key={friend.pairId || friend.id}
                  className="bg-[#191b1d] border border-white/[0.08] rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarThumb
                      skinColor={avatarColor}
                      shirtColor={shirtColor}
                      size={46}
                      className={`border shrink-0 ${
                        online ? 'border-[#00b06f]' : 'border-white/10'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[14px] font-bold text-white truncate">
                          {displayName}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            online
                              ? 'bg-[#00b06f]/15 text-[#00b06f]'
                              : 'bg-white/[0.06] text-[#8a8d93]'
                          }`}
                        >
                          {online ? 'Online' : 'Offline'}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#8a8d93] truncate">
                        @{username}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMessageFriend(friend)}
                      aria-label={`Message ${displayName}`}
                      title="Open Chat"
                      className="w-8 h-8 rounded-md bg-[#232527] hover:bg-[#00b06f] text-[#bdbebf] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFriend(friend)}
                      aria-label={`Remove ${displayName}`}
                      title="Unfriend"
                      className="w-8 h-8 rounded-md hover:bg-red-500/15 text-[#8a8d93] hover:text-red-400 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
