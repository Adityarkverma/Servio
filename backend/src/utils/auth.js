import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();


export const COOKIE_NAME = "servio_session";

export const signToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
        expiresIn: "7d",
    });
};

export const setAuthCookie = (res, token) => {
    res.cookie(COOKIE_NAME, token, {
        httpOnly: true, // Prevents JS access (XSS protection)
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        path: "/",
    });
};

export const sanitizeUser = (user) => {
    if (!user) return null;
    const { passwordHash, ...safeUser } = user;
    return {
        ...safeUser,
        hasPassword: Boolean(passwordHash),
        name: [safeUser.firstName, safeUser.lastName].filter(Boolean).join(" "),
        avatar: safeUser.imageUrl,
    };
};