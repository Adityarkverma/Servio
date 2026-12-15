import { Router } from "express";
import {
    register,
    login,
    googleAuth,
    googleCallback,
    getMe,
    logout,
    updateProfile,
    changePassword,
    deleteAccount,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/google", googleAuth);
router.get("/google/callback", googleCallback);
router.get("/me", requireAuth, getMe);
router.post("/logout", logout);
router.patch("/profile", requireAuth, updateProfile);
router.patch("/password", requireAuth, changePassword);
router.delete("/account", requireAuth, deleteAccount);

export default router;