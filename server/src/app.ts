import dotenv from "dotenv";
dotenv.config();

import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";
import roastRouter from "./routes";

const app = express();
const PORT = process.env.PORT;

app.all('/api/auth/{*any}', toNodeHandler(auth));

app.use(express.json());

app.get("/health", function (_req, res) {
    res.json({
        "message": "Server is healthy",
        "success": true
    })
});

app.use("/", roastRouter);

app.listen(PORT, function () {
    console.log(`Server is listening at http://localhost:${PORT}`);
});
