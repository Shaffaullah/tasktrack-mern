/*
 * FILE ROLE: App.jsx (Root Frontend Orchestrator Component)
 * ---------------------------------------------------------
 * This is the "brain" of the React frontend. It owns shared state (tasks, stats, filters,
 * editingTask, loading, errors, and live alarm timer) and coordinates every API request to Express.
 *
 * KEY REACT HOOKS USED HERE:
 * - useState(initialValue): Creates reactive memory. Calling its setter (e.g., setTasks)
 *   tells React to automatically re-render the screen with the new data.
 * - useEffect(fn, [deps]): Runs side effects (API fetches, setInterval timers, audio playback)
 *   when the component mounts or whenever any value in [deps] changes.
 *
 * FRONTEND <-> BACKEND DATA FLOW:
 *   User action -> App.jsx handler -> taskApi.js fetch() -> Vite proxy (/api)
 *   -> Express route/controller -> MongoDB -> JSON response -> App.jsx setState() -> UI updates!
 */

import { useEffect, useState } from "react"; // Import React's state and side-effect hooks
import Navbar from "./components/Navbar.jsx"; // Import top navigation bar component
import StatsBar from "./components/StatsBar.jsx"; // Import KPI stats cards & progress bar component
import TaskForm from "./components/TaskForm.jsx"; // Import Add/Edit task form component
import FilterBar from "./components/FilterBar.jsx"; // Import search & dropdown filters component
import TaskList from "./components/TaskList.jsx"; // Import task list container component
import { startAlarmSound, stopAlarmSound } from "./utils/alarmSound.js"; // Import Web Audio alarm sound controls
import { checkHealth, createTask, deleteTask, fetchTasks, fetchTaskStats, updateTask } from "./services/taskApi.js"; // Import REST API helper functions

/* Default empty filter object used on initial load and when user clicks "Reset Filters" */
const DEFAULT_FILTERS = { // Constant holding cleared filter values
  search: "", // No search keyword
  status: "", // All statuses
  priority: "", // All priorities
  category: "" // All categories
}; // End of DEFAULT_FILTERS

/* Default zeroed statistics shown briefly before GET /api/tasks/stats responds */
const DEFAULT_STATS = { // Constant matching the shape returned by GET /api/tasks/stats
  total: 0, // Total tasks in MongoDB
  pending: 0, // Count of Pending tasks
  inProgress: 0, // Count of In Progress tasks
  completed: 0, // Count of Completed tasks
  completionRate: 0 // Percentage completed (0 to 100)
}; // End of DEFAULT_STATS

