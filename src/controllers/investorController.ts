import { Request, Response } from "express";
import { Investor, IInvestor } from "../models/Investor";

class InvestorController {
  async fetchInvestor(req: Request, res: Response) {
  try {
    const investors = await Investor.fetchInvestor();
    return res.status(200).json({ investors });
  } catch (error: any) {
    console.error("Error fetching investors:", error);
    res.status(400).json({
      error: "Error fetching investors",
      details: error.message || "Unknown error occurred",
    });
  }
}
}

export default new InvestorController();
