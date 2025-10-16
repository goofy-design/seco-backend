import bcrypt from "bcryptjs";
import { Request, Response } from "express";
import jwt, { Secret, SignOptions } from "jsonwebtoken";
import crypto from "crypto";
import { createTransport } from "nodemailer";
import { User, AuthType } from "@/models/User";
import { OAuth2Client } from "google-auth-library";
import axios from "axios";
import { SuperAdmin } from "@/models/SuperAdmin";
import { supabase } from "@/config/supabase";

// Create reusable transporter object using SMTP transport
const transporter = createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const setJwtCookie = (res: Response, token: string) => {
  res.cookie("token", token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 24 * 60 * 60 * 1000,
  });
};

export const signup = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: "Email already registered" });
    }

    // here all the cases of user are passed and ready to get into the app

    const auth_type = AuthType.Others;

    const user = await User.create({
      name,
      email,
      password,
      role: role || "user",
      auth_type,
    });

    const secret = process.env.JWT_SECRET as Secret;
    const options: SignOptions = { expiresIn: "1d" };
    const token = jwt.sign({ id: user.id, role: user.role }, secret, options);

    setJwtCookie(res, token);

    const { password: _, ...userWithoutPassword } = user;

    try {
      await SuperAdmin.updatedLogin(String(user?.id));
    } catch (err) {
      console.warn("Failed to update lastLogin timestamp:", err);
    }

    res.status(201).json({ user: userWithoutPassword });
  } catch (error: any) {
    console.error("Signup error:", error);
    if (error.code === "23505") {
      return res.status(400).json({ error: "Email already registered" });
    }
    res.status(400).json({
      error: "Error creating user",
      details: error.message || "Unknown error occurred",
    });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (user.auth_type !== AuthType.Others) {
      return res.status(401).json({
        error:
          "This account uses social login. Please use Google or LinkedIn to sign in.",
      });
    }
    const securitySetting = await supabase
      .from("settings")
      .select("*")
      .single();
    const data = securitySetting.data;
    if ((user.login_attempt || 0) > (data?.failed_login_limit || 5)) {
      return res.status(401).json({
        error:
          "This account has been locked due to multiple failed login attempts.",
      });
    }

    // Check if password has expired
    const passwordExpiryDate = new Date(
      (new Date(user?.updated_at || 0).getTime() || 0) +
        (data?.password_expiry || 90) * 24 * 60 * 60 * 1000
    );
    if (new Date() > passwordExpiryDate) {
      return res.status(401).json({
        error: "Password has expired. Please reset your password.",
      });
    }
    const isMatch = await User.comparePassword(user, password);
    if (!isMatch) {
      await User.incrementLoginAttempt(user.id!);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (!(await SuperAdmin.checkUserAccess(String(user?.id)))) {
      return res.status(401).json({
        error: "This account has been blocked by admin",
      });
    }

    // here all the cases of user are passed and ready to get into the app

    const secret = process.env.JWT_SECRET as Secret;
    const options: SignOptions = { expiresIn: "1d" };
    const token = jwt.sign({ id: user.id, role: user.role }, secret, options);

    setJwtCookie(res, token);

    const { password: _, ...userWithoutPassword } = user;

    try {
      await SuperAdmin.updatedLogin(String(user?.id));
    } catch (err) {
      console.warn("Failed to update lastLogin timestamp:", err);
    }

    res.json({ user: userWithoutPassword });
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(400).json({ error: "Error logging in" });
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: true,
      sameSite: "none",
    });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error: any) {
    console.error("Logout error:", error);
    res.status(500).json({ error: "Error logging out" });
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    if (user.auth_type !== AuthType.Others) {
      return res.status(400).json({
        error: "Password reset not available for social login accounts",
      });
    }
    const resetToken = crypto.randomBytes(20).toString("hex");
    const resetExpires = new Date(Date.now() + 3600000); // 1 hour

    await User.updateResetToken(user.id!, resetToken, resetExpires);

    const resetUrl = `${process.env.VITE_FRONTEND_BASE_URL}/api/auth/reset-password/${resetToken}`;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: "Password Reset Request",
      html: `
        <p>Hello ${user.name},</p>
        <p>You are receiving this email because you (or someone else) requested a password reset for your account.</p>
        <p>Please click the following link to reset your password:</p>
        <p><a href="${resetUrl}">${resetUrl}</a></p>
        <p>If you did not request this, please ignore this email, and your password will remain unchanged.</p>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.json({ message: "Password reset email sent" });
  } catch (error: any) {
    console.error("Forgot password error:", error);
    res.status(500).json({ error: "Error processing request" });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ error: "Token and password are required" });
    }

    const user = await User.findByResetToken(token);

    if (!user) {
      return res.status(400).json({ error: "Invalid or expired reset token" });
    }

    await User.updatePassword(user.id!, password);

    res.json({ message: "Password has been reset" });
  } catch (error: any) {
    console.error("Reset password error:", error);
    res.status(400).json({ error: "Error resetting password" });
  }
};

export const resetPasswordWithCurrent = async (req: Request, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id; // From auth middleware

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: "Current password and new password are required",
      });
    }

    // Find the user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if user can use password authentication
    if (user.auth_type !== AuthType.Others) {
      return res.status(400).json({
        error: "Password reset not available for social login accounts",
      });
    }
    // Verify current password
    const isCurrentPasswordValid = await User.comparePassword(
      user,
      currentPassword
    );
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ error: "Current password is incorrect" });
    }

    // Check if new password is different from current
    const isSamePassword = await User.comparePassword(user, newPassword);
    if (isSamePassword) {
      return res.status(400).json({
        error: "New password must be different from current password",
      });
    }

    // Update password using existing function
    await User.updatePassword(user.id!, newPassword);

    res.json({ message: "Password has been updated successfully" });
  } catch (error: any) {
    console.error("Reset password with current error:", error);
    res.status(500).json({ error: "Error updating password" });
  }
};

export const googleAuth = async (req: Request, res: Response) => {
  try {
    const state =
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);

    const googleAuthUrl =
      `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${process.env.GOOGLE_CLIENT_ID}&` +
      `redirect_uri=${encodeURIComponent(process.env.GOOGLE_CALLBACK_URL!)}&` +
      `response_type=code&` +
      `scope=${encodeURIComponent("openid profile email")}&` +
      `access_type=offline&` +
      `prompt=consent&` +
      `state=${state}`;

    res.redirect(googleAuthUrl);
  } catch (error: any) {
    console.error("Google auth error:", error);
    res.status(500).json({ error: "Error initiating Google authentication" });
  }
};

export const googleCallback = async (req: Request, res: Response) => {
  try {
    const { code, error, state } = req.query;

    if (error) {
      return res.redirect(
        `${process.env.VITE_FRONTEND_BASE_URL}/login?error=oauth_denied`
      );
    }

    if (!code) {
      return res.redirect(
        `${process.env.VITE_FRONTEND_BASE_URL}/login?error=no_code`
      );
    }

    res.redirect(
      `${process.env.VITE_FRONTEND_BASE_URL}/oauth-callback?provider=google&code=${code}`
    );
  } catch (error: any) {
    console.error("Google callback error:", error);
    res.redirect(
      `${process.env.VITE_FRONTEND_BASE_URL}/auth?error=auth_failed`
    );
  }
};

export const googleAuthAPI = async (req: Request, res: Response) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ error: "No authorization code provided" });
    }

    const tokenResponse = await axios.post(
      "https://oauth2.googleapis.com/token",
      {
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        code,
        grant_type: "authorization_code",
        redirect_uri: process.env.GOOGLE_CALLBACK_URL,
      }
    );

    const { access_token, id_token } = tokenResponse.data as {
      access_token: string;
      id_token: string;
    };

    const ticket = await googleClient.verifyIdToken({
      idToken: id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) {
      return res.status(400).json({ error: "Invalid token" });
    }

    const { email, name } = payload;

    if (!email || !name) {
      return res
        .status(400)
        .json({ error: "Required user information not provided by Google" });
    }

    let user = await User.findByEmail(email);

    if (!user) {
      user = await User.create({
        name,
        email,
        role: "user",
        auth_type: AuthType.Google,
      });
    } else {
      // Check if existing user has different auth type
      if (user.auth_type !== AuthType.Google) {
        return res.status(400).json({
          error: `This email is already registered with ${user.auth_type} authentication. Please use ${user.auth_type} to sign in.`,
        });
      }
    }

    if (!(await SuperAdmin.checkUserAccess(String(user?.id)))) {
      return res.status(401).json({
        error: "This account has been blocked by admin",
      });
    }

    // here all the cases of user are passed and ready to get into the app

    const secret = process.env.JWT_SECRET as Secret;
    const options: SignOptions = { expiresIn: "1d" };
    const token = jwt.sign({ id: user.id, role: user.role }, secret, options);

    setJwtCookie(res, token);

    const { password: _, ...userWithoutPassword } = user;

    try {
      await SuperAdmin.updatedLogin(String(user?.id));
    } catch (err) {
      console.warn("Failed to update lastLogin timestamp:", err);
    }

    res.json({
      user: userWithoutPassword,
    });
  } catch (error: any) {
    console.error("Google auth API error:", error);

    if (error.response) {
      console.error("Google API Error Response:", error.response.data);
    }

    res.status(400).json({ error: "Error authenticating with Google" });
  }
};

// LinkedIn Authentication
const stateStore = new Map<string, number>();

export const linkedinAuth = async (req: Request, res: Response) => {
  try {
    const state =
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);

    stateStore.set(state, Date.now() + 10 * 60 * 1000);

    // Clean up expired states
    for (const [key, expiry] of stateStore.entries()) {
      if (expiry < Date.now()) {
        stateStore.delete(key);
      }
    }

    const linkedinAuthUrl =
      `https://www.linkedin.com/oauth/v2/authorization?` +
      `response_type=code&` +
      `client_id=${process.env.LINKEDIN_CLIENT_ID}&` +
      `redirect_uri=${encodeURIComponent(
        process.env.LINKEDIN_REDIRECT_URI!
      )}&` +
      `scope=${encodeURIComponent("openid profile email")}&` +
      `state=${state}`;

    res.redirect(linkedinAuthUrl);
  } catch (error: any) {
    console.error("LinkedIn auth error:", error);
    res.status(500).json({ error: "Error initiating LinkedIn authentication" });
  }
};

