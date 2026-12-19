const { Task, TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } = require("../models/Task");

// Escape special regex characters so user search text does not break RegExp
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET /api/tasks - get all tasks, or filter by status, priority, category, or search text
async function getTasks(req, res, next) {
  try {
    const filter = {};
    const { status, priority, category, search } = req.query;

    if (status && TASK_STATUSES.includes(status)) {
      filter.status = status;
    }

    if (priority && TASK_PRIORITIES.includes(priority)) {
      filter.priority = priority;
    }

    if (category && TASK_CATEGORIES.includes(category)) {
      filter.category = category;
    }

    if (typeof search === "string" && search.trim().length > 0) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ title: searchRegex }, { description: searchRegex }];
    }

    // Sort newest tasks first
    const tasks = await Task.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/tasks/stats - count total, pending, in-progress, and completed tasks
async function getTaskStats(req, res, next) {
  try {
    const tasks = await Task.find({}, { status: 1 });
    const total = tasks.length;
    const pending = tasks.filter((task) => task.status === "Pending").length;
    const inProgress = tasks.filter((task) => task.status === "In Progress").length;
    const completed = tasks.filter((task) => task.status === "Completed").length;
    const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

    return res.status(200).json({
      success: true,
      data: {
        total,
        pending,
        inProgress,
        completed,
        completionRate
      }
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/tasks/:id - get one task by ID
async function getTaskById(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: task
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/tasks - create a new task
async function createTask(req, res, next) {
  try {
    const { title, description, category, priority, status, dueDate, alarmEnabled } = req.body;
    const parsedStatus = status || "Pending";
    const hasDueDate = Boolean(dueDate);
    const shouldArmAlarm =
      parsedStatus === "Completed"
        ? false
        : hasDueDate
          ? alarmEnabled !== undefined
            ? alarmEnabled
            : true
          : false;

    const newTask = await Task.create({
      title: title.trim(),
      description: typeof description === "string" ? description.trim() : "",
      category: category || "Study",
      priority: priority || "Medium",
      status: parsedStatus,
      dueDate: dueDate ? new Date(dueDate) : null,
      alarmEnabled: shouldArmAlarm
    });

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: newTask
    });
  } catch (error) {
    return next(error);
  }
}

// PUT /api/tasks/:id - update an existing task
async function updateTask(req, res, next) {
  try {
    const { title, description, category, priority, status, dueDate, alarmEnabled } = req.body;
    const parsedStatus = status || "Pending";
    const hasDueDate = Boolean(dueDate);
    const shouldArmAlarm =
      parsedStatus === "Completed"
        ? false
        : hasDueDate
          ? alarmEnabled !== undefined
            ? alarmEnabled
            : true
          : false;

    const updates = {
      title: title.trim(),
      description: typeof description === "string" ? description.trim() : "",
      category: category || "Study",
      priority: priority || "Medium",
      status: parsedStatus,
      dueDate: dueDate ? new Date(dueDate) : null,
      alarmEnabled: shouldArmAlarm
    };

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      updates,
      { returnDocument: "after", runValidators: true }
    );

    if (!updatedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task updated successfully",
      data: updatedTask
    });
  } catch (error) {
    return next(error);
  }
}

// DELETE /api/tasks/:id - delete a task
async function deleteTask(req, res, next) {
  try {
    const deletedTask = await Task.findByIdAndDelete(req.params.id);

    if (!deletedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
      data: { id: deletedTask._id }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getTasks,
  getTaskStats,
  getTaskById,
  createTask,
  updateTask,
  deleteTask
};