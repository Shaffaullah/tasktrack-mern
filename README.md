# TaskTrack - Personal Task and Study Planner

TaskTrack is a simple full-stack MERN app (MongoDB, Express.js, React.js, Node.js) that I built for the Frigga Cloud Software Developer Intern assignment.

## Why I Built This
As a college student, I usually end up writing assignments, project work, and study topics in random notes or sticky notes, and then forget which tasks are urgent or already done. I made TaskTrack to keep everything in one place where I can add, edit, search, filter, see my progress, and set a due date and time alarm that rings in the browser.

## Features
- Add, view, edit, and delete tasks saved in MongoDB
- Choose category (`Study`, `Work`, `Project`, `Personal`), priority (`Low`, `Medium`, `High`), and status (`Pending`, `In Progress`, `Completed`)
- Quick buttons on each card to move a task forward (`Start Task`, `Mark Completed`, `Reopen`)
- Date and time picker (`datetime-local`) with a live countdown on each card
- Browser alarm sound using the Web Audio API when a task reaches its due time, with a Stop Alarm button to silence it or stop it early before it rings (marking a task Completed also turns off the alarm automatically)
- Red highlight for overdue tasks
- Search by title or description, plus dropdown filters for status, priority, and category
- Top summary cards for Total, Pending, In Progress, and Completed counts with a progress bar
- Input validation on both the React form and the Express backend, a live character counter under the Description box (`0 / 500 characters`), and a badge in the navbar showing whether the backend and MongoDB are connected

## Tech Stack
- MongoDB and Mongoose for storing tasks and validating fields (`server/models/Task.js`)
- Express.js for REST API routes, validation middleware, and error handling
- React.js with Vite for the frontend UI (`useState` and `useEffect` hooks)
- Node.js for the backend server and built-in `node:test` API tests
- CSS and the browser Web Audio API for layout and alarm sound (no extra audio files needed)

## Project Structure

```text
tasktrack-mern/
├── client/                     # React frontend (Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── FilterBar.jsx   # search bar and dropdown filters
│   │   │   ├── Navbar.jsx      # top header and API/DB connection badge
│   │   │   ├── StatsBar.jsx    # count cards and progress bar
│   │   │   ├── TaskCard.jsx    # single task card, countdown, Stop Alarm & buttons
│   │   │   ├── TaskForm.jsx    # form to add or edit a task + alarm time picker
│   │   │   └── TaskList.jsx    # shows loading state, empty state, or task cards
│   │   ├── services/
│   │   │   └── taskApi.js      # fetch() helpers for calling Express APIs
│   │   ├── utils/
│   │   │   └── alarmSound.js   # Web Audio API chime for task alarms
│   │   ├── App.jsx             # main component holding state, API calls, and 1-sec timer
│   │   ├── index.css           # styling and mobile responsive rules
│   │   └── main.jsx            # mounts React app to index.html
│   ├── index.html
│   ├── package.json
│   └── vite.config.js          # runs React on port 5173 and proxies /api to port 5000
├── server/                     # Node.js + Express backend
│   ├── config/
│   │   └── db.js               # connects Mongoose to MongoDB
│   ├── controllers/
│   │   └── taskController.js   # logic for CRUD, search/filter, stats, and alarm toggle
│   ├── middleware/
│   │   ├── errorHandler.js     # handles 404 routes and returns clean JSON errors
│   │   └── validateTask.js     # validates MongoDB ObjectId and request body fields
│   ├── models/
│   │   └── Task.js             # Mongoose Task schema
│   ├── routes/
│   │   └── taskRoutes.js       # Express routes for /api/tasks
│   ├── tests/
│   │   └── taskApi.test.js     # automated API integration tests
│   ├── .env.example
│   ├── app.js                  # Express app setup (CORS, JSON parser, routes, errors)
│   ├── package.json
│   ├── seed.js                 # inserts 5 sample tasks for quick testing
│   └── server.js               # loads .env, connects DB, starts port 5000
├── docs/screenshots/           # app screenshots
├── .gitignore
├── package.json
└── README.md
```

### API Endpoints

| Method | Endpoint | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | Checks if the API is up and MongoDB is connected |
| `GET` | `/api/tasks` | Gets all tasks (supports `?status=`, `?priority=`, `?category=`, `?search=`) |
| `GET` | `/api/tasks/stats` | Returns total, pending, inProgress, completed counts and completionRate |
| `GET` | `/api/tasks/:id` | Gets a single task by ID |
| `POST` | `/api/tasks` | Validates and creates a new task |
| `PUT` | `/api/tasks/:id` | Updates a task (also turns off the alarm if status is set to Completed) |
| `DELETE` | `/api/tasks/:id` | Deletes a task by ID |

## Setup and Installation

### Requirements
- Node.js (LTS) and npm
- MongoDB Community Server running locally on `127.0.0.1:27017` (or a MongoDB Atlas URI)
- Git

### 1. Clone the repository
```bash
git clone https://github.com/Shaffaullah/tasktrack-mern.git
cd tasktrack-mern
```

### 2. Create `server/.env`
Copy `server/.env.example` into `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/tasktrack
CLIENT_URL=http://localhost:5173
```
If you use MongoDB Atlas instead of local MongoDB, replace `MONGODB_URI` with your Atlas connection string.

### 3. Install dependencies
```bash
cd server
npm install

cd ../client
npm install
```
*(If PowerShell blocks `npm.ps1` on Windows, run `npm.cmd install` and `npm.cmd run dev` instead.)*

### 4. Add sample data (optional)
```bash
cd server
npm run seed
```

## How to Run

Open two terminals:

**Terminal 1 (Backend on port 5000):**
```bash
cd server
npm run dev
```

