import express from "express";
import { auth } from "@/middleware/auth";
import Responses from "@/controllers/responsesController";

const router = express.Router();

// Protected routes
router.get("/event/:id", auth, Responses.getByEvent);
router.post("/user-responses", auth, Responses.getEventResponse);
export default router;
