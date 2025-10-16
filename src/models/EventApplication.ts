import { supabase } from "../config/supabase";

export interface IEventApplication {
  id?: string;
  user_id: string;
  event_id: string;
  applied_date?: Date;
  status?:
    | "Submitted"
    | "Not-Submitted"
    | "Reviewing"
    | "Accepted"
    | "Rejected";
  judge_comment?: string;
  judges?: string[];
  final_score?: string;
}

export const EventApplication = {
  // async checkResponseExists(responseId: string): Promise<void> {
  //   const { data, error } = await supabase
  //     .from("responses")
  //     .select("id")
  //     .eq("id", responseId)
  //     .single();

  //   if (error || !data) {
  //     throw new Error("Response not found");
  //   }
  // },

  // Check if there's already an application for this response
  // async checkExistingApplication(responseId: string): Promise<boolean> {
  //   const { data, error } = await supabase
  //     .from("event_applications")
  //     .select("id")
  //     .eq("response_id", responseId)
  //     .single();

  //   if (error && error.code !== "PGRST116") {
  //     throw error;
  //   }
  //   return !!data;
  // },

  async create(applicationData: IEventApplication): Promise<IEventApplication> {
    // Validate response_id
    // await this.checkResponseExists(applicationData.response_id);

    // Check for existing application
    // const existing = await this.checkExistingApplication(applicationData.response_id);
    // if (existing) {
    //   throw new Error("Application already exists for this response");
    // }
    if (!applicationData?.event_id) {
      throw new Error("Event ID not found");
    }
    if (!applicationData?.user_id) {
      throw new Error("User ID not found");
    }

    const { data, error } = await supabase
      .from("event_applications")
      .insert({
        event_id: applicationData.event_id,
        user_id: applicationData.user_id,
        applied_date: applicationData.applied_date,
        status: applicationData.status,
      })
      .select()
      .single();

    if (error) throw error;
    if (!data) throw new Error("Failed to create event application");
    return data as IEventApplication;
  },

  // Update an existing event application by id
  async edit(
    id: string,
    applicationData: Partial<IEventApplication>
  ): Promise<IEventApplication> {
    const { data, error } = await supabase
      .from("event_applications")
      .update(applicationData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        throw new Error("Event application not found");
      }
      throw error;
    }
    if (!data) throw new Error("Failed to update event application");
    return data as IEventApplication;
  },

  async delete(id: string): Promise<void> {
    const { error, count } = await supabase
      .from("event_applications")
      .delete({ count: "exact" })
      .eq("id", id);

    if (error) throw error;
    if (count === 0) throw new Error("Event application not found");
  },

  async findById(id: string) {
    const { data, error } = await supabase
      .from("event_applications")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw error;
    }
    return data;
  },

  // Get event application by response_id
  async findByResponse(responseId: string): Promise<IEventApplication | null> {
    const { data, error } = await supabase
      .from("event_applications")
      .select("*")
      .eq("response_id", responseId)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw error;
    }
    return data as IEventApplication;
  },

  // Get all event applications for multiple responses
  async findByResponses(responseIds: string[]): Promise<IEventApplication[]> {
    const { data, error } = await supabase
      .from("event_applications")
      .select("*")
      .in("response_id", responseIds);

    if (error) throw error;
    return (data || []) as IEventApplication[];
  },

  // Get all event applications with a specific status
  async findByStatus(
    status: IEventApplication["status"]
  ): Promise<IEventApplication[]> {
    const { data, error } = await supabase
      .from("event_applications")
      .select("*")
      .eq("status", status);

    if (error) throw error;
    return (data || []) as IEventApplication[];
  },

  async getAll(id: string): Promise<any[]> {
    // 1. Fetch applications of this user
    const { data: applications, error: appError } = await supabase
      .from("event_applications")
      .select("*")
      .in("user_id", [id]);
    if (appError) throw appError;
    if (!applications || applications.length === 0) return [];
    // for all user_id need to fetch the detail from user table
    for (const application of applications) {
      const { data: user, error: userError } = await supabase
        .from("users")
        .select("*")
        .eq("id", application.user_id)
        .single();
      if (userError) throw userError;
      application.user = user || null; // Attach user details to the application

      // same way fetch judge details from judge table
      if (application.judge_id) {
        const { data: judges, error: judgeError } = await supabase
          .from("judge")
          .select("*")
          .eq("id", application.judge_id)
          .single();
        if (judgeError) throw judgeError;
        application.judgesDetails = judges || [];
      }
      const { data: events, error: eventError } = await supabase
        .from("events")
        .select("*")
        .in("id", [application.event_id]);
      application.eventsDetails = events || [];
      const { data: response, error: responseError } = await supabase
        .from("responses")
        .select("*")
        .eq("application_id", application.id);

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
      if (responseError) throw responseError;

      if (eventError) throw eventError;
    }
    return applications;
  },
  async getAllByEventId(id: string): Promise<any[]> {
    // 1. Fetch applications of this user
    const { data: applications, error: appError } = await supabase
      .from("event_applications")
      .select("*")
      .in("event_id", [id]);
    if (appError) throw appError;
    if (!applications || applications.length === 0) return [];
    // for all user_id need to fetch the detail from user table
    for (const application of applications) {
      const { data: user, error: userError } = await supabase
        .from("users")
        .select("*")
        .eq("id", application.user_id)
        .single();
      if (userError) throw userError;
      application.user = user || null; // Attach user details to the application

      // same way fetch judge details from judge table
      if (application.judge_id) {
        const { data: judges, error: judgeError } = await supabase
          .from("judge")
          .select("*")
          .eq("id", application.judge_id)
          .single();
        if (judgeError) throw judgeError;
        application.judgesDetails = judges || [];
      }
      const { data: events, error: eventError } = await supabase
        .from("events")
        .select("*")
        .in("id", [application.event_id]);
      application.eventsDetails = events || [];
      const { data: response, error: responseError } = await supabase
        .from("responses")
        .select("*")
        .eq("application_id", application.id);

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
      if (responseError) throw responseError;

      if (eventError) throw eventError;
    }
    return applications;
  },
};
