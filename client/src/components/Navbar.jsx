// Top header bar showing the app name and live backend/MongoDB connection status
export default function Navbar({ apiStatus }) {
  const isHealthy = apiStatus === "connected";

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand-group">
          <div className="brand-icon">✓</div>
          <div>
            <h1 className="brand-title">TaskTrack</h1>
            <p className="brand-subtitle">Personal Task &amp; Study Planner (MERN Stack)</p>
          </div>
        </div>

        <div className={isHealthy ? "status-pill status-ok" : "status-pill status-warn"}>
          <span className="status-dot" />
          <span>
            {apiStatus === "checking" && "Checking API..."}
            {apiStatus === "connected" && "API & MongoDB Connected"}
            {apiStatus === "disconnected" && "Database Disconnected"}
            {apiStatus === "offline" && "Backend Offline"}
          </span>
        </div>
      </div>
    </header>
  );
}