import { Request, Response } from "express";
import { supabase } from "../config/supabase";
import { Event, IEvent } from "../models/Event";
import uploadToSupabase from "../service/uploadService";
import mailService from "../service/mailService";

class EventController {
  async getAll(_req: Request, res: Response) {
    try {
      const { data: events, error } = await supabase
        .from("events")
        .select("*")
        .eq("status", "active");
      if (error) {
        throw error;
      }
      return res.status(200).json({ events });
    } catch (error: any) {
      console.error("Error fetching events:", error);
      res.status(400).json({
        error: "Error fetching events",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getEventsByUser(req: Request, res: Response) {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(400).json({ error: "user_id is required" });
    }
    try {
      const { data: events, error } = await supabase
        .from("events")
        .select("*")
        .eq("created_by", userId);
      if (error) {
        throw error;
      }
      return res.status(200).json({ events });
    } catch (error: any) {
      console.error("Error fetching events by user:", error);
      res.status(400).json({
        error: "Error fetching events by user",
        details: error.message || "Unknown error occurred",
      });
    }
  }
  async searchAndFilterEvents(req: Request, res: Response) {
    try {
      const { title, type, start_date } = req.query;

      let query = supabase.from("events").select("*");

      if (title) {
        query = query.ilike("title", `%${title}%`);
      }

      if (type) {
        query = query.eq("type", type);
      }

      if (start_date) {
        query = query.gte("start_date", start_date as string);
      }

      const { data: events, error } = await query;

      if (error) {
        throw error;
      }

      return res.status(200).json({ events });
    } catch (error: any) {
      console.error("Error searching/filtering events:", error);
      res.status(400).json({
        error: "Error searching/filtering events",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async addEvent(req: Request, res: Response) {
    try {
      const eventData: IEvent = req.body;

      // Handle banner file upload if present
      if (req.file) {
        // Accept any file type for banner (image)
        const bannerUrl = await uploadToSupabase(req.file, "event-banners");
        eventData.banner = bannerUrl;
      }

      // Validate dates
      const startDate = new Date(eventData.start_date || "");
      eventData.start_date = startDate.toISOString().split("T")[0]; // Format to YYYY-MM-DD
      eventData.stages =
        typeof eventData.stages === "string"
          ? JSON.parse(eventData.stages)
          : eventData.stages || []; // Ensure stages is an array
      eventData.coordinates =
        typeof eventData.coordinates === "string"
          ? JSON.parse(eventData.coordinates)
          : eventData.coordinates || []; // Ensure coordinates is an array
      // Create event using the Event model
      const event = await Event.create(eventData);
      return res.status(201).json({ event });
    } catch (error: any) {
      console.error("Error adding event:", error);
      res.status(400).json({
        error: "Error adding event",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async editEvent(req: Request, res: Response) {
    const { id } = req.params;
    const updatedData: IEvent = req.body;

    try {
      // Only update banner if a new file is provided
      if (req.file) {
        const bannerUrl = await uploadToSupabase(req.file, "event-banners");
        updatedData.banner = bannerUrl;
      } else {
        // Remove banner from update if not provided, so old link remains
        if (typeof updatedData.banner !== "undefined") {
          delete updatedData.banner;
        }
      }

      const startDate = new Date(updatedData.start_date || "");
      updatedData.start_date = startDate.toISOString().split("T")[0]; // Format to YYYY-MM-DD
      updatedData.stages =
        typeof updatedData.stages === "string"
          ? JSON.parse(updatedData.stages)
          : updatedData.stages || []; // Ensure stages is an array
      updatedData.coordinates =
        typeof updatedData.coordinates === "string"
          ? JSON.parse(updatedData.coordinates)
          : updatedData.coordinates || []; // Ensure coordinates is an array

      const { data, error } = await supabase
        .from("events")
        .update(updatedData)
        .eq("id", id)
        .select();

      if (error) throw error;

      if (!data || data.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      mailService.sendEventDetailsUpdatedEmailById(id);

      return res.status(200).json({ event: data[0] });
    } catch (error: any) {
      console.error("Error editing event:", error);
      res
        .status(400)
        .json({ error: "Error editing event", details: error.message });
    }
  }

  async deleteEvent(req: Request, res: Response) {
    const { id } = req.params;

    try {
      const { error } = await supabase.from("events").delete().eq("id", id);

      if (error) throw error;

      return res.status(200).json({ message: "Event deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting event:", error);
      res
        .status(400)
        .json({ error: "Error deleting event", details: error.message });
    }
  }
  async getEventById(req: Request, res: Response) {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return res.status(200).json({ event: data });
  }
  async updateEvaluationCriteria(req: Request, res: Response) {
    const { id } = req.params;
    const payload = req.body;

    try {
      const { data, error } = await supabase
        .from("events")
        .update({ evaluation_criteria: payload })
        .eq("id", id)
        .select();

      if (error) throw error;

      if (!data || data.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      return res.status(200).json({ event: data[0] });
    } catch (error: any) {
      console.error("Error updating evaluation criteria:", error);
      res.status(400).json({
        error: "Error updating evaluation criteria",
        details: error.message || "Unknown error occurred",
      });
    }
  }
  async getEvaluationCriteria(req: Request, res: Response) {
    const { id } = req.params;

    try {
      const { data, error } = await supabase
        .from("events")
        .select("evaluation_criteria")
        .eq("id", id)
        .single();

      if (error) throw error;

      if (!data) {
        return res.status(404).json({ error: "Event not found" });
      }

      return res
        .status(200)
        .json({ evaluationCriteria: data.evaluation_criteria });
    } catch (error: any) {
      console.error("Error retrieving evaluation criteria:", error);
      res.status(400).json({
        error: "Error retrieving evaluation criteria",
        details: error.message || "Unknown error occurred",
      });
    }
  }
  async getEventForJudgeEvaluation(req: Request, res: Response) {
    try {
      const { data: eventsData, error: eventsError } = await supabase
        .from("events")
        .select("id,title,description,type,created_by,evaluation_criteria");

      if (eventsError) throw eventsError;

      if (!eventsData || eventsData.length === 0) {
        return res.status(404).json({ error: "No events found" });
      }

      const enrichedEvents = await Promise.all(
        eventsData.map(async (event) => {
          const { data: userData, error: userError } = await supabase
            .from("users")
            .select("name")
            .eq("id", event.created_by)
            .single();

          const createdByName = userData?.name || "Unknown";

          const { data: responsesData, error: responsesError } = await supabase
            .from("responses")
            .select("id,question,answer")
            .eq("event_id", event.id);

          return {
            ...event,
            created_by_name: createdByName,
            responses: responsesData || [],
          };
        })
      );

      return res.status(200).json({ events: enrichedEvents });
    } catch (error: any) {
      console.error(
        "Error in fetching event data for judge evaluation:",
        error
      );
      res.status(400).json({
        error: "Error in fetching event data for judge evaluation",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async addStatus(req: Request, res: Response) {
    const { id: eventId } = req.params;
    const { status } = req.body;

    try {
      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .select("statuses")
        .eq("id", eventId)
        .single();

      if (eventError) throw eventError;
      const { data, error } = await supabase
        .from("events")
        .update({ statuses: [...(eventData.statuses || []), status] })
        .eq("id", eventId)
        .select();

      if (error) throw error;

      if (!data || data.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      return res.status(200).json({ event: data[0] });
    } catch (error: any) {
      console.error("Error adding status:", error);
      res.status(400).json({
        error: "Error adding status",
        details: error.message || "Unknown error occurred",
      });
    }
  }
}

export default new EventController();
