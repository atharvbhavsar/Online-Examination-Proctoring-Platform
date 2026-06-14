# Online Examination & Proctoring Platform - Technical Requirements Document

## Technology Stack

### Frontend

* React.js
* React Router
* Axios
* Tailwind CSS

### Backend

* Node.js
* Express.js

### Database

* PostgreSQL

### Authentication

* JWT
* bcrypt

### Proctoring

* WebRTC
* MediaDevices API

### Charts

* Chart.js

### Deployment

* Vercel (Frontend)
* Render (Backend)
* Neon/Supabase PostgreSQL

---

## Database Tables

### Users

* id
* name
* email
* password
* role

### Exams

* id
* title
* duration
* total_marks
* start_time
* end_time

### Questions

* id
* exam_id
* question
* option_a
* option_b
* option_c
* option_d
* correct_answer
* marks

### Student_Exams

* id
* student_id
* exam_id
* score
* status

### Proctoring_Logs

* id
* student_id
* exam_id
* event_type
* timestamp

### Results

* id
* student_id
* exam_id
* score
* percentage
* rank

---

## API Modules

/auth
/users
/exams
/questions
/results
/proctoring
/analytics

---

## Security Requirements

* JWT Authentication
* Password Hashing
* Exam Session Validation
* Anti-Cheating Checks
* Role-Based Authorization

---

## Frontend Pages

* Login
* Dashboard
* Exams
* Question Bank
* Exam Interface
* Results
* Analytics
* User Management

---

## Third Party Packages

Frontend

npm install axios react-router-dom chart.js react-chartjs-2

Backend

npm install express pg bcryptjs jsonwebtoken cors dotenv multer

Proctoring

npm install socket.io
