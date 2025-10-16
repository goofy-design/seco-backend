import express from "express";
import { auth } from "@/middleware/auth";
import upload from "@/middleware/upload";
import Events from "@/controllers/eventsController";

const router = express.Router();

// Protected routes
router.get("/", Events.getAll);
router.get("/search", auth, Events.searchAndFilterEvents);
router.get("/user/user-events", auth, Events.getEventsByUser);
router.get("/show-criteria/:id", auth, Events.getEvaluationCriteria);
router.get("/judge-evaluate", auth, Events.getEventForJudgeEvaluation);
router.get("/:id", Events.getEventById);

router.post("/", auth, upload.single("banner"), Events.addEvent);

router.put("/update-criteria/:id", auth, Events.updateEvaluationCriteria);
router.put("/add-status/:id", auth, Events.addStatus);
router.put("/:id", auth, upload.single("banner"), Events.editEvent);

router.delete("/:id", auth, Events.deleteEvent);

export default router;
