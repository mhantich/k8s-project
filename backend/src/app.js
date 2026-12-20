import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";

import authRoutes from "./routes/auth.routes.js";
import todoRoutes from "./routes/todo.routes.js";
import { notFound } from "./middlewares/notFound.middleware.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

const isProduction = process.env.NODE_ENV === "production";

// Behind a load balancer / ingress (Kubernetes), trust the first proxy so
// secure cookies and client IPs work correctly.
if (isProduction) {
  app.set("trust proxy", 1);
}

app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// ---------- Parsers ----------
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(cookieParser());

// ---------- Logging ----------
app.use(morgan(isProduction ? "combined" : "dev"));

// ---------- Health check (used by Docker / Kubernetes probes later) ----------
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Todo API is running",
    data: { environment: process.env.NODE_ENV || "development" },
  });
});

// ---------- Routes ----------
app.use("/api/auth", authRoutes);
app.use("/api/todos", todoRoutes);

// ---------- Errors (must be last) ----------
app.use(notFound);
app.use(errorHandler);

export default app;
