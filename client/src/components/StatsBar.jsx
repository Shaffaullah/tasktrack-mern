// Summary cards for task counts and an overall completion progress bar
export default function StatsBar({ stats }) {
  const cards = [
    { label: "Total Tasks", value: stats.total, className: "stat-total" },
    { label: "Pending", value: stats.pending, className: "stat-pending" },
    { label: "In Progress", value: stats.inProgress, className: "stat-progress" },
    { label: "Completed", value: stats.completed, className: "stat-completed" }
  ];

  return (
    <section className="stats-section">
      <div className="stats-grid">
        {cards.map((card) => (
          <div key={card.label} className={"stat-card " + card.className}>
            <span className="stat-label">{card.label}</span>
            <strong className="stat-value">{card.value}</strong>
          </div>
        ))}
      </div>

      <div className="progress-card">
        <div className="progress-header">
          <span>Overall Completion Progress</span>
          <strong>{stats.completionRate}%</strong>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: stats.completionRate + "%" }} />
        </div>
      </div>
    </section>
  );
}