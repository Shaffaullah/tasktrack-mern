const mongoose = require("mongoose");

// Allowed dropdown values for task fields
const TASK_CATEGORIES = ["Study", "Work", "Project", "Personal"];
const TASK_PRIORITIES = ["Low", "Medium", "High"];
const TASK_STATUSES = ["Pending", "In Progress", "Completed"];

// Define how each task document looks in MongoDB
const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required."],
      trim: true,
      minlength: [3, "Task title must be at least 3 characters long."],
      maxlength: [100, "Task title cannot exceed 100 characters."]
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "Task description cannot exceed 500 characters."]
    },
    category: {
      type: String,
      enum: {
        values: TASK_CATEGORIES,
        message: "Category must be Study, Work, Project, or Personal."
      },
      default: "Study"
    },
    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITIES,
        message: "Priority must be Low, Medium, or High."
      },
      default: "Medium"
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: "Status must be Pending, In Progress, or Completed."
      },
      default: "Pending"
    },
    dueDate: {
      type: Date,
      default: null
    },
    alarmEnabled: {
      type: Boolean,
      default: true
    }
  },
  {
    // Automatically adds createdAt and updatedAt fields
    timestamps: true
  }
);

const Task = mongoose.model("Task", taskSchema);

module.exports = {
  Task,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES
};