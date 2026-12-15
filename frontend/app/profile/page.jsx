"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { UserAvatar } from "@/components/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  User,
  Shield,
  Settings,
  LogOut,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Upload,
  Lock,
} from "lucide-react";

const StatusBanner = ({ status }) => {
  if (!status?.message) return null;
  const isError = status.type === "error";
  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm border ${
        isError
          ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/60"
          : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60"
      }`}
    >
      {isError ? (
        <AlertCircle className="w-4 h-4 shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 shrink-0" />
      )}
      <span>{status.message}</span>
    </div>
  );
};

function resizeAvatarToDataUrl(file, size = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function ProfileForm({ user, updateProfile }) {
  const [firstName, setFirstName] = useState(user.firstName || "");
  const [lastName, setLastName] = useState(user.lastName || "");
  const [imageUrl, setImageUrl] = useState(user.imageUrl || "");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const fileInputRef = useRef(null);

  const isUploadedDataUrl = imageUrl.startsWith("data:image/");

  const previewUser = {
    ...user,
    firstName,
    lastName,
    imageUrl,
    avatar: imageUrl,
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus(null);
    if (!file.type.startsWith("image/")) {
      setStatus({ type: "error", message: "Please select an image file." });
      return;
    }
    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      setImageUrl(dataUrl);
    } catch (err) {
      setStatus({ type: "error", message: err.message || "Failed to process image." });
    } finally {
      e.target.value = "";
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    try {
      await updateProfile({ firstName, lastName, imageUrl });
      setStatus({ type: "success", message: "Profile updated successfully." });
    } catch (err) {
      setStatus({ type: "error", message: err.message || "Update failed." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm rounded-2xl">
      <CardHeader className="border-b border-stone-100 dark:border-stone-800 pb-4">
        <CardTitle className="text-lg font-semibold text-stone-900 dark:text-stone-100">
          Profile Details
        </CardTitle>
        <CardDescription>
          Update your display name and profile picture across Servio.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-5">
        <form onSubmit={handleSave} className="space-y-5">
          <StatusBanner status={status} />

          {/* Profile Photo Editor */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700">
            <UserAvatar
              user={previewUser}
              className="w-16 h-16 shrink-0"
              textClassName="text-xl"
            />
            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 rounded-xl cursor-pointer gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  {imageUrl ? "Change photo" : "Upload photo"}
                </Button>
                {imageUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setImageUrl("")}
                    className="h-9 rounded-xl cursor-pointer text-red-600 dark:text-red-400 hover:text-red-700"
                  >
                    Remove photo
                  </Button>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wide">
                  Or paste image URL
                </label>
                <input
                  type="url"
                  value={isUploadedDataUrl ? "" : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder={
                    isUploadedDataUrl
                      ? "Custom photo selected (click Save Changes)"
                      : "https://example.com/avatar.jpg"
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500"
                />
              </div>

              <p className="text-xs text-stone-500 dark:text-stone-400">
                Upload an image or paste a URL. Leave blank to display your initials automatically.
              </p>
            </div>
          </div>

          {/* Name fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wide mb-1.5">
                First Name
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wide mb-1.5">
                Last Name
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>

          {/* Read-only Email */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wide mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={user.email || ""}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-800/60 text-sm text-stone-500 dark:text-stone-400 cursor-not-allowed"
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              disabled={saving}
              className="h-10 px-6 rounded-xl font-semibold cursor-pointer w-full sm:w-auto"
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function SecurityForm({ user, changePassword }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  const hasPassword = Boolean(user.hasPassword);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);

    if (newPassword.length < 8) {
      setStatus({
        type: "error",
        message: "New password must be at least 8 characters.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus({
        type: "error",
        message: "New password and confirmation do not match.",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setStatus({
        type: "success",
        message: res.message || "Password updated successfully.",
      });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Could not update password.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm rounded-2xl">
        <CardHeader className="border-b border-stone-100 dark:border-stone-800 pb-4">
          <CardTitle className="text-lg font-semibold text-stone-900 dark:text-stone-100">
            Connected Sign-In Methods
          </CardTitle>
          <CardDescription>
            Methods linked to your Servio account.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700">
            <div className="min-w-0">
              <p className="text-sm font-medium text-stone-900 dark:text-stone-100">Google OAuth</p>
              <p className="text-xs text-stone-500 dark:text-stone-400 truncate">{user.email}</p>
            </div>
            <Badge
              variant={user.googleId ? "default" : "secondary"}
              className={
                user.googleId ? "bg-emerald-600 text-white" : "text-stone-600 dark:text-stone-300"
              }
            >
              {user.googleId ? "Connected" : "Not Linked"}
            </Badge>
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700">
            <div className="min-w-0">
              <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                Email &amp; Password
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {hasPassword
                  ? "Password sign-in is enabled."
                  : "No password set yet (signed in with Google)."}
              </p>
            </div>
            <Badge
              variant={hasPassword ? "default" : "secondary"}
              className={
                hasPassword ? "bg-emerald-600 text-white" : "text-stone-600 dark:text-stone-300"
              }
            >
              {hasPassword ? "Enabled" : "Not Set"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm rounded-2xl">
        <CardHeader className="border-b border-stone-100 dark:border-stone-800 pb-4">
          <CardTitle className="text-lg font-semibold text-stone-900 dark:text-stone-100">
            {hasPassword ? "Change Password" : "Set a Password"}
          </CardTitle>
          <CardDescription>
            {hasPassword
              ? "Enter your current password to choose a new one."
              : "Set a password so you can also sign in using email and password."}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <StatusBanner status={status} />

            {hasPassword && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wide mb-1.5">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wide mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wide mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="primary"
                disabled={saving}
                className="h-10 px-6 rounded-xl font-semibold cursor-pointer w-full sm:w-auto"
              >
                {saving
                  ? "Updating..."
                  : hasPassword
                  ? "Update Password"
                  : "Set Password"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function AccountManagement({ user, signOut, deleteAccount, onGoToSecurity }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [password, setPassword] = useState("");
  const [deleteInput, setDeleteInput] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const hasPassword = Boolean(user.hasPassword);

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!hasPassword || !password || deleteInput !== "DELETE") return;
    setError("");
    setDeleting(true);
    try {
      await deleteAccount({ password, confirmation: deleteInput });
    } catch (err) {
      setError(err.message || "Failed to delete account.");
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Active Session */}
      <Card className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm rounded-2xl">
        <CardContent className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Sign out of this device
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Clears your active session cookie on this browser.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={signOut}
            className="h-9 rounded-xl cursor-pointer w-full sm:w-auto"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="bg-white dark:bg-stone-900 border border-red-200 dark:border-red-900/60 shadow-sm rounded-2xl">
        <CardHeader className="border-b border-red-100 dark:border-red-900/40 pb-4">
          <CardTitle className="text-lg font-semibold text-red-700 dark:text-red-400">
            Danger Zone
          </CardTitle>
          <CardDescription className="text-red-600/80 dark:text-red-400/80">
            Permanently delete your account, saved recipes, and pantry items.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          {error && (
            <StatusBanner status={{ type: "error", message: error }} />
          )}

          {!confirmDelete ? (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setConfirmDelete(true)}
              className="h-10 rounded-xl cursor-pointer w-full sm:w-auto"
            >
              <Trash2 className="w-4 h-4" />
              Delete Account
            </Button>
          ) : !hasPassword ? (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-3">
              <div className="flex items-start gap-2.5 text-sm text-amber-900 dark:text-amber-200">
                <Lock className="w-4 h-4 mt-0.5 shrink-0" />
                <p>
                  Password verification is required before deleting your account.
                  Since you signed in with Google, please set an account password
                  in the <strong>Security</strong> tab first.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => {
                    setConfirmDelete(false);
                    onGoToSecurity?.();
                  }}
                  className="h-9 rounded-xl cursor-pointer"
                >
                  Go to Security Tab
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDelete(false)}
                  className="h-9 rounded-xl cursor-pointer"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleDelete}
              className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 space-y-4"
            >
              <p className="text-sm text-red-800 dark:text-red-300 font-medium">
                This action cannot be undone. Verify your password and type{" "}
                <strong>DELETE</strong> to permanently remove your account.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-red-800 dark:text-red-300 uppercase tracking-wide mb-1.5">
                    1. Verify Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your account password"
                    className="w-full px-3 py-2 rounded-xl border border-red-300 dark:border-red-800 bg-white dark:bg-stone-950 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-red-800 dark:text-red-300 uppercase tracking-wide mb-1.5">
                    2. Type DELETE to confirm
                  </label>
                  <input
                    type="text"
                    required
                    value={deleteInput}
                    onChange={(e) => setDeleteInput(e.target.value)}
                    placeholder="Type DELETE"
                    className="w-full px-3 py-2 rounded-xl border border-red-300 dark:border-red-800 bg-white dark:bg-stone-950 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={!password || deleteInput !== "DELETE" || deleting}
                  className="h-9 rounded-xl cursor-pointer flex-1 sm:flex-none"
                >
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setConfirmDelete(false);
                    setPassword("");
                    setDeleteInput("");
                    setError("");
                  }}
                  className="h-9 rounded-xl cursor-pointer"
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, isLoaded, updateProfile, changePassword, deleteAccount, signOut } =
    useAuth();
  const [activeTab, setActiveTab] = useState("profile");

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-stone-950 pt-24 pb-16 px-4">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="h-24 rounded-2xl bg-stone-200/70 dark:bg-stone-800/70 animate-pulse" />
          <div className="h-64 rounded-2xl bg-stone-200/70 dark:bg-stone-800/70 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-stone-950 pt-28 pb-16 px-4 flex items-start justify-center">
        <Card className="w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-sm text-center p-4">
          <CardHeader>
            <CardTitle>Sign in required</CardTitle>
            <CardDescription>
              Please sign in to manage your Servio account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="primary"
              onClick={() => router.push("/sign-in?redirect_url=/profile")}
              className="w-full h-10 rounded-xl cursor-pointer"
            >
              Go to Sign In
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Account Header Banner */}
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <UserAvatar
              user={user}
              className="w-14 h-14 sm:w-16 sm:h-16"
              textClassName="text-lg sm:text-xl"
            />
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 truncate">
                {user.name || "Servio Chef"}
              </h1>
              <p className="text-sm text-stone-500 dark:text-stone-400 truncate">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="secondary"
              className="bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 px-2.5 py-1 h-auto capitalize"
            >
              {user.authProvider === "google" ? "Google Account" : "Email Auth"}
            </Badge>
          </div>
        </div>

        {/* Account Management Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex bg-stone-200/70 dark:bg-stone-800 p-1 rounded-xl h-auto">
            <TabsTrigger
              value="profile"
              className="rounded-lg py-2 px-3 text-xs sm:text-sm cursor-pointer data-active:bg-white dark:data-active:bg-stone-900 data-active:text-stone-900 dark:data-active:text-stone-100"
            >
              <User className="w-4 h-4" />
              <span>Profile</span>
            </TabsTrigger>
            <TabsTrigger
              value="security"
              className="rounded-lg py-2 px-3 text-xs sm:text-sm cursor-pointer data-active:bg-white dark:data-active:bg-stone-900 data-active:text-stone-900 dark:data-active:text-stone-100"
            >
              <Shield className="w-4 h-4" />
              <span>Security</span>
            </TabsTrigger>
            <TabsTrigger
              value="account"
              className="rounded-lg py-2 px-3 text-xs sm:text-sm cursor-pointer data-active:bg-white dark:data-active:bg-stone-900 data-active:text-stone-900 dark:data-active:text-stone-100"
            >
              <Settings className="w-4 h-4" />
              <span>Account</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <ProfileForm
              key={user.updatedAt || user.id}
              user={user}
              updateProfile={updateProfile}
            />
          </TabsContent>

          <TabsContent value="security">
            <SecurityForm user={user} changePassword={changePassword} />
          </TabsContent>

          <TabsContent value="account">
            <AccountManagement
              user={user}
              signOut={signOut}
              deleteAccount={deleteAccount}
              onGoToSecurity={() => setActiveTab("security")}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
