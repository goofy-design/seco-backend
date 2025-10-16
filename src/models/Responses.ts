import { supabase } from "../config/supabase";

export interface IRespones {
  id?: string;
  user_id: string;
  event_id: string;
  submitted_at: string;
  question: string;
  answer: string;
  score?: string;
  application_id: string;
  type: string;
  files?: string[];
  folders?: string[];
}

export const Respones = {
  async create(reseposeData: IRespones): Promise<IRespones> {
    try {
      const { data, error } = await supabase
        .from("responses")
        .insert(reseposeData)
        .select()
        .single();

      if (error) throw error;
      if (!data) throw new Error("Failed to store response");

      return data as IRespones;
    } catch (error) {
      throw error;
    }
  },
};
