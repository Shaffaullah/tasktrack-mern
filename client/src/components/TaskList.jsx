/*
 * FILE ROLE: client/src/components/TaskList.jsx (Task List & State Switcher)
 * ---------------------------------------------------------------------------
 * Chooses which of 3 states to render in the main right-hand column:
 * 1) Loading card while waiting on Express GET /api/tasks
 * 2) Empty state card when 0 tasks exist or match the active filters
 * 3) Vertical list of TaskCard components
 *
 * KEY TERM:
 * - key={task._id}: React requires a unique key on every item produced inside .map()
 *   so it can track additions, edits, and deletions efficiently.
 */

import TaskCard from "./TaskCard.jsx"; // Import child TaskCard component

export default function TaskList({ tasks, loading, onEdit, onDelete, onStatusChange, onStopAlarm, editingTaskId, ringingTaskIds, now }) { // Receive state & handlers
  if (loading) { // State 1: API request still in flight
    return ( // Show loading card
      <div className="card state-card"> {/* Centered state card */}
        <p className="muted-text">Loading tasks from MongoDB...</p> {/* Loading message */}
      </div> /* End of loading card */
    ); // End of loading return
  } // End of loading check

  if (tasks.length === 0) { // State 2: no matching tasks returned by MongoDB
    return ( // Show helpful empty state card
      <div className="card state-card"> {/* Centered state card */}
        <h3>No tasks found</h3> {/* Empty heading */}
        <p className="muted-text">Add a new task using the form on the left, or clear your active filters.</p> {/* Guidance text */}
      </div> /* End of empty card */
    ); // End of empty return
  } // End of empty check

  return ( // State 3: render one TaskCard per MongoDB task document
    <div className="task-list"> {/* CSS Grid container for task cards */}
      {tasks.map((task) => ( /* Loop over tasks array */
        <TaskCard /* Render child card */
          key={task._id} /* Unique MongoDB _id key */
          task={task} /* Full task document */
          onEdit={onEdit} /* Edit callback */
          onDelete={onDelete} /* Delete callback */
          onStatusChange={onStatusChange} /* Quick status callback */
          onStopAlarm={onStopAlarm} /* Stop Alarm callback */
          isEditing={editingTaskId === task._id} /* True if this card is open in TaskForm */
          isRinging={ringingTaskIds.includes(task._id)} /* True if this task's alarm is ringing */
          now={now} /* 1-second timestamp for live countdowns */
        /> /* End of TaskCard */
      ))} {/* End of tasks.map */}
    </div> /* End of task-list */
  ); // End of return JSX
} // End of TaskList