const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

// Helper function to send HTTP requests to our Express backend
async function request(endpoint, options) {
  const fetchOptions = options || {};
  const headers = {
    "Content-Type": "application/json"
  };

  if (fetchOptions.headers) {
    Object.assign(headers, fetchOptions.headers);
  }

  try {
    const response = await fetch(API_BASE_URL + endpoint, {
      method: fetchOptions.method || "GET",
      headers: headers,
      body: fetchOptions.body
    });

    let data = null;
    try {
      data = await response.json();
    } catch (parseErr) {
      data = null;
    }

    if (!response.ok) {
      let message = "Request failed.";
      if (data && data.message) {
        message = data.message;
      }
      if (data && Array.isArray(data.errors) && data.errors.length > 0) {
        message = message + " (" + data.errors.join(" ") + ")";
      }
      throw new Error(message);
    }

    return data;
  } catch (error) {
    // fetch throws a TypeError when the backend server is unreachable
    if (error.name === "TypeError") {
      throw new Error("Cannot reach the backend server. Make sure the Express API is running.");
    }
    throw error;
  }
}

export async function checkHealth() {
  return request("/health");
}

// Build query string from active filters and fetch matching tasks
export async function fetchTasks(filters) {
  const activeFilters = filters || {};
  const params = new URLSearchParams();

  if (activeFilters.status) {
    params.set("status", activeFilters.status);
  }
  if (activeFilters.priority) {
    params.set("priority", activeFilters.priority);
  }
  if (activeFilters.category) {
    params.set("category", activeFilters.category);
  }
  if (activeFilters.search && activeFilters.search.trim()) {
    params.set("search", activeFilters.search.trim());
  }

  const queryString = params.toString();
  const endpoint = queryString ? "/tasks?" + queryString : "/tasks";
  return request(endpoint);
}

export async function fetchTaskStats() {
  return request("/tasks/stats");
}

export async function createTask(taskData) {
  return request("/tasks", {
    method: "POST",
    body: JSON.stringify(taskData)
  });
}

export async function updateTask(id, taskData) {
  return request("/tasks/" + id, {
    method: "PUT",
    body: JSON.stringify(taskData)
  });
}

export async function deleteTask(id) {
  return request("/tasks/" + id, {
    method: "DELETE"
  });
}