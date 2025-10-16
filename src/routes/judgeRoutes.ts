import express from "express";
import { auth } from "@/middleware/auth";
import judgeController from "@/controllers/judgeController";

const router = express.Router();

router.get("/get-all-judges/:id", judgeController.getAllUsers);
router.get("/:eventId/:judgeId", judgeController.getByEventIdAndJudgeId);
router.post("/add-judge", judgeController.addJudge);
router.put("/update-judge/:id", judgeController.assignJudge);
router.put("/review/:applicationId", judgeController.reviewApplication);
router.put("/edit-judge/:id", judgeController.editJudge);

export default router;
