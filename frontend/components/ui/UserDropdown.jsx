"use client";

import React from "react";
import { UserButton } from "@/components/auth";
import { Cookie, Refrigerator } from "lucide-react";

const UserDropdown = () => {
  return (
    <UserButton>
      <UserButton.MenuItems>
        <UserButton.Link
          label="My Recipes"
          labelIcon={<Cookie size={16} />}
          href="/recipes"
          className="md:hidden"
        />
        <UserButton.Link
          label="My Pantry"
          labelIcon={<Refrigerator size={16} />}
          href="/pantry"
          className="md:hidden"
        />
      </UserButton.MenuItems>
    </UserButton>
  );
};

export { UserDropdown };
export default UserDropdown;
