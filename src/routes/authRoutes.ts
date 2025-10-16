import express from "express";
import {
  signup,
  login,
  forgotPassword,
  resetPassword,
  resetPasswordWithCurrent,
  googleAuth,
  linkedinAuth,
  googleCallback,
  linkedinCallback,
  googleAuthAPI,
  linkedinAuthAPI,
  logout,
  getCurrentUser,
} from "@/controllers/authController";
import { auth } from "../middleware/auth";

const router = express.Router();

// Public routes
router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);

router.get("/", auth, getCurrentUser);

router.get("/google", googleAuth);
router.get("/linkedin", linkedinAuth);

router.get("/google/callback", googleCallback);
router.get("/linkedin/callback", linkedinCallback);

router.post("/google/token", googleAuthAPI);
router.post("/linkedin/token", linkedinAuthAPI);

router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/reset-password-current", auth, resetPasswordWithCurrent);

export default router;
