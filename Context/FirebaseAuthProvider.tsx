"use client";

import React, { createContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";

type SignUpParams = {
  name: string;
  email: string;
  password: string;
};

type SignOutParams = {
  redirectTo?: string;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (params: SignUpParams) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: (options?: SignOutParams) => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  deleteCurrentUser: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

async function syncBackendUser(
  firebaseUser: User,
  explicitName?: string,
): Promise<void> {
  try {
    const token = await firebaseUser.getIdToken();
    await fetch("/api/profile", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: explicitName ?? firebaseUser.displayName ?? "",
        image: firebaseUser.photoURL ?? "",
      }),
    });
  } catch (err) {
    console.error("Failed to sync user profile:", err);
  }
}

export default function FirebaseAuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setProfileVersion] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser) {
        await syncBackendUser(nextUser);
      }
      setUser(nextUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    await syncBackendUser(credential.user);
  };

  const signUpWithEmail = async ({ name, email, password }: SignUpParams) => {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password,
    );
    await updateProfile(credential.user, { displayName: name });
    setProfileVersion((v) => v + 1);
    await syncBackendUser(credential.user, name);
  };

  const signInWithGoogle = async () => {
    const credential = await signInWithPopup(auth, googleProvider);
    await syncBackendUser(credential.user);
  };

  const signOut = async ({ redirectTo = "/login" }: SignOutParams = {}) => {
    await firebaseSignOut(auth);
    router.push(redirectTo);
  };

  const updateDisplayName = async (name: string) => {
    if (!auth.currentUser) {
      throw new Error("No authenticated user");
    }

    await updateProfile(auth.currentUser, { displayName: name });
    setProfileVersion((v) => v + 1);
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string,
  ) => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      throw new Error("No authenticated user");
    }

    const credential = EmailAuthProvider.credential(
      currentUser.email,
      currentPassword,
    );
    await reauthenticateWithCredential(currentUser, credential);
    await updatePassword(currentUser, newPassword);
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const deleteCurrentUser = async () => {
    if (!auth.currentUser) {
      throw new Error("No authenticated user");
    }

    await deleteUser(auth.currentUser);
  };

  const value: AuthContextValue = {
    user,
    loading,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
    updateDisplayName,
    changePassword,
    sendPasswordReset,
    deleteCurrentUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
