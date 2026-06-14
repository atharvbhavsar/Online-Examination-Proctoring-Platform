# ProctorCore - Online Examination & Proctoring Platform

ProctorCore is a next-generation web-based examination platform designed to make remote assessments secure, simple, and transparent. It enables institutions to schedule exams, monitor students dynamically via webcam and tab-switch proctoring, automatically grade assessments, and view comprehensive performance analytics.

---

## 📖 Project Overview (For Clients)

In simple terms, ProctorCore bridges the gap between remote testing and classroom integrity. Here's how the platform handles the examination lifecycle:

1. **Administration**: Teachers/Admins schedule an exam and add multiple-choice questions (MCQs).
2. **Setup**: The student logs in, completes a secure webcam hardware check, and consents to monitoring.
3. **Execution**: The student takes the exam in a locked **Fullscreen Mode**. The platform tracks if the student turns off their camera or switches browser tabs.
4. **Evaluation**: Upon clicking submit (or when the timer runs out), the system instantly evaluates the answers against correct solutions.
5. **Insights**: Results are registered, ranks are calculated, and the class leaderboard and average stats are updated in real-time.

---

## 🛠️ Technology Stack

The platform is built on a modern, decoupled **MERN-like** architecture:

* **Frontend**:
  * **React.js** (Core SPA UI library)
  * **Vite** (Optimized bundling & fast build server)
  * **Chart.js & React-Chartjs-2** (Visual analytics and distribution charts)
  * **Lucide Icons** (Dashboard symbols)
  * **Custom Vanilla CSS** (Custom, pristine Light Theme variables for maximum performance)
* **Backend**:
  * **Node.js & Express.js** (Fast API routing and middleware)
  * **Socket.io** (Real-time websocket streaming of proctor alerts to examiner screens)
* **Database & Auth**:
  * **Dual DB Engine**: Fallback handler that runs on a zero-config **local JSON database** by default, and automatically upgrades to **PostgreSQL** when a database URL string is supplied in `.env`.
  * **JWT (JSON Web Tokens)**: Encrypted stateless sessions.
  * **Bcrypt.js**: High-security password hashing.

---

## 🔄 System Workflow

```
       [ Admin / Examiner ]                   [ Student / Candidate ]
               │                                         │
       Creates Exam & Marks                              │
               │                                    Registers/Logs in
        Adds Questions                                   │
               │                              Selects Exam & Grants Cam
               ▼                                         ▼
         Exams Published                       Enters Secure Fullscreen
               │                                         │
               │   ┌─────────────────────────────────────┤
               │   │ (Continual monitoring)              │
               │   ▼                                     ▼
        Live Alerts & Ticker Stream             Submits / Timer Expires
               │                                         │
               │                                         ▼
               │                                  Instant Grading
               │                                         │
               ▼                                         ▼
      Analytics Updated ◄───────────────────────── Leaderboard Rank
```

---

## ✨ Key Features & Solutions Implemented

### ☀️ Custom Light Theme Design
A visually stunning dashboard styled entirely in a light theme (no dark mode). Implements glassmorphism panels, soft gradient shadows, and crisp color-coded labels (Green for Secure/Pass, Red for Flags/Fail, Purple for primary commands).

### 🛡️ Smart Proctoring Engine
- **Fullscreen Guard**: Prevents students from exiting fullscreen. Any attempt to exit fullscreen displays a blocking warning overlay and logs the incident.
- **Tab-Focus Tracking**: Detects when a student changes browser tabs or opens another window, logging a "Tab Switch" warning.
- **Live WebSocket Ticker**: Admin dashboards listen to real-time socket events and stream alerts as they happen.

### 🗄️ Smart Zero-Configuration DB Client
Allows developers and clients to download, install, and run the project immediately without setting up a PostgreSQL database instance first. It initializes a JSON database in `server/data/database.json` and seeds it on launch.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v18 or higher)
- **npm** (v9 or higher)

### Setup Instructions

1. Clone or download the repository.
2. Open terminal in the project root folder.
3. Install all dependencies for both frontend and backend by running:
   ```bash
   npm run install-all
   ```
4. Start both the client and server concurrently:
   ```bash
   npm run dev
   ```
5. Open your browser to **`http://localhost:3000`** to view the app!

---

## 🔑 Demo Login Accounts

We have pre-seeded the database with two test accounts:

### 1. Admin / Examiner Account
- **Email**: `admin@proctorcore.com`
- **Password**: `admin123`
- **Use Case**: View stats charts, schedule exams, add questions, and watch the live proctor violation stream.

### 2. Student Account
- **Email**: `student@proctorcore.com`
- **Password**: `student123`
- **Use Case**: Start exams, pass webcam permission tests, navigate questions, and view result leaderboards.
