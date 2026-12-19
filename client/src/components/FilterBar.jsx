// Search input and filter dropdowns displayed above the task list
export default function FilterBar({ filters, onFilterChange, onReset }) {
  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.priority || filters.category
  );

  function handleInputChange(event) {
    onFilterChange(event.target.name, event.target.value);
  }

  return (
    <div className="card filter-bar">
      <div className="filter-grid">
        <div className="filter-field filter-search">
          <label htmlFor="filter-search">Search</label>
          <input
            id="filter-search"
            name="search"
            type="search"
            value={filters.search}
            onChange={handleInputChange}
            placeholder="Search by title or description..."
          />
        </div>

        <div className="filter-field">
          <label htmlFor="filter-status">Status</label>
          <select id="filter-status" name="status" value={filters.status} onChange={handleInputChange}>
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-priority">Priority</label>
          <select id="filter-priority" name="priority" value={filters.priority} onChange={handleInputChange}>
            <option value="">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-category">Category</label>
          <select id="filter-category" name="category" value={filters.category} onChange={handleInputChange}>
            <option value="">All Categories</option>
            <option value="Study">Study</option>
            <option value="Work">Work</option>
            <option value="Project">Project</option>
            <option value="Personal">Personal</option>
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="filter-footer">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}