**Terminal 2 (Frontend on port 5173):**
```bash
cd client
npm run dev
```

Then open `http://localhost:5173` in your browser.

### Running the Backend Tests
Make sure MongoDB is running, then run:
```bash
cd server
npm test
```
The tests in `server/tests/taskApi.test.js` use a separate `tasktrack_test` database and a random free port so real tasks are not affected.

## Screenshots

### Main Dashboard
![TaskTrack Dashboard](docs/screenshots/dashboard.png)

### Filtering and Task Workflow
![TaskTrack Filtered View](docs/screenshots/workflow.png)

## Testing and Known Limitations

### What I Tested
- Ran the backend API test suite (`npm test` inside `server/`): 10 out of 10 tests passed against local MongoDB (`tasktrack_test`). Tests check `/api/health`, creating a task, rejecting invalid title/priority with 400, search and filter queries, regex escaping in `?search=C++`, rejecting non-boolean `alarmEnabled` with 400, `/api/tasks/stats`, invalid and missing IDs, updating, deleting, and stopping/auto-disarming task alarms.
- Built the React frontend with `npm run build` inside `client/` and confirmed there were no JSX or Vite errors.
- Checked the main workflows manually in the browser on `http://localhost:5173`: short-title validation error, adding a task, changing status, filtering by priority, deleting a task, and trying the timer countdown and Stop Alarm button.

### Known Limitations
- No login or authentication yet, so it works as a single personal task board.
- The browser alarm only rings while the TaskTrack tab stays open (no phone or email notifications when closed).
- Tasks are always sorted newest-first; there is no drag-and-drop sorting yet.
- Automated tests only cover the backend API for now; frontend checks were done manually in the browser.

## AI Development Experience (Code0 VS Code Extension)

I installed and used the [Code0 (CodeZero) VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) inside VS Code while working on this project.

### Activity 1: Checking Project Structure and Catching Staged `node_modules` in Git
- **What I used Code0 for:** After moving `client/` and `server/` into `Project-software`, I asked Code0 to check whether the folder layout, Vite proxy, Express routes, and `.gitignore` were configured properly before making my commit.
- **How Code0 helped:** Code0 checked that `client/vite.config.js` forwarded `/api` to port `5000`, `server/app.js` mounted `/api/tasks`, and `server/.env.example` was present. It also caught an important Git mistake: `client/node_modules` (2,293 files) and `client/dist` (3 files) were already staged in Git's index, so `.gitignore` would not have stopped them from getting committed.
- **What I independently verified:** I ran `git reset` and `git status --short` in the terminal and checked the Source Control panel in VS Code. The count dropped from `2K+` files to 34 clean files, with `node_modules/`, `client/dist/`, and `server/.env` left out.
- **Outcome:** Kept the repository clean and avoided uploading dependency files to GitHub.

### Activity 2: Understanding Express Route Order and Validation Flow
- **What I used Code0 for:** I asked Code0 to explain how `server/routes/taskRoutes.js`, `server/middleware/validateTask.js`, and `server/controllers/taskController.js` work together, and why `/stats` has to be placed before `/:id`.
- **How Code0 helped:** It walked me through the request flow (route -> validation middleware -> controller -> MongoDB) and pointed out that Express matches routes from top to bottom, so putting `/stats` below `/:id` would make Express treat `"stats"` as a task ID and return a 400 error.
- **What I independently verified:** I checked line 18 in `server/routes/taskRoutes.js` to confirm `router.get("/stats", getTaskStats)` is above `router.get("/:id", ...)`, and checked that the `GET /api/tasks/stats` test passes when running `npm test`.
- **Outcome:** Helped me clearly understand Express routing order and middleware chaining so I can explain it myself.

### Activity 3: Adding a 10th API Test for Search Escaping and Alarm Validation
- **What I used Code0 for:** I asked Code0 to add a 10th integration test in `server/tests/taskApi.test.js` checking that searching for `C++` does not break regex and that sending `alarmEnabled` as a string (`"true"`) instead of a boolean returns HTTP 400.
- **How Code0 helped:** Code0 added a new test case (`"escapes regex characters in search and rejects non-boolean alarmEnabled"`) that inserts `"Practice C++"`, calls `/api/tasks?search=` with `encodeURIComponent("C++")`, and posts `{ alarmEnabled: "true" }` to confirm the exact validation error message (`"Alarm enabled must be true or false."`).
- **What I independently verified:** I ran `npm.cmd test` inside `server/` and confirmed all 10 out of 10 tests passed against `tasktrack_test`. Also checked `npm.cmd run build` inside `client/` passed cleanly.
- **Outcome:** Better backend test coverage for regex search safety and boolean input validation.

### Activity 4: Adding a Live Description Character Counter (`client/src/components/TaskForm.jsx`)
- **What I used Code0 for:** I asked Code0 to add a live character counter (`0 / 500 characters`) directly under the Description textarea in `client/src/components/TaskForm.jsx` using the existing `muted-text` style.
- **How Code0 helped:** Code0 inserted `<p className="muted-text" aria-live="polite">{formData.description.length} / 500 characters</p>` right under the textarea (lines 145 to 147), so the count updates while typing and when editing an existing task. When Code0 tried to run `vite build` inside its own runner, it hit an `Access is denied` error reading `../../../`.
- **What I independently verified:** I checked lines 145 to 147 in `TaskForm.jsx` and ran `npm.cmd run build` myself in PowerShell inside `client/`, which built cleanly in `364ms` with zero errors (and `npm.cmd test` in `server/` still passed `10 / 10`).
- **Outcome:** Small accessibility-friendly UI improvement added without changing form validation or layout.
