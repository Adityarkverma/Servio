"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

const API_URL =
  typeof window !== "undefined"
    ? ""
    : process.env.NEXT_PUBLIC_API_URL || "https://servio-g4i9.onrender.com";

const AuthContext = createContext({
  user: null,
  isLoaded: false,
  signInWithEmail: async () => {},
  signUpWithEmail: async () => {},
  signInWithGoogle: () => {},
  updateProfile: async () => {},
  changePassword: async () => {},
  deleteAccount: async () => {},
  signOut: async () => {},
});

const authRequest = async (path, options = {}) => {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Fetch real user from Express + Neon on mount
  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/me`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      } finally {
        setIsLoaded(true);
      }
    };
    fetchMe();
  }, []);

  const signInWithEmail = async ({ email, password }) => {
    const data = await authRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setUser(data.user);
    return data.user;
  };

  const signUpWithEmail = async ({ name, email, password }) => {
    const data = await authRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    setUser(data.user);
    return data.user;
  };

  const signInWithGoogle = (redirectUrl = "/") => {
    window.location.href = `${API_URL}/api/auth/google?redirect_url=${encodeURIComponent(
      redirectUrl
    )}`;
  };

  const updateProfile = async ({ firstName, lastName, imageUrl }) => {
    const data = await authRequest("/api/auth/profile", {
      method: "PATCH",
      body: JSON.stringify({ firstName, lastName, imageUrl }),
    });
    setUser(data.user);
    return data;
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    const data = await authRequest("/api/auth/password", {
      method: "PATCH",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (data.user) {
      setUser(data.user);
    }
    return data;
  };

  const deleteAccount = async ({ password, confirmation }) => {
    await authRequest("/api/auth/account", {
      method: "DELETE",
      body: JSON.stringify({ password, confirmation }),
    });
    setUser(null);
    window.location.href = "/";
  };

  const signOut = async () => {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    setUser(null);
    window.location.href = "/";
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoaded,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        updateProfile,
        changePassword,
        deleteAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
