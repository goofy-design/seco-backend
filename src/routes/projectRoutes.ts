import express from "express";
import ProjectController from "@/controllers/projectController";
import { auth } from "@/middleware/auth";
import upload from "@/middleware/upload";

const router = express.Router();

router.get("/", auth, ProjectController.getRootProject);
router.get("/:id", auth, ProjectController.getProjects);

// router.post("/", auth, ProjectController.createProject);
router.post(
  "/",
  auth,
  upload.single("banner"), // multer only parses if a file is sent
  ProjectController.createProject
);
router.get("/detail/:id", auth, ProjectController.getProjectDetails);
router.put("/:id", auth, ProjectController.editProject);
router.post(
  "/uploadfile/:id",
  auth,
  upload.single("banner"),
  ProjectController.uploadFileProject
);
router.delete(
  "/deletefile/:projectId",
  auth,
  ProjectController.deleteFileFromProject
);

export default router;
