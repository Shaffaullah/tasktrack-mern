import TaskCard from "./TaskCard.jsx";

export default function TaskList({ tasks, loading, onEdit, onDelete, onStatusChange, onStopAlarm, editingTaskId, ringingTaskIds, now }) {
  if (loading) {
    return (
      <div className="card state-card">
        <p className="muted-text">Loading tasks from MongoDB...</p>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="card state-card">
        <h3>No tasks found</h3>
        <p className="muted-text">Add a new task using the form on the left, or clear your active filters.</p>
      </div>
    );
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <TaskCard
          key={task._id}
          task={task}
          onEdit={onEdit}
          onDelete={onDelete}
          onStatusChange={onStatusChange}
          onStopAlarm={onStopAlarm}
          isEditing={editingTaskId === task._id}
          isRinging={ringingTaskIds.includes(task._id)}
          now={now}
        />
      ))}
    </div>
  );
}
