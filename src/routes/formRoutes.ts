import express from "express";
import { auth } from "@/middleware/auth";
import Form from "@/controllers/formController";

const router = express.Router();

router.get("/:id", auth, Form.getByEvent);
router.post("/add/many", auth, Form.addMany);
router.delete("/:id", auth, Form.deleteByEvent);
router.put("/replace/:event_id", auth, Form.replaceByEvent);

export default router;
