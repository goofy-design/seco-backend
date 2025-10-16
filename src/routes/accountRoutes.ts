import express from "express";
import AccountController from "../controllers/accountcontroller";
import { auth } from "../middleware/auth";

const router = express.Router();

router.post("/", auth, AccountController.createAccount);
router.get("/detail/:userId", auth, AccountController.getDetailByUserId);
router.get("/", auth, AccountController.getAll);
router.get("/:id", auth, AccountController.findById);
router.patch("/:id", auth, AccountController.editAccount);
router.delete("/:id", auth, AccountController.deleteAccount);

export default router;
