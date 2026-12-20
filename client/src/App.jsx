import { useEffect, useState } from "react";
import Navbar from "./components/Navbar.jsx";
import StatsBar from "./components/StatsBar.jsx";
import TaskForm from "./components/TaskForm.jsx";
import FilterBar from "./components/FilterBar.jsx";
import TaskList from "./components/TaskList.jsx";
import { startAlarmSound, stopAlarmSound } from "./utils/alarmSound.js";
import { checkHealth, createTask, deleteTask, fetchTasks, fetchTaskStats, updateTask } from "./services/taskApi.js";

const DEFAULT_FILTERS = {
  search: "",
  status: "",
  priority: "",
  category: ""
};

const DEFAULT_STATS = {
  total: 0,
  pending: 0,
  inProgress: 0,
  completed: 0,
  completionRate: 0
};

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [apiStatus, setApiStatus] = useState("checking");
  const [now, setNow] = useState(() => Date.now());
  const [ringingTaskIds, setRingingTaskIds] = useState([]);

  async function loadDashboardData(activeFilters) {
    setLoading(true);
    setError("");

    try {
      const tasksRes = await fetchTasks(activeFilters);
      const statsRes = await fetchTaskStats();

      setTasks(tasksRes.data || []);
      setStats(statsRes.data || DEFAULT_STATS);

      try {
        const healthRes = await checkHealth();
        setApiStatus(healthRes.database);
      } catch (healthErr) {
        setApiStatus("offline");
      }
    } catch (err) {
      setError(err.message);
      setApiStatus("offline");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboardData(filters);
  }, [filters]);

  // 1-second clock driving live task countdowns and alarm checks
  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timerId);
  }, []);

  // Trigger or silence the browser alarm when armed tasks reach their due time
  useEffect(() => {
    const dueIds = tasks
      .filter((task) => task.dueDate && task.alarmEnabled && task.status !== "Completed" && new Date(task.dueDate).getTime() <= now)
      .map((task) => task._id);

    setRingingTaskIds((prev) => {
      if (prev.length === dueIds.length && prev.every((id, idx) => id === dueIds[idx])) {
        return prev;
      }
      return dueIds;
    });

    if (dueIds.length > 0) {
      startAlarmSound();
    } else {
      stopAlarmSound();
    }
  }, [tasks, now]);

  useEffect(() => {
    return () => stopAlarmSound();
  }, []);

  function showSuccess(message) {
    setSuccessMessage(message);
    setTimeout(() => {
      setSuccessMessage((current) => (current === message ? "" : current));
    }, 3500);
  }

  function handleFilterChange(name, value) {
    setFilters((prev) => ({
      ...prev,
      [name]: value
    }));
  }

  function handleResetFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  async function handleFormSubmit(payload) {
    setSubmitting(true);
    setError("");

    try {
      if (editingTask) {
        await updateTask(editingTask._id, payload);
        setEditingTask(null);
        showSuccess("Task updated successfully.");
      } else {
        await createTask(payload);
        showSuccess("Task added successfully.");
      }

      await loadDashboardData(filters);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(task, nextStatus) {
    setError("");

    try {
      const shouldKeepAlarm = nextStatus === "Completed" ? false : task.alarmEnabled !== false;
      await updateTask(task._id, {
        title: task.title,
        description: task.description,
        category: task.category,
        priority: task.priority,
        status: nextStatus,
        dueDate: task.dueDate || null,
        alarmEnabled: shouldKeepAlarm
      });

      if (nextStatus === "Completed") {
        setRingingTaskIds((prev) => {
          const remaining = prev.filter((id) => id !== task._id);
          if (remaining.length === 0) {
            stopAlarmSound();
          }
          return remaining;
        });
      }

      showSuccess('Moved task to "' + nextStatus + '".');
      await loadDashboardData(filters);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStopAlarm(task) {
    setError("");
    // Silence the audio optimistically before persisting to the API
    setRingingTaskIds((prev) => {
      const remaining = prev.filter((id) => id !== task._id);
      if (remaining.length === 0) {
        stopAlarmSound();
      }
      return remaining;
    });

    try {
      await updateTask(task._id, {
        title: task.title,
        description: task.description,
        category: task.category,
        priority: task.priority,
        status: task.status,
        dueDate: task.dueDate || null,
        alarmEnabled: false
      });

      showSuccess('Alarm stopped for "' + task.title + '".');
      await loadDashboardData(filters);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteTask(taskId) {
    setError("");

    try {
      await deleteTask(taskId);
      setRingingTaskIds((prev) => {
        const remaining = prev.filter((id) => id !== taskId);
        if (remaining.length === 0) {
          stopAlarmSound();
        }
        return remaining;
      });
      if (editingTask && editingTask._id === taskId) {
        setEditingTask(null);
      }
      showSuccess("Task deleted.");
      await loadDashboardData(filters);
    } catch (err) {
      setError(err.message);
    }
  }

  const ringingTasks = tasks.filter((task) => ringingTaskIds.includes(task._id));

  return (
    <div className="app-shell">
      <Navbar apiStatus={apiStatus} />

      <main className="main-container">
        <StatsBar stats={stats} />

        {ringingTasks.length > 0 && (
          <div className="alarm-banner" role="alert">
            <div className="alarm-banner-list">
              {ringingTasks.map((task) => (
                <div key={task._id} className="alarm-banner-item">
                  <span>🔔 <strong>Alarm Ringing:</strong> {task.title}</span>
                  <div className="alarm-banner-actions">
                    <button type="button" className="btn btn-sm btn-warning" onClick={() => handleStopAlarm(task)}>
                      Stop Alarm
                    </button>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => handleStatusChange(task, "Completed")}>
                      Complete Task &amp; Stop
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            <span>{error}</span>
            <button type="button" className="alert-close" onClick={() => setError("")}>×</button>
          </div>
        )}

        {successMessage && (
          <div className="alert alert-success">
            <span>{successMessage}</span>
            <button type="button" className="alert-close" onClick={() => setSuccessMessage("")}>×</button>
          </div>
        )}

        <div className="workspace-grid">
          <TaskForm
            onSubmit={handleFormSubmit}
            editingTask={editingTask}
            onCancelEdit={() => setEditingTask(null)}
            submitting={submitting}
          />

          <section className="tasks-column">
            <FilterBar
              filters={filters}
              onFilterChange={handleFilterChange}
              onReset={handleResetFilters}
            />
            <TaskList
              tasks={tasks}
              loading={loading}
              onEdit={setEditingTask}
              onDelete={handleDeleteTask}
              onStatusChange={handleStatusChange}
              onStopAlarm={handleStopAlarm}
              editingTaskId={editingTask ? editingTask._id : null}
              ringingTaskIds={ringingTaskIds}
              now={now}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
