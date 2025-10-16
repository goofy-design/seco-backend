import { supabase } from "../config/supabase";

export interface IEvent {
  id: string; // UUID
  title?: string | null;
  description?: string | null;
  start_date?: string | null; // ISO Date string (YYYY-MM-DD)
  type?: string | null;
  location?: string | null;
  created_at: string; // ISO timestamp
  updated_at?: string | null; // ISO timestamp
  created_by?: string | null; // UUID
  website?: string | null;
  banner?: string | null;
  judges_emails?: string[] | null;
  stages?: any[] | null; // JSON[] can be any structure – replace 'any' with a specific type if known
  coordinates?: number[] | null; // [latitude, longitude]
}

export const Event = {
  async create(eventData: IEvent): Promise<IEvent> {
    try {
      const { data, error } = await supabase
        .from("events")
        .insert([eventData])
        .select()
        .single();

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error("Failed to create event: No data returned");
      }
      return data as IEvent;
    } catch (error) {
      console.error("Error in Event.create:", error);
      throw error;
    }
  },

  async findById(id: string): Promise<IEvent | null> {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null; // No rows returned
      throw error;
    }

    return data as IEvent;
  },

  async findByUser(userId: string): Promise<IEvent[]> {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("created_by", userId);

    if (error) {
      throw error;
    }

    return data as IEvent[];
  },
};