export const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
};

export const linkedinCallback = async (req: Request, res: Response) => {
  try {
    const { code, error, state } = req.query;

    if (error) {
      console.error("LinkedIn OAuth error:", error);
      return res.redirect(
        `${process.env.VITE_FRONTEND_BASE_URL}/auth?error=oauth_denied`
      );
    }

    if (!code) {
      return res.redirect(
        `${process.env.VITE_FRONTEND_BASE_URL}/auth?error=no_code`
      );
    }

    // Validate state parameter
    if (!state || !stateStore.has(state as string)) {
      console.error("Invalid or missing state parameter");
      return res.redirect(
        `${process.env.VITE_FRONTEND_BASE_URL}/auth?error=invalid_state`
      );
    }

    // Check state expiration
    const expiry = stateStore.get(state as string)!;
    stateStore.delete(state as string); // Always delete after use

    if (expiry < Date.now()) {
      return res.redirect(
        `${process.env.VITE_FRONTEND_BASE_URL}/auth?error=expired_state`
      );
    }

    // Redirect to frontend with the code
    res.redirect(
      `${process.env.VITE_FRONTEND_BASE_URL}/oauth-callback?provider=linkedin&code=${code}`
    );
  } catch (error: any) {
    console.error("LinkedIn callback error:", error);
    res.redirect(
      `${process.env.VITE_FRONTEND_BASE_URL}/auth?error=auth_failed`
    );
  }
};

