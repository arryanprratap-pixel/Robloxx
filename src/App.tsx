import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  AvatarConfig,
  Experience,
  FriendItem,
  NavRoute,
  RobuxTransaction,
  RobloxSettings,
} from './types/roblox';
import { TopNavBar } from './components/TopNavBar';
import { SideNav } from './components/SideNav';
import { HomeView } from './components/HomeView';
import { DiscoverView } from './components/DiscoverView';
import { AvatarEditorView } from './components/AvatarEditorView';
import { CreateView } from './components/CreateView';
import { RobuxView } from './components/RobuxView';
import { SecondaryViews } from './components/SecondaryViews';
import { ExperienceDetailsModal } from './components/ExperienceDetailsModal';
import {
  AddFriendModal,
  CreateExperienceModal,
  SettingsModal,
} from './components/Modals';
import { AuthScreen } from './components/AuthScreen';
import { GoldenRobuxIcon, RobloxLogoMark } from './components/RobloxIcons';
import {
  AuthSessionUser,
  deleteRemoteExperience,
  deleteRemoteFriend,
  getFriendlyAuthError,
  linkGoogleRecoveryForCurrentUser,
  loadRemoteUserWorkspace,
  logoutUser,
  recordRemoteTransaction,
  saveRemoteExperience,
  saveRemoteFriend,
  subscribeAuthState,
  syncRemoteUserProfile,
  updateAccountWithUniqueNames,
  updateRemoteExperience,
} from './auth/firebaseAuth';

