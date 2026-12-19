require("dotenv").config();
const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

// Connect to MongoDB first, then start listening for requests
async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`TaskTrack server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start TaskTrack server:", error.message);
    process.exit(1);
  }
}

startServer();