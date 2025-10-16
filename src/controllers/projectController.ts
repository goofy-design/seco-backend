import { Request, Response } from "express";
import { Project } from "@/models/Project";
import uploadToSupabase from "@/service/uploadService";
import { supabase } from "@/config/supabase";

class ProjectController {
  // async createProject(req: Request, res: Response) {
  //   try {
  //     const {
  //       name,
  //       parent_id,
  //       website,
  //       linkedin,
  //       twitter,
  //       store_link,
  //       extraFields
  //     } = req.body;
  //     const user_id = req.user?.id;

  //     // First create the new project
  //     const newProject = await Project.create({
  //       name,
  //       user_id,
  //       parent_id,
  //       sub_project_id: "",
  //       website,
  //       linkedin,
  //       twitter,
  //       store_link,
  //       file_ids: [],
  //       extraFields,
  //       type: "folder" // Default type is folder
  //     });

  //     // If there's a parent project, update its sub_project_id
  //     if (parent_id) {
  //       const parentProject = await Project.findById(parent_id);
  //       if (parentProject && parentProject.id) {
  //         const updatedSubProjectIds = parentProject.sub_project_id
  //           ? `${parentProject.sub_project_id}, ${newProject.id}`
  //           : newProject.id;

  //         await Project.edit(parent_id, {
  //           ...parentProject,
  //           sub_project_id: updatedSubProjectIds || ""
  //         });
  //       }
  //     }

  //     return res.status(200).json({ data: newProject });
  //   } catch (error: any) {
  //     return res.status(500).json({ error: error.message });
  //   }
  // }
  async createProject(req: Request, res: Response) {
    try {
      const {
        name,
        parent_id,
        website,
        linkedin,
        twitter,
        store_link,
        extraFields,
        type = "Folder", // Default type
      } = req.body;

      const user_id = req.user?.id;

      let file_ids: any[] = [];
      let fileUrl: string | undefined;
      if (type === "file" && req.file) {
        const fileMeta = {
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
        };

        fileUrl = await uploadToSupabase(req.file, "project-files");

        file_ids.push({
          ...fileMeta,
          fileUrl,
        });
      }

      const newProject = await Project.create({
        name,
        user_id,
        parent_id,
        sub_project_id: "",
        website,
        linkedin,
        twitter,
        store_link,
        extraFields,
        type,
        file: fileUrl, // or omit stringify if JSON column
      });

      if (parent_id) {
        const parentProject = await Project.findById(parent_id);
        if (parentProject && parentProject.id) {
          const updatedSubProjectIds = parentProject.sub_project_id
            ? `${parentProject.sub_project_id}, ${newProject.id}`
            : newProject.id;

          await Project.edit(parent_id, {
            ...parentProject,
            sub_project_id: updatedSubProjectIds || "",
          });
        }
      }

      return res.status(200).json({ data: newProject });
    } catch (error: any) {
      console.error("createProject error:", error);
      return res.status(500).json({ error: error.message });
    }
  }

  async getProjectDetails(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const data = await Project.getProjectDetails(id);
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async editProject(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const data = await Project.edit(id, req.body);
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async getProjects(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const user_id = req.user?.id;
      const data = await Project.getProjects(user_id, id);
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async getRootProject(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const user_id = req.user?.id;
      const data = await Project.getRootProject(user_id);
      return res.status(200).json({ data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async uploadFileProject(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const projectData = req.body;
      projectData.id = id;
      const userId = req.user?.id;
      let fileUrl: string | undefined;

      if (req.file) {
        // First check if a file with the same name already exists in the project
        const { data: projectDetails, error: projectError } = await supabase
          .from("projects")
          .select("file_ids")
          .eq("id", id)
          .single();

        if (projectError) {
          return res.status(404).json({ error: "Project not found" });
        }

        // Check for duplicate file names if file_ids exists and is not empty
        if (projectDetails?.file_ids) {
          let existingFiles: any[] = [];
          try {
            existingFiles = JSON.parse(projectDetails.file_ids);

            const fileExists = existingFiles.some(
              (file) =>
                file.originalname.trim() === req.file!.originalname.trim()
            );

            if (fileExists) {
              return res.status(400).json({
                error:
                  "A file with the same name already exists in this folder.",
              });
            }
          } catch (e) {
            console.error("Failed to parse file_ids:", e);
          }
        }

        // If no duplicate found, proceed with upload
        const fileMeta = {
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
        };

        fileUrl = await uploadToSupabase(req.file, "project-files");

        const fileData = {
          ...fileMeta,
          fileUrl,
        };

        projectData.banner = JSON.stringify(fileData);

        const project = await Project.uploadProjectFile(projectData, userId);

        return res.status(200).json({ data: project });
      }

      // if no file
      return res.status(400).json({
        error: "No file was provided for upload",
      });
    } catch (error) {
      console.error("uploadFileProject error:", error);
      return res.status(500).json({ error: "Failed to upload file" });
    }
  }

  async deleteFileFromProject(req: Request, res: Response) {
    try {
      const { projectId } = req.params;
      const { fileUrl } = req.body;
      const userId = req.user?.id;

      if (!fileUrl) {
        return res.status(400).json({ error: "fileUrl is required" });
      }

      // Fetch existing file_ids
      const { data: projectData, error: fetchError } = await supabase
        .from("projects")
        .select("file_ids")
        .eq("id", projectId)
        .single();

      if (fetchError || !projectData) {
        return res.status(404).json({ error: "Project not found" });
      }

      let updatedFiles = [];
      if (projectData.file_ids) {
        const existingFiles = JSON.parse(projectData.file_ids);
        updatedFiles = existingFiles.filter(
          (file: any) => file.fileUrl !== fileUrl
        );
      }

      // Update file_ids in Supabase
      await supabase
        .from("projects")
        .update({ file_ids: JSON.stringify(updatedFiles) })
        .eq("id", projectId);

      // Delete file from Supabase storage
      const filePath = fileUrl.split("/").slice(-1)[0]; // get filename from URL
      await supabase.storage.from("project-files").remove([filePath]);

      return res.status(200).json({ message: "File deleted successfully" });
    } catch (error) {
      console.error("deleteFileFromProject error:", error);
      return res.status(500).json({ error: "Failed to delete file" });
    }
  }
}

export default new ProjectController();
