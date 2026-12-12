import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  linkWithPopup,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  AvatarConfig,
  DiscoverCategory,
  Experience,
  ExperienceGenre,
  FriendItem,
  RobuxTransaction,
} from '../types/roblox';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const isFirebaseConfigured = true;

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface AuthSessionUser {
  uid: string;
  email: string | null;
  displayName: string;
}

export interface SignUpPayload {
  username: string;
  name: string;
  password: string;
  birthday: {
    month: string;
    day: string;
    year: string;
  };
  recoveryType: 'phone' | 'google';
  recoveryPhone?: string;
  recoveryEmail?: string;
  gender: 'female' | 'male' | null;
}

export interface UserWorkspaceState {
  username: string;
  displayName: string;
  robuxBalance: number;
  isPremium: boolean;
  unlockedAvatarItems: string[];
  redeemedPromoCodes: string[];
  recoveryType?: 'phone' | 'google';
  recoveryPhone?: string;
  recoveryGoogleEmail?: string;
  avatarConfig?: AvatarConfig;
  experiences: Experience[];
  friends: FriendItem[];
  transactions: RobuxTransaction[];
}

export function deriveDisplayName(
  displayName?: string | null,
  email?: string | null
): string {
  const cleanName = displayName?.trim().replace(/^@/, '');
  if (cleanName) return cleanName;
  if (email && email.includes('@')) {
    return email.split('@')[0].replace(/[^a-zA-Z0-9_.-]/g, '') || 'Creator';
  }
  return 'Creator';
}

function mapFirebaseUser(user: User): AuthSessionUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: deriveDisplayName(user.displayName, user.email),
  };
}

function normalizeLoginIdentifier(identifier: string): string {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) return trimmed;
  const cleanHandle = trimmed.replace(/^@/, '').toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return `${cleanHandle || 'creator'}@users.roblox.local`;
}

/** Map Firebase Auth error codes to clean, user-friendly messages */
export function getFriendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code || '')
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect username/email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email or username already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6–8 characters.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google account selection popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is disabled in Firebase Console. Enable Email/Password under Authentication -> Sign-in method in your Firebase project.';
    case 'auth/credential-already-in-use':
      return 'That Google account is already linked to another account.';
    case 'auth/provider-already-linked':
      return 'A Google recovery account is already linked to this account.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with the same email using a different sign-in method.';
    case 'auth/missing-email':
      return 'Please enter your email address first.';
    default: {
      if (err instanceof Error && err.message) {
        return err.message
          .replace(/^Firebase:\s*/i, '')
          .replace(/\s*\(auth\/[^)]+\)\.?/i, '');
      }
      return 'Authentication failed. Please try again.';
    }
  }
}

export function toRegistryKey(raw: string): string {
  const collapsed = raw
    .trim()
    .replace(/^@/, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const encoded = collapsed.replace(
    /[^a-z0-9_-]/g,
    (ch) => `_${ch.codePointAt(0)?.toString(16)}_`
  );
  return (encoded || 'user').slice(0, 128);
}

/** Verify that both username and displayName are not already claimed by another user */
export async function ensureUniqueNamesAvailable(
  username: string,
  displayName: string,
  currentUid?: string
): Promise<void> {
  const cleanUsername = username.trim().replace(/^@/, '').slice(0, 64);
  const cleanDisplayName = displayName.trim().slice(0, 64);

  if (!cleanUsername) {
    throw new Error('Please enter a valid username.');
  }
  if (!cleanDisplayName) {
    throw new Error('Please enter a valid name.');
  }

  const usernameKey = toRegistryKey(cleanUsername);
  const nameKey = toRegistryKey(cleanDisplayName);

  let usernameSnap;
  try {
    usernameSnap = await getDoc(doc(db, 'usernames', usernameKey));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `usernames/${usernameKey}`);
  }
  if (usernameSnap.exists()) {
    const ownerUid = String(usernameSnap.data()?.uid || '');
    if (!currentUid || ownerUid !== currentUid) {
      throw new Error(
        'That username is already used in the game. Please choose another username.'
      );
    }
  }

  let nameSnap;
  try {
    nameSnap = await getDoc(doc(db, 'displayNames', nameKey));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `displayNames/${nameKey}`);
  }
  if (nameSnap.exists()) {
    const ownerUid = String(nameSnap.data()?.uid || '');
    if (!currentUid || ownerUid !== currentUid) {
      throw new Error(
        'That name is already used in the game. Please choose another name.'
      );
    }
  }
}

