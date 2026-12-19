/*
 * FILE ROLE: TaskCard.jsx (Frontend UI Component)
 * ------------------------------------------------
 * Displays ONE single MongoDB task document as a card.
 *
 * KEY TERMS:
 * - Props ({ task, onEdit, ... }): Data and callback functions passed down from TaskList -> App.jsx.
 * - Callback prop (onClick={() => onDelete(task._id)}): Lets a child component trigger an API call in App.jsx.
 * - Conditional rendering ({condition && <JSX />}): Shows a UI element only when condition is true.
 *
 * HOW IT CONNECTS TO BACKEND:
 * - Reads fields saved in MongoDB (task._id, task.title, task.status, task.dueDate, task.alarmEnabled).
 * - Clicking "Stop Alarm", "Start Task"/"Mark Completed", "Edit", or "Delete" notifies App.jsx,
 *   which sends PUT or DELETE requests to Express (/api/tasks/:id).
 */

/* Helper function: converts an ISO timestamp from MongoDB into the user's local readable date & time */
function formatReadableDateTime(dateString) { // Accepts the ISO date string stored in MongoDB
  if (!dateString) { // Guard clause: if task has no dueDate (null/empty), return early
    return null; // Returning null tells the JSX below to display "No due date"
  } // End of empty-date guard
  return new Date(dateString).toLocaleString("en-US", { // Parse ISO string and format in local timezone
    month: "short", // Show abbreviated month name like "Dec"
    day: "numeric", // Show day number like "20"
    year: "numeric", // Show 4-digit year like "2026"
    hour: "numeric", // Show 12-hour clock hour like "2"
    minute: "2-digit" // Show 2-digit minutes like "30"
  }); // End of toLocaleString formatting options
} // End of formatReadableDateTime

/* Helper function: checks if an incomplete task has already passed its due date & time */
function isTaskOverdue(dueDate, status, now) { // Receives dueDate, current status, and live clock timestamp (now)
  if (!dueDate || status === "Completed") { // Tasks without a dueDate or already Completed are never overdue
    return false; // Not overdue
  } // End of guard clause
  return new Date(dueDate).getTime() < now; // Compare due timestamp (ms) against current time (ms)
} // End of isTaskOverdue

/* Helper function: calculates a live countdown string like "Rings in 02m 15s" */
function formatCountdown(dueDate, now) { // Runs every 1 second as App.jsx updates the "now" prop
  const diffMs = new Date(dueDate).getTime() - now; // Subtract current time from target time to get remaining milliseconds
  if (diffMs <= 0) { // If remaining time is zero or negative, the alarm time has arrived
    return "Alarm Due Now"; // Display immediate alarm text
  } // End of due-now check
  const totalSeconds = Math.floor(diffMs / 1000); // Convert milliseconds to whole remaining seconds
  const days = Math.floor(totalSeconds / 86400); // 86400 seconds = 1 full day
  const hours = Math.floor((totalSeconds % 86400) / 3600); // Remainder after days, divided by 3600 seconds/hour
  const minutes = Math.floor((totalSeconds % 3600) / 60); // Remainder after hours, divided by 60 seconds/minute
  const seconds = totalSeconds % 60; // Final leftover seconds (0 to 59)
  const mm = String(minutes).padStart(2, "0"); // Pad single digits with leading zero (e.g., 5 -> "05")
  const ss = String(seconds).padStart(2, "0"); // Pad single-digit seconds with leading zero
  if (days > 0) { // When more than 24 hours remain, show days + hours + minutes
    return `Rings in ${days}d ${String(hours).padStart(2, "0")}h ${mm}m`; // Template literal building readable countdown
  } // End of days branch
  if (hours > 0) { // When 1 to 23 hours remain, show hours + minutes + seconds
    return `Rings in ${hours}h ${mm}m ${ss}s`; // Readable hours/minutes/seconds countdown
  } // End of hours branch
  return `Rings in ${mm}m ${ss}s`; // Under 1 hour: show minutes and seconds ticking live
} // End of formatCountdown

/* Helper function: chooses the next one-click status workflow button based on current status */
function getNextStatusAction(status) { // Maps current workflow stage to the next logical button
  if (status === "Pending") { // Pending tasks can be started
    return { nextStatus: "In Progress", label: "Start Task" }; // Button moves status to "In Progress"
  } // End of Pending branch
  if (status === "In Progress") { // In Progress tasks can be finished
    return { nextStatus: "Completed", label: "Mark Completed" }; // Button moves status to "Completed" (also stops alarm)
  } // End of In Progress branch
  return { nextStatus: "Pending", label: "Reopen" }; // Completed tasks can be reopened back to "Pending"
} // End of getNextStatusAction

