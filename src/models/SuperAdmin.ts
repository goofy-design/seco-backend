import { supabase } from "@/config/supabase";
import mailService from "@/service/mailService";

export interface ISuperAdmin {
  id?: string;
  name: string;
  email: string;
  role:
    | "user"
    | "admin"
    | "superadmin"
    | "judge"
    | "organizer"
    | "founder"
    | "reviewer"
    | "investor"
    | null;
  status: "active" | "inactive" | "pending" | "blocked";
  updated_at: string;
}

export interface ISuperAdminEvents {
  id: string;
  name: string;
  organizer: string;
  status: string;
  date: string;
  applications: string;
  views: string;
}

export interface ISuperAdminGeneralSetting {
  site_name: string;
  site_description: string;
  contact_email: string;
  support_email: string;
  max_upload_limit: number;
  default_user_role:
    | "user"
    | "admin"
    | "superadmin"
    | "judge"
    | "organizer"
    | "founder"
    | "reviewer"
    | "investor";
  maintenance_mode: boolean;
  allow_registration: boolean;
}

export interface ISuperAdminSecuritySetting {
  minimum_password_length: number;
  password_expiry: number;
  failed_login_limit: number;
  session_timeout: number;
}

export interface ISuperAdminNotificationSetting {
  system_email_notifications: boolean;
  admin_alerts: boolean;
  security_alerts: boolean;
  weekly_reports: boolean;
  marketing_emails: boolean;
  new_user_registration: boolean;
  new_applications: boolean;
  new_event_creation: boolean;
  user_feedback: boolean;
}

export interface ISuperAdminIntegrationSetting {
  id?: string;
  smtp_host?: string;
  smtp_port?: number;
  smtp_username?: string;
  smtp_password?: string;
  google_login_enabled?: boolean;
  linkedin_login_enabled?: boolean;
  created_at?: string;
}

