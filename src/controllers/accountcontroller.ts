import { Request, Response } from "express";
import { Account, IAccount } from "../models/Account";
import uploadToSupabase from "../service/uploadService";
import { supabase } from "../config/supabase";

class AccountController {
  async createAccount(req: Request, res: Response) {
    try {
      const {
        id,
        company_description,
        company_name,
        website,
        avatar_url,
        full_name,
        location,
        date,
        industry,
        email_notification,
        new_event_notification,
        showInvestors,
      } = req.body;
      const accountData: IAccount = {
        id, // Add the id field
        user_id: id,
        company_description,
        company_name,
        website,
        avatar_url,
        full_name,
        location,
        date: date && date.trim() !== "" ? date : null,
        industry,
        email_notification:
          email_notification !== undefined ? email_notification : true,
        new_event_notification:
          new_event_notification !== undefined ? new_event_notification : true,
        showInvestors: showInvestors !== undefined ? showInvestors : false,
      };
      const account = await Account.create(accountData);
      return res.status(201).json({ account });
    } catch (error: any) {
      console.error("Error creating account:", error);
      res.status(400).json({
        error: "Error creating account",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async findById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id || id === "undefined" || typeof id !== "string") {
        return res.status(400).json({
          error: "Invalid id",
          details: "id is required and must be a valid UUID string",
        });
      }
      const account = await Account.findById(id);
      if (!account) {
        return res.status(404).json({
          error: "Account not found",
          details: `No account found with id ${id}`,
        });
      }
      return res.status(200).json({ account });
    } catch (error: any) {
      console.error("Error fetching account by id:", error);
      res.status(400).json({
        error: "Error fetching account",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getAll(_req: Request, res: Response) {
    try {
      const accounts = await Account.getAll();
      return res.status(200).json({ accounts });
    } catch (error: any) {
      console.error("Error fetching accounts:", error);
      res.status(400).json({
        error: "Error fetching accounts",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async editAccount(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id || id === "undefined" || typeof id !== "string") {
        return res.status(400).json({
          error: "Invalid id",
          details: "id is required and must be a valid UUID string",
        });
      }
      const updatedData: Partial<IAccount> = req.body;
      if (typeof updatedData.date === "undefined" || updatedData.date === "") {
        updatedData.date = null;
      } else if (updatedData.date !== null) {
        const dateStr =
          typeof updatedData.date === "string"
            ? updatedData.date
            : (updatedData.date as any) instanceof Date
            ? (updatedData.date as Date).toISOString().slice(0, 10)
            : String(updatedData.date);

        const isValidDateFormat = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
        if (!isValidDateFormat) {
          return res.status(400).json({
            error: "Invalid date format",
            details: "Date must be in YYYY-MM-DD format (e.g., '2025-06-11')",
          });
        }
        updatedData.date = dateStr;
      }
      const account = await Account.edit(id, updatedData);
      return res.status(200).json({ account });
    } catch (error: any) {
      console.error("Error editing account:", error);
      return res.status(400).json({
        error: "Error editing account",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async deleteAccount(req: Request, res: Response) {
    try {
      const { id } = req.params;

      if (!id || id === "undefined" || typeof id !== "string") {
        return res.status(400).json({
          error: "Invalid id",
          details: "id is required and must be a valid UUID string",
        });
      }

      const account = await Account.findById(id);
      if (!account) {
        return res.status(404).json({
          error: "Account not found",
          details: `No account found with id ${id}`,
        });
      }
      if (account.avatar_url) {
        const filePath = account.avatar_url.split(
          `${process.env.SUPABASE_URL}/storage/v1/object/public/${
            process.env.SUPABASE_BUCKET_NAME || ""
          }/`
        )[1];
        if (filePath) {
          const { error: storageError } = await supabase.storage
            .from(process.env.SUPABASE_BUCKET_NAME || "")
            .remove([filePath]);
          if (storageError) {
            console.error("Error deleting avatar from storage:", storageError);
            return res.status(500).json({
              error: "Error deleting avatar",
              details:
                storageError.message || "Failed to delete avatar from storage",
            });
          }
        }
      }

      await Account.delete(id);
      return res.status(200).json({
        message: "Account and associated avatar deleted successfully",
      });
    } catch (error: any) {
      console.error("Error deleting account:", error);
      res.status(400).json({
        error: "Error deleting account",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getDetailByUserId(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      if (!userId || typeof userId !== "string") {
        return res.status(400).json({
          error: "Invalid user ID",
          details:
            "userId is required in the URL path and must be a valid UUID string",
        });
      }

      const { data: userData, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .single();

      const { data: accountData, error: accountError } = await supabase
        .from("account")
        .select("*")
        .eq("user_id", userId)
        .single();

      const { data: files, error: fileError } = await supabase
        .from("files")
        .select("*")
        .eq("user_id", userId);

      return res.status(200).json({
        ...userData,
        accountData: accountData || {},
        files: files?.length || 0,
      });
    } catch (error: any) {
      console.error("Error fetching account details by user ID:", error);
      res.status(400).json({
        error: "Error fetching account details by user ID",
        details: error.message || "Unknown error occurred",
      });
    }
  }
}

export default new AccountController();
