function formatReadableDateTime(dateString) {
  if (!dateString) {
    return null;
  }
  return new Date(dateString).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function isTaskOverdue(dueDate, status, now) {
  if (!dueDate || status === "Completed") {
    return false;
  }
  return new Date(dueDate).getTime() < now;
}

function formatCountdown(dueDate, now) {
  const diffMs = new Date(dueDate).getTime() - now;
  if (diffMs <= 0) {
    return "Alarm Due Now";
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  if (days > 0) {
    return `Rings in ${days}d ${String(hours).padStart(2, "0")}h ${mm}m`;
  }
  if (hours > 0) {
    return `Rings in ${hours}h ${mm}m ${ss}s`;
  }
  return `Rings in ${mm}m ${ss}s`;
}

function getNextStatusAction(status) {
  if (status === "Pending") {
    return { nextStatus: "In Progress", label: "Start Task" };
  }
  if (status === "In Progress") {
    return { nextStatus: "Completed", label: "Mark Completed" };
  }
  return { nextStatus: "Pending", label: "Reopen" };
}

export default function TaskCard({ task, onEdit, onDelete, onStatusChange, onStopAlarm, isEditing, isRinging, now }) {
  const formattedDueDate = formatReadableDateTime(task.dueDate);
  const overdue = isTaskOverdue(task.dueDate, task.status, now);
  const quickAction = getNextStatusAction(task.status);
  const isAlarmArmed = Boolean(task.dueDate && task.alarmEnabled && task.status !== "Completed");

  const priorityClass = "priority-" + task.priority.toLowerCase();
  const statusClass = "status-" + task.status.toLowerCase().replace(/\s+/g, "-");

  let cardClass = "card task-card";
  if (task.status === "Completed") {
    cardClass += " task-done";
  }
  if (isEditing) {
    cardClass += " task-editing";
  }
  if (isRinging) {
    cardClass += " task-ringing";
  }

  return (
    <article className={cardClass}>
      <div className="task-card-top">
        <h3 className="task-title">{task.title}</h3>
        <div className="badge-group">
          <span className={"badge " + statusClass}>{task.status}</span>
          <span className={"badge " + priorityClass}>{task.priority} Priority</span>
          <span className="badge badge-category">{task.category}</span>
        </div>
      </div>

      {task.description && (
        <p className="task-description">{task.description}</p>
      )}

      <div className="task-card-footer">
        <div className="task-meta">
          {formattedDueDate ? (
            <span className={overdue ? "due-text due-overdue" : "due-text"}>
              {overdue ? "Overdue - " + formattedDueDate : "Due " + formattedDueDate}
            </span>
          ) : (
            <span className="muted-text">No due date</span>
          )}

          {isRinging && (
            <span className="countdown-pill countdown-pill--ringing">🔔 Alarm Ringing!</span>
          )}

          {!isRinging && isAlarmArmed && (
            <span className="countdown-pill">⏰ {formatCountdown(task.dueDate, now)}</span>
          )}

          {!isRinging && task.dueDate && !task.alarmEnabled && task.status !== "Completed" && (
            <span className="countdown-pill countdown-pill--stopped">🔕 Alarm Stopped</span>
          )}
        </div>

        <div className="task-actions">
          {(isRinging || isAlarmArmed) && (
            <button type="button" className="btn btn-sm btn-warning" onClick={() => onStopAlarm(task)}>
              Stop Alarm
            </button>
          )}

          <button type="button" className="btn btn-sm btn-outline" onClick={() => onStatusChange(task, quickAction.nextStatus)}>
            {quickAction.label}
          </button>

          <button type="button" className="btn btn-sm btn-secondary" onClick={() => onEdit(task)}>
            Edit
          </button>

          <button type="button" className="btn btn-sm btn-danger" onClick={() => onDelete(task._id)}>
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}