interface PendingSignupOverride {
  username: string;
  displayName: string;
  birthday: SignUpPayload['birthday'];
  gender: SignUpPayload['gender'];
  recoveryType: 'phone' | 'google';
  recoveryPhone?: string;
  recoveryGoogleEmail?: string;
  allowAutoSuffix?: boolean;
}

let pendingSignupOverride: PendingSignupOverride | null = null;
const ensureProfilePromises = new Map<string, Promise<void>>();

/** Ensure the user's Firestore root profile document exists with valid schema */
async function ensureUserProfileDoc(
  user: User,
  overrides?: Partial<PendingSignupOverride>
): Promise<void> {
  const existingPromise = ensureProfilePromises.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const run = (async () => {
    const mergedOverrides = overrides || pendingSignupOverride || undefined;
    const path = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    let snap;
    try {
      snap = await getDoc(userRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }

    if (!snap.exists()) {
      let cleanUsername =
        (
          mergedOverrides?.username ||
          deriveDisplayName(user.displayName, user.email)
        )
          .trim()
          .replace(/^@/, '')
          .slice(0, 64) || 'Creator';
      let cleanDisplayName =
        (mergedOverrides?.displayName || cleanUsername)
          .trim()
          .slice(0, 64) || cleanUsername;

      if (mergedOverrides?.allowAutoSuffix) {
        const suffix = user.uid.slice(0, 5).toLowerCase();
        try {
          const uSnap = await getDoc(
            doc(db, 'usernames', toRegistryKey(cleanUsername))
          );
          if (uSnap.exists() && uSnap.data()?.uid !== user.uid) {
            cleanUsername = `${cleanUsername.slice(0, 58)}_${suffix}`;
          }
          const dSnap = await getDoc(
            doc(db, 'displayNames', toRegistryKey(cleanDisplayName))
          );
          if (dSnap.exists() && dSnap.data()?.uid !== user.uid) {
            cleanDisplayName = `${cleanDisplayName.slice(0, 58)}_${suffix}`;
          }
        } catch {
          // Proceed and let atomic batch verify
        }
      }

      const usernameKey = toRegistryKey(cleanUsername);
      const nameKey = toRegistryKey(cleanDisplayName);

      try {
        const batch = writeBatch(db);
        batch.set(userRef, {
          uid: user.uid,
          username: cleanUsername,
          displayName: cleanDisplayName,
          email: user.email ? user.email.slice(0, 256) : null,
          robuxBalance: 0,
          isPremium: false,
          unlockedAvatarItems: [],
          redeemedPromoCodes: [],
          ...(mergedOverrides?.birthday
            ? {
                birthday: {
                  month: mergedOverrides.birthday.month.slice(0, 32),
                  day: mergedOverrides.birthday.day.slice(0, 8),
                  year: mergedOverrides.birthday.year.slice(0, 8),
                },
              }
            : {}),
          ...(mergedOverrides?.gender !== undefined
            ? { gender: mergedOverrides.gender }
            : {}),
          ...(mergedOverrides?.recoveryType
            ? { recoveryType: mergedOverrides.recoveryType }
            : {}),
          ...(mergedOverrides?.recoveryPhone
            ? { recoveryPhone: mergedOverrides.recoveryPhone.slice(0, 32) }
            : {}),
          ...(mergedOverrides?.recoveryGoogleEmail ||
          (mergedOverrides?.recoveryType === 'google' && user.email)
            ? {
                recoveryGoogleEmail: (
                  mergedOverrides?.recoveryGoogleEmail ||
                  user.email ||
                  ''
                ).slice(0, 256),
              }
            : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'usernames', usernameKey), {
          uid: user.uid,
          username: cleanUsername,
          createdAt: serverTimestamp(),
        });
        batch.set(doc(db, 'displayNames', nameKey), {
          uid: user.uid,
          displayName: cleanDisplayName,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        try {
          const retrySnap = await getDoc(userRef);
          if (retrySnap.exists()) {
            return;
          }
          const [uClaimSnap, dClaimSnap] = await Promise.all([
            getDoc(doc(db, 'usernames', usernameKey)),
            getDoc(doc(db, 'displayNames', nameKey)),
          ]);
          if (uClaimSnap.exists() && uClaimSnap.data()?.uid !== user.uid) {
            throw new Error(
              'That username is already used in the game. Please choose another username.'
            );
          }
          if (dClaimSnap.exists() && dClaimSnap.data()?.uid !== user.uid) {
            throw new Error(
              'That name is already used in the game. Please choose another name.'
            );
          }
        } catch (checkErr) {
          if (
            checkErr instanceof Error &&
            checkErr.message.includes('already used in the game')
          ) {
            throw checkErr;
          }
          // Fall through to structured error handler
        }
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      // Backfill uniqueness claims for pre-existing user profiles if absent
      const existingData = snap.data();
      const existingUsername = String(existingData.username || '')
        .trim()
        .replace(/^@/, '')
        .slice(0, 64);
      const existingDisplayName = String(existingData.displayName || '')
        .trim()
        .slice(0, 64);

      if (existingUsername) {
        const uRef = doc(db, 'usernames', toRegistryKey(existingUsername));
        try {
          const uSnap = await getDoc(uRef);
          if (!uSnap.exists()) {
            await setDoc(uRef, {
              uid: user.uid,
              username: existingUsername,
              createdAt: serverTimestamp(),
            });
          }
        } catch {
          // Non-fatal backfill
        }
      }
      if (existingDisplayName) {
        const dRef = doc(db, 'displayNames', toRegistryKey(existingDisplayName));
        try {
          const dSnap = await getDoc(dRef);
          if (!dSnap.exists()) {
            await setDoc(dRef, {
              uid: user.uid,
              displayName: existingDisplayName,
              createdAt: serverTimestamp(),
            });
          }
        } catch {
          // Non-fatal backfill
        }
      }
    }
  })();

  ensureProfilePromises.set(user.uid, run);
  try {
    await run;
  } finally {
    if (ensureProfilePromises.get(user.uid) === run) {
      ensureProfilePromises.delete(user.uid);
    }
  }
}

/** Subscribe to persistent Firebase Auth state changes */
export function subscribeAuthState(
  callback: (user: AuthSessionUser | null) => void
): () => void {
  return onAuthStateChanged(auth, (fbUser) => {
    callback(fbUser ? mapFirebaseUser(fbUser) : null);
  });
}

/** Sign in with Username/Email & Password */
export async function signInWithEmail(
  identifier: string,
  password: string
): Promise<AuthSessionUser> {
  const email = normalizeLoginIdentifier(identifier);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserProfileDoc(cred.user);
  return mapFirebaseUser(cred.user);
}

/** Create account with Username, DOB, Name, Password, and Phone or Google Recovery (no popup) */
export async function signUpWithDetails(
  payload: SignUpPayload
): Promise<AuthSessionUser> {
  const cleanUsername =
    payload.username.trim().replace(/^@/, '').slice(0, 64) || 'Creator';
  const cleanName = payload.name.trim().slice(0, 64) || cleanUsername;
  const cleanPhone = payload.recoveryPhone?.trim().slice(0, 32) || '';
  const cleanGoogleEmail = payload.recoveryEmail?.trim().slice(0, 256) || '';

  // Reject duplicate username or name before creating Firebase Auth account
  await ensureUniqueNamesAvailable(cleanUsername, cleanName);

  const accountEmail = normalizeLoginIdentifier(cleanUsername);

  pendingSignupOverride = {
    username: cleanUsername,
    displayName: cleanName,
    birthday: payload.birthday,
    gender: payload.gender,
    recoveryType: payload.recoveryType,
    ...(payload.recoveryType === 'phone' && cleanPhone
      ? { recoveryPhone: cleanPhone }
      : {}),
    ...(payload.recoveryType === 'google' && cleanGoogleEmail
      ? { recoveryGoogleEmail: cleanGoogleEmail }
      : {}),
  };

  let createdUser: User | null = null;
  try {
    const cred = await createUserWithEmailAndPassword(
      auth,
      accountEmail,
      payload.password
    );
    createdUser = cred.user;

    await updateProfile(cred.user, {
      displayName: cleanUsername,
    });

    await ensureUserProfileDoc(cred.user, pendingSignupOverride);

    return {
      uid: cred.user.uid,
      email: cred.user.email,
      displayName: cleanUsername,
    };
  } catch (err) {
    if (createdUser) {
      await createdUser.delete().catch(() => {
        // Ignore cleanup errors if auth state changed
      });
    }
    throw err;
  } finally {
    pendingSignupOverride = null;
  }
}

/** Recover an account using its linked Google Account */
export async function recoverWithGoogleAccount(): Promise<AuthSessionUser> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  await ensureUserProfileDoc(cred.user, {
    recoveryType: 'google',
    recoveryGoogleEmail: cred.user.email || '',
    allowAutoSuffix: true,
  });
  return mapFirebaseUser(cred.user);
}

/** Link a Google account for recovery on an already signed-in account */
export async function linkGoogleRecoveryForCurrentUser(): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('You must be signed in to link a recovery Google account.');
  }

  const existingGoogle = currentUser.providerData.find(
    (p) => p.providerId === 'google.com'
  );
  if (existingGoogle?.email) {
    await syncRemoteUserProfile(currentUser.uid, {
      recoveryType: 'google',
      recoveryGoogleEmail: existingGoogle.email,
    });
    return existingGoogle.email;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await linkWithPopup(currentUser, provider);
  const linkedEmail =
    cred.user.providerData.find((p) => p.providerId === 'google.com')?.email ||
    cred.user.email ||
    '';

  await syncRemoteUserProfile(currentUser.uid, {
    recoveryType: 'google',
    recoveryGoogleEmail: linkedEmail,
  });
  return linkedEmail;
}

/** Trigger Firebase password reset email */
export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

/** Log out current user */
export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

/** Load user profile, economy, avatar config, experiences, friends, and transactions from Firestore */
export async function loadRemoteUserWorkspace(
  uid: string
): Promise<UserWorkspaceState | null> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid) return null;

  await ensureUserProfileDoc(currentUser);

  const userPath = `users/${uid}`;
  let userSnap;
  try {
    userSnap = await getDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  const data = userSnap.exists() ? userSnap.data() : {};

  // Load user's experiences
  const expPath = `users/${uid}/experiences`;
  let expSnap;
  try {
    expSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'experiences'),
        where('ownerId', '==', uid),
        limit(50)
      )
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, expPath);
  }

  const experiences: Experience[] = expSnap.docs
    .map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        title: String(raw.title || 'Untitled Experience'),
        description: String(raw.description || ''),
        creator: String(raw.creator || data.username || 'Creator'),
        genre: (raw.genre as ExperienceGenre) || 'Building',
        category: (raw.category as DiscoverCategory) || 'Up-and-Coming',
        thumbnailUrl: String(raw.thumbnailUrl || ''),
        accentColor: String(raw.accentColor || '#00b06f'),
        externalUrl: String(raw.externalUrl || ''),
        isPublic: Boolean(raw.isPublic ?? true),
        likes: Number(raw.likes || 0),
        dislikes: Number(raw.dislikes || 0),
        favorites: Number(raw.favorites || 0),
        visits: Number(raw.visits || 0),
        activePlayers: Number(raw.activePlayers || 0),
        isFavorited: Boolean(raw.isFavorited),
        userVote:
          raw.userVote === 'up' || raw.userVote === 'down'
            ? raw.userVote
            : null,
        createdAt: String(raw.createdAtLabel || ''),
        updatedAt: String(raw.updatedAtLabel || ''),
        _sortMs:
          raw.createdAt && typeof raw.createdAt.toMillis === 'function'
            ? raw.createdAt.toMillis()
            : 0,
      };
    })
    .sort((a, b) => b._sortMs - a._sortMs)
    .map(({ _sortMs: _, ...rest }) => rest);

  // Load user's friends
  const friendPath = `users/${uid}/friends`;
  let friendSnap;
  try {
    friendSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'friends'),
        where('ownerId', '==', uid),
        limit(50)
      )
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, friendPath);
  }

  const friends: FriendItem[] = friendSnap.docs.map((d) => {
    const raw = d.data();
    return {
      id: d.id,
      username: String(raw.username || ''),
      displayName: String(raw.displayName || ''),
      avatarColor: String(raw.avatarColor || '#d4d4d8'),
    };
  });

  // Load user's Robux transactions
  const txPath = 'transactions';
  let txSnap;
  try {
    txSnap = await getDocs(
      query(
        collection(db, 'transactions'),
        where('uid', '==', uid),
        limit(50)
      )
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, txPath);
  }

  const transactions: RobuxTransaction[] = txSnap.docs
    .map((d) => {
      const raw = d.data();
      return {
        id: d.id,
        txCode: String(raw.txCode || d.id),
        date: String(raw.date || ''),
        packageTitle: String(raw.packageTitle || ''),
        robuxAmount: Number(raw.robuxAmount || 0),
        price: String(raw.price || '$0.00'),
        paymentMethod: String(raw.paymentMethod || ''),
        type: (raw.type as RobuxTransaction['type']) || 'purchase',
        _sortTs: Number(raw.sortTs || 0),
      };
    })
    .sort((a, b) => b._sortTs - a._sortTs)
    .map(({ _sortTs: _, ...rest }) => rest);

  return {
    username: String(
      data.username || deriveDisplayName(currentUser.displayName, currentUser.email)
    ),
    displayName: String(
      data.displayName ||
        deriveDisplayName(currentUser.displayName, currentUser.email)
    ),
    robuxBalance:
      typeof data.robuxBalance === 'number' ? data.robuxBalance : 0,
    isPremium: Boolean(data.isPremium),
    unlockedAvatarItems: Array.isArray(data.unlockedAvatarItems)
      ? (data.unlockedAvatarItems as string[])
      : [],
    redeemedPromoCodes: Array.isArray(data.redeemedPromoCodes)
      ? (data.redeemedPromoCodes as string[])
      : [],
    recoveryType:
      data.recoveryType === 'phone' || data.recoveryType === 'google'
        ? data.recoveryType
        : undefined,
    recoveryPhone:
      typeof data.recoveryPhone === 'string' ? data.recoveryPhone : undefined,
    recoveryGoogleEmail:
      typeof data.recoveryGoogleEmail === 'string'
        ? data.recoveryGoogleEmail
        : undefined,
    avatarConfig:
      data.avatarConfig && typeof data.avatarConfig === 'object'
        ? (data.avatarConfig as AvatarConfig)
        : undefined,
    experiences,
    friends,
    transactions,
  };
}