const STORAGE_KEYS = {
  experiences: 'roblox_shell_experiences_v1',
  friends: 'roblox_shell_friends_v1',
  avatar: 'roblox_shell_avatar_v1',
  settings: 'roblox_shell_settings_v1',
  transactions: 'roblox_shell_transactions_v1',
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
    robuxBalance:
      typeof parsed.robuxBalance === 'number' ? parsed.robuxBalance : 0,
    isPremium: Boolean(parsed.isPremium),
    unlockedAvatarItems: Array.isArray(parsed.unlockedAvatarItems)
      ? parsed.unlockedAvatarItems
      : [],
    redeemedPromoCodes: Array.isArray(parsed.redeemedPromoCodes)
      ? parsed.redeemedPromoCodes
      : [],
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
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [activeRoute, setActiveRoute] = useState<NavRoute>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [experiences, setExperiences] = useState<Experience[]>(() =>
    loadStored<Experience[]>(STORAGE_KEYS.experiences, [])
  );
  const [friends, setFriends] = useState<FriendItem[]>(() =>
    loadStored<FriendItem[]>(STORAGE_KEYS.friends, [])
  );
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(() =>
    loadStored<AvatarConfig>(STORAGE_KEYS.avatar, DEFAULT_AVATAR)
  );
  const [settings, setSettings] = useState<RobloxSettings>(() => loadSettings());
  const [transactions, setTransactions] = useState<RobuxTransaction[]>(() =>
    loadStored<RobuxTransaction[]>(STORAGE_KEYS.transactions, [])
  );

  const [selectedExperienceId, setSelectedExperienceId] = useState<
    string | null
  >(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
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
    console.error('Firestore async operation failed:', err);
    if (
      err instanceof Error &&
      err.message.includes('insufficient permissions')
    ) {
      setFatalError(err);
    }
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

  // Load full synced workspace (profile, economy, avatar, experiences, friends, receipts) from Firestore
  useEffect(() => {
    if (!authUid) return;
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
        setExperiences(workspace.experiences);
        setFriends(workspace.friends);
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
  }, [authUid, handleAsyncFirestoreError]);

  useEffect(() => {
    if (!authUser) {
      document.title = 'Robloxx — Log In';
    } else {
      document.title = ROUTE_TITLES[activeRoute] || 'Robloxx';
    }
  }, [activeRoute, authUser]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.experiences,
        JSON.stringify(experiences)
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [experiences]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.friends, JSON.stringify(friends));
    } catch {
      // Ignore storage quota issues
    }
  }, [friends]);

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

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.transactions,
        JSON.stringify(transactions)
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [transactions]);

  if (fatalError) {
    throw fatalError;
  }

  const handleToggleSidebar = () => {
    if (window.innerWidth < 640) {
      setMobileSidebarOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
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
    }, 1000);
  };

  const handleAvatarReset = () => {
    handleAvatarConfigChange(DEFAULT_AVATAR);
  };

  const handleCreateExperience = (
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
  ) => {
    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const newExp: Experience = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: data.title,
      description: data.description,
      creator: settings.username,
      genre: data.genre,
      category: data.category,
      thumbnailUrl: data.thumbnailUrl,
      accentColor: data.accentColor,
      externalUrl: data.externalUrl,
      isPublic: data.isPublic,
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
    setExperiences((prev) => [newExp, ...prev]);

    if (authUser) {
      saveRemoteExperience(authUser.uid, newExp).catch(
        handleAsyncFirestoreError
      );
    }
  };

  const handleToggleFavorite = (id: string) => {
    setExperiences((prev) =>
      prev.map((exp) => {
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
      })
    );
  };

  const handleVote = (id: string, vote: 'up' | 'down') => {
    setExperiences((prev) =>
      prev.map((exp) => {
        if (exp.id !== id) return exp;
        let likes = exp.likes;
        let dislikes = exp.dislikes;
        let nextVote: 'up' | 'down' | null = vote;

        if (exp.userVote === vote) {
          nextVote = null;
          if (vote === 'up') likes = Math.max(0, likes - 1);
          else dislikes = Math.max(0, dislikes - 1);
        } else {
          if (exp.userVote === 'up') likes = Math.max(0, likes - 1);
          if (exp.userVote === 'down') dislikes = Math.max(0, dislikes - 1);
          if (vote === 'up') likes += 1;
          else dislikes += 1;
        }

        if (authUser) {
          updateRemoteExperience(authUser.uid, id, {
            likes,
            dislikes,
            userVote: nextVote,
          }).catch(handleAsyncFirestoreError);
        }

        return { ...exp, likes, dislikes, userVote: nextVote };
      })
    );
  };

  const handleToggleVisibility = (id: string) => {
    setExperiences((prev) =>
      prev.map((exp) => {
        if (exp.id !== id) return exp;
        const nextPublic = !exp.isPublic;
        if (authUser) {
          updateRemoteExperience(authUser.uid, id, {
            isPublic: nextPublic,
          }).catch(handleAsyncFirestoreError);
        }
        return { ...exp, isPublic: nextPublic };
      })
    );
  };

  const handleDeleteExperience = (id: string) => {
    setExperiences((prev) => prev.filter((exp) => exp.id !== id));
    if (selectedExperienceId === id) {
      setSelectedExperienceId(null);
    }
    if (authUser) {
      deleteRemoteExperience(authUser.uid, id).catch(handleAsyncFirestoreError);
    }
  };

  const handleAddFriend = (username: string, displayName: string) => {
    const colors = ['#d4d4d8', '#eab892', '#cc8e69', '#f5cd30', '#a1a5a9'];
    const color = colors[friends.length % colors.length];
    const newFriend: FriendItem = {
      id: `friend-${Date.now()}`,
      username,
      displayName,
      avatarColor: color,
    };
    setFriends((prev) => [...prev, newFriend]);

    if (authUser) {
      saveRemoteFriend(authUser.uid, newFriend).catch(handleAsyncFirestoreError);
    }
  };

  const handleRemoveFriend = (id: string) => {
    setFriends((prev) => prev.filter((f) => f.id !== id));
    if (authUser) {
      deleteRemoteFriend(authUser.uid, id).catch(handleAsyncFirestoreError);
    }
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
    if (authUser) {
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
    } else {
      setSettings(next);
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
    const prevExpIds = experiences.map((e) => e.id);
    const prevFriendIds = friends.map((f) => f.id);

    setExperiences([]);
    setFriends([]);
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
      prevExpIds.forEach((id) => {
        deleteRemoteExperience(authUser.uid, id).catch(
          handleAsyncFirestoreError
        );
      });
      prevFriendIds.forEach((id) => {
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

  const handleAuthenticated = (user: AuthSessionUser) => {
    setAuthUser((prev) => (prev?.uid === user.uid ? prev : user));
    setSettings((prev) => ({
      ...prev,
      username: user.displayName,
      displayName: user.displayName,
    }));
    setActiveRoute('home');
  };

  const handleLogout = async () => {
    setSelectedExperienceId(null);
    setCreateModalOpen(false);
    setAddFriendModalOpen(false);
    setSettingsModalOpen(false);
    setMobileSidebarOpen(false);
    try {
      await logoutUser();
    } finally {
      setAuthUser(null);
      setExperiences([]);
      setFriends([]);
      setTransactions([]);
      setAvatarConfig(DEFAULT_AVATAR);
      setSettings(DEFAULT_SETTINGS);
    }
  };

  const selectedExperience =
    experiences.find((e) => e.id === selectedExperienceId) || null;

  return (
    <>
      {!authReady ? (
        <div className="h-screen w-screen bg-[#111214] flex flex-col items-center justify-center gap-3 text-white">
          <RobloxLogoMark className="w-10 h-10 text-white animate-pulse" />
          <p className="text-[13px] text-[#8a8d93] font-medium">
            Checking session...
          </p>
        </div>
      ) : !authUser ? (
        <AuthScreen onAuthenticated={handleAuthenticated} />
      ) : (
        <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#111214] text-white">
          {/* Top Navigation Bar */}
          <TopNavBar
            activeRoute={activeRoute}
            onNavigate={setActiveRoute}
            onToggleSidebar={handleToggleSidebar}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            robuxBalance={settings.robuxBalance}
            onOpenSettings={() => setSettingsModalOpen(true)}
            onLogout={handleLogout}
          />

          {/* Body Layout: Collapsible Left Sidebar + Main Scrollable Viewport */}
          <div className="flex-1 flex min-h-0 overflow-hidden">
            <SideNav
              activeRoute={activeRoute}
              onNavigate={setActiveRoute}
              collapsed={sidebarCollapsed}
              mobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
              username={settings.username}
              displayName={settings.displayName}
              avatarConfig={avatarConfig}
              isPremium={settings.isPremium}
            />

            <main className="flex-1 overflow-y-auto bg-[#111214]">
              {activeRoute === 'home' && (
                <HomeView
                  username={settings.username}
                  isPremium={settings.isPremium}
                  experiences={experiences}
                  friends={friends}
                  searchQuery={searchQuery}
                  onSelectExperience={(exp) => setSelectedExperienceId(exp.id)}
                  onOpenCreateModal={() => setCreateModalOpen(true)}
                  onOpenAddFriendModal={() => setAddFriendModalOpen(true)}
                  onNavigateFriends={() => setActiveRoute('friends')}
                />
              )}

              {activeRoute === 'discover' && (
                <DiscoverView
                  username={settings.username}
                  experiences={experiences}
                  searchQuery={searchQuery}
                  onSelectExperience={(exp) => setSelectedExperienceId(exp.id)}
                  onOpenCreateModal={() => setCreateModalOpen(true)}
                />
              )}

              {activeRoute === 'avatar' && (
                <AvatarEditorView
                  config={avatarConfig}
                  robuxBalance={settings.robuxBalance}
                  unlockedItems={settings.unlockedAvatarItems}
                  onChange={handleAvatarConfigChange}
                  onUnlockItem={handleUnlockAvatarItem}
                  onOpenRobuxStore={() => setActiveRoute('robux')}
                  onReset={handleAvatarReset}
                />
              )}

              {activeRoute === 'create' && (
                <CreateView
                  experiences={experiences}
                  onOpenCreateModal={() => setCreateModalOpen(true)}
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

              {activeRoute !== 'home' &&
                activeRoute !== 'discover' &&
                activeRoute !== 'avatar' &&
                activeRoute !== 'create' &&
                activeRoute !== 'robux' && (
                  <SecondaryViews
                    route={activeRoute}
                    settings={settings}
                    avatarConfig={avatarConfig}
                    experiences={experiences}
                    friends={friends}
                    onNavigate={setActiveRoute}
                    onOpenAddFriendModal={() => setAddFriendModalOpen(true)}
                    onRemoveFriend={handleRemoveFriend}
                    onSelectExperience={(exp) => setSelectedExperienceId(exp.id)}
                  />
                )}
            </main>
          </div>

          {/* Modals & Drawers */}
          <ExperienceDetailsModal
            experience={selectedExperience}
            onClose={() => setSelectedExperienceId(null)}
            onToggleFavorite={handleToggleFavorite}
            onVote={handleVote}
          />

          <CreateExperienceModal
            open={createModalOpen}
            defaultCreator={settings.username}
            onClose={() => setCreateModalOpen(false)}
            onCreate={handleCreateExperience}
          />

          <AddFriendModal
            open={addFriendModalOpen}
            onClose={() => setAddFriendModalOpen(false)}
            onAddFriend={handleAddFriend}
          />

          <SettingsModal
            open={settingsModalOpen}
            settings={settings}
            onClose={() => setSettingsModalOpen(false)}
            onSave={handleSaveSettings}
            onResetAll={handleResetAll}
            onLinkGoogleRecovery={handleLinkGoogleRecovery}
          />
        </div>
      )}

      {/* Celebratory / Status Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[60] max-w-sm bg-[#191b1d] border border-[#00b06f]/50 rounded-xl p-3.5 shadow-2xl flex items-start gap-3"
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
