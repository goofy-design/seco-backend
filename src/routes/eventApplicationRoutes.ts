import express from "express";
import { auth } from "../middleware/auth";
import Application from "../controllers/eventApplicationController";

const router = express.Router();

// router.post("/", auth, eventApplicationController.createApplication);
router.get("/all/:id", auth, Application.getAll);
router.get("/all/event/:id", auth, Application.getAllByEventId);
router.get("/user/user-application", auth, Application.getApplicationsByStatus);
router.get("/event/:eventId", auth, Application.getApplicationById);
router.get("/:id", auth, Application.getApplicationById);
router.get(
  "/get-modified-judge/:id",
  Application.getJudgeParticipantsByEventId
);
router.get("/user/:userId/events", auth, Application.getRegisteredEventsByUser);

router.put("/update-user-status", auth, Application.updateUserStatus);
router.put("/update-modified-judge/:id", Application.reassignJudge);
router.put("/:id", auth, Application.editApplication);

router.delete("/:id", auth, Application.deleteApplication);

export default router;