export const SuperAdmin = {
  async getAllUsers(): Promise<ISuperAdmin[] | null> {
    const { data, error } = await supabase
      .from("users")
      .select("id, name, email, role, status, updated_at");

    if (error) throw error;
    if (!data || data.length === 0) return null;
    return data as ISuperAdmin[];
  },

  async editUser(
    id: string,
    updates: Partial<ISuperAdmin>
  ): Promise<ISuperAdmin | null> {
    const { data, error } = await supabase
      .from("users")
      .update(updates)
      .eq("id", id)
      .select("id, name, email, role, status, updated_at")
      .single();
    if (error) throw error;
    return data as ISuperAdmin;
  },

  async deleteUser(id: string): Promise<boolean> {
    const { error } = await supabase.from("users").delete().eq("id", id);
    if (error) throw error;
    return true;
  },

  async updatedLogin(id: string): Promise<boolean> {
    const { error } = await supabase
      .from("users")
      .update({ updated_at: new Date().toISOString(), login_attempt: 0 })
      .eq("id", id);

    if (error) throw error;
    return true;
  },

  async checkUserAccess(id: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("users")
      .select("status")
      .eq("id", id)
      .single(); // get only one user
    if (error) {
      console.error("Error fetching user status:", error.message);
      return false; // or throw error depending on context
    }
    if (data?.status === "blocked") {
      return false;
    }
    return true;
  },

  async getAllEvents(): Promise<ISuperAdminEvents[] | null> {
    const { data: events, error: eventError } = await supabase
      .from("events")
      .select("id, title, created_by, start_date, status");
    if (eventError) throw eventError;
    if (!events || events.length === 0) return null;
    const { data: applications, error: appError } = await supabase
      .from("event_applications")
      .select("event_id");
    if (appError) throw appError;
    const applicationCountMap: Record<string, number> = {};
    applications?.forEach(({ event_id }) => {
      applicationCountMap[event_id] = (applicationCountMap[event_id] || 0) + 1;
    });
    const createdByIds = [...new Set(events.map((event) => event.created_by))];
    const { data: users, error: usersError } = await supabase
      .from("users")
      .select("id, name")
      .in("id", createdByIds);
    if (usersError) throw usersError;
    const userMap: Record<string, string> = {};
    users?.forEach((user) => {
      userMap[user.id] = user.name;
    });
    const finalData: ISuperAdminEvents[] = events.map((event) => ({
      id: event.id,
      name: event.title,
      organizer: userMap[event.created_by] || "Unknown",
      status: event.status,
      date: event.start_date,
      applications: (applicationCountMap[event.id] || 0).toString(),
      views: "100",
    }));

    return finalData;
  },

  async createGeneralSettings(id: string): Promise<ISuperAdminGeneralSetting> {
    const { data, error } = await supabase
      .from("general_setting")
      .insert([
        {
          user_id: id,
          updated_at: new Date().toISOString(),
        },
      ])
      .single();

    if (error) {
      throw new Error(`Failed to create settings: ${error.message}`);
    }

    return data as ISuperAdminGeneralSetting;
  },

  async getGeneralSettings(id: string): Promise<ISuperAdminGeneralSetting> {
    const { data, error } = await supabase
      .from("general_setting")
      .select("*")
      .eq("user_id", id)
      .single();

    if (error) {
      throw new Error(`Failed to fetch settings: ${error.message}`);
    }

    if (!data) {
      throw new Error("No general settings found for this user.");
    }

    return data as ISuperAdminGeneralSetting;
  },

  async updateGeneralSettings(
    id: string,
    updatedFields: Partial<ISuperAdminGeneralSetting>
  ): Promise<ISuperAdminGeneralSetting> {
    const { data, error } = await supabase
      .from("general_setting")
      .update({
        ...updatedFields,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", id)
      .single();

    if (error) {
      throw new Error(`Failed to update settings: ${error.message}`);
    }

    return data as ISuperAdminGeneralSetting;
  },

  async getSecuritySetting(): Promise<ISuperAdminSecuritySetting> {
    const { data, error } = await supabase
      .from("security_setting")
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to fetch security settings: ${error.message}`);
    }

    if (!data) {
      throw new Error("No security settings found for this user.");
    }

    return data as ISuperAdminSecuritySetting;
  },

  async updateSecuritySetting(
    updatedFields: Partial<ISuperAdminSecuritySetting>
  ): Promise<ISuperAdminSecuritySetting> {
    const { data: existingData, error: fetchError } = await supabase
      .from("security_setting")
      .select("id")
      .single();

    if (fetchError) {
      throw new Error(
        `Failed to fetch security settings: ${fetchError.message}`
      );
    }

    const { data, error } = await supabase
      .from("security_setting")
      .update({
        ...updatedFields,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingData.id)
      .single();

    if (error) {
      throw new Error(`Failed to update security settings: ${error.message}`);
    }

    return data as ISuperAdminSecuritySetting;
  },

  async createNotificationSettings(
    id: string
  ): Promise<ISuperAdminNotificationSetting> {
    const { data, error } = await supabase
      .from("notification_setting")
      .insert([
        {
          user_id: id,
          updated_at: new Date().toISOString(),
        },
      ])
      .single();

    if (error) {
      throw new Error(`Failed to create settings: ${error.message}`);
    }

    return data as ISuperAdminNotificationSetting;
  },

  async getNotificationSetting(
    id: string
  ): Promise<ISuperAdminNotificationSetting> {
    const { data, error } = await supabase
      .from("notification_setting")
      .select("*")
      .eq("user_id", id)
      .single();

    if (error) {
      throw new Error(
        `Failed to fetch notification settings: ${error.message}`
      );
    }

    if (!data) {
      throw new Error("No notification settings found for this user.");
    }

    return data as ISuperAdminNotificationSetting;
  },

  async updateNotificationSetting(
    id: string,
    updatedFields: Partial<ISuperAdminNotificationSetting>
  ): Promise<ISuperAdminNotificationSetting> {
    const { data, error } = await supabase
      .from("notification_setting")
      .update({
        ...updatedFields,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", id)
      .single();

    if (error) {
      throw new Error(
        `Failed to update notification settings: ${error.message}`
      );
    }

    return data as ISuperAdminNotificationSetting;
  },

  async getAllSubscriptions(): Promise<
    {
      id: string;
      name: string;
      price: number;
      billing: string;
      features: string[];
      modules: string[];
    }[]
  > {
    const { data, error } = await supabase
      .from("subscription_plans")
      .select("id, name, price, billing_cycle, features, modules");

    if (error) throw error;
    return (data || []).map((sub) => ({
      ...sub,
      billing: sub.billing_cycle,
      billing_cycle: undefined,
    }));
  },

  async createSubscription(subscription: {
    id: string;
    name: string;
    price: number;
    billing: string;
    features: string[];
    modules: string[];
  }): Promise<boolean> {
    // Convert 'billing' to 'billing_cycle'
    const { billing, ...rest } = subscription;
    const payload = {
      ...rest,
      billing_cycle: billing,
    };

    const { error } = await supabase.from("subscription_plans").insert(payload);

    if (error) throw error;
    return true;
  },

  async updateSubscription(
    id: string,
    updates: Partial<{
      id: string;
      name: string;
      price: number;
      billing: string;
      features: string[];
      modules: string[];
    }>
  ): Promise<boolean> {
    // Convert 'billing' to 'billing_cycle' if present
    const { billing, ...rest } = updates;
    const payload =
      billing !== undefined ? { ...rest, billing_cycle: billing } : { ...rest };

    const { error } = await supabase
      .from("subscription_plans")
      .update(payload)
      .eq("id", id);

    if (error) throw error;
    return true;
  },

  async deleteSubscription(id: string): Promise<boolean> {
    const { error } = await supabase
      .from("subscription_plans")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return true;
  },

  async createUserSubscription(id: string): Promise<boolean> {
    const { error } = await supabase
      .from("user_subscriptions")
      .insert([{ id }]);
    if (error) throw error;
    return true;
  },

  async accessModules(): Promise<{ name: string; modules: string[] }[]> {
    try {
      const { data, error } = await supabase
        .from("subscription_plans")
        .select("id,name, modules");

      if (error) throw error;

      return data || [];
    } catch (error: any) {
      console.error("Error fetching subscription modules:", error.message);
      throw new Error("Failed to fetch subscription modules");
    }
  },

  async getIntegrationSettings(): Promise<ISuperAdminIntegrationSetting> {
    const { data, error } = await supabase
      .from("integration_setting")
      .select("*")
      .single();

    if (error && error.code !== "PGRST116") {
      // PGRST116 is "no rows returned"
      throw error;
    }

    // Return default values if no settings exist
    return (
      data || {
        smtp_host: "",
        smtp_port: 587,
        smtp_username: "",
        smtp_password: "",
        google_login_enabled: false,
        linkedin_login_enabled: false,
      }
    );
  },

  async updateIntegrationSettings(
    settings: Partial<ISuperAdminIntegrationSetting>
  ): Promise<ISuperAdminIntegrationSetting> {
    const updateData = {
      ...settings,
      created_at: new Date().toISOString(),
    };

    // Try to update first, if no rows affected, insert
    const { data, error } = await supabase
      .from("integration_setting")
      .upsert(updateData, { onConflict: "id" })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data as ISuperAdminIntegrationSetting;
  },

  async testEmailConnection(smtpConfig: {
    smtpHost: string;
    smtpPort: string;
    smtpUsername: string;
    smtpPassword: string;
  }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    return await mailService.testCustomSMTPConnection(smtpConfig);
  },

  async checkAdmin(id: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("users")
      .select("role")
      .eq("id", id)
      .single();
    if (error) {
      console.error("Error fetching user role:", error.message);
      return false; // or throw error depending on context
    }
    if (data?.role === "superadmin" || data?.role === "admin") {
      return true;
    }
    return false;
  },
};
