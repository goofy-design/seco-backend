import express from "express";
import investorController from "../controllers/investorController";
import { auth } from "../middleware/auth";
import upload from "../middleware/upload"; // Import the upload middleware

const router = express.Router();

router.get("/", auth, investorController.fetchInvestor);

export default router;