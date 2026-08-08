require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const { connectDB } = require("./db");
const questionsRouter = require("./routes/questions");
const analyticsRouter = require("./routes/analytics");
const kbRouter = require("./routes/kb");
const businessesRouter = require("./routes/businesses");

const PORT = process.env.PORT || 4000;
const CORS_ORIGIN = (process.env.CORS_ORIGIN || "http://localhost:5173").split(",");

async function main() {
  await connectDB();

  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: CORS_ORIGIN, methods: ["GET", "POST", "PATCH"] },
  });

  app.use(cors({ origin: CORS_ORIGIN }));
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  app.use("/api/questions", questionsRouter(io));
  app.use("/api/analytics", analyticsRouter);
  app.use("/api/kb", kbRouter);
  app.use("/api/businesses", businessesRouter);

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  io.on("connection", (socket) => {
    console.log(`Client connected: ${socket.id}`);
    socket.on("disconnect", () => console.log(`Client disconnected: ${socket.id}`));
  });

  server.listen(PORT, () => {
    console.log(`Knowledge Gap Dashboard API listening on http://localhost:${PORT}`);
    console.log(`Allowed origins: ${CORS_ORIGIN.join(", ")}`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
