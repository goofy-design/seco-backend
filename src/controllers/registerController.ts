import { supabase } from "@/config/supabase";
import { EventApplication } from "@/models/EventApplication";
import { Respones } from "@/models/Responses";
import { Request, Response } from "express";
import mailService from "@/service/mailService";

class RegisterController {
  async register(req: Request, res: Response) {
    try {
      const { event_id, qa } = req.body;
      const user_id = req.user?.id; // Assuming user ID is stored in req.user after authentication

      if (!user_id || !event_id || !qa) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const { data, error } = await supabase
        .from("responses")
        .insert([{ user_id, event_id, qa }]);

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(200).json({ success: true, data });
    } catch (error) {
      console.error("Error during registration:", error);
      return res.status(500).json({
        error: "Internal server error",
        details: error || "An unexpected error occurred",
      });
    }
  }
  async registeredData(req: Request, res: Response) {
    try {
      const { event_id } = req.query;
      const user_id = req.user?.id;
      if (!user_id || !event_id) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const { data, error } = await supabase
        .from("responses")
        .select("*")
        .eq("user_id", user_id)
        .eq("event_id", event_id);

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      return res.status(200).json({ success: true, data });
    } catch (error) {
      console.error("Error during registration:", error);
      return res.status(500).json({
        error: "Internal server error",
        details: error || "An unexpected error occurred",
      });
    }
  }
  async getEventResponses(req: Request, res: Response) {
    try {
      const reqData = req.body;
      if (!reqData?.user_id) {
        return res.status(400).json({ error: "No user id found!" });
      }
      if (!reqData?.event_id) {
        return res.status(400).json({ error: "No event id found!" });
      }
      const { user_id, event_id, applied_date, status } = reqData;
      const applicationData = { user_id, event_id, applied_date, status };

      const applicationResponseData = await EventApplication.create(
        applicationData
      );
      if (!applicationResponseData?.id) {
        return res.status(500).json({
          error: "Something went wrong while submitting your application.",
        });
      }

      interface FormField {
        question: string;
        answer: string;
        type: string;
        fieldId: string;
        files: string[];
        folders: string[];
      }

      let responseInsertErrors: any[] = [];
      await Promise.all(
        (reqData.formData as FormField[]).map(async (field: FormField) => {
          try {
            await Respones.create({
              user_id: reqData.user_id as string,
              event_id: reqData.event_id as string,
              submitted_at: applied_date as string,
              application_id: applicationResponseData.id as string,
              question: field.question,
              answer: field.answer,
              type: field.type,
              files: field.files || [],
              folders: field.folders || [],
            });
          } catch (err) {
            responseInsertErrors.push({
              question: field.question,
              error: (err as any)?.message || err,
            });
          }
        })
      );

      if (responseInsertErrors.length > 0) {
        return res.status(500).json({
          error: "One or more responses failed to save.",
          details: responseInsertErrors,
        });
      }

      const { data: mailData, error: mailError } = await supabase
        .from("account")
        .select("email_notification")
        .eq("user_id", user_id)
        .single();

      if (mailData?.email_notification === true) {
        mailService.sendApplicationSubmittedEmailById(user_id, event_id);
      }

      mailService.sendNewApplicationReceivedEmailById(event_id);

      return res.status(200).json({
        success: true,
        message: "Application and responses submitted successfully.",
      });
    } catch (error) {
      console.error("Error fetching event responses:", error);
      return res.status(500).json({
        error: "Internal server error",
        details: error || "An unexpected error occurred",
      });
    }
  }
}
export default new RegisterController();
