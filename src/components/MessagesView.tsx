import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Mail,
  Send,
  Users,
} from 'lucide-react';
import {
  DirectMessageItem,
  FriendItem,
  PublicUserProfile,
} from '../types/roblox';
import {
  isPresenceOnline,
  sendDirectMessage,
  subscribeDirectMessages,
} from '../auth/firebaseAuth';
import { AvatarThumb } from './RobloxIcons';

interface MessagesViewProps {
  currentUser: { uid: string; username: string; displayName: string } | null;
  friends: FriendItem[];
  presenceMap: Record<string, PublicUserProfile>;
  initialFriendPairId: string | null;
  onGoFriends: () => void;
  onError: (err: unknown) => void;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  currentUser,
  friends,
  presenceMap,
  initialFriendPairId,
  onGoFriends,
  onError,
}) => {
  const acceptedFriends = friends.filter((f) => Boolean(f.pairId));
  const [selectedPairId, setSelectedPairId] = useState<string | null>(
    initialFriendPairId || acceptedFriends[0]?.pairId || null
  );
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [mobileThreadOpen, setMobileThreadOpen] = useState(
    Boolean(initialFriendPairId)
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialFriendPairId) {
      setSelectedPairId(initialFriendPairId);
      setMobileThreadOpen(true);
    } else if (!selectedPairId && acceptedFriends.length > 0) {
      setSelectedPairId(acceptedFriends[0].pairId || null);
    }
  }, [initialFriendPairId, acceptedFriends, selectedPairId]);

  useEffect(() => {
    if (!selectedPairId || !currentUser?.uid) {
      setMessages([]);
      return;
    }
    const unsub = subscribeDirectMessages(
      selectedPairId,
      (msgs) => setMessages(msgs),
      onError
    );
    return () => unsub();
  }, [selectedPairId, currentUser?.uid, onError]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const activeFriend =
    acceptedFriends.find((f) => f.pairId === selectedPairId) || null;
  const activePresence = activeFriend?.uid
    ? presenceMap[activeFriend.uid]
    : undefined;
  const activeOnline = activePresence
    ? isPresenceOnline(activePresence.isOnline, activePresence.lastSeenMs)
    : false;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selectedPairId || !draftText.trim() || sending) return;
    const textToSend = draftText;
    setDraftText('');
    setSending(true);
    try {
      await sendDirectMessage(selectedPairId, currentUser, textToSend);
    } catch (err) {
      onError(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold text-white">Messages</h1>
      </div>

      {acceptedFriends.length === 0 ? (
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-16 px-4 text-center">
          <Mail
            className="w-8 h-8 text-[#52555a] mx-auto mb-2"
            strokeWidth={1.6}
          />
          <p className="text-[15px] font-semibold text-[#bdbebf]">
            No accepted friends to message yet
          </p>
          <p className="text-[13px] text-[#8a8d93] mt-1 max-w-md mx-auto">
            Send and accept friend requests in the Friends tab to unlock real-time direct messaging.
          </p>
          <button
            type="button"
            onClick={onGoFriends}
            className="mt-4 h-9 px-4 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[13px] font-bold text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Go to Friends</span>
          </button>
        </div>
      ) : (
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100dvh-210px)] min-h-[380px] sm:h-[560px]">
          {/* Left Pane: Friends Conversations List */}
          <div
            className={`md:col-span-4 border-r border-white/[0.08] flex flex-col min-h-0 ${
              mobileThreadOpen ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="px-4 py-3 border-b border-white/[0.08] text-[13px] font-bold text-[#bdbebf]">
              Friends ({acceptedFriends.length})
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05]">
              {acceptedFriends.map((friend) => {
                const live = friend.uid ? presenceMap[friend.uid] : undefined;
                const online = live
                  ? isPresenceOnline(live.isOnline, live.lastSeenMs)
                  : false;
                const selected = friend.pairId === selectedPairId;
                return (
                  <button
                    key={friend.pairId}
                    type="button"
                    onClick={() => {
                      setSelectedPairId(friend.pairId || null);
                      setMobileThreadOpen(true);
                    }}
                    className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-white/[0.08]'
                        : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <AvatarThumb
                      skinColor={live?.avatarColor || friend.avatarColor}
                      shirtColor={live?.shirtColor || '#232527'}
                      size={40}
                      className="border border-white/10 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13px] font-bold text-white truncate">
                          {live?.displayName || friend.displayName}
                        </p>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                            online
                              ? 'bg-[#00b06f]/15 text-[#00b06f]'
                              : 'bg-white/[0.06] text-[#8a8d93]'
                          }`}
                        >
                          {online ? 'Online' : 'Offline'}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#8a8d93] truncate">
                        @{live?.username || friend.username}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Pane: Active Real-Time Chat Thread */}
          <div
            className={`md:col-span-8 flex flex-col min-h-0 bg-[#141618] ${
              mobileThreadOpen ? 'flex' : 'hidden md:flex'
            }`}
          >
            {activeFriend ? (
              <>
                <div className="px-4 py-3 bg-[#191b1d] border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileThreadOpen(false)}
                      aria-label="Back to friends list"
                      className="md:hidden w-8 h-8 rounded-md bg-[#232527] text-white flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <AvatarThumb
                      skinColor={
                        activePresence?.avatarColor || activeFriend.avatarColor
                      }
                      shirtColor={activePresence?.shirtColor || '#232527'}
                      size={36}
                      className="border border-white/10 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold text-white truncate">
                        {activePresence?.displayName ||
                          activeFriend.displayName}
                      </p>
                      <p className="text-[11px] text-[#8a8d93] truncate">
                        @{activePresence?.username || activeFriend.username} ·{' '}
                        <span
                          className={
                            activeOnline ? 'text-[#00b06f]' : 'text-[#8a8d93]'
                          }
                        >
                          {activeOnline ? 'Online' : 'Offline'}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Messages Stream */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-4">
                      <Mail className="w-7 h-7 text-[#52555a] mb-2" />
                      <p className="text-[13px] font-semibold text-[#bdbebf]">
                        Say hi to @{activeFriend.username}!
                      </p>
                      <p className="text-[12px] text-[#8a8d93] mt-0.5">
                        Messages are synced in real time via Firestore.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.senderId === currentUser?.uid;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            isMine ? 'items-end' : 'items-start'
                          }`}
                        >
                          <div
                            className={`max-w-[80%] rounded-xl px-3.5 py-2 text-[13px] leading-relaxed break-words ${
                              isMine
                                ? 'bg-[#00b06f] text-white'
                                : 'bg-[#232527] text-white border border-white/[0.08]'
                            }`}
                          >
                            {msg.text}
                          </div>
                          <span className="text-[10px] text-[#8a8d93] mt-1 px-1">
                            {isMine ? 'You' : `@${msg.senderUsername}`} ·{' '}
                            {msg.timeLabel}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Composer */}
                <form
                  onSubmit={handleSend}
                  className="p-3 bg-[#191b1d] border-t border-white/[0.08] flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    maxLength={1000}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={`Message @${activeFriend.username}...`}
                    className="flex-1 min-w-0 h-10 px-3.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[13px] text-white placeholder:text-[#6e7178] focus:outline-none focus:border-white/40"
                  />
                  <button
                    type="submit"
                    disabled={!draftText.trim() || sending}
                    aria-label="Send message"
                    className="h-10 px-4 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-white font-bold text-[13px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-[13px] text-[#8a8d93]">
                Select a friend to start chatting
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
