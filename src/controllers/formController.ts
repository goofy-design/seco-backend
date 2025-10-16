import { Request, Response } from "express";
import { supabase } from "../config/supabase";

class FormController {
  async getAll(_req: Request, res: Response) {
    try {
      const { data: forms, error } = await supabase.from("form").select("*");
      if (error) {
        throw error;
      }
      return res.status(200).json({ forms });
    } catch (error: any) {
      console.error("Error fetching forms:", error);
      res.status(400).json({
        error: "Error fetching forms",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async getByEvent(req: Request, res: Response) {
    const eventId = req.params.id || req.body.id || req.query.id;
    if (!eventId) {
      return res.status(400).json({ error: "event_id is required" });
    }
    try {
      const { data: forms, error } = await supabase
        .from("form")
        .select("*")
        .eq("event_id", eventId)
        .order("order", { ascending: true });
      if (error) {
        throw error;
      }
      const { data: event, error: eventError } = await supabase
        .from("events")
        .select("*")
        .eq("id", eventId)
        .single();
      if (eventError) {
        throw eventError;
      }
      return res.status(200).json({ forms, event });
    } catch (error: any) {
      console.error("Error fetching forms by event:", error);
      res.status(400).json({
        error: "Error fetching forms by event",
        details: error.message || "Unknown error occurred",
      });
    }
  }

  async add(req: Request, res: Response) {
    try {
      const formData = req.body;

      const { data, error } = await supabase
        .from("form")
        .insert([formData])
        .select();

      if (error) throw error;

      return res.status(201).json({ form: data[0] });
    } catch (error: any) {
      console.error("Error adding form:", error);
      res
        .status(400)
        .json({ error: "Error adding form", details: error.message });
    }
  }

  async addMany(req: Request, res: Response) {
    try {
      const formData = req.body;

      const { data, error } = await supabase
        .from("form")
        .insert(formData)
        .select();

      if (error) throw error;

      return res.status(201).json({ form: data });
    } catch (error: any) {
      console.error("Error adding form:", error);
      res
        .status(400)
        .json({ error: "Error adding form", details: error.message });
    }
  }

  async edit(req: Request, res: Response) {
    const { id } = req.params;
    const updatedData = req.body;

    try {
      const { data, error } = await supabase
        .from("form")
        .update(updatedData)
        .eq("id", id)
        .select();

      if (error) throw error;

      if (!data || data.length === 0) {
        return res.status(404).json({ error: "Form not found" });
      }

      return res.status(200).json({ form: data[0] });
    } catch (error: any) {
      console.error("Error editing form:", error);
      res
        .status(400)
        .json({ error: "Error editing form", details: error.message });
    }
  }

  async editMany(req: Request, res: Response) {
    const updates: Array<{ id: number; [key: string]: any }> = req.body;

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ error: "An array of updates is required" });
    }

    try {
      const results = [];
      for (const update of updates) {
        const { id, ...updatedData } = update;
        if (!id) {
          results.push({ error: "Missing id in update object", update });
          continue;
        }
        const { data, error } = await supabase
          .from("form")
          .update(updatedData)
          .eq("id", id)
          .select();

        if (error) {
          results.push({ error: error.message, id });
        } else if (!data || data.length === 0) {
          results.push({ error: "Form not found", id });
        } else {
          results.push({ form: data[0] });
        }
      }
      return res.status(200).json({ results });
    } catch (error: any) {
      console.error("Error editing forms:", error);
      res
        .status(400)
        .json({ error: "Error editing forms", details: error.message });
    }
  }

  async deleteByEvent(req: Request, res: Response) {
    const { event_id } = req.query;
    try {
      const { error } = await supabase
        .from("form")
        .delete()
        .eq("event_id", event_id);

      if (error) throw error;

      return res.status(200).json({ message: "Form deleted successfully" });
    } catch (error: any) {
      res
        .status(400)
        .json({ error: "Error deleting form", details: error.message });
    }
  }

  async replaceByEvent(req: Request, res: Response) {
    const { event_id } = req.params;
    const forms: any[] = req.body;

    if (!event_id) {
      return res.status(400).json({ error: "event_id is required" });
    }
    if (!Array.isArray(forms)) {
      return res.status(400).json({ error: "Request body must be an array" });
    }

    try {
      // Delete all forms with the given event_id
      const { error: deleteError } = await supabase
        .from("form")
        .delete()
        .eq("event_id", event_id);

      if (deleteError) throw deleteError;

      // Insert new forms, making sure each has the correct event_id
      const formsToInsert = forms.map((form) => ({
        ...form,
        event_id,
      }));

      let inserted = [];
      if (formsToInsert.length > 0) {
        const { data, error: insertError } = await supabase
          .from("form")
          .insert(formsToInsert)
          .select();

        if (insertError) throw insertError;
        inserted = data;
      }

      return res.status(200).json({ forms: inserted });
    } catch (error: any) {
      console.error("Error replacing forms by event:", error);
      res.status(400).json({
        error: "Error replacing forms by event",
        details: error.message || "Unknown error occurred",
      });
    }
  }
}

export default new FormController();
