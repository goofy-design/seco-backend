import { supabase } from "../config/supabase";

export interface IAccount {
  id: string;
  user_id?: string; // Added user_id field
  company_description: string;
  company_name: string;
  website: string;
  avatar_url: string;
  full_name: string;
  location: string;
  date: string | null; // Allow null for date
  industry: string;
  email_notification: boolean;
  new_event_notification: boolean;
  showInvestors: boolean;
  // Investor profile fields
  availability?: "Available" | "Busy" | "Not Available";
  bio?: string;
  sectors?: string[];
  expertise?: string[];
  specialization?: string;
  experience?: string;
  image?: string;
  linkedin?: string;
  investor_website?: string; // Separate from company website
}

export const Account = {
  async checkUserExists(id: string): Promise<void> {
    const { data, error } = await supabase
      .from("users")
      .select("id")
      .eq("id", id)
      .single();

    if (error || !data) {
      throw new Error("User not found");
    }
  },

  async create(AccountData: IAccount): Promise<IAccount> {
    const { data, error } = await supabase
      .from("account")
      .insert({ ...AccountData })
      .select()
      .single();

    if (error) throw error;
    if (!data) throw new Error("Failed to create account");
    return data;
  },

  async edit(id: string, AccountData: Partial<IAccount>): Promise<IAccount> {
    if (!id) {
      throw new Error("user_id is required to edit account");
    }
    await this.checkUserExists(id);

    // Separate investor fields from account fields
    const investorFields = [
      "availability",
      "bio",
      "sectors",
      "expertise",
      "specialization",
      "experience",
      "image",
      "linkedin",
      "investor_website",
    ];

    const investorData: any = {};
    const accountData: any = {};

    // Separate the data into investor and account objects
    Object.keys(AccountData).forEach((key) => {
      if (investorFields.includes(key)) {
        // Map investor_website to website for the investors table
        if (key === "investor_website") {
          investorData["website"] = AccountData[key as keyof IAccount];
        } else {
          investorData[key] = AccountData[key as keyof IAccount];
        }
      } else {
        accountData[key] = AccountData[key as keyof IAccount];
      }
    });

    let updatedAccountData = null;
    let updatedInvestorData = null;

    // Update account data if there are account fields
    if (Object.keys(accountData).length > 0) {
      const { data: existingAccountData, error: fetchError } = await supabase
        .from("account")
        .select("*")
        .eq("user_id", id)
        .single();

      if (fetchError || !existingAccountData) {
        throw new Error("Failed to fetch existing account data");
      }

      const mergedAccountData = {
        ...existingAccountData,
        ...accountData,
      };

      const { data, error } = await supabase
        .from("account")
        .update(mergedAccountData)
        .eq("user_id", id)
        .select()
        .single();

      if (error) {
        if (error.message.includes("multiple (or no) rows returned")) {
          throw new Error("Account not found");
        }
        throw error;
      }

      updatedAccountData = data;
    }

    // Update investor data if there are investor fields
    if (Object.keys(investorData).length > 0) {
      // Check if investor record exists, create if it doesn't
      const { data: existingInvestor, error: investorFetchError } =
        await supabase.from("investors").select("*").eq("id", id).single();

      if (
        investorFetchError &&
        !investorFetchError.message.includes("No rows found")
      ) {
        throw investorFetchError;
      }

      if (existingInvestor) {
        // Update existing investor record
        const { data, error } = await supabase
          .from("investors")
          .update(investorData)
          .eq("id", id)
          .select()
          .single();

        if (error) throw error;
        updatedInvestorData = data;
      } else {
        // Create new investor record
        const { data, error } = await supabase
          .from("investors")
          .insert({ id, ...investorData })
          .select()
          .single();

        if (error) throw error;
        updatedInvestorData = data;
      }
    }

    // Get the current account data to return
    if (!updatedAccountData) {
      const { data: currentAccountData, error: currentFetchError } =
        await supabase.from("account").select("*").eq("user_id", id).single();

      if (currentFetchError || !currentAccountData) {
        throw new Error("Failed to fetch current account data");
      }

      updatedAccountData = currentAccountData;
    }

    // Combine account and investor data for response
    let mappedInvestorData = updatedInvestorData;
    if (updatedInvestorData && updatedInvestorData.website) {
      const { website: investorWebsite, ...restInvestorData } =
        updatedInvestorData;
      mappedInvestorData = {
        ...restInvestorData,
        investor_website: investorWebsite,
      };
    }

    const combinedData = {
      ...updatedAccountData,
      ...mappedInvestorData,
    };

    return combinedData;
  },

  async delete(id: string): Promise<void> {
    const { error, count } = await supabase
      .from("account")
      .delete()
      .eq("id", id);

    if (error) throw error;
    if (count === 0) throw new Error("Account not found");
  },

  async findById(id: string): Promise<IAccount | null> {
    const { data, error } = await supabase
      .from("account")
      .select("*")
      .eq("user_id", id)
      .single();
    const { data: investorData, error: investorError } = await supabase
      .from("investors")
      .select("*")
      .eq("id", id)
      .single();

    if (investorError && !investorError.message.includes("No rows found")) {
      throw investorError;
    }

    // Map investor website back to investor_website to avoid conflict
    let mappedInvestorData = null;
    if (investorData) {
      const { website: investorWebsite, ...restInvestorData } = investorData;
      mappedInvestorData = {
        ...restInvestorData,
        investor_website: investorWebsite,
      };
    }

    const combinedData = data ? { ...data, ...mappedInvestorData } : null;
    if (error) throw error;
    return combinedData || null;
  },

  async getAll(): Promise<IAccount[]> {
    const { data, error } = await supabase.from("account").select("*");

    if (error) throw error;
    return data || [];
  },
};
