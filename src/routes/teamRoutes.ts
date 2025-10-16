import express from "express";
import { auth } from "@/middleware/auth"; // assumes it attaches `req.user`
import teamController from "@/controllers/teamControllers";

const router = express.Router();

router.get("/", auth, teamController.getTeams);
router.post("/create", auth, teamController.createTeam);
router.post("/:teamId/invite", auth, teamController.inviteMember);
router.post("/:teamId/accept", auth, teamController.acceptInvite);

export default router;
