import bcrypt from "bcryptjs";
import { supabase } from "../config/supabase";
import { Account } from "./Account";
import { createFolder } from "@/service/folderService";
import { SuperAdmin } from "./SuperAdmin";
import { Investor } from "./Investor";
import mailService from "@/service/mailService";

export enum AuthType {
  Google = "Google",
  LinkedIn = "LinkedIn",
  Others = "Others",
}

export interface IUser {
  id?: string;
  name: string;
  email: string;
  password?: string; // Optional for OAuth users
  role: string;
  auth_type?: AuthType;
  reset_password_token?: string;
  reset_password_expires?: Date;
  created_at?: string;
  updated_at?: string;
  status?: string; // Optional field for user status
  login_attempt?: number; // Optional field for tracking login attempts
}

export const User = {
  async incrementLoginAttempt(userId: string): Promise<void> {
    try {
      if (!userId) {
        throw new Error("User ID is required");
      }

      // First get the current login_attempt value
      const { data: currentUser, error: fetchError } = await supabase
        .from("users")
        .select("login_attempt")
        .eq("id", userId)
        .single();

      if (fetchError) {
        throw new Error(`Failed to fetch user: ${fetchError.message}`);
      }

      const currentAttempts = currentUser?.login_attempt || 0;

      const { error } = await supabase
        .from("users")
        .update({
          login_attempt: currentAttempts + 1,
          updated_at: new Date(),
        })
        .eq("id", userId);

      if (error) {
        throw new Error(`Failed to increment login attempt: ${error.message}`);
      }
    } catch (error) {
      console.error("Error in User.incrementLoginAttempt:", error);
      throw error;
    }
  },
  async create(userData: IUser): Promise<IUser> {
    try {
      const { name, email, password, role = "user", auth_type } = userData;

      let hashedPassword = null;

      // Only hash password for "Others" auth type
      if (auth_type === AuthType.Others) {
        if (!password) {
          throw new Error(
            "Password is required for 'Others' authentication type"
          );
        }
        const salt = await bcrypt.genSalt(10);
        hashedPassword = await bcrypt.hash(password, salt);
      } else if (
        (auth_type === AuthType.Google || auth_type === AuthType.LinkedIn) &&
        password
      ) {
        // For OAuth users, don't store password even if provided
        console.warn(
          `Password provided for ${auth_type} auth type for email ${email}, ignoring password`
        );
      }

      const insertData: any = {
        name,
        email,
        role,
        auth_type,
        created_at: new Date(),
      };

      // Only include password for "Others" auth type
      if (auth_type === AuthType.Others && hashedPassword) {
        insertData.password = hashedPassword;
      }

      const { data, error } = await supabase
        .from("users")
        .insert([insertData])
        .select()
        .single();

      if (error) {
        if (error.code === "23505") {
          throw new Error("Email already registered");
        }
        throw new Error(`Failed to create user: ${error.message}`);
      }

      if (!data) {
        throw new Error("Failed to create user: No data returned");
      }

      if (!data?.id) {
        throw new Error(`No id found of user created`);
      }

      const account = await Account.create({
        id: data.id ?? "", // Using id as the primary key
        user_id: data.id ?? "",
        company_description: "",
        company_name: "",
        website: "",
        avatar_url: "",
        full_name: "",
        location: "",
        date: null,
        industry: "",
        email_notification: true,
        new_event_notification: true,
        showInvestors: false,
      });

      const vault = await createFolder(data.id, "Home", null);

      const investor = await Investor.createInvestor(data.id);

      const userSubscription = await SuperAdmin.createUserSubscription(data.id);

      mailService.sendEnhancedWelcomeEmailById(data.id);

      return data as IUser;
    } catch (error: any) {
      console.error("Error in User.create:", error);
      throw error;
    }
  },

  async findByEmail(email: string): Promise<IUser | null> {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("email", email)
        .single();

      if (error) {
        if (error.code === "PGRST116") return null; // No rows returned
        throw new Error(`Failed to find user by email: ${error.message}`);
      }

      return data as IUser;
    } catch (error: any) {
      console.error("Error in User.findByEmail:", error);
      throw error;
    }
  },

  async findByResetToken(token: string): Promise<IUser | null> {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("reset_password_token", token)
        .gt("reset_password_expires", new Date().toISOString())
        .single();

      if (error) {
        if (error.code === "PGRST116") return null; // No rows returned
        throw new Error(`Failed to find user by reset token: ${error.message}`);
      }

      return data as IUser;
    } catch (error: any) {
      console.error("Error in User.findByResetToken:", error);
      throw error;
    }
  },

  async updateResetToken(
    id: string,
    token: string,
    expires: Date
  ): Promise<void> {
    try {
      if (!id) {
        throw new Error("User ID is required");
      }

      const { error } = await supabase
        .from("users")
        .update({
          reset_password_token: token,
          reset_password_expires: expires,
          updated_at: new Date(),
        })
        .eq("id", id);

      if (error) {
        throw new Error(`Failed to update reset token: ${error.message}`);
      }
    } catch (error) {
      console.error("Error in User.updateResetToken:", error);
      throw error;
    }
  },

  async updatePassword(id: string, password: string): Promise<void> {
    try {
      if (!id) {
        throw new Error("User ID is required");
      }
      // Hash new password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const { error } = await supabase
        .from("users")
        .update({
          password: hashedPassword,
          reset_password_token: null,
          reset_password_expires: null,
          updated_at: new Date(),
        })
        .eq("id", id);

      if (error) {
        throw new Error(`Failed to update password: ${error.message}`);
      }
    } catch (error) {
      console.error("Error in User.updatePassword:", error);
      throw error;
    }
  },

  async findById(id: string): Promise<IUser | null> {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        if (error.code === "PGRST116") return null; // No rows returned
        throw new Error(`Failed to find user by ID: ${error.message}`);
      }

      return data as IUser;
    } catch (error: any) {
      console.error("Error in User.findById:", error);
      throw error;
    }
  },

  async comparePassword(
    user: IUser,
    candidatePassword: string
  ): Promise<boolean> {
    try {
      // Can't compare password for OAuth users
      if (
        user.auth_type === AuthType.Google ||
        user.auth_type === AuthType.LinkedIn
      ) {
        throw new Error("Password comparison not available for OAuth users");
      }

      if (!user.password) {
        throw new Error("User has no password to compare");
      }

      return await bcrypt.compare(candidatePassword, user.password);
    } catch (error: any) {
      console.error("Error in User.comparePassword:", error);
      throw error;
    }
  },

  // Helper methods for different auth types
  async createWithGoogle(userData: {
    name: string;
    email: string;
    role?: string;
  }): Promise<IUser> {
    return this.create({
      ...userData,
      auth_type: AuthType.Google,
      role: userData.role || "user",
    } as IUser);
  },

  async createWithLinkedIn(userData: {
    name: string;
    email: string;
    role?: string;
  }): Promise<IUser> {
    return this.create({
      ...userData,
      auth_type: AuthType.LinkedIn,
      role: userData.role || "user",
    } as IUser);
  },

  async createWithPassword(userData: {
    name: string;
    email: string;
    password: string;
    role?: string;
  }): Promise<IUser> {
    return this.create({
      ...userData,
      auth_type: AuthType.Others,
      role: userData.role || "user",
    } as IUser);
  },

  // Check if user can login with password
  async canLoginWithPassword(email: string): Promise<boolean> {
    try {
      const user = await this.findByEmail(email);
      return user ? user.auth_type === AuthType.Others : false;
    } catch (error: any) {
      console.error("Error in User.canLoginWithPassword:", error);
      return false;
    }
  },

  // Get user's authentication type
  async getAuthType(email: string): Promise<AuthType | null> {
    try {
      const user = await this.findByEmail(email);
      return user ? user.auth_type || null : null;
    } catch (error: any) {
      console.error("Error in User.getAuthType:", error);
      return null;
    }
  },
};
