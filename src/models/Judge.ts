import { supabase } from "@/config/supabase";

export interface IJudge {
  id: string;
  name: string;
  email: string;
  expertise: string[] | null;
  event_id: string | null;
}

export const Judge = {
  async getAllUsers(): Promise<IJudge[] | null> {
    const { data, error } = await supabase
      .from("judge")
      .select("id, name, email, expertise, event_id");

    if (error) throw error;
    if (!data || data.length === 0) return null;
    return data as IJudge[];
    },
};