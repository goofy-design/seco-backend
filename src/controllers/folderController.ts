import { Request, Response } from "express";
import {
  createFolder,
  deleteFolder,
  editFolder,
  getFolderContents,
  getFolderTree,
  getFullFolderTreeWithFiles,
  getFullFolderTreeFromFolderId,
  moveFolder,
  renameFolder,
} from "@/service/folderService";

class FolderController {
  async add(request: Request, response: Response) {
    try {
      const { userId, name, parentId, metaData } = request.body;

      if (!userId || !name) {
        return response.status(400).json({ error: "Missing required fields." });
      }

      const result = await createFolder(userId, name, parentId, metaData);
      return response.status(201).json(result);
    } catch (error) {
      console.error("Error adding folder:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async edit(request: Request, response: Response) {
    try {
      const { folderId } = request.params;
      const { name, parentId, metaData } = request.body;

      if (!folderId || !name) {
        return response.status(400).json({ error: "Missing required fields." });
      }

      const result = await editFolder(folderId, name, parentId, metaData);
      return response.status(200).json(result);
    } catch (error) {
      console.error("Error editing folder:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async getDetails(request: Request, response: Response) {
    try {
      const { userId, folderId } = request.params;

      if (!userId || !folderId) {
        return response.status(400).json({ error: "Missing parameters." });
      }

      const result = await getFolderContents(userId, folderId);
      return response.status(200).json(result);
    } catch (error) {
      console.error("Error getting folder details:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async rename(request: Request, response: Response) {
    try {
      const { userId, folderId } = request.params;
      const { name } = request.body;

      if (!userId || !folderId || !name) {
        return response.status(400).json({ error: "Missing parameters." });
      }

      const result = await renameFolder(userId, folderId, name);
      return response.status(200).json(result);
    } catch (error) {
      console.error("Error renaming folder:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async move(request: Request, response: Response) {
    try {
      const { userId, folderId } = request.params;
      const { targetParentId } = request.body;

      if (!userId || !folderId) {
        return response.status(400).json({ error: "Missing parameters." });
      }

      const result = await moveFolder(userId, folderId, targetParentId || null);
      return response.status(200).json(result);
    } catch (error) {
      console.error("Error moving folder:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async delete(request: Request, response: Response) {
    try {
      const { folderId } = request.params;

      if (!folderId) {
        return response.status(400).json({ error: "Missing parameters." });
      }

      const result = await deleteFolder(folderId);
      return response.status(200).json(result);
    } catch (error) {
      console.error("Error deleting folder:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async getTree(request: Request, response: Response) {
    try {
      const { userId, folderId } = request.params;

      if (!userId || !folderId) {
        return response.status(400).json({ error: "Missing parameters." });
      }

      const result = await getFolderTree(userId, folderId);
      return response.status(200).json(result);
    } catch (error) {
      console.error("Error getting folder tree:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async getFullTree(request: Request, response: Response) {
    try {
      const { userId } = request.params;

      if (!userId) {
        return response
          .status(400)
          .json({ error: "Missing userId parameter." });
      }

      const result = await getFullFolderTreeWithFiles(userId);
      return response.status(200).json(result);
    } catch (error) {
      console.error("Error getting full folder tree:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }

  async getFullTreeFromFolder(request: Request, response: Response) {
    try {
      const { folderId } = request.params;

      if (!folderId) {
        return response
          .status(400)
          .json({ error: "Missing folderId parameter." });
      }

      const result = await getFullFolderTreeFromFolderId(folderId);
      return response.status(200).json(result);
    } catch (error) {
      console.error("Error getting full folder tree from folder ID:", error);
      return response.status(500).json({ error: "Internal server error." });
    }
  }
}

export default new FolderController();
