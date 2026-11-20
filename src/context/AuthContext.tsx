import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { ensureUserProfile, fetchUserProfile, logoutUser } from '../services/authService';
import { UserProfile, UserRole } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isSuperAdmin: boolean;
  isStoreOwner: boolean;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadProfile = async (user: User | null) => {
    if (!user) {
      setProfile(null);
      return;
    }
    try {
      const existing = await fetchUserProfile(user.uid);
      if (existing) {
        setProfile(existing);
      } else {
        const created = await ensureUserProfile(user, UserRole.CUSTOMER);
        setProfile(created);
      }
    } catch (err) {
      console.error('Failed to sync user profile:', err);
      setProfile(null);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await loadProfile(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const refreshProfile = async () => {
    if (firebaseUser) {
      await loadProfile(firebaseUser);
    }
  };

  const logout = async () => {
    await logoutUser();
    setFirebaseUser(null);
    setProfile(null);
  };

  const isSuperAdmin =
    Boolean(profile?.isActive !== false) &&
    (profile?.role === UserRole.SUPER_ADMIN ||
      (firebaseUser?.email?.toLowerCase() === 'kundansinhasmi@gmail.com' &&
        firebaseUser?.emailVerified === true));

  const isStoreOwner =
    Boolean(profile?.isActive !== false) &&
    (profile?.role === UserRole.STORE_OWNER || isSuperAdmin);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        isSuperAdmin,
        isStoreOwner,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
