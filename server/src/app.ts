import dotenv from "dotenv";
dotenv.config();

import cors from "cors";
import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";
import roastRouter from "./routes";

const app = express();
const PORT = process.env.PORT || 8081;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

app.use(
  cors({
    origin: FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

app.all("/api/auth/{*any}", toNodeHandler(auth));

app.use(express.json());

app.get("/health", function (_req, res) {
  res.json({
    message: "Server is healthy",
    success: true,
  });
});

app.use("/", roastRouter);

app.listen(PORT, function () {
  console.log(`Server is listening at http://localhost:${PORT}`);
});
