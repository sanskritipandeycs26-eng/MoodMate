import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { DEFAULT_PREFERENCES } from '../data/demoStore';
import { PrivacyPreferences, UserProfile, UserRole } from '../types/moodmate';
import { handleFirestoreError, OperationType } from './firestoreErrors';

export interface FirestoreUserRecord {
  name: string;
  email: string;
  createdAt: string;
  role?: UserRole;
}

function deriveFallbackName(user: User): string {
  if (user.displayName?.trim()) {
    return user.displayName.trim();
  }
  const emailPrefix = user.email?.split('@')[0] ?? '';
  if (!emailPrefix) return 'MoodMate Member';
  return (
    emailPrefix
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim() || 'MoodMate Member'
  );
}

export function getFirebaseAuthErrorMessage(
  err: unknown,
  mode: 'login' | 'signup'
): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const rawMessage = err instanceof Error ? err.message : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase. Check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Authentication yet.';
    default:
      if (rawMessage.includes('permission-denied') || rawMessage.includes('Missing or insufficient permissions')) {
        return mode === 'signup'
          ? 'Your account was created, but Firestore denied saving your profile under users/{userId}. Please check your Firestore security rules.'
          : 'Unable to read your user profile from Firestore due to security rules.';
      }
      if (mode === 'signup') {
        return 'Could not create your account right now. Please try again.';
      }
      return 'Could not sign in right now. Please check your credentials and try again.';
  }
}

export async function registerUserWithEmail(params: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<UserProfile> {
  const cleanName = params.name.trim();
  const cleanEmail = params.email.trim().toLowerCase();
  const createdAt = new Date().toISOString();

  const credential = await createUserWithEmailAndPassword(
    auth,
    cleanEmail,
    params.password
  );

  await updateProfile(credential.user, { displayName: cleanName });

  const userDocPath = `users/${credential.user.uid}`;
  const record: FirestoreUserRecord = {
    name: cleanName,
    email: cleanEmail,
    createdAt,
    role: params.role,
  };

  try {
    await setDoc(doc(db, 'users', credential.user.uid), record);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userDocPath);
  }

  return {
    name: cleanName,
    email: cleanEmail,
    role: params.role,
    isAuthenticated: true,
    isDemoAccount: false,
    createdAt,
  };
}

export async function loginUserWithEmail(params: {
  email: string;
  password: string;
}): Promise<UserProfile> {
  const cleanEmail = params.email.trim().toLowerCase();
  const credential = await signInWithEmailAndPassword(
    auth,
    cleanEmail,
    params.password
  );
  return loadUserProfileFromFirestore(credential.user);
}

export async function loadUserProfileFromFirestore(
  user: User,
  fallbackRole: UserRole = 'Both'
): Promise<UserProfile> {
  const userDocPath = `users/${user.uid}`;
  let record: Partial<FirestoreUserRecord> | null = null;

  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
      record = snap.data() as Partial<FirestoreUserRecord>;
    }
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, userDocPath);
    } catch {
      // Fall back gracefully to Firebase Auth user metadata if Firestore read fails
    }
  }

  const resolvedName = record?.name?.trim() || deriveFallbackName(user);
  const resolvedEmail = record?.email?.trim() || user.email || '';
  const resolvedCreatedAt =
    record?.createdAt ||
    user.metadata.creationTime ||
    new Date().toISOString();
  const resolvedRole: UserRole =
    record?.role === 'Student' ||
    record?.role === 'Working Adult' ||
    record?.role === 'Both'
      ? record.role
      : fallbackRole;

  return {
    name: resolvedName,
    email: resolvedEmail,
    role: resolvedRole,
    isAuthenticated: true,
    isDemoAccount: false,
    createdAt: resolvedCreatedAt,
  };
}

export async function updateFirestoreUserProfile(
  uid: string,
  updates: { name?: string; role?: UserRole }
): Promise<void> {
  const userDocPath = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), updates, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userDocPath);
  }
}

export async function logoutFirebaseUser(): Promise<void> {
  await signOut(auth);
}

export async function loadUserSettingsFromFirestore(uid: string): Promise<{
  preferences: PrivacyPreferences;
  weeklyTakeaway: string;
}> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      return {
        preferences: { ...DEFAULT_PREFERENCES },
        weeklyTakeaway: '',
      };
    }
    const data = snap.data() as {
      preferences?: Partial<PrivacyPreferences>;
      weeklyTakeaway?: unknown;
    };
    return {
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(data.preferences ?? {}),
      },
      weeklyTakeaway:
        typeof data.weeklyTakeaway === 'string' ? data.weeklyTakeaway : '',
    };
  } catch {
    return {
      preferences: { ...DEFAULT_PREFERENCES },
      weeklyTakeaway: '',
    };
  }
}
