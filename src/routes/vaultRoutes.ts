import express from "express";
import { auth } from "@/middleware/auth";
import upload from "@/middleware/upload";
import Folder from "@/controllers/folderController";
import File from "@/controllers/fileController";
const router = express.Router();

// Create a new folder
router.post("/folder", auth, Folder.add);
router.get("/folder/tree/:userId", auth, Folder.getFullTree);
router.get("/folder/tree-from/:folderId", auth, Folder.getFullTreeFromFolder);
router.get("/folder/:userId/:folderId", auth, Folder.getDetails);
// edit folder
router.put("/folder/:folderId", auth, Folder.edit);
router.put("/folder/:userId/:folderId", auth, Folder.rename);
router.put("/folder/:userId/:folderId/move", auth, Folder.move);
router.delete("/folder/:folderId", auth, Folder.delete);
router.get("/folder/:userId/:folderId/tree", auth, Folder.getTree);

router.post("/file/upload", auth, upload.single("file"), File.upload);
router.get("/file/:userId/:fileId", auth, File.getDetails);
router.put("/file/update-tags/:fileId", auth, File.updateTags);
router.put("/file/:userId/:fileId/move", auth, File.move);
router.delete("/file/:fileId", auth, File.delete);
export default router;
