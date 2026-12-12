import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  AvatarConfig,
  Experience,
  FriendItem,
  FriendRequestItem,
  NavRoute,
  PublicUserProfile,
  RobuxTransaction,
  RobloxSettings,
} from './types/roblox';
import { TopNavBar } from './components/TopNavBar';
import { SideNav } from './components/SideNav';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HomeView } from './components/HomeView';
import { DiscoverView } from './components/DiscoverView';
import { AvatarEditorView } from './components/AvatarEditorView';
import { AvatarShopView } from './components/AvatarShopView';
import { CreateView } from './components/CreateView';
import { RobuxView } from './components/RobuxView';
import { FriendsView } from './components/FriendsView';
import { MessagesView } from './components/MessagesView';
import { SecondaryViews } from './components/SecondaryViews';
import { ExperienceDetailsModal } from './components/ExperienceDetailsModal';
import {
  AddFriendModal,
  SettingsModal,
} from './components/Modals';
import {
  RobloxxStudioView,
  StudioPublishPayload,
} from './components/RobloxxStudioView';
import { AuthScreen } from './components/AuthScreen';
import { GoldenRobuxIcon } from './components/RobloxIcons';
import {
  AuthSessionUser,
  auth,
  deleteFriendRequest,
  deleteRemoteExperience,
  deleteRemoteFriend,
  getFriendlyAuthError,
  linkGoogleRecoveryForCurrentUser,
  loadRemoteUserWorkspace,
  loadUserVoteForExperience,
  logoutUser,
  recordRemoteTransaction,
  removeFriendship,
  respondToFriendRequest,
  saveRemoteExperience,
  sendFriendRequest,
  subscribeAuthState,
  subscribeFriendPresence,
  subscribeFriendships,
  subscribeGlobalExperiences,
  subscribeIncomingFriendRequests,
  subscribeOutgoingFriendRequests,
  syncPublicProfilePresence,
  syncRemoteUserProfile,
  trackExperienceSession,
  updateAccountWithUniqueNames,
  updateRemoteExperience,
  voteOnExperience,
} from './auth/firebaseAuth';

const STORAGE_KEYS = {
  avatar: 'roblox_shell_avatar_v1',
  settings: 'roblox_shell_settings_v1',
};

const DEFAULT_AVATAR: AvatarConfig = {
  rig: 'R6',
  skinColor: '#d4d4d8',
  shirtColor: '#27272a',
  pantsColor: '#18181b',
  showFace: true,
  accessory: 'none',
  animation: 'idle',
  heightScale: 1,
  widthScale: 1,
  headScale: 1,
};

const DEFAULT_SETTINGS: RobloxSettings = {
  username: 'Creator',
  displayName: 'Creator',
  robuxBalance: 0,
  isPremium: false,
  unlockedAvatarItems: [],
  redeemedPromoCodes: [],
};

const ROUTE_TITLES: Record<NavRoute, string> = {
  home: 'Robloxx',
  discover: 'Robloxx — Discover',
  'avatar-shop': 'Robloxx — Avatar Shop',
  create: 'Robloxx — Create',
  robux: 'Robloxx — Buy Robux',
  profile: 'Robloxx — Profile',
  messages: 'Robloxx — Messages',
  friends: 'Robloxx — Friends',
  avatar: 'Robloxx — Avatar',
  inventory: 'Robloxx — Inventory',
  trade: 'Robloxx — Trade',
  groups: 'Robloxx — Groups',
  blog: 'Robloxx — Blog',
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadSettings(): RobloxSettings {
  const parsed = loadStored<Partial<RobloxSettings>>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    username: parsed.username || DEFAULT_SETTINGS.username,
    displayName: parsed.displayName || DEFAULT_SETTINGS.displayName,
    robuxBalance:
      typeof parsed.robuxBalance === 'number'
        ? parsed.robuxBalance
        : DEFAULT_SETTINGS.robuxBalance,
    isPremium: Boolean(parsed.isPremium),
    unlockedAvatarItems: Array.isArray(parsed.unlockedAvatarItems)
      ? parsed.unlockedAvatarItems
      : [],
    redeemedPromoCodes: Array.isArray(parsed.redeemedPromoCodes)
      ? parsed.redeemedPromoCodes
      : [],
  };
}

function loadInitialAvatar(): AvatarConfig {
  const stored = loadStored<Partial<AvatarConfig>>(
    STORAGE_KEYS.avatar,
    DEFAULT_AVATAR
  );
  return {
    ...DEFAULT_AVATAR,
    ...stored,
  };
}

