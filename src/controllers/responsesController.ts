import { Request, Response } from "express";
import { supabase } from "../config/supabase";
import { Event, IEvent } from "../models/Event";
import uploadToSupabase from "../service/uploadService";

// const sampleResponses = [
//   {
//     name: "Alice Johnson",
//     email: "alice@example.com",
//     response_id: 1,
//     submitted_at: "2025-06-20T10:30:00Z",
//     answers: [
//       { question: "Full Name", answer: "Alice Johnson" },
//       { question: "Email", answer: "alice@example.com" },
//       { question: "Interests", answer: ["AI", "Blockchain"] },
//       { question: "Experience", answer: "3 years in tech events" },
//     ],
//   },
//   {
//     name: "Bob Smith",
//     email: "bob@example.com",
//     response_id: 2,
//     submitted_at: "2025-06-21T14:15:00Z",
//     answers: [
//       { question: "Full Name", answer: "Bob Smith" },
//       { question: "Email", answer: "bob@example.com" },
//       { question: "Interests", answer: ["Fintech"] },
//       { question: "Experience", answer: "Startup founder" },
//     ],
//   },
//   {
//     name: "Carol Lee",
//     email: "carol@example.com",
//     response_id: 3,
//     submitted_at: "2025-06-22T09:00:00Z",
//     answers: [
//       { question: "Full Name", answer: "Carol Lee" },
//       { question: "Email", answer: "carol@example.com" },
//       { question: "Interests", answer: [] },
//       { question: "Experience", answer: "" },
//     ],
//   },
// ];
class ResponsesController {
  async getByEvent(req: Request, res: Response) {
    const eventId = req.params.id || req.body.id || req.query.id;
    if (!eventId) {
      return res.status(400).json({ error: "event_id is required" });
    }
    try {
      // Get all event applications for the event
      const { data: applications, error: appError } = await supabase
        .from("event_applications")
        .select(
          "id, user_id, applied_date, status, judges, judge_comment, final_score"
        )
        .eq("event_id", eventId)
        .order("applied_date", { ascending: false });
      if (appError) throw appError;
      // Get all responses for the event
      const { data: responses, error: respError } = await supabase
        .from("responses")
        .select(
          "id, user_id, event_id, submitted_at, question, answer, score, application_id"
        )
        .eq("event_id", eventId);
      if (respError) throw respError;
      // Get all user ids from applications
      const userIds = [
        ...new Set((applications || []).map((app: any) => app.user_id)),
      ];
      // Fetch user info for all userIds
      let usersMap: Record<
        string,
        { name: string | null; email: string | null }
      > = {};
      if (userIds.length > 0) {
        const { data: users, error: userError } = await supabase
          .from("users")
          .select("id, name, email")
          .in("id", userIds);
        if (userError) throw userError;
        usersMap = (users || []).reduce((acc: any, u: any) => {
          acc[u.id] = { name: u.name, email: u.email };
          return acc;
        }, {});
      }
      // Map applications to sampleResponse format
      const formatted = (applications || []).map((app: any) => {
        const userResponses = (responses || []).filter(
          (r: any) => r.application_id === app.id
        );
        const userInfo = usersMap[app.user_id] || { name: null, email: null };
        return {
          name: userInfo.name,
          email: userInfo.email,
          response_id: app.id,
          submitted_at: userResponses[0]?.submitted_at || app.applied_date,
          answers: userResponses.map((r: any) => ({
            question: r.question,
            answer: (() => {
              try {
                return JSON.parse(r.answer);
              } catch {
                return r.answer;
              }
            })(),
            score: r.score,
          })),
          status: app.status,
          judge_comment: app.judge_comment,
          judges: app.judges,
          final_score: app.final_score,
        };
      });
      return res.status(200).json({ responses: formatted });
    } catch (error: any) {
      console.error("Error fetching responses by event:", error);
      res.status(400).json({
        error: "Error fetching responses by event",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getEventResponse(req: Request, res: Response) {
    const { user_id } = req.body;
    // const resData = req.body;
    try {
      const { data, error } = await supabase
        .from("responses")
        .select("*")
        .eq("user_id", user_id)
        .or("type.eq.text,type.eq.textarea");
      // .or("type.eq.textarea");

      if (error) throw error;
      if (data && data.length > 0) {
        return res.status(200).json({
          success: true,
          message: "Data found",
          data,
        });
      } else {
        return res.status(200).json({
          success: true,
          message: "No data found",
          data: [],
        });
      }
    } catch (error: any) {
      console.error("Error fetching user response data:", error);
      res.status(400).json({
        error: "Error fetching user responses",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getAll(_req: Request, res: Response) {
    try {
      const { data: events, error } = await supabase.from("events").select("*");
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
}

export default new ResponsesController();
