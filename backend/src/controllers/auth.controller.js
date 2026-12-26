import bcrypt from "bcryptjs";
import { eq, or } from "drizzle-orm";
import { OAuth2Client } from "google-auth-library";
import { db } from "../config/db.js";
import { users } from "../db/schema.js";
import {
    COOKIE_NAME,
    signToken,
    setAuthCookie,
    sanitizeUser,
} from "../utils/auth.js";
import dotenv from "dotenv";

dotenv.config();

const googleClient = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI ||
        "https://servio-7ln5fbm8k-devzapp1.vercel.app/api/auth/google/callback"
);

// Helper to prevent open redirects (only allow local paths like "/recipes")
const getSafeRedirect = (redirectUrl) => {
    if (typeof redirectUrl === "string" && redirectUrl.startsWith("/") && !redirectUrl.startsWith("//")) {
        return redirectUrl;
    }
    return "/";
};

/**
 * 1. POST /api/auth/register
 * Email + Password Sign Up
 */
export const register = async (req, res) => {
    try {
        const { name, firstName, lastName, email, password } = req.body;

        if (!email || !password || (!name && !firstName)) {
            return res.status(400).json({
                success: false,
                message: "Name, email, and password are required",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check if email already exists
        const [existing] = await db
            .select()
            .from(users)
            .where(eq(users.email, normalizedEmail))
            .limit(1);

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        // Split full name if "name" was sent from the form
        const nameParts = (name || "").trim().split(/\s+/);
        const resolvedFirstName = (firstName || nameParts[0] || normalizedEmail.split("@")[0]).trim();
        const resolvedLastName = (lastName || nameParts.slice(1).join(" ") || "").trim() || null;

        // Hash password with bcrypt
        const passwordHash = await bcrypt.hash(password, 12);

        // Insert new user into Neon Postgres
        const [newUser] = await db
            .insert(users)
            .values({
                email: normalizedEmail,
                passwordHash,
                authProvider: "email",
                firstName: resolvedFirstName,
                lastName: resolvedLastName,
                subscriptionTier: "free",
            })
            .returning();

        // Create JWT and set httpOnly cookie
        const token = signToken(newUser.id);
        setAuthCookie(res, token);

        return res.status(201).json({
            success: true,
            user: sanitizeUser(newUser),
        });
    } catch (error) {
        console.error("Register error:", error);
        return res.status(500).json({ success: false, message: "Server error during registration" });
    }
};

/**
 * 2. POST /api/auth/login
 * Email + Password Sign In
 */
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [user] = await db
            .select()
            .from(users)
            .where(eq(users.email, normalizedEmail))
            .limit(1);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        // User registered via Google and hasn't set a password
        if (!user.passwordHash) {
            return res.status(400).json({
                success: false,
                message: "This account uses Google Sign-In. Please click 'Continue with Google'.",
            });
        }

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const token = signToken(user.id);
        setAuthCookie(res, token);

        return res.status(200).json({
            success: true,
            user: sanitizeUser(user),
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ success: false, message: "Server error during login" });
    }
};

/**
 * 3. GET /api/auth/google
 * Redirects user to Google Consent Screen
 */
export const googleAuth = (req, res) => {
    const redirectUrl = getSafeRedirect(req.query.redirect_url);

    const authUrl = googleClient.generateAuthUrl({
        access_type: "offline",
        scope: ["openid", "email", "profile"],
        prompt: "select_account",
        state: encodeURIComponent(redirectUrl),
    });

    return res.redirect(authUrl);
};

/**
 * 4. GET /api/auth/google/callback
 * Google sends ?code=... here; we verify, find/create user in DB, set cookie, redirect back to frontend
 */
export const googleCallback = async (req, res) => {
    const clientUrl = (
        process.env.CLIENT_URL || "https://servio-7ln5fbm8k-devzapp1.vercel.app"
    ).replace(/\/$/, "");

    try {
        const { code, state } = req.query;
        const redirectPath = getSafeRedirect(state ? decodeURIComponent(state) : "/");

        if (!code) {
            return res.redirect(`${clientUrl}/sign-in?error=google_auth_failed`);
        }

        // Exchange authorization code for Google tokens
        const { tokens } = await googleClient.getToken(code);
        const ticket = await googleClient.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        if (!payload || !payload.email || !payload.email_verified) {
            return res.redirect(`${clientUrl}/sign-in?error=google_email_unverified`);
        }

        const googleId = payload.sub;
        const email = payload.email.trim().toLowerCase();
        const firstName = payload.given_name || email.split("@")[0];
        const lastName = payload.family_name || null;
        const imageUrl = payload.picture || null;

        // Check if user already exists (by googleId OR email)
        const [existingUser] = await db
            .select()
            .from(users)
            .where(or(eq(users.googleId, googleId), eq(users.email, email)))
            .limit(1);

        let dbUser;

        if (existingUser) {
            // Link googleId / refresh avatar if needed
            const [updated] = await db
                .update(users)
                .set({
                    googleId: existingUser.googleId || googleId,
                    imageUrl: existingUser.imageUrl || imageUrl,
                    updatedAt: new Date(),
                })
                .where(eq(users.id, existingUser.id))
                .returning();

            dbUser = updated;
        } else {
            // Create new Google user in Neon Postgres
            const [created] = await db
                .insert(users)
                .values({
                    email,
                    googleId,
                    authProvider: "google",
                    firstName,
                    lastName,
                    imageUrl,
                    subscriptionTier: "free",
                })
                .returning();

            dbUser = created;
        }

        // Sign JWT & set httpOnly cookie
        const token = signToken(dbUser.id);
        setAuthCookie(res, token);

        return res.redirect(`${clientUrl}${redirectPath}`);
    } catch (error) {
        console.error("Google callback error:", error);
        return res.redirect(`${clientUrl}/sign-in?error=google_auth_failed`);
    }
};

/**
 * 5. GET /api/auth/me
 * Returns currently logged-in user (protected by requireAuth)
 */
export const getMe = (req, res) => {
    return res.status(200).json({
        success: true,
        user: req.user,
    });
};

/**
 * 6. POST /api/auth/logout
 * Clears auth cookie
 */
export const logout = (req, res) => {
    res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
    });
    return res.status(200).json({ success: true, message: "Logged out" });
};

