import React from "react";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center pt-20 pb-10 px-4 bg-stone-50/50 dark:bg-stone-950">
      {children}
    </div>
  );
}