/** Update user profile, recovery, economy, or avatar fields on users/{uid} */
export async function syncRemoteUserProfile(
  uid: string,
  patch: {
    username?: string;
    displayName?: string;
    recoveryType?: 'phone' | 'google';
    recoveryPhone?: string | null;
    recoveryGoogleEmail?: string | null;
    robuxBalance?: number;
    isPremium?: boolean;
    unlockedAvatarItems?: string[];
    redeemedPromoCodes?: string[];
    avatarConfig?: AvatarConfig;
  }
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.username !== undefined) {
    payload.username =
      patch.username.trim().replace(/^@/, '').slice(0, 64) || 'Creator';
  }
  if (patch.displayName !== undefined) {
    payload.displayName = patch.displayName.trim().slice(0, 64) || 'Creator';
  }
  if (patch.recoveryType !== undefined) {
    payload.recoveryType = patch.recoveryType;
  }
  if (patch.recoveryPhone !== undefined) {
    payload.recoveryPhone = patch.recoveryPhone
      ? patch.recoveryPhone.trim().slice(0, 32)
      : null;
  }
  if (patch.recoveryGoogleEmail !== undefined) {
    payload.recoveryGoogleEmail = patch.recoveryGoogleEmail
      ? patch.recoveryGoogleEmail.trim().slice(0, 256)
      : null;
  }
  if (patch.robuxBalance !== undefined) {
    payload.robuxBalance = Math.max(0, Math.min(100000000, patch.robuxBalance));
  }
  if (patch.isPremium !== undefined) {
    payload.isPremium = Boolean(patch.isPremium);
  }
  if (patch.unlockedAvatarItems !== undefined) {
    payload.unlockedAvatarItems = patch.unlockedAvatarItems
      .slice(0, 25)
      .map((item) => item.slice(0, 128));
  }
  if (patch.redeemedPromoCodes !== undefined) {
    payload.redeemedPromoCodes = patch.redeemedPromoCodes
      .slice(0, 25)
      .map((code) => code.slice(0, 128));
  }
  if (patch.avatarConfig !== undefined) {
    payload.avatarConfig = {
      rig: patch.avatarConfig.rig,
      skinColor: patch.avatarConfig.skinColor.slice(0, 32),
      shirtColor: patch.avatarConfig.shirtColor.slice(0, 32),
      pantsColor: patch.avatarConfig.pantsColor.slice(0, 32),
      showFace: Boolean(patch.avatarConfig.showFace),
      accessory: patch.avatarConfig.accessory,
      animation: patch.avatarConfig.animation,
      heightScale: patch.avatarConfig.heightScale,
      widthScale: patch.avatarConfig.widthScale,
      headScale: patch.avatarConfig.headScale,
    };
  }

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/** Atomically update username, displayName, and recovery info while enforcing uniqueness */
export async function updateAccountWithUniqueNames(
  uid: string,
  prev: { username: string; displayName: string },
  next: {
    username: string;
    displayName: string;
    recoveryType?: 'phone' | 'google';
    recoveryPhone?: string;
    recoveryGoogleEmail?: string;
  }
): Promise<{ username: string; displayName: string }> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('You must be signed in to update account settings.');
  }

  const cleanUsername = next.username.trim().replace(/^@/, '').slice(0, 64);
  const cleanDisplayName = next.displayName.trim().slice(0, 64);

  if (cleanUsername.length < 3) {
    throw new Error('Username must be at least 3 characters.');
  }
  if (cleanDisplayName.length < 2) {
    throw new Error('Name must be at least 2 characters.');
  }

  const oldUsernameKey = toRegistryKey(prev.username);
  const newUsernameKey = toRegistryKey(cleanUsername);
  const oldNameKey = toRegistryKey(prev.displayName);
  const newNameKey = toRegistryKey(cleanDisplayName);

  const oldURef = doc(db, 'usernames', oldUsernameKey);
  const newURef = doc(db, 'usernames', newUsernameKey);
  const oldDRef = doc(db, 'displayNames', oldNameKey);
  const newDRef = doc(db, 'displayNames', newNameKey);

  const [oldUSnap, newUSnap, oldDSnap, newDSnap] = await Promise.all([
    getDoc(oldURef).catch((err) =>
      handleFirestoreError(err, OperationType.GET, `usernames/${oldUsernameKey}`)
    ),
    oldUsernameKey === newUsernameKey
      ? Promise.resolve(null)
      : getDoc(newURef).catch((err) =>
          handleFirestoreError(
            err,
            OperationType.GET,
            `usernames/${newUsernameKey}`
          )
        ),
    getDoc(oldDRef).catch((err) =>
      handleFirestoreError(err, OperationType.GET, `displayNames/${oldNameKey}`)
    ),
    oldNameKey === newNameKey
      ? Promise.resolve(null)
      : getDoc(newDRef).catch((err) =>
          handleFirestoreError(
            err,
            OperationType.GET,
            `displayNames/${newNameKey}`
          )
        ),
  ]);

  const targetUSnap = newUSnap ?? oldUSnap;
  if (targetUSnap.exists() && String(targetUSnap.data()?.uid || '') !== uid) {
    throw new Error(
      'That username is already used in the game. Please choose another username.'
    );
  }

  const targetDSnap = newDSnap ?? oldDSnap;
  if (targetDSnap.exists() && String(targetDSnap.data()?.uid || '') !== uid) {
    throw new Error(
      'That name is already used in the game. Please choose another name.'
    );
  }

  const batch = writeBatch(db);

  if (
    oldUsernameKey !== newUsernameKey &&
    oldUSnap.exists() &&
    String(oldUSnap.data()?.uid || '') === uid
  ) {
    batch.delete(oldURef);
  }
  if (!targetUSnap.exists()) {
    batch.set(newURef, {
      uid,
      username: cleanUsername,
      createdAt: serverTimestamp(),
    });
  }

  if (
    oldNameKey !== newNameKey &&
    oldDSnap.exists() &&
    String(oldDSnap.data()?.uid || '') === uid
  ) {
    batch.delete(oldDRef);
  }
  if (!targetDSnap.exists()) {
    batch.set(newDRef, {
      uid,
      displayName: cleanDisplayName,
      createdAt: serverTimestamp(),
    });
  }

  const cleanPhone = next.recoveryPhone?.trim().slice(0, 32) || null;
  const cleanGoogle = next.recoveryGoogleEmail?.trim().slice(0, 256) || null;

  batch.update(doc(db, 'users', uid), {
    username: cleanUsername,
    displayName: cleanDisplayName,
    recoveryType: next.recoveryType ?? null,
    recoveryPhone: cleanPhone,
    recoveryGoogleEmail: cleanGoogle,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }

  if (cleanUsername !== prev.username && auth.currentUser) {
    await updateProfile(auth.currentUser, {
      displayName: cleanUsername,
    }).catch(() => {
      // Non-fatal profile sync
    });
  }

  return {
    username: cleanUsername,
    displayName: cleanDisplayName,
  };
}

