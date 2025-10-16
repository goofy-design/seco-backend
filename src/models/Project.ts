import { supabase } from "../config/supabase";

export interface IProject {
  id?: string;
  name: string;
  website: string;
  linkedin: string;
  twitter: string;
  store_link: string;
  sub_project_id: string;
  parent_id: string;
  file_ids?: string[];
  user_id: string;
  extraFields: string;
  type: "File" | "Folder";
  file?: string; // Assuming banner can be a string or a File object
}

export const Project = {
  // async create(projectData: IProject): Promise<IProject> {
  //   const { data, error } = await supabase
  //     .from("projects")
  //     .insert(projectData)
  //     .select();
  //   if (error) throw error;
  //   if (!data || data.length === 0) throw new Error("Failed to create project");
  //   return data[0];
  // },
  async create(projectData: IProject): Promise<IProject> {
    const isFileType = projectData.type === "File";

    // If file, move banner to file_ids before insert
    if (isFileType) {
      const fileMeta = projectData.file as string;
      projectData.file_ids = [fileMeta]; // assuming file_ids is a stringified JSON column
    }

    const { data, error } = await supabase
      .from("projects")
      .insert(projectData)
      .select();

    if (error) throw error;
    if (!data || data.length === 0) throw new Error("Failed to create project");

    return data[0];
  },

  async edit(id: string, projectData: IProject): Promise<IProject> {
    const { data, error } = await supabase
      .from("projects")
      .update(projectData)
      .eq("id", id)
      .select();
    if (error) throw error;
    if (!data || data.length === 0) throw new Error("Failed to edit project");
    return data[0];
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) throw error;
  },
  
  async findById(id: string): Promise<IProject | null> {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("id", id);
    if (error) throw error;
    return data[0];
  },
  
  async getRootProject(userId: string): Promise<IProject | null> {
    try {
      const { data: projects, error } = await supabase
        .from("projects")
        .select("*")
        .eq("user_id", userId)
        .is("parent_id", null);

      if (error) throw error;
      if (!projects) return null;
      if (projects.length === 0) return null;
      if (!projects[0].sub_project_id) {
        return { ...projects[0], sub_projects: [] };
      }
      let subProjectIds: string[] = [];
      if (projects[0].sub_project_id) {
        subProjectIds = projects[0].sub_project_id
          .split(",")
          .map((id: string) => id.trim());
      }
      if (subProjectIds.length === 0) {
        return { ...projects[0], sub_projects: [] };
      }

      const { data: subProjects, error: subError } = await supabase
        .from("projects")
        .select("id, name, created_at, type")
        .in("id", subProjectIds);

      if (subError) throw subError;

      return {
        ...projects[0],
        sub_projects: subProjects || []
      };
    } catch (error) {
      console.error("Error fetching root projects:", error);
      throw error;
    }
  },
  
  async getProjects(userId: string, parentId?: string): Promise<IProject[]> {
    try {
      const query = supabase.from("projects").select("*").eq("user_id", userId);

      // If parentId is provided, get sub-projects, otherwise get root projects
      const { data: projects, error } = await (parentId
        ? query.eq("id", parentId)
        : query.is("parent_id", null));

      if (error) throw error;
      if (!projects) return [];

      // For each project, fetch its sub-projects
      const projectsWithSubProjects = await Promise.all(
        projects.map(async (project) => {
          if (!project.sub_project_id) {
            return { ...project, sub_projects: [] };
          }

          const subProjectIds = project.sub_project_id
            .split(",")
            .map((id: string) => id.trim());

          if (subProjectIds.length === 0) {
            return { ...project, sub_projects: [] };
          }

          const { data: subProjects, error: subError } = await supabase
            .from("projects")
            .select("id, name, created_at, type")
            .in("id", subProjectIds);

          if (subError) throw subError;

          return {
            ...project,
            sub_projects: subProjects || []
          };
        })
      );

      return projectsWithSubProjects;
    } catch (error) {
      console.error("Error fetching projects:", error);
      throw error;
    }
  },
  
  async getProjectDetails(id: string): Promise<IProject> {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("id", id);
    if (error) throw error;
    return data[0];
  },
  
  async uploadProjectFile(projectData: any, userId: string) {
    try {
      const { data: userData, error: fetchError } = await supabase
        .from("projects")
        .select("file_ids")
        .eq("id", projectData.id)
        .single();

      let existingFiles: any[] = [];
      if (userData?.file_ids) {
        try {
          existingFiles = JSON.parse(userData.file_ids); // if stored as JSON string
        } catch (e) {
          console.error("Failed to parse file_ids:", e);
        }
      }
      existingFiles.push(JSON.parse(projectData.banner)); // add new file metadata

      const { data, error } = await supabase
        .from("projects")
        .update({ file_ids: JSON.stringify(existingFiles) }) // or omit stringify if it's a JSON column
        .eq("id", projectData.id);

      return data;
    } catch (error) {
      console.error("Error in Event.create:", error);
      throw error;
    }
  }
};
