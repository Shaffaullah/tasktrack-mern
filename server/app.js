const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const taskRoutes = require("./routes/taskRoutes");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173"
  })
);

app.use(express.json());

app.get("/api/health", (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  return res.status(200).json({
    success: true,
    message: "TaskTrack API is running",
    database: isConnected ? "connected" : "disconnected"
  });
});

app.use("/api/tasks", taskRoutes);

// 404 and error handling middlewares (must be registered last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;