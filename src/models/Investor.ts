import { supabase } from "../config/supabase";

export interface IInvestor {
  id: string; // Primary key and foreign key to users table
  name: string;
  company: string;
  role: string;
  location: string;
  availability: string;
  bio: string;
  sectors: string[];
  expertise: string[];
  specialization: string;
  experience: string;
  image: string;
  email: string;
}

export const Investor = {
  async createInvestor(id: string): Promise<IInvestor> {
    const { data, error } = await supabase
      .from("investors")
      .insert({ id })
      .select()
      .single();

    if (error) throw error;
    if (!data) throw new Error("Failed to create investor");
    return data;
  },

  async fetchInvestor(): Promise<
    {
      id: string;
      name: string;
      company: string;
      location: string;
      role: string;
      availability: string;
      bio: string;
      experience: string;
      sectors: string[];
      expertise: string[];
      specialization: string;
      image: string;
      email: string;
      linkedin: string;
      website: string;
    }[]
  > {
    const { data: accountData, error } = await supabase
      .from("account")
      .select("*")
      .eq("showInvestors", true);

    for (const account of accountData || []) {
      const { data: investorData, error: investorError } = await supabase
        .from("investors")
        .select("*")
        .eq("id", account.user_id)
        .single();

      if (investorError) throw investorError;
      // Merge account and investor data
      Object.assign(account, investorData);

      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("id, name, email, role")
        .eq("id", account.user_id)
        .single();

      if (userError) throw userError;
      Object.assign(account, userData);
    }
    if (error) throw error;

    return accountData;
  },
};
