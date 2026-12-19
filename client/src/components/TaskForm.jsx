import { useEffect, useState } from "react";
import { playSingleBeepPair, unlockAlarmAudio } from "../utils/alarmSound.js";

const INITIAL_FORM = {
  title: "",
  description: "",
  category: "Study",
  priority: "Medium",
  status: "Pending",
  dueDate: "",
  alarmEnabled: true
};

// Convert ISO date string from MongoDB into local YYYY-MM-DDTHH:mm for <input type="datetime-local">
function formatDateTimeForInput(dateValue) {
  if (!dateValue) {
    return "";
  }
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// Form used for both creating a new task and editing an existing task
export default function TaskForm({ onSubmit, editingTask, onCancelEdit, submitting }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (editingTask) {
      setFormData({
        title: editingTask.title || "",
        description: editingTask.description || "",
        category: editingTask.category || "Study",
        priority: editingTask.priority || "Medium",
        status: editingTask.status || "Pending",
        dueDate: formatDateTimeForInput(editingTask.dueDate),
        alarmEnabled: editingTask.alarmEnabled !== false
      });
      setValidationError("");
    } else {
      setFormData(INITIAL_FORM);
      setValidationError("");
    }
  }, [editingTask]);

  function handleChange(event) {
    const fieldName = event.target.name;
    const fieldValue = event.target.type === "checkbox" ? event.target.checked : event.target.value;

    setFormData((prev) => ({
      ...prev,
      [fieldName]: fieldValue
    }));

    if (validationError) {
      setValidationError("");
    }
  }

  async function handleTestSound() {
    await unlockAlarmAudio();
    await playSingleBeepPair();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    await unlockAlarmAudio();

    const trimmedTitle = formData.title.trim();
    if (trimmedTitle.length < 3 || trimmedTitle.length > 100) {
      setValidationError("Task title must be between 3 and 100 characters.");
      return;
    }

    if (formData.description.trim().length > 500) {
      setValidationError("Description cannot exceed 500 characters.");
      return;
    }

    const isoDueDate = formData.dueDate ? new Date(formData.dueDate).toISOString() : null;

    const payload = {
      title: trimmedTitle,
      description: formData.description.trim(),
      category: formData.category,
      priority: formData.priority,
      status: formData.status,
      dueDate: isoDueDate,
      alarmEnabled: Boolean(isoDueDate && formData.alarmEnabled && formData.status !== "Completed")
    };

    const didSucceed = await onSubmit(payload);
    if (didSucceed && !editingTask) {
      setFormData(INITIAL_FORM);
    }
  }

  return (
    <aside className="card form-card">
      <div className="card-header">
        <h2>{editingTask ? "Edit Task" : "Add New Task"}</h2>
        <p className="muted-text">
          {editingTask
            ? "Update the fields below and save changes."
            : "Plan a study topic, work item, or personal goal."}
        </p>
      </div>

      {validationError && <div className="inline-error">{validationError}</div>}

      <form onSubmit={handleSubmit} className="task-form" noValidate>
        <div className="form-group">
          <label htmlFor="task-title">Title *</label>
          <input
            id="task-title"
            name="title"
            type="text"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g., Practice React Hooks"
            maxLength={100}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="task-description">Description</label>
          <textarea
            id="task-description"
            name="description"
            rows={3}
            value={formData.description}
            onChange={handleChange}
            placeholder="Optional notes, chapters, or steps..."
            maxLength={500}
          />
          <p className="muted-text" aria-live="polite">
            {formData.description.length} / 500 characters
          </p>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="task-category">Category</label>
            <select id="task-category" name="category" value={formData.category} onChange={handleChange}>
              <option value="Study">Study</option>
              <option value="Work">Work</option>
              <option value="Project">Project</option>
              <option value="Personal">Personal</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="task-priority">Priority</label>
            <select id="task-priority" name="priority" value={formData.priority} onChange={handleChange}>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="task-status">Status</label>
            <select id="task-status" name="status" value={formData.status} onChange={handleChange}>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="task-due-date">Due Date &amp; Time (Alarm)</label>
            <input
              id="task-due-date"
              name="dueDate"
              type="datetime-local"
              value={formData.dueDate}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="alarm-controls-row">
          <label className="checkbox-label">
            <input
              type="checkbox"
              name="alarmEnabled"
              checked={formData.alarmEnabled}
              onChange={handleChange}
              disabled={!formData.dueDate}
            />
            <span>Enable alarm sound when due</span>
          </label>
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleTestSound}>
            Test Sound
          </button>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Saving..." : editingTask ? "Save Changes" : "Add Task"}
          </button>

          {editingTask && (
            <button type="button" className="btn btn-secondary" onClick={onCancelEdit} disabled={submitting}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </aside>
  );
}
