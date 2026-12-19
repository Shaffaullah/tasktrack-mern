const express = require("express");
const {
  getTasks,
  getTaskStats,
  getTaskById,
  createTask,
  updateTask,
  deleteTask
} = require("../controllers/taskController");
const { validateTaskId, validateTaskBody } = require("../middleware/validateTask");

const router = express.Router();

router.get("/", getTasks);
router.post("/", validateTaskBody, createTask);

// Keep /stats before /:id so Express does not treat "stats" as a task ID
router.get("/stats", getTaskStats);

router.get("/:id", validateTaskId, getTaskById);
router.put("/:id", validateTaskId, validateTaskBody, updateTask);
router.delete("/:id", validateTaskId, deleteTask);

module.exports = router;