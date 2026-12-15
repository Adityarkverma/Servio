import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db } from "../config/db.js";
import { users } from "../db/schema.js";
import { COOKIE_NAME, sanitizeUser } from "../utils/auth.js";

export const requireAuth = async (req, res, next) => {
    try {
        const token =
            req.cookies?.[COOKIE_NAME] ||
            req.headers.authorization?.replace("Bearer ", "");

        if (!token) {
            return res.status(401).json({ success: false, message: "Not authenticated" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const [user] = await db
            .select()
            .from(users)
            .where(eq(users.id, decoded.userId))
            .limit(1);

        if (!user) {
            return res.status(401).json({ success: false, message: "User no longer exists" });
        }

        req.user = sanitizeUser(user);
        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: "Invalid or expired session" });
    }
};