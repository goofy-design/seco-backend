import { Request, Response } from "express";
import {
  EventApplication,
  IEventApplication,
} from "./../models/EventApplication";
import { supabase } from "@/config/supabase";

class EventApplicationController {
  async getAll(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const applications = await EventApplication.getAll(id);
      return res.status(200).json({ applications });
    } catch (error: any) {
      console.error("Error fetching event applications:", error);
      res.status(400).json({
        error: "Error fetching event applications",
        details: error.message || "Unknown error occurred",
      });
    }
  }
  async getAllByEventId(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const applications = await EventApplication.getAllByEventId(id);
      return res.status(200).json({ applications });
    } catch (error: any) {
      console.error("Error fetching event applications:", error);
      res.status(400).json({
        error: "Error fetching event applications",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getApplicationsByResponse(req: Request, res: Response) {
    try {
      const { responseId } = req.params;
      if (!responseId || typeof responseId !== "string") {
        return res.status(400).json({
          error: "Invalid response ID",
          details:
            "responseId is required in the URL path and must be a valid UUID string",
        });
      }

      const application = await EventApplication.findByResponse(responseId);
      return res.status(200).json({ application });
    } catch (error: any) {
      console.error("Error fetching event application by response:", error);
      res.status(400).json({
        error: "Error fetching event application by response",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getApplicationsByStatus(req: Request, res: Response) {
    try {
      const { status } = req.params;
      const validStatuses = [
        "Submitted",
        "Not-Submitted",
        "Reviewing",
        "Accepted",
        "Rejected",
      ];

      if (!status || !validStatuses.includes(status)) {
        return res.status(400).json({
          error: "Invalid status",
          details: `Status must be one of: ${validStatuses.join(", ")}`,
        });
      }

      const applications = await EventApplication.findByStatus(
        status as IEventApplication["status"]
      );
      return res.status(200).json({ applications });
    } catch (error: any) {
      console.error("Error fetching event applications by status:", error);
      res.status(400).json({
        error: "Error fetching event applications by status",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getApplicationById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        return res.status(400).json({
          error: "Invalid ID",
          details:
            "id is required in the URL path and must be a valid UUID string",
        });
      }

      const application = await EventApplication.findById(id);

      if (!application) {
        return res.status(404).json({
          error: "Event application not found",
          details: `No event application found with ID ${id}`,
        });
      }
      const { data: response, error } = await supabase
        .from("responses")
        .select("*")
        .eq("application_id", id);

      if (error) {
        return res.status(500).json({
          error: "Error fetching response data",
          details: error.message || "Unknown error occurred",
        });
      }
      if (response && response.length > 0) {
        application.response = response;
        for (const res of response) {
          // if files or folders are present, fetch them from respective database tables using the ids present in the current array of files and folders and get their URLs + names
          if (res.files && Array.isArray(res.files) && res.files.length > 0) {
            const { data: files, error: filesError } = await supabase
              .from("files")
              .select("id, name, storage_path")
              .in("id", res.files);
            if (!filesError && files) {
              res.filesData = files;
            }
          }

          if (
            res.folders &&
            Array.isArray(res.folders) &&
            res.folders.length > 0
          ) {
            const { data: folders, error: foldersError } = await supabase
              .from("folders")
              .select("id, name")
              .in("id", res.folders);

            if (!foldersError && folders) {
              res.foldersData = folders;
            }
          }
        }
      } else {
        application.response = null;
      }
      return res.status(200).json({ application });
    } catch (error: any) {
      console.error("Error fetching event application by ID:", error);
      res.status(400).json({
        error: "Error fetching event application",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async editApplication(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { response_id, ...updatedData } = req.body;

      if (!id || typeof id !== "string") {
        return res.status(400).json({
          error: "Invalid ID",
          details:
            "id is required in the URL path and must be a valid UUID string",
        });
      }

      const currentApplication = await EventApplication.findById(id);
      if (!currentApplication) {
        return res.status(404).json({
          error: "Event application not found",
          details: `No event application found with ID ${id}`,
        });
      }

      // Prevent updating response_id
      // if (response_id !== undefined && response_id !== currentApplication.response_id) {
      //     return res.status(403).json({
      //         error: "Forbidden",
      //         details: "Updating response_id is not allowed",
      //     });
      // }

      if (updatedData.status) {
        const validStatuses = [
          "Submitted",
          "Not-Submitted",
          "Reviewing",
          "Accepted",
          "Rejected",
        ];
        if (!validStatuses.includes(updatedData.status)) {
          return res.status(400).json({
            error: "Invalid status",
            details: `Status must be one of: ${validStatuses.join(", ")}`,
          });
        }
      }

      if (updatedData.documents && typeof updatedData.documents === "string") {
        try {
          updatedData.documents = JSON.parse(updatedData.documents);
          if (!Array.isArray(updatedData.documents)) {
            throw new Error("Documents must be an array");
          }
        } catch (error) {
          return res.status(400).json({
            error: "Invalid documents format",
            details:
              'Documents must be a valid JSON array (e.g., ["url1", "url2"])',
          });
        }
      }

      const application = await EventApplication.edit(id, updatedData);
      return res.status(200).json({ application });
    } catch (error: any) {
      console.error("Error updating event application:", error);
      res.status(400).json({
        error: "Error updating event application",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async deleteApplication(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        return res.status(400).json({
          error: "Invalid ID",
          details:
            "id is required in the URL path and must be a valid UUID string",
        });
      }

      await EventApplication.delete(id);
      return res
        .status(200)
        .json({ message: "Event application deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting event application:", error);
      res.status(400).json({
        error: "Error deleting event application",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getJudgeParticipantsByEventId(req: Request, res: Response) {
    //get all event application for a given event id
    // also get user detail and judge detail from its respective tables for each application
    try {
      const { id } = req.params;

      const { data: applications, error: appError } = await supabase
        .from("event_applications")
        .select("user_id, id, applied_date, judge_id, status")
        .eq("event_id", id)
        .order("applied_date", { ascending: false });
      if (appError) throw appError;
      if (!applications || applications.length === 0) {
        return res
          .status(200)
          .json({ message: "No applications found", applications: [] });
      }
      for (const app of applications) {
        // Fetch user details
        const { data: user, error: userError } = await supabase
          .from("users")
          .select("id, name, email")
          .eq("id", app.user_id)
          .single();
        if (userError) throw userError;
        (app as any).user = user;

        // Fetch judge details if judge_id is present
        if (app.judge_id) {
          const { data: judge, error: judgeError } = await supabase
            .from("judge")
            .select("id, name, email")
            .eq("id", app.judge_id)
            .single();
          if (judgeError) throw judgeError;
          (app as any).judge = judge;
        }
      }
      return res.status(200).json({ applications });
    } catch (error: any) {
      console.error("Error fetching judge participants by event ID:", error);
      res.status(400).json({
        error: "Error fetching judge participants",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async reassignJudge(req: Request, res: Response) {
    try {
      const payload = req.body;
      const eventId = payload.eventId;
      const updatedParticipants = payload.updatedParticipants;
      if (
        !Array.isArray(updatedParticipants) ||
        updatedParticipants.length === 0
      ) {
        return res.status(400).json({
          error: "Invalid request body",
          details:
            "Request body must have an 'updatedParticipants' array with objects containing 'applicationId' and 'judgeId'",
        });
      }
      if (!eventId || typeof eventId !== "string") {
        return res.status(400).json({
          error: "Invalid event ID",
          details:
            "eventId is required in the request body and must be a valid UUID string",
        });
      }

      const results = [];
      for (const assignment of updatedParticipants) {
        const { applicationId, judgeId } = assignment;
        if (!applicationId || !judgeId) {
          results.push({
            applicationId,
            success: false,
            error: "Missing event application id or judge id",
          });
          continue;
        }
        try {
          const { data: application, error: updateError } = await supabase
            .from("event_applications")
            .update({ judge_id: judgeId })
            .eq("id", applicationId)
            .select()
            .single();
          if (updateError) {
            throw updateError;
          }
          results.push({
            applicationId,
            success: true,
            application,
          });
        } catch (err: any) {
          results.push({
            applicationId,
            success: false,
            error: err.message || "Unknown error occurred",
          });
        }
      }

      return res.status(200).json({ results });
    } catch (error: any) {
      console.error("Error reassigning judges:", error);
      res.status(400).json({
        error: "Error reassigning judges",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async updateUserStatus(req: Request, res: Response) {
    try {
      const { updates: statuses } = req.body;
      if (!Array.isArray(statuses) || statuses.length === 0) {
        return res.status(400).json({
          error: "Invalid request body",
          details:
            "Request body must have a 'statuses' array with objects containing 'id' and 'status'",
        });
      }

      const results = [];
      for (const stat of statuses) {
        const { id, status } = stat;

        if (!id || !status) {
          results.push({
            id,
            success: false,
            error: "Missing id or status",
          });
          continue;
        }

        try {
          const { data, error } = await supabase
            .from("event_applications")
            .update({ status })
            .eq("id", id)
            .select()
            .single();

          if (error) throw error;

          results.push({
            id,
            success: true,
            application: data,
          });
        } catch (err: any) {
          results.push({
            id,
            success: false,
            error: err.message || "Unknown error occurred",
          });
        }
      }

      return res.status(200).json({ results });
    } catch (error: any) {
      console.error("Error updating user status:", error);
      res.status(400).json({
        error: "Error updating user status",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getRegisteredEventsByUser(req: Request, res: Response) {
    try {
      const userId = req.params.userId;
      if (!userId) {
        return res.status(400).json({
          error: "Invalid user ID",
          details: "userId is required in the request parameters",
        });
      }

      const { data: applications, error } = await supabase
        .from("event_applications")
        .select("event_id")
        .eq("user_id", userId);

      if (error) throw error;
      const registeredEventIds = applications.map((app) => app.event_id);
      const uniqueEventIds = Array.from(new Set(registeredEventIds));

      const { data: events, error: fetchError } = await supabase
        .from("events")
        .select("*")
        .in("id", uniqueEventIds);

      if (fetchError) throw fetchError;

      return res.status(200).json({ events });
    } catch (error: any) {
      console.error("Error fetching registered events:", error);
      res.status(400).json({
        error: "Error fetching registered events",
        details: error.message || "Unknown error occurred",
      });
    }
  }
}

export default new EventApplicationController();
