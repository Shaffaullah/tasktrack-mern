const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const app = require("../app");
const connectDB = require("../config/db");
const { Task } = require("../models/Task");

// Use a separate test database so our real tasks are never deleted
const TEST_MONGODB_URI = "mongodb://127.0.0.1:27017/tasktrack_test";

let server;
let baseUrl;

// Helper function to make API requests and parse JSON responses
async function requestJson(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const body = await response.json();
  return { status: response.status, body };
}

describe("TaskTrack REST API", () => {
  before(async () => {
    await connectDB(TEST_MONGODB_URI);
    await Task.deleteMany({});

    // Start Express on a free random port for testing
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  beforeEach(async () => {
    await Task.deleteMany({});
  });

  after(async () => {
    await Task.deleteMany({});
    await mongoose.disconnect();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("GET /api/health reports API running and database connected", async () => {
    const { status, body } = await requestJson("/api/health");
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.database, "connected");
  });

  it("POST /api/tasks creates a task and returns 201", async () => {
    const payload = {
      title: "Learn Express middleware",
      description: "Practice writing validation and error handlers.",
      category: "Study",
      priority: "High",
      status: "Pending",
      dueDate: "2026-12-30"
    };

    const { status, body } = await requestJson("/api/tasks", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    assert.equal(status, 201);
    assert.equal(body.success, true);
    assert.ok(body.data._id);
    assert.equal(body.data.title, "Learn Express middleware");
    assert.equal(body.data.priority, "High");
  });

  it("POST /api/tasks rejects invalid input with 400 and errors array", async () => {
    const invalidPayload = {
      title: "Hi",
      priority: "Urgent"
    };

    const { status, body } = await requestJson("/api/tasks", {
      method: "POST",
      body: JSON.stringify(invalidPayload)
    });

    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.ok(Array.isArray(body.errors));
    assert.ok(body.errors.length >= 2);
  });

  it("GET /api/tasks filters by status, priority, category, and search", async () => {
    await Task.insertMany([
      { title: "Build React Header", description: "Navbar component", category: "Project", priority: "High", status: "In Progress" },
      { title: "Read MongoDB Docs", description: "Indexing guide", category: "Study", priority: "Low", status: "Pending" },
      { title: "Fix CSS Grid", description: "Responsive React layout", category: "Work", priority: "High", status: "Completed" }
    ]);

    const allRes = await requestJson("/api/tasks");
    assert.equal(allRes.status, 200);
    assert.equal(allRes.body.count, 3);

    const statusRes = await requestJson("/api/tasks?status=In%20Progress");
    assert.equal(statusRes.body.count, 1);
    assert.equal(statusRes.body.data[0].title, "Build React Header");

    const comboRes = await requestJson("/api/tasks?priority=High&category=Work");
    assert.equal(comboRes.body.count, 1);
    assert.equal(comboRes.body.data[0].title, "Fix CSS Grid");

    const searchRes = await requestJson("/api/tasks?search=react");
    assert.equal(searchRes.body.count, 2);
  });

  it("escapes regex characters in search and rejects non-boolean alarmEnabled", async () => {
    await Task.create({ title: "Practice C++", description: "Review pointers and references" });

    const searchRes = await requestJson("/api/tasks?search=" + encodeURIComponent("C++"));
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.count, 1);
    assert.equal(searchRes.body.data[0].title, "Practice C++");

    const invalidAlarmRes = await requestJson("/api/tasks", {
      method: "POST",
      body: JSON.stringify({
        title: "Invalid alarm value",
        alarmEnabled: "true"
      })
    });

    assert.equal(invalidAlarmRes.status, 400);
    assert.equal(invalidAlarmRes.body.success, false);
    assert.ok(invalidAlarmRes.body.errors.includes("Alarm enabled must be true or false."));
  });

  it("GET /api/tasks/stats returns accurate task counts and completionRate", async () => {
    await Task.insertMany([
      { title: "Task One", status: "Pending" },
      { title: "Task Two", status: "In Progress" },
      { title: "Task Three", status: "Completed" },
      { title: "Task Four", status: "Completed" }
    ]);

    const { status, body } = await requestJson("/api/tasks/stats");
    assert.equal(status, 200);
    assert.equal(body.data.total, 4);
    assert.equal(body.data.pending, 1);
    assert.equal(body.data.inProgress, 1);
    assert.equal(body.data.completed, 2);
    assert.equal(body.data.completionRate, 50);
  });

  it("GET /api/tasks/:id handles existing, invalid, and nonexistent IDs", async () => {
    const created = await Task.create({ title: "Inspect API response" });

    const okRes = await requestJson(`/api/tasks/${created._id}`);
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data.title, "Inspect API response");

    const badIdRes = await requestJson("/api/tasks/not-a-valid-id");
    assert.equal(badIdRes.status, 400);
    assert.equal(badIdRes.body.success, false);

    const fakeId = new mongoose.Types.ObjectId().toString();
    const missingRes = await requestJson(`/api/tasks/${fakeId}`);
    assert.equal(missingRes.status, 404);
    assert.equal(missingRes.body.success, false);
  });

  it("PUT /api/tasks/:id updates valid fields and rejects invalid payloads", async () => {
    const created = await Task.create({ title: "Initial Task Title", status: "Pending" });

    const updateRes = await requestJson(`/api/tasks/${created._id}`, {
      method: "PUT",
      body: JSON.stringify({
        title: "Updated Task Title",
        description: "Now marked completed.",
        category: "Project",
        priority: "Low",
        status: "Completed"
      })
    });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.title, "Updated Task Title");
    assert.equal(updateRes.body.data.status, "Completed");

    const invalidUpdateRes = await requestJson(`/api/tasks/${created._id}`, {
      method: "PUT",
      body: JSON.stringify({ title: "No" })
    });

    assert.equal(invalidUpdateRes.status, 400);
    assert.equal(invalidUpdateRes.body.success, false);
  });

  it("DELETE /api/tasks/:id removes a task and subsequent GET returns 404", async () => {
    const created = await Task.create({ title: "Temporary task to delete" });

    const deleteRes = await requestJson(`/api/tasks/${created._id}`, { method: "DELETE" });
    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.body.success, true);

    const afterDeleteRes = await requestJson(`/api/tasks/${created._id}`);
    assert.equal(afterDeleteRes.status, 404);
  });

  it("supports dueDate timer alarms, stopping alarm early, and auto-disarming on Completed", async () => {
    const futureIso = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    const createRes = await requestJson("/api/tasks", {
      method: "POST",
      body: JSON.stringify({
        title: "Timed study alarm task",
        dueDate: futureIso
      })
    });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.alarmEnabled, true);

    const taskId = createRes.body.data._id;

    const stopRes = await requestJson(`/api/tasks/${taskId}`, {
      method: "PUT",
      body: JSON.stringify({
        title: "Timed study alarm task",
        dueDate: futureIso,
        alarmEnabled: false
      })
    });

    assert.equal(stopRes.status, 200);
    assert.equal(stopRes.body.data.alarmEnabled, false);

    const completeRes = await requestJson(`/api/tasks/${taskId}`, {
      method: "PUT",
      body: JSON.stringify({
        title: "Timed study alarm task",
        dueDate: futureIso,
        status: "Completed",
        alarmEnabled: true
      })
    });

    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.body.data.status, "Completed");
    assert.equal(completeRes.body.data.alarmEnabled, false);
  });
});
