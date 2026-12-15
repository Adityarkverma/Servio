"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";

export const SignUp = () => {
  const router = useRouter();
  const { signUpWithEmail, signInWithGoogle } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const getRedirectUrl = () => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      return params.get("redirect_url") || "/";
    }
    return "/";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      await signUpWithEmail({ name, email, password });
      router.push(getRedirectUrl());
    } catch (err) {
      setError(err.message || "Failed to create account");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = () => {
    signInWithGoogle(getRedirectUrl());
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xl p-5 sm:p-8">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
          Create an account
        </h1>
        <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
          Join Servio to start creating custom AI recipes
        </p>
      </div>

      {/* Google OAuth Button */}
      <button
        onClick={handleGoogleSignUp}
        type="button"
        disabled={loading}
        className="w-full h-11 border border-stone-300 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 hover:border-stone-400 dark:hover:border-stone-600 rounded-xl flex items-center justify-center gap-3 text-sm font-medium text-stone-700 dark:text-stone-200 transition-all shadow-sm cursor-pointer disabled:opacity-60"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          />
        </svg>
        Continue with Google
      </button>

      {/* Divider */}
      <div className="relative flex py-5 items-center">
        <div className="flex-grow border-t border-stone-200 dark:border-stone-800"></div>
        <span className="flex-shrink mx-4 text-xs uppercase font-medium text-stone-400 dark:text-stone-500">
          or
        </span>
        <div className="flex-grow border-t border-stone-200 dark:border-stone-800"></div>
      </div>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl px-3.5 py-2.5 mb-4">
          {error}
        </p>
      )}

      {/* Registration Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wide mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="John Doe"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm text-stone-900 dark:text-stone-100 transition-all placeholder:text-stone-400 dark:placeholder:text-stone-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wide mb-1.5">
            Email address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm text-stone-900 dark:text-stone-100 transition-all placeholder:text-stone-400 dark:placeholder:text-stone-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wide mb-1.5">
            Password
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm text-stone-900 dark:text-stone-100 transition-all placeholder:text-stone-400 dark:placeholder:text-stone-500"
          />
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
            Must be at least 8 characters
          </p>
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={loading}
          className="w-full h-11 rounded-xl font-semibold shadow-md mt-2 cursor-pointer"
        >
          {loading ? "Creating account..." : "Get Started"}
        </Button>
      </form>

      {/* Switch to Sign In */}
      <div className="mt-6 text-center text-sm text-stone-600 dark:text-stone-400">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="font-semibold text-orange-600 hover:text-orange-700 hover:underline"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
};
