# TaskFlow — Team Task Management SaaS

TaskFlow is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) team task management SaaS application featuring JWT authentication, server-enforced role-based access control (`admin` and `user`), interactive Kanban drag-and-drop (`@dnd-kit`), live productivity analytics (`Recharts`), deadline scheduling, and team management.

---

## Project Structure

```text
taskflow/
  frontend/
    src/
      assets/          # SVG brand assets
      components/      # Reusable UI components, modals, badges, protected routes
      context/         # AuthContext & ToastContext
      hooks/           # useAuth & useToast hooks
      layouts/         # Responsive DashboardLayout with sidebar navigation
      pages/           # Landing, Signup, Login, Dashboard, Tasks, Kanban, Team, Deadlines, Settings
      services/        # Axios API client & endpoint service modules
      App.jsx
      main.jsx
    .env.example
    vercel.json
  backend/
    config/            # MongoDB connection setup
    controllers/       # Auth, Task, User, Dashboard business logic
    middleware/        # JWT protect, RBAC authorize, global error handler
    models/            # Mongoose schemas (User, Task, Activity)
    routes/            # Express REST API routes
    tests/             # Automated REST API integration tests
    utils/             # JWT generator, activity logger, database seed script
    app.js
    server.js
    .env.example
  render.yaml
  README.md
  .gitignore
```

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, `@dnd-kit`, Recharts
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `dotenv`, `cors`
- **Database:** MongoDB / MongoDB Atlas

---

## Local Setup & Installation

### 1. Prerequisites
- Node.js v18+ and npm
- A MongoDB connection string (either [MongoDB Atlas](https://www.mongodb.com/atlas) or local MongoDB Community Server)

### 2. Configure Backend
```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_random_string_here
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
```
> Mongoose connects explicitly to the **`TaskFlowDB`** database (`dbName: 'TaskFlowDB'`) with `users`, `tasks`, and `activities` collections.

Optional — seed sample Admin, Team Members, Tasks, and Activities:
```bash
npm run seed
```
Seeded demo credentials (only after running `npm run seed`):
- **Admin:** `admin@taskflow.io` / `Password123!`
- **Member:** `maya@taskflow.io` / `Password123!`
- **Member:** `liam@taskflow.io` / `Password123!`

Start the backend server:
```bash
npm run dev
```

### 3. Configure Frontend
```bash
cd frontend
npm install
```

Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend dev server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

> **Workspace Onboarding Note:** When starting with an empty database, the **first** user who signs up is automatically assigned the `admin` role. Subsequent signups default to `user` (Team Member), and an Admin can manage roles or add members from the **Team Members** page.

---

## MongoDB Atlas Configuration

1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with **Read and write to any database** permissions.
3. Under **Network Access**, add your current IP (or `0.0.0.0/0` for Render/cloud deployments).
4. Click **Connect -> Drivers**, copy the SRV connection string, replace `<password>`, and set `MONGODB_URI` in `backend/.env`.
5. Run the live database verification script to test connection, registration, JWT login, task CRUD, and cleanup against `TaskFlowDB`:
   ```bash
   cd backend
   npm run verify:db
   ```

---

## Running Tests

The backend includes an automated integration test suite covering registration, login, invalid credentials, RBAC permissions, task CRUD, Kanban status persistence, search/filtering, dashboard analytics, team management, and password reset:

```bash
cd backend
npm test
```

Build the frontend for production verification:
```bash
cd frontend
npm run build
```

---

## REST API Reference

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user
- `POST /api/auth/forgot-password` — Generate password reset token
- `POST /api/auth/reset-password` — Complete password reset

### Tasks (`/api/tasks`)
- `POST /api/tasks` — Create task (Admin assigns any user; User creates self-assigned tasks)
- `GET /api/tasks` — List tasks with `search`, `status`, `priority`, `assignedTo`, `deadline`, and `sort`
- `GET /api/tasks/:id` — Get task details
- `PUT /api/tasks/:id` — Update task (Admin only for reassigning)
- `PATCH /api/tasks/:id/status` — Update task status (`To Do`, `In Progress`, `Completed`)
- `DELETE /api/tasks/:id` — Delete task (Admin only)

### Users (`/api/users`)
- `GET /api/users` — List team members with assigned & completed task counts
- `POST /api/users` — Add a new team member (Admin only)
- `GET /api/users/:id` — Get member profile (Admin or Self)
- `PUT /api/users/:id` — Update profile/password (Self/Admin) or role (Admin only)
- `DELETE /api/users/:id` — Remove member (Admin only)

### Dashboard (`/api/dashboard`)
- `GET /api/dashboard/stats` — Dynamic KPIs, priority distribution, weekly productivity, and upcoming deadlines
- `GET /api/dashboard/activities` — Recent workspace activity log

---

## Deployment Guide

### Backend on Render
1. Push your repository to GitHub (`.env` files are excluded via `.gitignore`).
2. In [Render](https://render.com), create a **New Web Service** (or use the included `render.yaml` Blueprint).
3. Set Root Directory to `backend`, Build Command to `npm install`, and Start Command to `npm start`.
4. Add Environment Variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random secret>`
   - `JWT_EXPIRE=7d`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app` (comma-separate multiple URLs if needed; trailing slashes are ignored)
5. In **MongoDB Atlas -> Network Access**, allow `0.0.0.0/0` so Render's dynamic outbound IPs can connect to `TaskFlowDB`.

### Frontend on Vercel
1. In [Vercel](https://vercel.com), import the GitHub repository and set the **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. Add Environment Variable (required before building so API calls do not hit Vercel and return HTTP 405):
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
4. Deploy (or **Redeploy** if you added `VITE_API_URL` after an earlier build). `frontend/vercel.json` handles React Router page refreshes automatically.
