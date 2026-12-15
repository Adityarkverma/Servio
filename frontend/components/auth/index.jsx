"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useAuth } from "@/context/auth-context";
import { LogOut, User as UserIcon, Settings, Sun, Moon } from "lucide-react";

export { SignIn } from "./SignIn";
export { SignUp } from "./SignUp";

/**
 * SignedIn: Only renders children if the user is authenticated.
 */
export const SignedIn = ({ children }) => {
  const { user } = useAuth();
  if (!user) return null;
  return <>{children}</>;
};

/**
 * SignedOut: Only renders children if there is NO authenticated user.
 */
export const SignedOut = ({ children }) => {
  const { user } = useAuth();
  if (user) return null;
  return <>{children}</>;
};

/**
 * SignInButton: Wraps your button/link and navigates to the sign-in page.
 */
export const SignInButton = ({ children, mode }) => {
  const router = useRouter();

  const handleClick = (e) => {
    children?.props?.onClick?.(e);
    router.push("/sign-in");
  };

  if (React.isValidElement(children)) {
    return React.cloneElement(children, {
      onClick: handleClick,
    });
  }

  return (
    <button onClick={handleClick} type="button">
      {children || "Sign In"}
    </button>
  );
};

/**
 * SignUpButton: Wraps your button/link and navigates to the sign-up page.
 */
export const SignUpButton = ({ children }) => {
  const router = useRouter();

  const handleClick = (e) => {
    children?.props?.onClick?.(e);
    router.push("/sign-up");
  };

  if (React.isValidElement(children)) {
    return React.cloneElement(children, {
      onClick: handleClick,
    });
  }

  return (
    <button onClick={handleClick} type="button">
      {children || "Sign Up"}
    </button>
  );
};

/**
 * UserAvatar: Renders user profile photo with no-referrer policy (fixes Google CDN 403s)
 * and falls back cleanly to user initials or an icon if the image is missing or fails to load.
 */
export const UserAvatar = ({ user, className = "w-10 h-10", textClassName = "text-sm" }) => {
  const [failedUrl, setFailedUrl] = useState(null);
  const avatarUrl = user?.avatar || user?.imageUrl;
  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl;

  const initials = [user?.firstName?.[0], user?.lastName?.[0]]
    .filter(Boolean)
    .join("")
    .toUpperCase() || user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase();

  return (
    <div
      className={`${className} rounded-full overflow-hidden border border-stone-200 dark:border-stone-700 bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 font-semibold flex items-center justify-center shrink-0 select-none`}
    >
      {showImage ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={avatarUrl}
          alt={user?.name || "User Avatar"}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(avatarUrl)}
          className="w-full h-full object-cover object-center"
        />
      ) : initials ? (
        <span className={textClassName}>{initials}</span>
      ) : (
        <UserIcon className="w-1/2 h-1/2 text-orange-600" />
      )}
    </div>
  );
};

/**
 * UserButton: Replaces Clerk's <UserButton />.
 * Displays user avatar with a dropdown matching Clerk's design.
 */
export const UserButton = ({ children }) => {
  const { user, signOut } = useAuth();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  const currentTheme = resolvedTheme || theme || "light";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="rounded-full hover:ring-2 hover:ring-orange-500/40 focus:outline-none focus:ring-2 focus:ring-orange-500/30 transition-all cursor-pointer shadow-sm shrink-0"
        title={user.name || user.email}
      >
        <UserAvatar user={user} className="w-9 h-9 sm:w-10 sm:h-10" textClassName="text-xs sm:text-sm" />
      </button>

      {isOpen && (
        <>
          {/* Backdrop to close menu on outside click */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown Menu */}
          <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-[280px] sm:max-w-none sm:w-72 bg-white dark:bg-stone-900 rounded-2xl shadow-xl border border-stone-200/80 dark:border-stone-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
            {/* User Header */}
            <div className="px-4 py-3 flex items-center gap-3">
              <UserAvatar user={user} className="w-10 h-10" textClassName="text-sm" />
              <div className="flex flex-col min-w-0">
                <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                  {user.name}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate">{user.email}</p>
              </div>
            </div>

            <div className="h-px bg-stone-100 dark:bg-stone-800 my-1" />

            {/* Menu items */}
            <div className="py-1">
              {/* Custom MenuItems (e.g. 1. My Recipes, 2. My Pantry) */}
              <div onClick={() => setIsOpen(false)} className="contents">
                {children}
              </div>

              {/* Theme selector above Manage account */}
              <div className="px-4 py-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 text-sm font-medium text-stone-700 dark:text-stone-200">
                  {currentTheme === "dark" ? (
                    <Moon className="w-4 h-4 text-stone-500 dark:text-stone-400 shrink-0" />
                  ) : (
                    <Sun className="w-4 h-4 text-stone-500 dark:text-stone-400 shrink-0" />
                  )}
                  <span>Theme</span>
                </div>
                <div
                  role="group"
                  aria-label="Theme"
                  className="inline-flex items-center rounded-lg bg-stone-100 dark:bg-stone-800 p-0.5 border border-stone-200 dark:border-stone-700"
                >
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    aria-pressed={currentTheme === "light"}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      currentTheme === "light"
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200"
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Light</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    aria-pressed={currentTheme === "dark"}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      currentTheme === "dark"
                        ? "bg-stone-900 text-stone-100 shadow-xs"
                        : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200"
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Dark</span>
                  </button>
                </div>
              </div>

              {/* 3rd place: Manage account */}
              <Link
                href="/profile"
                onClick={() => setIsOpen(false)}
                className="w-full px-4 py-2.5 text-left text-sm font-medium text-stone-700 dark:text-stone-200 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4 text-stone-500 dark:text-stone-400 shrink-0" />
                <span>Manage account</span>
              </Link>

              {/* 4th place: Sign out */}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  signOut();
                }}
                className="w-full px-4 py-2.5 text-left text-sm font-medium text-stone-700 dark:text-stone-200 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-stone-500 dark:text-stone-400 shrink-0" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const MenuItems = ({ children }) => <>{children}</>;
MenuItems.displayName = "UserButton.MenuItems";
UserButton.MenuItems = MenuItems;

const MenuLink = ({ label, labelIcon, href, onClick, className = "" }) => {
  return (
    <Link
      href={href || "#"}
      onClick={onClick}
      className={`w-full px-4 py-2.5 text-left text-sm font-medium text-stone-700 dark:text-stone-200 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center gap-3.5 transition-colors cursor-pointer ${className}`}
    >
      {labelIcon && (
        <span className="text-stone-500 dark:text-stone-400 shrink-0 flex items-center justify-center">
          {labelIcon}
        </span>
      )}
      <span>{label}</span>
    </Link>
  );
};
MenuLink.displayName = "UserButton.Link";
UserButton.Link = MenuLink;

const MenuAction = ({ label, labelIcon, onClick, className = "" }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full px-4 py-2.5 text-left text-sm font-medium text-stone-700 dark:text-stone-200 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center gap-3.5 transition-colors cursor-pointer ${className}`}
    >
      {labelIcon && (
        <span className="text-stone-500 dark:text-stone-400 shrink-0 flex items-center justify-center">
          {labelIcon}
        </span>
      )}
      <span>{label}</span>
    </button>
  );
};
MenuAction.displayName = "UserButton.Action";
UserButton.Action = MenuAction;
