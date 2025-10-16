import express from "express";
import { auth } from "../middleware/auth";
import eventApplicationController from "../controllers/eventApplicationController";
import registerController from "../controllers/registerController";

const router = express.Router();

// router.post("/", auth, registerController.register);
// router.get("/", auth, registerController.registeredData);
router.post("/event-responses", auth, registerController.getEventResponses);
export default router;
