require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { Task } = require("./models/Task");

const today = new Date();

function daysFromToday(days) {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  return date;
}

const sampleTasks = [
  {
    title: "Review React useState and useEffect hooks",
    description: "Practice managing component state and fetching backend data cleanly on mount.",
    category: "Study",
    priority: "High",
    status: "Completed",
    dueDate: daysFromToday(-1)
  },
  {
    title: "Design MongoDB Task schema with Mongoose",
    description: "Add title, description, category, priority, status, and dueDate validations.",
    category: "Project",
    priority: "High",
    status: "In Progress",
    dueDate: daysFromToday(1)
  },
  {
    title: "Test all REST API CRUD endpoints",
    description: "Verify GET, POST, PUT, DELETE, and /api/tasks/stats return proper HTTP status codes.",
    category: "Work",
    priority: "Medium",
    status: "Pending",
    dueDate: daysFromToday(2)
  },
  {
    title: "Write project README and Code0 usage notes",
    description: "Document architecture, setup steps, screenshots, and 3-5 Code0 development activities.",
    category: "Project",
    priority: "Medium",
    status: "Pending",
    dueDate: daysFromToday(3)
  },
  {
    title: "Practice JavaScript async/await and try/catch",
    description: "Review how asynchronous errors propagate to Express error-handling middleware.",
    category: "Personal",
    priority: "Low",
    status: "Pending",
    dueDate: daysFromToday(5)
  }
];

async function seedDatabase() {
  try {
    await connectDB();
    const shouldReset = process.argv.includes("--reset");

    if (shouldReset) {
      await Task.deleteMany({});
      console.log("Cleared existing tasks (--reset flag used).");
    }

    const existingCount = await Task.countDocuments();

    if (existingCount > 0 && !shouldReset) {
      console.log(`Database already has ${existingCount} task(s). Run "node seed.js --reset" to replace them.`);
      return;
    }

    const inserted = await Task.insertMany(sampleTasks);
    console.log(`Inserted ${inserted.length} sample tasks into TaskTrack.`);
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();