/** Save a newly created experience to users/{uid}/experiences/{expId} */
export async function saveRemoteExperience(
  uid: string,
  exp: Experience
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `users/${uid}/experiences/${exp.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'experiences', exp.id), {
      id: exp.id,
      ownerId: uid,
      title: exp.title.slice(0, 120),
      description: exp.description.slice(0, 1000),
      creator: exp.creator.slice(0, 64),
      genre: exp.genre.slice(0, 32),
      category: exp.category.slice(0, 32),
      thumbnailUrl: exp.thumbnailUrl.slice(0, 500),
      accentColor: exp.accentColor.slice(0, 32),
      externalUrl: exp.externalUrl.slice(0, 500),
      isPublic: Boolean(exp.isPublic),
      likes: exp.likes,
      dislikes: exp.dislikes,
      favorites: exp.favorites,
      visits: exp.visits,
      activePlayers: exp.activePlayers,
      isFavorited: Boolean(exp.isFavorited),
      userVote: exp.userVote,
      createdAtLabel: exp.createdAt.slice(0, 32),
      updatedAtLabel: exp.updatedAt.slice(0, 32),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

/** Update experience visibility, favorite, or vote in Firestore */
export async function updateRemoteExperience(
  uid: string,
  expId: string,
  patch:
    | { isPublic: boolean }
    | { isFavorited: boolean; favorites: number }
    | { likes: number; dislikes: number; userVote: 'up' | 'down' | null }
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `users/${uid}/experiences/${expId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'experiences', expId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/** Delete experience from Firestore */
export async function deleteRemoteExperience(
  uid: string,
  expId: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `users/${uid}/experiences/${expId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'experiences', expId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/** Save friend slot to users/{uid}/friends/{friendId} */
export async function saveRemoteFriend(
  uid: string,
  friend: FriendItem
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `users/${uid}/friends/${friend.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'friends', friend.id), {
      id: friend.id,
      ownerId: uid,
      username: friend.username.slice(0, 64),
      displayName: friend.displayName.slice(0, 64),
      avatarColor: friend.avatarColor.slice(0, 32),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

/** Delete friend slot from Firestore */
export async function deleteRemoteFriend(
  uid: string,
  friendId: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `users/${uid}/friends/${friendId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'friends', friendId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/** Record immutable transaction receipt to Firestore transactions/{txId} */
export async function recordRemoteTransaction(
  uid: string,
  tx: RobuxTransaction
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `transactions/${tx.id}`;
  try {
    await setDoc(doc(db, 'transactions', tx.id), {
      uid,
      txCode: tx.txCode.slice(0, 64),
      date: tx.date.slice(0, 64),
      packageTitle: tx.packageTitle.slice(0, 160),
      robuxAmount: tx.robuxAmount,
      price: tx.price.slice(0, 32),
      paymentMethod: tx.paymentMethod.slice(0, 64),
      type: tx.type,
      sortTs: Date.now(),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
