import cors from "cors";
import dotenv from "dotenv";
import express, { Application, Request, Response } from "express";

// Ensure environment variables are loaded even when app is imported standalone (e.g. tests)
dotenv.config();

const app: Application = express();

// Allow requests from the configured frontend origin with credentials for auth cookies/headers
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

/**
 * Root endpoint to verify the server process is reachable.
 */
app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "CaterPro API server is running",
  });
});

/**
 * Versioned v1 health check endpoint used for uptime and local verification.
 */
app.get("/api/v1/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "CaterPro API v1 is healthy",
    timestamp: new Date().toISOString(),
  });
});

export default app;
