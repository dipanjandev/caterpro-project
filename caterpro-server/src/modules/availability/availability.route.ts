import express, { Request, Response } from "express";

export const availabilityRouter = express.Router();

availabilityRouter.get("/", (req: Request, res: Response) => {
  res.send("Server is available now testing");
});
