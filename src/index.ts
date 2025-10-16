import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import authRoutes from "@/routes/authRoutes";
import eventsRoutes from "@/routes/eventsRoutes";
import formRoutes from "@/routes/formRoutes";
import projectRoutes from "@/routes/projectRoutes";
import teamRoutes from "@/routes/teamRoutes";
import investorRoutes from "@/routes/investorRoutes";
import eventApplicationRoutes from "@/routes/eventApplicationRoutes";
import registerRoutes from "@/routes/registerRoutes";
import accountRoutes from "@/routes/accountRoutes";
import vaultRoutes from "@/routes/vaultRoutes";
import responsesRoutes from "@/routes/responsesRoutes";
import mailRoutes from "@/routes/mailRoutes";
import helmet from "helmet";
import superAdmin from "./routes/superAdminRoutes";
import judgeRoutes from "@/routes/judgeRoutes";

dotenv.config();

const app = express();

const allowedOrigins = [
  "https://seco-frontend-331979530251.europe-west1.run.app",
  "https://seco-frontend-331979530251.asia-south2.run.app",
  "https://app.getseco.com",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.log('cors log: ', origin)
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(helmet());
app.use(express.json());
app.use(cookieParser());

// Routes
app.get("/", (req: Request, res: Response) => {
  res.json({ message: "Welcome to the Express server!" });
});

app.use("/api/auth", authRoutes);
app.use("/api/events", eventsRoutes);
app.use("/api/form", formRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/team", teamRoutes);
app.use("/api/investors", investorRoutes);
app.use("/api/event-applications", eventApplicationRoutes);
app.use("/api/register/", registerRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/vault", vaultRoutes);
app.use("/api/responses", responsesRoutes);
app.use("/api/mail", mailRoutes);
app.use("/api/super-admin", superAdmin);
app.use("/api/judge", judgeRoutes);

// Global error-handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
