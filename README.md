# 3W Full Stack Internship Assignment — Mini Social Post Application

A full-stack social post application inspired by the **TaskPlanet Social Page**, built with **React**, **Node.js + Express**, **MongoDB** (strictly 2 collections: `users` and `posts`), and **Basic CSS** (no TailwindCSS).

## Features
- **Authentication:** Signup and Login with username, email, and password (JWT + bcrypt).
- **Create Post:** Post text, image (file upload or URL), or both, plus optional `Promotions` tag and emoji picker.
- **Public Feed:** View all posts from all users with search, sorting (`All Post`, `Most Liked`, `Most Commented`), and pagination (`Load More Posts`).
- **Likes & Comments:** Instant UI updates for likes and comments; stores usernames of everyone who liked or commented inside the `posts` collection.
- **TaskPlanet-Inspired UI:** Dark/light theme toggle, Daily Social Rewards progress tracker, and mobile-first responsive layout.

## Folder Structure
```text
├── backend/          # Node.js + Express + Mongoose API (2 collections: users, posts)
├── frontend/         # React + Vite + Basic CSS UI
├── render.yaml       # Render deployment blueprint for backend
└── .gitignore        # Root gitignore for GitHub
```

---

## Step-by-Step Deployment Guide (Step 5 Deliverables)

### 1. Push to a Public GitHub Repository
1. Create a new **public** repository on [GitHub](https://github.com/new) (e.g., `3w-social-app`).
2. In your project folder (`3w`), run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: 3W Mini Social Post App"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```
   *(If `git` is not installed yet, you can install [Git for Windows](https://git-scm.com/download/win) or use [GitHub Desktop](https://desktop.github.com/).)*

### 2. Set Up MongoDB Atlas (Database)
1. Sign up/log in at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a free **M0** cluster.
3. Under **Database Access**, create a database user with a username and password.
4. Under **Network Access**, add IP address `0.0.0.0/0` so Render can connect.
5. Click **Connect → Drivers** and copy your connection string:
   `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/3w_social?retryWrites=true&w=majority`

### 3. Deploy Backend on Render
1. Go to [Render](https://render.com) → **New +** → **Web Service** and connect your GitHub repo.
2. Configure the service (or use the included `render.yaml` Blueprint):
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Add Environment Variables:
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = any long random secret string
   - `CLIENT_URL` = your Vercel/Netlify URL (you can update this after step 4)
4. Deploy and copy your Render URL (e.g., `https://threew-social-backend.onrender.com`).
   - Test health check: `https://<your-render-url>/api/health`

### 4. Deploy Frontend on Vercel or Netlify
- **Option A — Vercel:**
  1. Go to [Vercel](https://vercel.com) → **Add New Project** → import your GitHub repo.
  2. Set **Root Directory** to `frontend`.
  3. Add Environment Variable:
     - `VITE_API_URL` = `https://<your-render-url>/api`
  4. Click **Deploy**. (`frontend/vercel.json` handles SPA routing automatically.)
- **Option B — Netlify:**
  1. Go to [Netlify](https://app.netlify.com) → **Add new site** → **Import an existing project**.
  2. Set **Base directory** to `frontend`, **Build command** to `npm run build`, and **Publish directory** to `dist`.
  3. Add Environment Variable:
     - `VITE_API_URL` = `https://<your-render-url>/api`
  4. Deploy. (`frontend/netlify.toml` handles SPA routing automatically.)

5. Finally, go back to **Render → Environment** and set `CLIENT_URL` to your live Vercel/Netlify URL (e.g., `https://your-app.vercel.app`).

---

## Local Development
1. Copy `backend/.env.example` to `backend/.env` and fill in `MONGODB_URI` and `JWT_SECRET`.
2. Run backend: `cd backend && npm run dev`
3. Run frontend: `cd frontend && npm run dev`
4. Open `http://localhost:5173`.
