// Server bootstrap configuration
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { initDb } = require('./config/db');

// Controllers
const authCtrl = require('./controllers/authController');
const examCtrl = require('./controllers/examController');
const resultCtrl = require('./controllers/resultController');
const proctorCtrl = require('./controllers/proctorController');

// Middleware
const { verifyToken, authorizeRoles } = require('./middleware/authMiddleware');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Middlewares
app.use(cors());
app.use(express.json());

// Socket.io Real-time Proctoring Log alerts
io.on('connection', (socket) => {
  console.log('New client connected to proctor socket:', socket.id);
  
  socket.on('join_exam', ({ exam_id, user_id }) => {
    socket.join(`exam_${exam_id}`);
    console.log(`User ${user_id} joined room exam_${exam_id}`);
  });

  socket.on('proctor_violation', (data) => {
    // Broadcast violation alert to all in exam room (e.g. examiners listening to details)
    io.to(`exam_${data.exam_id}`).emit('violation_alert', data);
    console.log('Proctor violation broadcasted:', data);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected from proctor socket:', socket.id);
  });
});

// Attach io to request object to allow emitting from controllers if needed
app.use((req, res, next) => {
  req.io = io;
  next();
});

// API Routes

// --- Auth Routes ---
app.post('/api/auth/register', authCtrl.register);
app.post('/api/auth/login', authCtrl.login);
app.get('/api/auth/profile', verifyToken, authCtrl.getProfile);

// --- User Routes ---
app.get('/api/users/students', verifyToken, authorizeRoles('admin', 'examiner'), resultCtrl.getStudentsList);

// --- Exam Routes ---
app.post('/api/exams', verifyToken, authorizeRoles('admin', 'examiner'), examCtrl.createExam);
app.get('/api/exams', verifyToken, examCtrl.getExams);
app.get('/api/exams/:id', verifyToken, examCtrl.getExamById);
app.delete('/api/exams/:id', verifyToken, authorizeRoles('admin', 'examiner'), examCtrl.deleteExam);

// --- Question Routes ---
app.post('/api/questions', verifyToken, authorizeRoles('admin', 'examiner'), examCtrl.addQuestion);
app.get('/api/questions/exam/:examId', verifyToken, examCtrl.getQuestionsByExam);
app.delete('/api/questions/:id', verifyToken, authorizeRoles('admin', 'examiner'), examCtrl.deleteQuestion);

// --- Result Routes ---
app.post('/api/results/submit', verifyToken, resultCtrl.submitExam);
app.get('/api/results/student', verifyToken, resultCtrl.getStudentResults);
app.get('/api/results/exam/:examId', verifyToken, authorizeRoles('admin', 'examiner'), resultCtrl.getExamResults);

// --- Proctoring Routes ---
app.post('/api/proctoring/log', verifyToken, proctorCtrl.logEvent);
app.get('/api/proctoring/exam/:examId', verifyToken, authorizeRoles('admin', 'examiner'), proctorCtrl.getLogsByExam);

// --- Analytics Routes ---
app.get('/api/analytics', verifyToken, authorizeRoles('admin', 'examiner'), resultCtrl.getAnalytics);

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Online Exam server is running' });
});

// Initialize database then start server
const PORT = process.env.PORT || 5000;
initDb().then(() => {
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Database migration failed on startup:', err);
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT} (fallback mode)`);
  });
});
