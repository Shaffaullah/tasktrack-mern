const mongoose = require("mongoose");
const { TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } = require("../models/Task");

// Check that the :id parameter in the URL is a valid MongoDB ObjectId
function validateTaskId(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid task ID format"
    });
  }
  return next();
}

// Validate task fields sent from the frontend before saving or updating
function validateTaskBody(req, res, next) {
  const errors = [];
  const body = req.body || {};
  const { title, description, category, priority, status, dueDate, alarmEnabled } = body;

  if (typeof title !== "string" || title.trim().length < 3 || title.trim().length > 100) {
    errors.push("Title is required and must be between 3 and 100 characters.");
  }

  if (description !== undefined && (typeof description !== "string" || description.trim().length > 500)) {
    errors.push("Description must be text with at most 500 characters.");
  }

  if (category !== undefined && !TASK_CATEGORIES.includes(category)) {
    errors.push(`Category must be one of: ${TASK_CATEGORIES.join(", ")}.`);
  }

  if (priority !== undefined && !TASK_PRIORITIES.includes(priority)) {
    errors.push(`Priority must be one of: ${TASK_PRIORITIES.join(", ")}.`);
  }

  if (status !== undefined && !TASK_STATUSES.includes(status)) {
    errors.push(`Status must be one of: ${TASK_STATUSES.join(", ")}.`);
  }

  if (dueDate !== undefined && dueDate !== null && dueDate !== "") {
    const parsedDate = new Date(dueDate);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push("Due date must be a valid date.");
    }
  }

  if (alarmEnabled !== undefined && typeof alarmEnabled !== "boolean") {
    errors.push("Alarm enabled must be true or false.");
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });
  }

  return next();
}

module.exports = {
  validateTaskId,
  validateTaskBody
};