/**
 * 7. PATCH /api/auth/profile
 * Update current user's profile fields (firstName, lastName, imageUrl)
 */
export const updateProfile = async (req, res) => {
    try {
        const { firstName, lastName, imageUrl } = req.body;

        const trimmedFirstName = typeof firstName === "string" ? firstName.trim() : "";
        if (!trimmedFirstName) {
            return res.status(400).json({
                success: false,
                message: "First name is required",
            });
        }

        const trimmedLastName =
            typeof lastName === "string" && lastName.trim() ? lastName.trim() : null;

        let normalizedImageUrl = null;
        if (typeof imageUrl === "string" && imageUrl.trim()) {
            const candidate = imageUrl.trim();
            const isHttpUrl = /^https?:\/\//i.test(candidate);
            const isDataImageUrl = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(candidate);

            if (!isHttpUrl && !isDataImageUrl) {
                return res.status(400).json({
                    success: false,
                    message: "Avatar must be an http(s) URL or a valid uploaded image",
                });
            }

            if (isDataImageUrl && candidate.length > 2_000_000) {
                return res.status(400).json({
                    success: false,
                    message: "Uploaded avatar image is too large (max ~1.5MB)",
                });
            }

            normalizedImageUrl = candidate;
        }

        const [updated] = await db
            .update(users)
            .set({
                firstName: trimmedFirstName,
                lastName: trimmedLastName,
                imageUrl: normalizedImageUrl,
                updatedAt: new Date(),
            })
            .where(eq(users.id, req.user.id))
            .returning();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: sanitizeUser(updated),
        });
    } catch (error) {
        console.error("Update profile error:", error);
        return res.status(500).json({ success: false, message: "Failed to update profile" });
    }
};

/**
 * 8. PATCH /api/auth/password
 * Change existing password or set an initial password for Google OAuth users
 */
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!newPassword || newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 8 characters",
            });
        }

        const [user] = await db
            .select()
            .from(users)
            .where(eq(users.id, req.user.id))
            .limit(1);

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        if (user.passwordHash) {
            if (!currentPassword) {
                return res.status(400).json({
                    success: false,
                    message: "Current password is required",
                });
            }

            const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
            if (!isMatch) {
                return res.status(401).json({
                    success: false,
                    message: "Current password is incorrect",
                });
            }
        }

        const passwordHash = await bcrypt.hash(newPassword, 12);

        const [updated] = await db
            .update(users)
            .set({
                passwordHash,
                updatedAt: new Date(),
            })
            .where(eq(users.id, req.user.id))
            .returning();

        return res.status(200).json({
            success: true,
            message: user.passwordHash
                ? "Password updated successfully"
                : "Password set successfully. You can now also sign in with email.",
            user: sanitizeUser(updated),
        });
    } catch (error) {
        console.error("Change password error:", error);
        return res.status(500).json({ success: false, message: "Failed to update password" });
    }
};

/**
 * 9. DELETE /api/auth/account
 * Verify password + "DELETE" confirmation, then permanently delete account and clear session cookie
 */
export const deleteAccount = async (req, res) => {
    try {
        const { password, confirmation } = req.body || {};

        const [user] = await db
            .select()
            .from(users)
            .where(eq(users.id, req.user.id))
            .limit(1);

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        if (!user.passwordHash) {
            return res.status(400).json({
                success: false,
                message: "Please set an account password in the Security tab before deleting your account.",
            });
        }

        if (typeof password !== "string" || !password) {
            return res.status(400).json({
                success: false,
                message: "Password verification is required to delete your account.",
            });
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Incorrect password. Account deletion cancelled.",
            });
        }

        if (confirmation !== "DELETE") {
            return res.status(400).json({
                success: false,
                message: 'Please type "DELETE" to confirm account deletion.',
            });
        }

        await db.delete(users).where(eq(users.id, req.user.id));

        res.clearCookie(COOKIE_NAME, {
            httpOnly: true,
            sameSite: "lax",
            path: "/",
        });

        return res.status(200).json({
            success: true,
            message: "Account deleted successfully",
        });
    } catch (error) {
        console.error("Delete account error:", error);
        return res.status(500).json({ success: false, message: "Failed to delete account" });
    }
};