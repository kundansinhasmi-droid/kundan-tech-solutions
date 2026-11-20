import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, UserRole } from '../types';
import { sanitizeText } from '../utils/validation';

const BOOTSTRAPPED_ADMIN_EMAIL = 'kundansinhasmi@gmail.com';

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(
  firebaseUser: User,
  preferredRole: UserRole = UserRole.CUSTOMER,
  fullNameOverride?: string,
  phoneOverride?: string
): Promise<UserProfile> {
  const path = `users/${firebaseUser.uid}`;
  const existing = await fetchUserProfile(firebaseUser.uid);
  if (existing) {
    return existing;
  }

  const isBootstrappedAdmin =
    firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL &&
    firebaseUser.emailVerified === true;

  const safeRole = isBootstrappedAdmin
    ? UserRole.SUPER_ADMIN
    : preferredRole === UserRole.STORE_OWNER
      ? UserRole.STORE_OWNER
      : UserRole.CUSTOMER;

  const displayName = sanitizeText(
    fullNameOverride || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
    100
  );

  const profilePayload = {
    uid: firebaseUser.uid,
    fullName: displayName || 'User',
    email: sanitizeText(firebaseUser.email || 'user@example.com', 150),
    phone: sanitizeText(phoneOverride || firebaseUser.phoneNumber || '', 20),
    role: safeRole,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', firebaseUser.uid), profilePayload);
    const created = await fetchUserProfile(firebaseUser.uid);
    if (!created) {
      throw new Error('Failed to load created user profile.');
    }
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function signInWithGoogle(
  preferredRole: UserRole = UserRole.CUSTOMER
): Promise<UserProfile> {
  const result = await signInWithPopup(auth, googleProvider);
  return ensureUserProfile(result.user, preferredRole);
}

export async function registerWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  role: UserRole.CUSTOMER | UserRole.STORE_OWNER;
}): Promise<UserProfile> {
  const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
  await updateProfile(cred.user, { displayName: sanitizeText(params.fullName, 100) });
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Non-blocking: verification email best-effort
  }
  return ensureUserProfile(cred.user, params.role, params.fullName, params.phone);
}

export async function loginWithEmail(email: string, password: string): Promise<UserProfile> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return ensureUserProfile(cred.user, UserRole.CUSTOMER);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function updateOwnProfile(
  uid: string,
  updates: { fullName: string; phone: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: sanitizeText(updates.fullName, 100),
      phone: sanitizeText(updates.phone, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