export const linkedinAuthAPI = async (req: Request, res: Response) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ error: "No authorization code provided" });
    }

    // Exchange code for access token
    const tokenResponse = await axios.post(
      "https://www.linkedin.com/oauth/v2/accessToken",
      new URLSearchParams({
        grant_type: "authorization_code",
        code: code as string,
        client_id: process.env.LINKEDIN_CLIENT_ID!,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET!,
        redirect_uri: process.env.LINKEDIN_REDIRECT_URI!,
      }),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        timeout: 10000,
      }
    );

    const tokenData = tokenResponse.data as { access_token?: string };
    if (!tokenData.access_token) {
      console.error("No access token in response:", tokenResponse.data);
      return res.status(400).json({ error: "Failed to obtain access token" });
    }

    const { access_token } = tokenResponse.data as { access_token: string };

    // Get user profile from LinkedIn
    const profileResponse = await axios.get(
      "https://api.linkedin.com/v2/userinfo",
      {
        headers: {
          Authorization: `Bearer ${access_token}`,
        },
      }
    );

    const { email, name } = profileResponse.data as {
      email: string;
      name: string;
    };

    if (!email || !name) {
      return res
        .status(400)
        .json({ error: "Required user information not provided by LinkedIn" });
    }
    let user = await User.findByEmail(email);

    if (!user) {
      // Create new user with LinkedIn auth type
      user = await User.create({
        name,
        email,
        role: "user",
        auth_type: AuthType.LinkedIn,
      });
    } else {
      // Check if existing user has different auth type
      if (user.auth_type !== AuthType.LinkedIn) {
        return res.status(400).json({
          error: `This email is already registered with ${user.auth_type} authentication. Please use ${user.auth_type} to sign in.`,
        });
      }
    }

    if (!(await SuperAdmin.checkUserAccess(String(user?.id)))) {
      return res.status(401).json({
        error: "This account has been blocked by admin",
      });
    }

    // here all the cases of user are passed and ready to get into the app

    const secret = process.env.JWT_SECRET as Secret;
    const options: SignOptions = { expiresIn: "1d" };
    const token = jwt.sign({ id: user.id, role: user.role }, secret, options);

    setJwtCookie(res, token);

    const { password: _, ...userWithoutPassword } = user;

    try {
      await SuperAdmin.updatedLogin(String(user?.id));
    } catch (err) {
      console.warn("Failed to update lastLogin timestamp:", err);
    }

    res.json({
      user: userWithoutPassword,
    });
  } catch (error: any) {
    console.error("LinkedIn auth API error:", error);

    if (error.response) {
      console.error("LinkedIn API Error Response:");
      console.error("Status:", error.response.status);
      console.error("Data:", JSON.stringify(error.response.data, null, 2));

      const linkedinError = error.response.data;

      if (linkedinError?.code === "REVOKED_ACCESS_TOKEN") {
        return res.status(400).json({
          error:
            "Authorization code has expired or been used. Please try logging in again.",
        });
      }

      if (error.response.status === 400) {
        return res.status(400).json({
          error: "Invalid authorization code. Please try again.",
        });
      }

      if (error.response.status === 401) {
        return res.status(400).json({
          error: "LinkedIn authentication failed. Check your app credentials.",
        });
      }
    }

    res
      .status(500)
      .json({ error: "Internal server error during authentication" });
  }
};