export default function App() { // Root React component mounted by main.jsx
  const [tasks, setTasks] = useState([]); // Array of task objects fetched from GET /api/tasks
  const [stats, setStats] = useState(DEFAULT_STATS); // Summary metrics fetched from GET /api/tasks/stats
  const [filters, setFilters] = useState(DEFAULT_FILTERS); // Active search & dropdown filter selections
  const [editingTask, setEditingTask] = useState(null); // Currently selected task for editing, or null for Add mode
  const [loading, setLoading] = useState(true); // True while waiting for GET /api/tasks to complete
  const [submitting, setSubmitting] = useState(false); // True while POST or PUT form submission is in progress
  const [error, setError] = useState(""); // Error banner message when API/network fails
  const [successMessage, setSuccessMessage] = useState(""); // Temporary green confirmation banner message
  const [apiStatus, setApiStatus] = useState("checking"); // Header pill status: checking | connected | disconnected | offline
  const [now, setNow] = useState(() => Date.now()); // Current timestamp in ms, refreshed every 1 second for live timers
  const [ringingTaskIds, setRingingTaskIds] = useState([]); // Array of task _ids whose alarm time has arrived

  /* Fetches filtered tasks, overall stats, and API/MongoDB health from Express */
  async function loadDashboardData(activeFilters) { // Async function using await for cleaner Promise handling
    setLoading(true); // Show loading indicator in TaskList
    setError(""); // Clear any old error banner before fetching

    try { // Wrap network calls in try/catch so offline backend errors are caught cleanly
      const tasksRes = await fetchTasks(activeFilters); // Call GET /api/tasks?... via taskApi.js
      const statsRes = await fetchTaskStats(); // Call GET /api/tasks/stats via taskApi.js

      setTasks(tasksRes.data || []); // Save returned MongoDB tasks into React state
      setStats(statsRes.data || DEFAULT_STATS); // Save returned counts & completionRate into React state

      try { // Check /api/health separately so a health-check hiccup doesn't break task loading
        const healthRes = await checkHealth(); // Call GET /api/health
        setApiStatus(healthRes.database); // Updates Navbar badge to "connected" or "disconnected"
      } catch (healthErr) { // If /api/health fails, mark backend offline
        setApiStatus("offline"); // Updates Navbar badge to "Backend Offline"
      } // End of health try/catch
    } catch (err) { // Triggered if Express is unreachable or returns an HTTP error
      setError(err.message); // Show human-readable error banner at top of dashboard
      setApiStatus("offline"); // Mark API status offline
    } finally { // Runs whether try succeeded OR catch caught an error
      setLoading(false); // Always hide the loading indicator when done
    } // End of outer try/catch/finally
  } // End of loadDashboardData

  /* Effect 1: Fetch tasks whenever the user changes a filter (and once on initial page load) */
  useEffect(() => { // Runs on mount and every time "filters" state changes
    loadDashboardData(filters); // Query Express backend with the current filters
  }, [filters]); // Dependency array: re-run only when filters change

  /* Effect 2: 1-second heartbeat clock powering live task countdowns and alarm triggers */
  useEffect(() => { // Starts one interval when App mounts
    const timerId = window.setInterval(() => { // Callback runs every 1000 milliseconds (1 second)
      setNow(Date.now()); // Update current timestamp, causing countdown pills to tick
    }, 1000); // 1000 ms = 1 second
    return () => window.clearInterval(timerId); // Cleanup function: stops timer if App unmounts (prevents memory leaks)
  }, []); // Empty dependency array [] means set up once on mount

  /* Effect 3: Checks every second if any armed, incomplete task has reached its due date & time */
  useEffect(() => { // Runs whenever tasks list or the 1-second clock ("now") updates
    const dueIds = tasks // Filter loaded tasks to find any that should ring right now
      .filter((task) => task.dueDate && task.alarmEnabled && task.status !== "Completed" && new Date(task.dueDate).getTime() <= now) // Must have dueDate, alarm armed, not Completed, and time reached
      .map((task) => task._id); // Extract only the matching MongoDB _id strings

    setRingingTaskIds((prev) => { // Update ringingTaskIds state only if the IDs actually changed
      if (prev.length === dueIds.length && prev.every((id, idx) => id === dueIds[idx])) { // Compare old and new arrays element-by-element
        return prev; // Return same reference to avoid unnecessary re-renders
      } // End of equality guard
      return dueIds; // Store updated list of ringing task IDs
    }); // End of setRingingTaskIds

    if (dueIds.length > 0) { // If at least one task is due and armed
      startAlarmSound(); // Start playing the repeating Web Audio chime
    } else { // If no tasks are currently ringing
      stopAlarmSound(); // Immediately silence the alarm chime
    } // End of sound control check
  }, [tasks, now]); // Re-check whenever tasks change or 1 second ticks

  /* Effect 4: Safety cleanup so audio never keeps ringing if the page component unmounts */
  useEffect(() => { // Registers a cleanup callback on unmount
    return () => stopAlarmSound(); // Stop Web Audio interval on unmount
  }, []); // Runs cleanup only when App unmounts

  /* Helper: shows a green success banner that automatically disappears after 3.5 seconds */
  function showSuccess(message) { // Accepts confirmation message text
    setSuccessMessage(message); // Display banner immediately
    setTimeout(() => { // Schedule banner removal
      setSuccessMessage((current) => (current === message ? "" : current)); // Clear only if a newer message hasn't replaced it
    }, 3500); // Wait 3.5 seconds (3500 ms)
  } // End of showSuccess

  /* Updates a single property inside the filters object (search, status, priority, or category) */
  function handleFilterChange(name, value) { // Called by FilterBar.jsx whenever user types or selects an option
    setFilters((prev) => ({ // Create a new object copy (React state must be updated immutably)
      ...prev, // Spread/keep all existing filter properties
      [name]: value // Overwrite only the changed filter key
    })); // End of setFilters
  } // End of handleFilterChange

  /* Clears all active search and dropdown filters at once */
  function handleResetFilters() { // Called by FilterBar's "Reset Filters" button
    setFilters(DEFAULT_FILTERS); // Restores empty filter object, triggering Effect 1 to reload all tasks
  } // End of handleResetFilters

  /* Handles BOTH creating a new task (POST) and saving edits to an existing task (PUT) */
  async function handleFormSubmit(payload) { // Called by TaskForm.jsx after client-side validation passes
    setSubmitting(true); // Disable submit button to prevent accidental double clicks
    setError(""); // Clear any previous error banner

    try { // Send POST or PUT request to Express
      if (editingTask) { // Edit mode: update existing MongoDB document
        await updateTask(editingTask._id, payload); // Sends PUT /api/tasks/:id
        setEditingTask(null); // Exit edit mode back to Add mode
        showSuccess("Task updated successfully."); // Show green confirmation banner
      } else { // Create mode: insert brand-new MongoDB document
        await createTask(payload); // Sends POST /api/tasks
        showSuccess("Task added successfully."); // Show green confirmation banner
      } // End of edit vs create branch

      await loadDashboardData(filters); // Re-fetch tasks & stats from MongoDB so UI matches database
      return true; // Return true so TaskForm clears its inputs
    } catch (err) { // Handle 400 validation errors or 500 server errors from Express
      setError(err.message); // Show error banner at top of page
      return false; // Return false so TaskForm keeps user's typed text for fixing
    } finally { // Always re-enable the submit button
      setSubmitting(false); // Clear submitting state
    } // End of try/catch/finally
  } // End of handleFormSubmit

  /* Quick status button handler (Pending -> In Progress -> Completed -> Pending) */
  async function handleStatusChange(task, nextStatus) { // Called by TaskCard or Ringing Alarm Banner
    setError(""); // Clear previous error banner

    try { // Send full task object with updated status to PUT /api/tasks/:id
      const shouldKeepAlarm = nextStatus === "Completed" ? false : task.alarmEnabled !== false; // Auto-disarm alarm when task is Completed
      await updateTask(task._id, { // Express PUT expects all task fields for validation
        title: task.title, // Keep existing title
        description: task.description, // Keep existing description
        category: task.category, // Keep existing category
        priority: task.priority, // Keep existing priority
        status: nextStatus, // Apply the new workflow status
        dueDate: task.dueDate || null, // Keep existing due date & time
        alarmEnabled: shouldKeepAlarm // Disarm if Completed, otherwise keep existing state
      }); // End of updateTask API call

      if (nextStatus === "Completed") { // If task was just completed, immediately stop ringing audio
        setRingingTaskIds((prev) => { // Remove this task ID from ringingTaskIds
          const remaining = prev.filter((id) => id !== task._id); // Keep any other ringing tasks
          if (remaining.length === 0) { // If no alarms remain active
            stopAlarmSound(); // Silence audio immediately
          } // End of silence check
          return remaining; // Save updated ringing IDs
        }); // End of ringing cleanup
      } // End of completed check

      showSuccess('Moved task to "' + nextStatus + '".'); // Show green confirmation banner
      await loadDashboardData(filters); // Refresh tasks & progress percentage from MongoDB
    } catch (err) { // Catch backend update errors
      setError(err.message); // Display error banner
    } // End of try/catch
  } // End of handleStatusChange

  /* Stop Alarm button handler: silences a ringing alarm OR disarms an upcoming alarm early */
  async function handleStopAlarm(task) { // Called from TaskCard or top Ringing Alarm Banner
    setError(""); // Clear any previous error banner
    setRingingTaskIds((prev) => { // Immediately stop ringing in UI without waiting for network latency
      const remaining = prev.filter((id) => id !== task._id); // Remove stopped task ID
      if (remaining.length === 0) { // If no other tasks are ringing
        stopAlarmSound(); // Stop Web Audio chime immediately
      } // End of silence check
      return remaining; // Return remaining ringing IDs
    }); // End of optimistic audio stop

    try { // Save alarmEnabled: false permanently to MongoDB so refreshing won't re-ring it
      await updateTask(task._id, { // Sends PUT /api/tasks/:id
        title: task.title, // Keep existing title
        description: task.description, // Keep existing description
        category: task.category, // Keep existing category
        priority: task.priority, // Keep existing priority
        status: task.status, // Keep existing status
        dueDate: task.dueDate || null, // Keep existing due date & time
        alarmEnabled: false // Permanently disarm alarm in MongoDB
      }); // End of updateTask call

      showSuccess('Alarm stopped for "' + task.title + '".'); // Confirm alarm was stopped
      await loadDashboardData(filters); // Reload tasks so badge updates to "🔕 Alarm Stopped"
    } catch (err) { // Catch API errors
      setError(err.message); // Show error banner
    } // End of try/catch
  } // End of handleStopAlarm

  /* Delete button handler: removes task document permanently from MongoDB */
  async function handleDeleteTask(taskId) { // Called when user clicks Delete on a TaskCard
    setError(""); // Clear previous error banner

    try { // Send DELETE request to Express
      await deleteTask(taskId); // Sends DELETE /api/tasks/:id
      setRingingTaskIds((prev) => { // Stop ringing if the deleted task's alarm was going off
        const remaining = prev.filter((id) => id !== taskId); // Remove deleted ID
        if (remaining.length === 0) { // If no alarms remain
          stopAlarmSound(); // Stop chime
        } // End of silence check
        return remaining; // Update ringing state
      }); // End of ringing cleanup
      if (editingTask && editingTask._id === taskId) { // If user deleted the task currently open in Edit form
        setEditingTask(null); // Reset form back to Add mode so it doesn't hold a deleted task
      } // End of edit-form cleanup
      showSuccess("Task deleted."); // Show green confirmation banner
      await loadDashboardData(filters); // Refresh task list & stats from MongoDB
    } catch (err) { // Catch backend delete errors
      setError(err.message); // Show error banner
    } // End of try/catch
  } // End of handleDeleteTask

  const ringingTasks = tasks.filter((task) => ringingTaskIds.includes(task._id)); // Match ringing IDs to full task objects for displaying their titles in the banner

  return ( // Render the complete page layout
    <div className="app-shell"> {/* Outer wrapper for the whole React app */}
      <Navbar apiStatus={apiStatus} /> {/* Top header showing brand and live API/MongoDB connection pill */}

      <main className="main-container"> {/* Centered dashboard container */}
        <StatsBar stats={stats} /> {/* 4 summary cards + overall completion progress bar */}

        {ringingTasks.length > 0 && ( /* Prominent red banner shown whenever one or more task alarms ring */
          <div className="alarm-banner" role="alert"> {/* Accessible alert container */}
            <div className="alarm-banner-list"> {/* Stack of currently ringing task rows */}
              {ringingTasks.map((task) => ( /* Render one banner row per ringing task */
                <div key={task._id} className="alarm-banner-item"> {/* Row holding title + action buttons */}
                  <span>🔔 <strong>Alarm Ringing:</strong> {task.title}</span> {/* Ringing task title */}
                  <div className="alarm-banner-actions"> {/* Action buttons */}
                    <button type="button" className="btn btn-sm btn-warning" onClick={() => handleStopAlarm(task)}> {/* Silences alarm only */}
                      Stop Alarm {/* Button label */}
                    </button> {/* End of Stop Alarm button */}
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => handleStatusChange(task, "Completed")}> {/* Marks task Completed AND stops alarm */}
                      Complete Task &amp; Stop {/* Button label */}
                    </button> {/* End of Complete & Stop button */}
                  </div> {/* End of banner buttons */}
                </div> /* End of ringing row */
              ))} {/* End of ringingTasks.map */}
            </div> {/* End of banner list */}
          </div> /* End of alarm banner */
        )} {/* End of ringingTasks conditional */}

        {error && ( /* Dismissible red error banner shown if backend fails or validation returns an error */
          <div className="alert alert-error"> {/* Error banner wrapper */}
            <span>{error}</span> {/* Error message text */}
            <button type="button" className="alert-close" onClick={() => setError("")}>×</button> {/* Clears error state on click */}
          </div> /* End of error banner */
        )} {/* End of error conditional */}

        {successMessage && ( /* Dismissible green success banner shown after create/update/delete/stop alarm */
          <div className="alert alert-success"> {/* Success banner wrapper */}
            <span>{successMessage}</span> {/* Confirmation text */}
            <button type="button" className="alert-close" onClick={() => setSuccessMessage("")}>×</button> {/* Clears message immediately on click */}
          </div> /* End of success banner */
        )} {/* End of success conditional */}

        <div className="workspace-grid"> {/* 2-column responsive layout: sticky form on left, filters + list on right */}
          <TaskForm /* Left column: Create / Edit Task form */
            onSubmit={handleFormSubmit} /* Callback for saving new or edited tasks */
            editingTask={editingTask} /* Currently edited task object (or null) */
            onCancelEdit={() => setEditingTask(null)} /* Callback to cancel editing */
            submitting={submitting} /* Disables button while API request is in flight */
          /> {/* End of TaskForm */}

          <section className="tasks-column"> {/* Right column: FilterBar stacked above TaskList */}
            <FilterBar /* Search box + Status/Priority/Category dropdowns */
              filters={filters} /* Current filter values */
              onFilterChange={handleFilterChange} /* Updates one filter value */
              onReset={handleResetFilters} /* Resets all filters */
            /> {/* End of FilterBar */}
            <TaskList /* Renders loading card, empty state, or list of TaskCards */
              tasks={tasks} /* Filtered tasks array from MongoDB */
              loading={loading} /* True while fetching */
              onEdit={setEditingTask} /* Loads clicked card into TaskForm */
              onDelete={handleDeleteTask} /* Deletes clicked card via API */
              onStatusChange={handleStatusChange} /* Updates card status via API */
              onStopAlarm={handleStopAlarm} /* Disarms/stops card alarm via API */
              editingTaskId={editingTask ? editingTask._id : null} /* Highlights currently edited card */
              ringingTaskIds={ringingTaskIds} /* Highlights ringing cards */
              now={now} /* 1-second timestamp powering live countdown pills */
            /> {/* End of TaskList */}
          </section> {/* End of right column */}
        </div> {/* End of workspace grid */}
      </main> {/* End of main container */}
    </div> /* End of app-shell */
  ); // End of return JSX
} // End of App component