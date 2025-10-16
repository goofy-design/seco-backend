import { Request, Response } from "express";
import {
  deleteFile,
  getFileDetails,
  moveFile,
  uploadFile,
} from "@/service/fileService";
import uploadToSupabase from "@/service/uploadService";
import { supabase } from "@/config/supabase";

class FileController {
  async upload(request: Request, response: Response) {
    try {
      const { userId, folderId } = request.body;
      const file = request.file;

      if (!userId || !folderId || !file) {
        return response.status(400).json({ error: "Missing required fields." });
      }
      const folderName = `vault`;
      const publicUrl = await uploadToSupabase(file, folderName);
      const fileMeta = {
        name: file.originalname,
        storage_path: publicUrl,
        file_type: file.mimetype,
        size: file.size,
      };

      const result = await uploadFile(userId, folderId, fileMeta);
      return response.status(201).json(result);
    } catch (error) {
      console.error("Error uploading file:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async getDetails(request: Request, response: Response) {
    try {
      const { userId, fileId } = request.params;

      if (!userId || !fileId) {
        return response.status(400).json({ error: "Missing parameters." });
      }

      const result = await getFileDetails(userId, fileId);
      return response.status(200).json(result);
    } catch (error) {
      console.error("Error getting file details:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async move(request: Request, response: Response) {
    try {
      const { userId, fileId } = request.params;
      const { targetFolderId } = request.body;

      if (!userId || !fileId || !targetFolderId) {
        return response.status(400).json({ error: "Missing parameters." });
      }

      const result = await moveFile(userId, fileId, targetFolderId);
      return response.status(200).json(result);
    } catch (error) {
      console.error("Error moving file:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async delete(request: Request, response: Response) {
    try {
      const { fileId } = request.params;
      await deleteFile(fileId);
      return response.status(204).send();
    } catch (error) {
      console.error("Error deleting file:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async updateTags(request: Request, response: Response) {
    try {
      const { fileId } = request.params;
      const { tags } = request.body;

      if (!fileId || !Array.isArray(tags)) {
        return response.status(400).json({ error: "Invalid parameters." });
      }

      const { data, error } = await supabase
        .from("files")
        .update({ tags })
        .eq("id", fileId)
        .select()
        .single();

      if (error) {
        console.error("Supabase error updating tags:", error);
        return response.status(500).json({ error: "Failed to update tags." });
      }

      const updatedFile = data;
      return response.status(200).json(updatedFile);
    } catch (error) {
      console.error("Error updating file tags:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }
}

export default new FileController();