/* Main React functional component exported for TaskList.jsx to render */
export default function TaskCard({ task, onEdit, onDelete, onStatusChange, onStopAlarm, isEditing, isRinging, now }) { // Destructure all incoming props
  const formattedDueDate = formatReadableDateTime(task.dueDate); // Compute readable date & time string (or null)
  const overdue = isTaskOverdue(task.dueDate, task.status, now); // Boolean: true if incomplete and past due time
  const quickAction = getNextStatusAction(task.status); // Object containing { nextStatus, label } for quick button
  const isAlarmArmed = Boolean(task.dueDate && task.alarmEnabled && task.status !== "Completed"); // True when timer alarm is armed

  const priorityClass = "priority-" + task.priority.toLowerCase(); // Builds CSS class: "priority-low", "priority-medium", or "priority-high"
  const statusClass = "status-" + task.status.toLowerCase().replace(/\s+/g, "-"); // Builds CSS class: "status-pending", "status-in-progress", or "status-completed"

  let cardClass = "card task-card"; // Base CSS classes applied to every task card
  if (task.status === "Completed") { // If task is done, add strikethrough/muted styling
    cardClass += " task-done"; // Append "task-done" CSS modifier
  } // End of completed styling check
  if (isEditing) { // If this card is currently loaded in TaskForm on the left, highlight its border blue
    cardClass += " task-editing"; // Append "task-editing" CSS modifier
  } // End of editing styling check
  if (isRinging) { // If this card's alarm is actively ringing, highlight its border red
    cardClass += " task-ringing"; // Append "task-ringing" CSS modifier
  } // End of ringing styling check

  return ( // Return JSX markup that React turns into real HTML DOM elements
    <article className={cardClass}> {/* Semantic HTML container for one self-contained task card */}
      <div className="task-card-top"> {/* Top flex row holding task title on left and badges on right */}
        <h3 className="task-title">{task.title}</h3> {/* Displays task.title stored in MongoDB */}
        <div className="badge-group"> {/* Horizontal group of colored pill badges */}
          <span className={"badge " + statusClass}>{task.status}</span> {/* Status pill (Pending / In Progress / Completed) */}
          <span className={"badge " + priorityClass}>{task.priority} Priority</span> {/* Priority pill (Low / Medium / High) */}
          <span className="badge badge-category">{task.category}</span> {/* Category pill (Study / Work / Project / Personal) */}
        </div> {/* End of badge group */}
      </div> {/* End of card top row */}

      {task.description && ( /* Only render description paragraph if task.description is non-empty */
        <p className="task-description">{task.description}</p> /* Displays optional task notes */
      )} {/* End of conditional description */}

      <div className="task-card-footer"> {/* Bottom row holding due date/timer on left and action buttons on right */}
        <div className="task-meta"> {/* Left side metadata container */}
          {formattedDueDate ? ( /* Ternary operator: show formatted date if present, otherwise "No due date" */
            <span className={overdue ? "due-text due-overdue" : "due-text"}> {/* Turns text red if overdue */}
              {overdue ? "Overdue - " + formattedDueDate : "Due " + formattedDueDate} {/* Prefixes "Overdue -" or "Due " */}
            </span> /* End of due date label */
          ) : ( /* Fallback branch when dueDate is null */
            <span className="muted-text">No due date</span> /* Neutral placeholder text */
          )} {/* End of due date ternary */}

          {isRinging && ( /* Shown when current time >= dueDate and alarm is armed */
            <span className="countdown-pill countdown-pill--ringing">🔔 Alarm Ringing!</span> /* Red urgent ringing badge */
          )} {/* End of ringing pill */}

          {!isRinging && isAlarmArmed && ( /* Shown while waiting for an upcoming alarm */
            <span className="countdown-pill">⏰ {formatCountdown(task.dueDate, now)}</span> /* Blue live ticking countdown pill */
          )} {/* End of countdown pill */}

          {!isRinging && task.dueDate && !task.alarmEnabled && task.status !== "Completed" && ( /* Shown after user stops an alarm early */
            <span className="countdown-pill countdown-pill--stopped">🔕 Alarm Stopped</span> /* Muted gray stopped badge */
          )} {/* End of stopped pill */}
        </div> {/* End of task metadata */}

        <div className="task-actions"> {/* Right side container for interactive action buttons */}
          {(isRinging || isAlarmArmed) && ( /* Show Stop Alarm button while ringing OR before it rings */
            <button type="button" className="btn btn-sm btn-warning" onClick={() => onStopAlarm(task)}> {/* Triggers PUT /api/tasks/:id with alarmEnabled: false */}
              Stop Alarm {/* Visible button label */}
            </button> /* End of Stop Alarm button */
          )} {/* End of Stop Alarm conditional */}

          <button type="button" className="btn btn-sm btn-outline" onClick={() => onStatusChange(task, quickAction.nextStatus)}> {/* Triggers PUT /api/tasks/:id with next workflow status */}
            {quickAction.label} {/* Shows "Start Task", "Mark Completed", or "Reopen" */}
          </button> {/* End of quick status button */}

          <button type="button" className="btn btn-sm btn-secondary" onClick={() => onEdit(task)}> {/* Loads this task into TaskForm in App.jsx */}
            Edit {/* Visible Edit button label */}
          </button> {/* End of Edit button */}

          <button type="button" className="btn btn-sm btn-danger" onClick={() => onDelete(task._id)}> {/* Triggers DELETE /api/tasks/:id in App.jsx */}
            Delete {/* Visible Delete button label */}
          </button> {/* End of Delete button */}
        </div> {/* End of action buttons */}
      </div> {/* End of card footer */}
    </article> /* End of task card */
  ); // End of return JSX
} // End of TaskCard component