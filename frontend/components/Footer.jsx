import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ChefHat, Sparkles, Heart } from "lucide-react";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-600 dark:text-stone-400">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
          {/* Brand & Tagline */}
          <div className="md:col-span-5 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <Image
                src="/servio_logo.webp"
                width={56}
                height={56}
                alt="Servio Logo"
                className="w-12 h-auto"
              />
            </Link>

            <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-400 max-w-sm">
              Your AI cooking companion. Snap a photo of your ingredients,
              discover personalized recipes, and turn everyday pantry staples
              into memorable meals.
            </p>
          </div>

          {/* Explore Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
              <ChefHat className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
              Explore
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/dashboard"
                  className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                >
                  Recipe Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/pantry"
                  className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                >
                  Smart Pantry
                </Link>
              </li>
              <li>
                <Link
                  href="/pantry/recipes"
                  className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                >
                  What Can I Cook?
                </Link>
              </li>
              <li>
                <Link
                  href="/recipes"
                  className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                >
                  Saved Recipes
                </Link>
              </li>
            </ul>
          </div>

          {/* Features & Account */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
              Account &amp; Features
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/profile"
                  className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                >
                  Manage Account
                </Link>
              </li>
              <li>
                <Link
                  href="/sign-in"
                  className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  href="/sign-up"
                  className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                >
                  Create Free Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 pt-6 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500 dark:text-stone-400">
          <p>
            © {currentYear}{" "}
            <span className="font-semibold text-stone-700 dark:text-stone-200">
              Servio
            </span>
            . All rights reserved.
          </p>
          <p className="inline-flex items-center gap-1">
            Made with <Heart className="w-3.5 h-3.5 text-orange-600 fill-orange-600" /> by{" "}
            <span className="font-semibold text-stone-700 dark:text-stone-200">
              Aditya Verma
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
