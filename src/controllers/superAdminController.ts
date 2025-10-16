import { Request, Response } from "express";
import { SuperAdmin } from "@/models/SuperAdmin";
import { supabase } from "@/config/supabase";

function convertToIST(dateString: string): string | null {
  if (!dateString) return null;

  const date = new Date(dateString);
  if (isNaN(date.getTime())) return null;

  return date
    .toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })
    .replace(",", "");
}

class SuperAdminController {
  async getAllUsers(req: Request, res: Response) {
    try {
      const data = await SuperAdmin.getAllUsers();
      const transformedData = data?.map((user) => ({
        ...user,
        updated_at: user.updated_at ? convertToIST(user.updated_at) : null,
      }));
      return res.status(200).json({ data: transformedData });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async editUser(req: Request, res: Response) {
    try {
      const { id, ...updates } = req.body;
      if (!id) return res.status(400).json({ error: "User ID is required" });
      const data = await SuperAdmin.editUser(id, updates);
      return res.status(200).json({ success: true, data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async deleteUser(req: Request, res: Response) {
    try {
      const { id } = req.body;
      if (!id || typeof id !== "string")
        return res.status(400).json({ error: "User ID is required" });
      await SuperAdmin.deleteUser(id);
      return res
        .status(200)
        .json({ success: true, message: "User deleted successfully" });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async getAllEvents(req: Request, res: Response) {
    try {
      const data = await SuperAdmin.getAllEvents();
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async getGeneralSettings(req: Request, res: Response) {
    const { id } = req.params;
    try {
      const data = await SuperAdmin.getGeneralSettings(id);
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async updateGeneralSettings(req: Request, res: Response) {
    const { id } = req.params;
    const generalSetting = req.body;
    try {
      const data = await SuperAdmin.updateGeneralSettings(id, generalSetting);
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async getSecuritySetting(req: Request, res: Response) {
    try {
      const data = await SuperAdmin.getSecuritySetting();
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async updateSecuritySetting(req: Request, res: Response) {
    const securitySetting = req.body;

    try {
      const data = await SuperAdmin.updateSecuritySetting(securitySetting);
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async getNotificationSetting(req: Request, res: Response) {
    const { id } = req.params;

    try {
      const data = await SuperAdmin.getNotificationSetting(id);
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async updateNotificationSetting(req: Request, res: Response) {
    const { id } = req.params;
    const notificationSetting = req.body;

    try {
      const data = await SuperAdmin.updateNotificationSetting(
        id,
        notificationSetting
      );
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async getAllSubscriptions(req: Request, res: Response) {
    try {
      const data = await SuperAdmin.getAllSubscriptions();
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async createSubscription(req: Request, res: Response) {
    try {
      const subscription = req.body;
      await SuperAdmin.createSubscription(subscription);
      return res
        .status(201)
        .json({ success: true, message: "Subscription created successfully" });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async updateSubscription(req: Request, res: Response) {
    try {
      const updates = req.body;
      const { id } = req.params;
      if (!id)
        return res.status(400).json({ error: "Subscription ID is required" });
      await SuperAdmin.updateSubscription(id, updates);
      return res
        .status(200)
        .json({ success: true, message: "Subscription updated successfully" });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async deleteSubscription(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id)
        return res.status(400).json({ error: "Subscription ID is required" });
      await SuperAdmin.deleteSubscription(id);
      return res
        .status(200)
        .json({ success: true, message: "Subscription deleted successfully" });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async accessModules(req: Request, res: Response) {
    try {
      const data = await SuperAdmin.accessModules();
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async getIntegrationSettings(req: Request, res: Response) {
    try {
      const data = await SuperAdmin.getIntegrationSettings();

      // Convert snake_case to camelCase for frontend and hide password
      const response = {
        smtpHost: data.smtp_host || "",
        smtpPort: data.smtp_port || "587",
        smtpUsername: data.smtp_username || "",
        smtpPassword: data.smtp_password, // Hide password
        googleLoginEnabled: data.google_login_enabled || false,
        linkedinLoginEnabled: data.linkedin_login_enabled || false,
      };

      return res.status(200).json({ data: response });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async updateIntegrationSettings(req: Request, res: Response) {
    try {
      const {
        smtpHost,
        smtpPort,
        smtpUsername,
        smtpPassword,
        googleLoginEnabled,
        linkedinLoginEnabled,
      } = req.body;

      // Convert camelCase to snake_case for database
      const updateData: any = {
        smtp_host: smtpHost,
        smtp_port: smtpPort,
        smtp_username: smtpUsername,
        google_login_enabled: googleLoginEnabled,
        linkedin_login_enabled: linkedinLoginEnabled,
      };

      // Only update password if it's not the masked value
      if (smtpPassword && smtpPassword !== "••••••••••••") {
        updateData.smtp_password = smtpPassword;
      }

      const data = await SuperAdmin.updateIntegrationSettings(updateData);
      return res.status(200).json({
        success: true,
        message: "Integration settings saved successfully",
        data,
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async testEmailConnection(req: Request, res: Response) {
    try {
      const { smtpHost, smtpPort, smtpUsername, smtpPassword } = req.body;

      if (!smtpHost || !smtpPort || !smtpUsername || !smtpPassword) {
        return res.status(400).json({
          error: "All SMTP configuration fields are required",
        });
      }

      const result = await SuperAdmin.testEmailConnection({
        smtpHost,
        smtpPort,
        smtpUsername,
        smtpPassword,
      });

      if (result.success) {
        return res.status(200).json({
          success: true,
          message: "Email connection test successful",
          messageId: result.messageId,
        });
      } else {
        return res.status(400).json({
          success: false,
          error: "Email connection test failed",
          message: result.error,
        });
      }
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async getAnalyticsData(req: Request, res: Response) {
    try {
      const { timeframe } = req.body;
      let dateFilter = "";
      const now = new Date();

      switch (timeframe) {
        case "7D":
          const sevenDaysAgo = new Date(
            now.getTime() - 7 * 24 * 60 * 60 * 1000
          );
          dateFilter = sevenDaysAgo.toISOString();
          break;
        case "30D":
          const thirtyDaysAgo = new Date(
            now.getTime() - 30 * 24 * 60 * 60 * 1000
          );
          dateFilter = thirtyDaysAgo.toISOString();
          break;
        case "90D":
          const ninetyDaysAgo = new Date(
            now.getTime() - 90 * 24 * 60 * 60 * 1000
          );
          dateFilter = ninetyDaysAgo.toISOString();
          break;
        case "12M":
          const twelveMonthsAgo = new Date(
            now.getFullYear() - 1,
            now.getMonth(),
            now.getDate()
          );
          dateFilter = twelveMonthsAgo.toISOString();
          break;
        default:
          dateFilter = "";
      }

      const { data: user, error: userError } = await supabase
        .from("users")
        .select("*")
        .gte("created_at", dateFilter);
      if (userError) throw userError;

      const { data: event, error: eventError } = await supabase
        .from("events")
        .select("*")
        .gte("created_at", dateFilter);
      if (eventError) throw eventError;

      const { data: applications, error: applicationError } = await supabase
        .from("event_applications")
        .select("*")
        .gte("applied_date", dateFilter);
      if (applicationError) throw applicationError;

      return res.status(200).json({ user, event, applications });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async checkAdmin(req: Request, res: Response) {
    try {
      const { id } = req.body;
      const data = await SuperAdmin.checkAdmin(id);
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async updateEventStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!id) return res.status(400).json({ error: "Event ID is required" });
      if (!status) return res.status(400).json({ error: "Status is required" });
      const { data: event, error } = await supabase
        .from("events")
        .update({ status })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      if (!event) return res.status(404).json({ error: "Event not found" });
      return res
        .status(200)
        .json({ success: true, message: "Event status updated successfully" });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }
}

export default new SuperAdminController();
