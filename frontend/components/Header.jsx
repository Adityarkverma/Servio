"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import UserDropdown from "@/components/ui/UserDropdown";
import {
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
} from "@/components/auth";
import { useAuth } from "@/context/auth-context";
import Image from "next/image";
import Link from "next/link";
import { Refrigerator, Cookie } from "lucide-react";
import HowToCookModal from "./HowToCookModal";

const Header = () => {
  const { user } = useAuth();
  return (
    <header className="fixed top-0 w-full border-b border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-950/80 backdrop-blur-md z-50 supports-backdrop-filter:bg-stone-50/60 dark:supports-backdrop-filter:bg-stone-950/75">
      <nav className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link
          href={user ? "/dashboard" : "/"}
          className="relative shrink-0 flex items-center group"
        >
          {/* Rectangular bottom ambient glow extending ~2.5cm from the left */}
          <div
            aria-hidden="true"
            className="absolute bottom-0 sm:bottom-0.5 -left-1.5 w-[2.5cm] h-3.5 sm:h-4.5 bg-gradient-to-r from-orange-600/65 via-orange-500/45 to-transparent rounded-sm blur-sm pointer-events-none transition-opacity duration-300 group-hover:opacity-100 opacity-95"
          />

          <Image
            src="/servio_logo.webp"
            width={60}
            height={60}
            className="w-14 sm:w-16 h-auto relative z-10"
            alt="Logo"
            priority
            loading="eager"
          />
        </Link>
        <div className="hidden md:flex items-center space-x-6 lg:space-x-8 text-sm font-medium text-stone-600 dark:text-stone-300">
          <Link
            href="/recipes"
            className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors flex gap-1.5"
          >
            <Cookie className="w-4 h-4" />
            My Recipes
          </Link>
          <Link
            href="/pantry"
            className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors flex gap-1.5"
          >
            <Refrigerator className="w-4 h-4" />
            My Pantry
          </Link>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-4">
          <SignedIn>
            {/* How to cook? */}
            <HowToCookModal/>
            <UserDropdown />
          </SignedIn>

          <SignedOut>
            <SignInButton mode="modal">
              <Button
                variant="ghost"
                className="text-stone-600 dark:text-stone-300 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/40 font-medium px-2.5 sm:px-4 text-xs sm:text-sm h-9"
              >
                Sign In
              </Button>
            </SignInButton>

            <SignUpButton>
              <Button
                variant="primary"
                className="rounded-full px-3.5 sm:px-6 text-xs sm:text-sm h-9"
              >
                Get Started
              </Button>
            </SignUpButton>
          </SignedOut>
        </div>
      </nav>
    </header>
  );
};

export default Header;