function formatReceiptDate(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function generateTxCode(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `RBX-${stamp}-${rand}`;
}

export default function App() {
  const [authUser, setAuthUser] = useState<AuthSessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeRoute, setActiveRoute] = useState<NavRoute>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [globalExperiences, setGlobalExperiences] = useState<Experience[]>([]);
  const [legacyExperiences, setLegacyExperiences] = useState<Experience[]>([]);
  const [userVotesByExpId, setUserVotesByExpId] = useState<
    Record<string, 'up' | 'down' | null>
  >({});

  const [realFriends, setRealFriends] = useState<FriendItem[]>([]);
  const [legacyFriends, setLegacyFriends] = useState<FriendItem[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>(
    []
  );
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestItem[]>(
    []
  );
  const [presenceMap, setPresenceMap] = useState<
    Record<string, PublicUserProfile>
  >({});
  const [activeChatPairId, setActiveChatPairId] = useState<string | null>(null);

  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(() =>
    loadInitialAvatar()
  );
  const [settings, setSettings] = useState<RobloxSettings>(() => loadSettings());
  const [transactions, setTransactions] = useState<RobuxTransaction[]>([]);

  const [selectedExperienceId, setSelectedExperienceId] = useState<
    string | null
  >(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [editingStudioExp, setEditingStudioExp] = useState<Experience | null>(
    null
  );
  const [addFriendModalOpen, setAddFriendModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState<{
    title: string;
    subtitle?: string;
    isRobux?: boolean;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const avatarSyncTimerRef = useRef<number | null>(null);
  const hydratingWorkspaceRef = useRef(false);

  const handleAsyncFirestoreError = useCallback((err: unknown) => {
    // Ignore late-arriving errors when the user is signed out / in local @Aryan mode
    if (!auth.currentUser) {
      return;
    }
    console.error('Firestore async operation failed:', err);
  }, []);

  const showToast = useCallback(
    (title: string, subtitle?: string, isRobux = false) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToastMessage({ title, subtitle, isRobux });
      toastTimerRef.current = window.setTimeout(() => {
        setToastMessage(null);
      }, 4200);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (avatarSyncTimerRef.current) {
        window.clearTimeout(avatarSyncTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAuthState((user) => {
      setAuthUser(user);
      if (user) {
        setSettings((prev) => ({
          ...prev,
          username: user.displayName,
          displayName: user.displayName,
        }));
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const authUid = authUser?.uid ?? null;

  // Load personal profile, economy, avatar, legacy slots, and receipts
  useEffect(() => {
    if (!authReady || !authUid) return;
    let cancelled = false;
    hydratingWorkspaceRef.current = true;

    loadRemoteUserWorkspace(authUid)
      .then((workspace) => {
        if (cancelled || !workspace) return;
        setSettings((prev) => ({
          ...prev,
          username: workspace.username || prev.username,
          displayName: workspace.displayName || prev.displayName,
          robuxBalance: workspace.robuxBalance,
          isPremium: workspace.isPremium,
          unlockedAvatarItems: workspace.unlockedAvatarItems,
          redeemedPromoCodes: workspace.redeemedPromoCodes,
          recoveryType: workspace.recoveryType ?? prev.recoveryType,
          recoveryPhone: workspace.recoveryPhone ?? prev.recoveryPhone,
          recoveryGoogleEmail:
            workspace.recoveryGoogleEmail ?? prev.recoveryGoogleEmail,
        }));
        if (workspace.avatarConfig) {
          setAvatarConfig(workspace.avatarConfig);
        }
        setLegacyExperiences(workspace.experiences);
        setLegacyFriends(workspace.friends);
        setTransactions(workspace.transactions);
      })
      .catch(handleAsyncFirestoreError)
      .finally(() => {
        if (!cancelled) {
          window.setTimeout(() => {
            hydratingWorkspaceRef.current = false;
          }, 50);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, authUid, handleAsyncFirestoreError]);

  // Real-time subscriptions: published experiences, friend requests, and friendships
  useEffect(() => {
    if (!authReady || !authUid) return;

    const unsubExps = subscribeGlobalExperiences(
      authUid,
      (remoteExps) => {
        setGlobalExperiences(remoteExps);
      },
      handleAsyncFirestoreError
    );
    const unsubIncoming = subscribeIncomingFriendRequests(
      authUid,
      setIncomingRequests,
      handleAsyncFirestoreError
    );
    const unsubOutgoing = subscribeOutgoingFriendRequests(
      authUid,
      setOutgoingRequests,
      handleAsyncFirestoreError
    );
    const unsubFriends = subscribeFriendships(
      authUid,
      (remoteFriends) => {
        setRealFriends(remoteFriends);
      },
      handleAsyncFirestoreError
    );

    return () => {
      unsubExps();
      unsubIncoming();
      unsubOutgoing();
      unsubFriends();
    };
  }, [authReady, authUid, handleAsyncFirestoreError]);

  // Merged friends list (mutual real-time friendships + seeded/local + legacy slots)
  const friends = useMemo(() => {
    const byKey = new Map<string, FriendItem>();
    realFriends.forEach((f) => byKey.set(f.uid || f.id, f));
    legacyFriends.forEach((f) => {
      const k = f.uid || f.id;
      if (!byKey.has(k)) byKey.set(k, f);
    });
    return Array.from(byKey.values());
  }, [realFriends, legacyFriends]);

  const friendUidsKey = useMemo(
    () =>
      friends
        .map((f) => f.uid || '')
        .filter(Boolean)
        .sort()
        .join(','),
    [friends]
  );

  // Live online/offline presence listener for accepted friends
  useEffect(() => {
    if (!authReady || !authUid || !friendUidsKey) {
      setPresenceMap({});
      return;
    }
    const uids = friendUidsKey.split(',').filter(Boolean);
    return subscribeFriendPresence(uids, setPresenceMap);
  }, [authReady, authUid, friendUidsKey]);

  // Broadcast live presence for current signed-in user
  useEffect(() => {
    if (!authReady || !authUid) return;

    const pushPresence = (isOnline: boolean) => {
      syncPublicProfilePresence(authUid, {
        username: settings.username,
        displayName: settings.displayName,
        avatarColor: avatarConfig.skinColor,
        shirtColor: avatarConfig.shirtColor,
        isOnline,
      });
    };

    pushPresence(true);

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        pushPresence(true);
      }
    }, 90000);

    const handleVisibility = () => {
      pushPresence(document.visibilityState === 'visible');
    };
    const handlePageHide = () => {
      pushPresence(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
    };
  }, [
    authReady,
    authUid,
    settings.username,
    settings.displayName,
    avatarConfig.skinColor,
    avatarConfig.shirtColor,
  ]);

  // Merged experiences list with local optimistic vote state
  const experiences = useMemo(() => {
    const byId = new Map<string, Experience>();
    globalExperiences.forEach((exp) => byId.set(exp.id, exp));
    legacyExperiences.forEach((exp) => {
      if (!byId.has(exp.id)) byId.set(exp.id, exp);
    });
    return Array.from(byId.values()).map((exp) =>
      userVotesByExpId[exp.id] !== undefined
        ? { ...exp, userVote: userVotesByExpId[exp.id] }
        : exp
    );
  }, [globalExperiences, legacyExperiences, userVotesByExpId]);

  // Load current user's vote when inspecting an experience
  useEffect(() => {
    if (!authUid || !selectedExperienceId) return;
    if (userVotesByExpId[selectedExperienceId] !== undefined) return;
    let cancelled = false;
    loadUserVoteForExperience(authUid, selectedExperienceId).then((vote) => {
      if (cancelled) return;
      setUserVotesByExpId((prev) => ({
        ...prev,
        [selectedExperienceId]: vote,
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [authUid, selectedExperienceId, userVotesByExpId]);

  useEffect(() => {
    document.title = ROUTE_TITLES[activeRoute] || 'Robloxx';
  }, [activeRoute]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.avatar, JSON.stringify(avatarConfig));
    } catch {
      // Ignore storage quota issues
    }
  }, [avatarConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  const handleToggleSidebar = () => {
    if (window.innerWidth < 640) {
      setMobileSidebarOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  const handleNavigate = (route: NavRoute) => {
    setActiveRoute(route);
    setMobileSidebarOpen(false);
  };

  const handleAvatarConfigChange = (next: AvatarConfig) => {
    setAvatarConfig(next);
    if (!authUser || hydratingWorkspaceRef.current) return;
    if (avatarSyncTimerRef.current) {
      window.clearTimeout(avatarSyncTimerRef.current);
    }
    const uid = authUser.uid;
    avatarSyncTimerRef.current = window.setTimeout(() => {
      syncRemoteUserProfile(uid, { avatarConfig: next }).catch(
        handleAsyncFirestoreError
      );
    }, 800);
  };

  const handleAvatarReset = () => {
    handleAvatarConfigChange(DEFAULT_AVATAR);
  };

  const handlePublishFromStudio = (payload: StudioPublishPayload) => {
    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    if (payload.editingId) {
      const targetId = payload.editingId;
      const patch = {
        title: payload.title,
        description: payload.description,
        genre: payload.genre,
        category: payload.category,
        maxPlayers: payload.maxPlayers,
        thumbnailUrl: payload.thumbnailUrl,
        accentColor: payload.accentColor,
        externalUrl: payload.externalUrl,
        sceneData: payload.sceneData,
        isPublic: payload.isPublic,
      };
      const applyPatch = (list: Experience[]) =>
        list.map((e) =>
          e.id === targetId ? { ...e, ...patch, updatedAt: today } : e
        );
      setGlobalExperiences(applyPatch);
      setLegacyExperiences(applyPatch);

      if (authUser) {
        updateRemoteExperience(authUser.uid, targetId, {
          ...patch,
          updatedAtLabel: today,
        }).catch(handleAsyncFirestoreError);
      }
      setStudioOpen(false);
      setEditingStudioExp(null);
      showToast(
        'Experience Updated!',
        `${payload.title} 3D scene saved and published.`
      );
      return;
    }

    const newExp: Experience = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ownerId: authUser?.uid,
      title: payload.title,
      description: payload.description,
      creator: settings.username,
      genre: payload.genre,
      category: payload.category,
      maxPlayers: payload.maxPlayers,
      thumbnailUrl: payload.thumbnailUrl,
      accentColor: payload.accentColor,
      externalUrl: payload.externalUrl,
      sceneData: payload.sceneData,
      isPublic: payload.isPublic,
      likes: 0,
      dislikes: 0,
      favorites: 0,
      visits: 0,
      activePlayers: 0,
      isFavorited: false,
      userVote: null,
      createdAt: today,
      updatedAt: today,
    };
    setGlobalExperiences((prev) => [newExp, ...prev]);

    if (authUser) {
      saveRemoteExperience(authUser.uid, newExp).catch(
        handleAsyncFirestoreError
      );
    }
    setStudioOpen(false);
    setEditingStudioExp(null);
    showToast(
      'Experience Published!',
      `${newExp.title} is now live in your catalog.`
    );
  };

  const handleToggleFavorite = (id: string) => {
    const updateList = (list: Experience[]) =>
      list.map((exp) => {
        if (exp.id !== id) return exp;
        const nextFav = !exp.isFavorited;
        const nextFavorites = Math.max(0, exp.favorites + (nextFav ? 1 : -1));
        if (authUser) {
          updateRemoteExperience(authUser.uid, id, {
            isFavorited: nextFav,
            favorites: nextFavorites,
          }).catch(handleAsyncFirestoreError);
        }
        return {
          ...exp,
          isFavorited: nextFav,
          favorites: nextFavorites,
        };
      });

    setGlobalExperiences(updateList);
    setLegacyExperiences(updateList);
  };

  const handleVote = (id: string, vote: 'up' | 'down') => {
    const target = experiences.find((e) => e.id === id);
    if (!target) return;

    const prevVote =
      userVotesByExpId[id] !== undefined
        ? userVotesByExpId[id]
        : target.userVote;

    let nextLikes = target.likes;
    let nextDislikes = target.dislikes;
    let nextVote: 'up' | 'down' | null = vote;

    if (prevVote === vote) {
      nextVote = null;
      if (vote === 'up') nextLikes = Math.max(0, nextLikes - 1);
      else nextDislikes = Math.max(0, nextDislikes - 1);
    } else {
      if (prevVote === 'up') nextLikes = Math.max(0, nextLikes - 1);
      if (prevVote === 'down') nextDislikes = Math.max(0, nextDislikes - 1);
      if (vote === 'up') nextLikes += 1;
      else nextDislikes += 1;
    }

    setUserVotesByExpId((prev) => ({ ...prev, [id]: nextVote }));
    const patchList = (list: Experience[]) =>
      list.map((e) =>
        e.id === id
          ? { ...e, likes: nextLikes, dislikes: nextDislikes, userVote: nextVote }
          : e
      );
    setGlobalExperiences(patchList);
    setLegacyExperiences(patchList);

    if (authUser) {
      voteOnExperience(authUser.uid, target, vote, prevVote)
        .then((res) => {
          setUserVotesByExpId((prev) => ({ ...prev, [id]: res.userVote }));
        })
        .catch(handleAsyncFirestoreError);
    }
  };

  const handleToggleVisibility = (id: string) => {
    const toggleList = (list: Experience[]) =>
      list.map((exp) => {
        if (exp.id !== id) return exp;
        const nextPublic = !exp.isPublic;
        if (authUser) {
          updateRemoteExperience(authUser.uid, id, {
            isPublic: nextPublic,
          }).catch(handleAsyncFirestoreError);
        }
        return { ...exp, isPublic: nextPublic };
      });
    setGlobalExperiences(toggleList);
    setLegacyExperiences(toggleList);
  };

  const handleDeleteExperience = (id: string) => {
    setGlobalExperiences((prev) => prev.filter((exp) => exp.id !== id));
    setLegacyExperiences((prev) => prev.filter((exp) => exp.id !== id));
    if (selectedExperienceId === id) {
      setSelectedExperienceId(null);
    }
    if (authUser) {
      deleteRemoteExperience(authUser.uid, id).catch(handleAsyncFirestoreError);
    }
  };

  const handleEnterPlay = (expId: string) => {
    setGlobalExperiences((prev) =>
      prev.map((e) =>
        e.id === expId
          ? {
              ...e,
              activePlayers: e.activePlayers + 1,
              visits: e.visits + 1,
            }
          : e
      )
    );
    if (authUser) {
      trackExperienceSession(expId, 'join');
    }
  };

  const handleLeavePlay = (expId: string) => {
    setGlobalExperiences((prev) =>
      prev.map((e) =>
        e.id === expId
          ? { ...e, activePlayers: Math.max(0, e.activePlayers - 1) }
          : e
      )
    );
    if (authUser) {
      trackExperienceSession(expId, 'leave');
    }
  };

  const handleSendFriendRequest = async (target: PublicUserProfile) => {
    if (!authUser) return;
    const result = await sendFriendRequest(
      {
        uid: authUser.uid,
        username: settings.username,
        displayName: settings.displayName,
        avatarColor: avatarConfig.skinColor,
      },
      target
    );
    if (result === 'sent') {
      showToast(
        'Friend Request Sent',
        `Waiting for @${target.username} to accept.`
      );
    } else if (result === 'auto-accepted') {
      showToast(
        'New Friend Added!',
        `@${target.username} had already requested you — now connected!`
      );
    } else if (result === 'already-friends') {
      showToast('Already Friends', `You are already friends with @${target.username}.`);
    } else if (result === 'already-pending') {
      showToast('Request Pending', `You already sent a request to @${target.username}.`);
    }
  };

  const handleRespondRequest = async (
    req: FriendRequestItem,
    action: 'accepted' | 'declined'
  ) => {
    await respondToFriendRequest(req, action);
    if (action === 'accepted') {
      showToast(
        'Friend Request Accepted',
        `You and @${req.fromUsername} are now friends!`
      );
    } else {
      showToast('Request Declined', `Declined @${req.fromUsername}.`);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    await deleteFriendRequest(requestId);
    showToast('Request Cancelled');
  };

  const handleRemoveFriend = async (friend: FriendItem) => {
    if (friend.pairId && authUser) {
      await removeFriendship(friend.pairId);
      setRealFriends((prev) => prev.filter((f) => f.pairId !== friend.pairId));
    } else {
      setLegacyFriends((prev) => prev.filter((f) => f.id !== friend.id));
      if (authUser) {
        deleteRemoteFriend(authUser.uid, friend.id).catch(
          handleAsyncFirestoreError
        );
      }
    }
    showToast('Friend Removed', `@${friend.username} was removed.`);
  };

  const handleMessageFriend = (friend: FriendItem) => {
    if (friend.pairId) {
      setActiveChatPairId(friend.pairId);
    }
    setActiveRoute('messages');
  };

  const handleCompleteRobuxPurchase = (payload: {
    packageTitle: string;
    robuxAmount: number;
    price: string;
    paymentMethod: string;
    type: 'purchase' | 'promo' | 'premium';
    promoCode?: string;
  }) => {
    const nextBalance = settings.robuxBalance + payload.robuxAmount;
    const nextIsPremium =
      payload.type === 'premium' ? true : settings.isPremium;
    const nextPromoCodes =
      payload.promoCode &&
      !settings.redeemedPromoCodes.includes(payload.promoCode)
        ? [...settings.redeemedPromoCodes, payload.promoCode]
        : settings.redeemedPromoCodes;

    const nextSettings: RobloxSettings = {
      ...settings,
      robuxBalance: nextBalance,
      isPremium: nextIsPremium,
      redeemedPromoCodes: nextPromoCodes,
    };
    setSettings(nextSettings);

    const newTx: RobuxTransaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      txCode: generateTxCode(),
      date: formatReceiptDate(),
      packageTitle: payload.packageTitle,
      robuxAmount: payload.robuxAmount,
      price: payload.price,
      paymentMethod: payload.paymentMethod,
      type: payload.type,
    };
    setTransactions((prev) => [newTx, ...prev]);

    if (authUser) {
      syncRemoteUserProfile(authUser.uid, {
        robuxBalance: nextSettings.robuxBalance,
        isPremium: nextSettings.isPremium,
        unlockedAvatarItems: nextSettings.unlockedAvatarItems,
        redeemedPromoCodes: nextSettings.redeemedPromoCodes,
      }).catch(handleAsyncFirestoreError);
      recordRemoteTransaction(authUser.uid, newTx).catch(
        handleAsyncFirestoreError
      );
    }

    showToast(
      `+${payload.robuxAmount.toLocaleString()} Robux Added!`,
      payload.type === 'premium'
        ? 'Robloxx Premium 1000 activated on your profile.'
        : `${payload.packageTitle} receipt #${newTx.txCode} saved.`,
      true
    );
  };

  const handleUnlockAvatarItem = (
    itemKey: string,
    itemLabel: string,
    cost: number
  ): boolean => {
    if (settings.unlockedAvatarItems.includes(itemKey)) {
      return true;
    }
    if (settings.robuxBalance < cost) {
      return false;
    }

    const nextBalance = settings.robuxBalance - cost;
    const nextUnlocked = [...settings.unlockedAvatarItems, itemKey];
    const nextSettings: RobloxSettings = {
      ...settings,
      robuxBalance: nextBalance,
      unlockedAvatarItems: nextUnlocked,
    };
    setSettings(nextSettings);

    const newTx: RobuxTransaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      txCode: generateTxCode(),
      date: formatReceiptDate(),
      packageTitle: `Avatar Item: ${itemLabel}`,
      robuxAmount: -cost,
      price: `${cost} R$`,
      paymentMethod: 'Robux Balance',
      type: 'spend',
    };
    setTransactions((prev) => [newTx, ...prev]);

    if (authUser) {
      syncRemoteUserProfile(authUser.uid, {
        robuxBalance: nextSettings.robuxBalance,
        isPremium: nextSettings.isPremium,
        unlockedAvatarItems: nextSettings.unlockedAvatarItems,
        redeemedPromoCodes: nextSettings.redeemedPromoCodes,
      }).catch(handleAsyncFirestoreError);
      recordRemoteTransaction(authUser.uid, newTx).catch(
        handleAsyncFirestoreError
      );
    }

    showToast(
      `Unlocked ${itemLabel}!`,
      `-${cost.toLocaleString()} Robux deducted from balance.`,
      true
    );
    return true;
  };

  const handleSaveSettings = async (next: RobloxSettings) => {
    if (!authUser) return;
    try {
      const updated = await updateAccountWithUniqueNames(
        authUser.uid,
        { username: settings.username, displayName: settings.displayName },
        {
          username: next.username,
          displayName: next.displayName,
          recoveryType: next.recoveryType,
          recoveryPhone: next.recoveryPhone,
          recoveryGoogleEmail: next.recoveryGoogleEmail,
        }
      );
      setSettings({
        ...next,
        username: updated.username,
        displayName: updated.displayName,
      });
      setAuthUser((prev) =>
        prev ? { ...prev, displayName: updated.username } : prev
      );
      showToast(
        'Account Settings Saved',
        'Your Name, Username, and recovery info have been updated.'
      );
    } catch (err) {
      if (
        err instanceof Error &&
        err.message.includes('insufficient permissions')
      ) {
        handleAsyncFirestoreError(err);
      }
      throw err;
    }
  };

  const handleLinkGoogleRecovery = async (): Promise<string> => {
    try {
      const email = await linkGoogleRecoveryForCurrentUser();
      setSettings((prev) => ({
        ...prev,
        recoveryType: 'google',
        recoveryGoogleEmail: email,
      }));
      showToast(
        'Google Recovery Linked',
        email ? `${email} is set for account recovery.` : 'Google account linked.'
      );
      return email;
    } catch (err) {
      throw new Error(getFriendlyAuthError(err));
    }
  };

  const handleResetAll = () => {
    const ownedExpIds = experiences
      .filter((e) => !e.ownerId || e.ownerId === authUid)
      .map((e) => e.id);
    const prevLegacyFriendIds = legacyFriends.map((f) => f.id);

    setGlobalExperiences((prev) =>
      prev.filter((e) => e.ownerId && e.ownerId !== authUid)
    );
    setLegacyExperiences([]);
    setLegacyFriends([]);
    setAvatarConfig(DEFAULT_AVATAR);
    const resetSettings: RobloxSettings = {
      ...DEFAULT_SETTINGS,
      username: settings.username || authUser?.displayName || 'Creator',
      displayName: settings.displayName || authUser?.displayName || 'Creator',
      recoveryType: settings.recoveryType,
      recoveryPhone: settings.recoveryPhone,
      recoveryGoogleEmail: settings.recoveryGoogleEmail,
    };
    setSettings(resetSettings);
    setTransactions([]);
    setSelectedExperienceId(null);
    setSearchQuery('');

    if (authUser) {
      ownedExpIds.forEach((id) => {
        deleteRemoteExperience(authUser.uid, id).catch(
          handleAsyncFirestoreError
        );
      });
      prevLegacyFriendIds.forEach((id) => {
        deleteRemoteFriend(authUser.uid, id).catch(handleAsyncFirestoreError);
      });
      syncRemoteUserProfile(authUser.uid, {
        robuxBalance: 0,
        isPremium: false,
        unlockedAvatarItems: [],
        redeemedPromoCodes: [],
      }).catch(handleAsyncFirestoreError);
      syncRemoteUserProfile(authUser.uid, {
        avatarConfig: DEFAULT_AVATAR,
      }).catch(handleAsyncFirestoreError);
    }
  };

  const handleLogout = async () => {
    setSelectedExperienceId(null);
    setStudioOpen(false);
    setEditingStudioExp(null);
    setAddFriendModalOpen(false);
    setSettingsModalOpen(false);
    setMobileSidebarOpen(false);
    setActiveChatPairId(null);
    if (authUser) {
      try {
        await logoutUser();
      } catch {
        // ignore logout error
      }
      setAuthUser(null);
    }
    setGlobalExperiences([]);
    setLegacyExperiences([]);
    setRealFriends([]);
    setLegacyFriends([]);
    setIncomingRequests([]);
    setOutgoingRequests([]);
    setTransactions([]);
    setActiveRoute('home');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen w-full bg-[#111214] text-white flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-[#393b3d] border-t-white animate-spin" />
        <p className="text-[13px] font-semibold text-[#bdbebf]">
          Checking session...
        </p>
      </div>
    );
  }

  if (!authUser) {
    return <AuthScreen onAuthenticated={(u) => setAuthUser(u)} />;
  }

  const selectedExperience =
    experiences.find((e) => e.id === selectedExperienceId) || null;
  const myExperiences = experiences.filter(
    (e) => !e.ownerId || e.ownerId === authUid || e.creator === settings.username
  );

  return (
    <>
      <div className="h-[100dvh] w-full max-w-full overflow-hidden flex flex-col bg-[#111214] text-white">
        {/* Top Navigation Bar */}
        <TopNavBar
          activeRoute={activeRoute}
          onNavigate={handleNavigate}
          onToggleSidebar={handleToggleSidebar}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          robuxBalance={settings.robuxBalance}
          pendingRequestsCount={incomingRequests.length}
          onOpenSettings={() => setSettingsModalOpen(true)}
          onLogout={handleLogout}
        />

        {/* Body Layout: Collapsible Left Sidebar + Main Scrollable Viewport */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <SideNav
            activeRoute={activeRoute}
            onNavigate={handleNavigate}
            collapsed={sidebarCollapsed}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            username={settings.username}
            displayName={settings.displayName}
            avatarConfig={avatarConfig}
            isPremium={settings.isPremium}
            pendingRequestsCount={incomingRequests.length}
          />

          <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-[#111214] pb-20 md:pb-0">
            {activeRoute === 'home' && (
              <HomeView
                username={settings.username}
                isPremium={settings.isPremium}
                experiences={experiences}
                friends={friends}
                presenceMap={presenceMap}
                incomingRequestsCount={incomingRequests.length}
                searchQuery={searchQuery}
                onSelectExperience={(exp) => setSelectedExperienceId(exp.id)}
                onOpenCreateModal={() => {
                  setEditingStudioExp(null);
                  setStudioOpen(true);
                }}
                onOpenAddFriendModal={() => setAddFriendModalOpen(true)}
                onNavigateFriends={() => handleNavigate('friends')}
              />
            )}

            {activeRoute === 'discover' && (
              <DiscoverView
                username={settings.username}
                experiences={experiences}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelectExperience={(exp) => setSelectedExperienceId(exp.id)}
                onOpenCreateModal={() => {
                  setEditingStudioExp(null);
                  setStudioOpen(true);
                }}
              />
            )}

            {activeRoute === 'avatar' && (
              <AvatarEditorView
                config={avatarConfig}
                robuxBalance={settings.robuxBalance}
                unlockedItems={settings.unlockedAvatarItems}
                onChange={handleAvatarConfigChange}
                onUnlockItem={handleUnlockAvatarItem}
                onOpenRobuxStore={() => handleNavigate('robux')}
                onReset={handleAvatarReset}
              />
            )}

            {activeRoute === 'avatar-shop' && (
              <AvatarShopView
                config={avatarConfig}
                robuxBalance={settings.robuxBalance}
                unlockedItems={settings.unlockedAvatarItems}
                onChange={handleAvatarConfigChange}
                onUnlockItem={handleUnlockAvatarItem}
                onNavigate={handleNavigate}
              />
            )}

            {activeRoute === 'create' && (
              <CreateView
                experiences={myExperiences}
                onOpenCreateModal={() => {
                  setEditingStudioExp(null);
                  setStudioOpen(true);
                }}
                onEditExperience={(exp) => {
                  setEditingStudioExp(exp);
                  setStudioOpen(true);
                }}
                onSelectExperience={(exp) => setSelectedExperienceId(exp.id)}
                onToggleVisibility={handleToggleVisibility}
                onDeleteExperience={handleDeleteExperience}
              />
            )}

            {activeRoute === 'robux' && (
              <RobuxView
                robuxBalance={settings.robuxBalance}
                isPremium={settings.isPremium}
                transactions={transactions}
                redeemedPromoCodes={settings.redeemedPromoCodes}
                onPurchaseComplete={handleCompleteRobuxPurchase}
              />
            )}

            {activeRoute === 'friends' && (
              <FriendsView
                currentUid={authUid}
                friends={friends}
                presenceMap={presenceMap}
                incomingRequests={incomingRequests}
                outgoingRequests={outgoingRequests}
                onSendFriendRequest={handleSendFriendRequest}
                onRespondRequest={handleRespondRequest}
                onCancelRequest={handleCancelRequest}
                onRemoveFriend={handleRemoveFriend}
                onMessageFriend={handleMessageFriend}
              />
            )}

            {activeRoute === 'messages' && (
              <MessagesView
                currentUser={
                  authUid
                    ? {
                        uid: authUid,
                        username: settings.username,
                        displayName: settings.displayName,
                      }
                    : null
                }
                friends={friends}
                presenceMap={presenceMap}
                initialFriendPairId={activeChatPairId}
                onGoFriends={() => handleNavigate('friends')}
                onError={handleAsyncFirestoreError}
              />
            )}

            {activeRoute !== 'home' &&
              activeRoute !== 'discover' &&
              activeRoute !== 'avatar' &&
              activeRoute !== 'avatar-shop' &&
              activeRoute !== 'create' &&
              activeRoute !== 'robux' &&
              activeRoute !== 'friends' &&
              activeRoute !== 'messages' && (
                <SecondaryViews
                  route={activeRoute}
                  settings={settings}
                  avatarConfig={avatarConfig}
                  experiences={myExperiences}
                  friends={friends}
                  onNavigate={handleNavigate}
                  onSelectExperience={(exp) => setSelectedExperienceId(exp.id)}
                  onAvatarChange={handleAvatarConfigChange}
                />
              )}
          </main>
        </div>

        {/* Modals & Drawers */}
        <ExperienceDetailsModal
          experience={selectedExperience}
          avatarConfig={avatarConfig}
          username={settings.username}
          onClose={() => setSelectedExperienceId(null)}
          onToggleFavorite={handleToggleFavorite}
          onVote={handleVote}
          onEnterPlay={handleEnterPlay}
          onLeavePlay={handleLeavePlay}
        />

        <RobloxxStudioView
          open={studioOpen}
          editingExperience={editingStudioExp}
          defaultCreator={settings.username}
          avatarConfig={avatarConfig}
          onClose={() => {
            setStudioOpen(false);
            setEditingStudioExp(null);
          }}
          onPublish={handlePublishFromStudio}
        />

        <AddFriendModal
          open={addFriendModalOpen}
          currentUid={authUid}
          existingFriendUids={friends.map((f) => f.uid || f.id)}
          outgoingPendingUids={outgoingRequests.map((r) => r.toUid)}
          onClose={() => setAddFriendModalOpen(false)}
          onSendFriendRequest={handleSendFriendRequest}
        />

        <SettingsModal
          open={settingsModalOpen}
          settings={settings}
          onClose={() => setSettingsModalOpen(false)}
          onSave={handleSaveSettings}
          onResetAll={handleResetAll}
          onLinkGoogleRecovery={authUser ? handleLinkGoogleRecovery : undefined}
        />

        {/* Mobile Thumb-Zone Bottom Navigation Bar */}
        <MobileBottomNav
          activeRoute={activeRoute}
          pendingRequestsCount={incomingRequests.length}
          onNavigate={handleNavigate}
        />
      </div>

      {/* Celebratory / Status Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-5 right-4 sm:right-5 z-[90] max-w-[calc(100vw-32px)] sm:max-w-sm bg-[#191b1d] border border-[#00b06f]/50 rounded-xl p-3.5 shadow-2xl flex items-start gap-3"
        >
          <div className="w-9 h-9 rounded-lg bg-[#00b06f]/15 flex items-center justify-center shrink-0">
            {toastMessage.isRobux ? (
              <GoldenRobuxIcon className="w-5 h-5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#00b06f]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-white leading-snug">
              {toastMessage.title}
            </p>
            {toastMessage.subtitle && (
              <p className="text-[12px] text-[#bdbebf] mt-0.5 leading-snug">
                {toastMessage.subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="w-6 h-6 rounded flex items-center justify-center text-[#8a8d93] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
