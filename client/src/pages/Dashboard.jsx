import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import Navbar from '../components/Navbar';
import api from '../utils/api';
import { useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import { 
  FileText, Users, Award, Percent, BookOpen, 
  Plus, Trash2, ShieldAlert, CheckCircle, Video, Play, Info 
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  // States
  const [exams, setExams] = useState([]);
  const [studentResults, setStudentResults] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [students, setStudents] = useState([]);
  const [socketLogs, setSocketLogs] = useState([]);
  
  // Selected exam for adding questions / viewing details
  const [selectedExamId, setSelectedExamId] = useState('');
  const [questions, setQuestions] = useState([]);
  
  // Forms states
  const [newExam, setNewExam] = useState({ title: '', duration: 15, total_marks: 30 });
  const [newQuestion, setNewQuestion] = useState({ question: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_answer: 'A', marks: 10 });
  
  // Student camera/proctor verification state before starting exam
  const [verifyingExam, setVerifyingExam] = useState(null);
  const [cameraPermissionGranted, setCameraPermissionGranted] = useState(false);
  const [requestingCamera, setRequestingCamera] = useState(false);

  // Fetch initial data based on role
  useEffect(() => {
    fetchExams();
    if (user.role === 'student') {
      fetchStudentResults();
    } else {
      fetchAnalytics();
      fetchStudents();
    }
  }, [user]);

  // Connect socket for Admin to listen to live proctor alerts
  useEffect(() => {
    if (user.role !== 'student') {
      const backendUrl = import.meta.env.DEV ? 'http://localhost:5000' : window.location.origin;
      const socket = io(backendUrl);

      // Join rooms for all exams to listen to alerts
      exams.forEach(ex => {
        socket.emit('join_exam', { exam_id: ex.id, user_id: user.id });
      });

      socket.on('violation_alert', (data) => {
        setSocketLogs(prev => [data, ...prev].slice(0, 50)); // Limit to last 50
      });

      return () => socket.disconnect();
    }
  }, [exams, user]);

  const fetchExams = async () => {
    try {
      const res = await api.get('/exams');
      setExams(res.data);
    } catch (err) {
      console.error('Error fetching exams:', err);
    }
  };

  const fetchStudentResults = async () => {
    try {
      const res = await api.get('/results/student');
      setStudentResults(res.data);
    } catch (err) {
      console.error('Error fetching results:', err);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await api.get('/analytics');
      setAnalytics(res.data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await api.get('/users/students');
      setStudents(res.data);
    } catch (err) {
      console.error('Error fetching students:', err);
    }
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      await api.post('/exams', newExam);
      setNewExam({ title: '', duration: 15, total_marks: 30 });
      fetchExams();
      fetchAnalytics();
    } catch (err) {
      console.error('Error creating exam:', err);
    }
  };

  const handleDeleteExam = async (id) => {
    if (!window.confirm('Are you sure you want to delete this exam? All questions and results will be lost.')) return;
    try {
      await api.delete(`/exams/${id}`);
      if (selectedExamId === id) {
        setSelectedExamId('');
        setQuestions([]);
      }
      fetchExams();
      fetchAnalytics();
    } catch (err) {
      console.error('Error deleting exam:', err);
    }
  };

  const fetchQuestions = async (examId) => {
    try {
      const res = await api.get(`/questions/exam/${examId}`);
      setQuestions(res.data);
    } catch (err) {
      console.error('Error fetching questions:', err);
    }
  };

  const handleSelectExam = (examId) => {
    setSelectedExamId(examId);
    if (examId) {
      fetchQuestions(examId);
    } else {
      setQuestions([]);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!selectedExamId) return;
    try {
      await api.post('/questions', { ...newQuestion, exam_id: selectedExamId });
      setNewQuestion({ question: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_answer: 'A', marks: 10 });
      fetchQuestions(selectedExamId);
    } catch (err) {
      console.error('Error adding question:', err);
    }
  };

  const handleDeleteQuestion = async (id) => {
    try {
      await api.delete(`/questions/${id}`);
      fetchQuestions(selectedExamId);
    } catch (err) {
      console.error('Error deleting question:', err);
    }
  };

  // Student Proctor Setup Flow
  const startExamVerification = (exam) => {
    setVerifyingExam(exam);
    setCameraPermissionGranted(false);
  };

  const requestCameraAccess = async () => {
    setRequestingCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      // Stop the stream immediately, just checking permissions
      stream.getTracks().forEach(track => track.stop());
      setCameraPermissionGranted(true);
    } catch (err) {
      alert('Camera access is required to take this exam. Please enable permissions in your browser.');
    } finally {
      setRequestingCamera(false);
    }
  };

  const enterExam = (examId) => {
    // Navigate and enter full-screen
    navigate(`/exam/${examId}`);
  };

  // Charts Configs
  const pieData = analytics ? {
    labels: ['Pass (>=40%)', 'Fail (<40%)'],
    datasets: [{
      data: [analytics.passCount, analytics.failCount],
      backgroundColor: ['#10b981', '#ef4444'],
      borderColor: ['#ffffff', '#ffffff'],
      borderWidth: 2
    }]
  } : null;

  const barData = analytics && analytics.examPerformance ? {
    labels: analytics.examPerformance.map(item => item.title),
    datasets: [
      {
        label: 'Average Score (%)',
        data: analytics.examPerformance.map(item => parseFloat(item.avg_percentage || 0)),
        backgroundColor: '#6366f1',
        borderRadius: 6
      }
    ]
  } : null;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
      <Navbar />
      
      <main className="container animate-fade-in" style={{ padding: '32px 24px' }}>
        
        {/* --- STUDENT VIEW --- */}
        {user.role === 'student' && (
          <div>
            {!verifyingExam ? (
              <>
                <div className="glass-card" style={{ marginBottom: '32px', background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.03) 0%, rgba(139, 92, 246, 0.03) 100%)' }}>
                  <h1 style={{ fontSize: '28px', fontWeight: 800 }}>Welcome Back, <span className="text-gradient">{user.name}</span>!</h1>
                  <p style={{ color: 'var(--text-secondary)', marginTop: '6px' }}>Ready to take your scheduled exam? Please review active assessments below.</p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
                  {/* Exams List */}
                  <div>
                    <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <BookOpen className="text-gradient" /> Available Exams
                    </h2>
                    
                    {exams.length === 0 ? (
                      <div className="glass-card flex-center" style={{ padding: '48px', color: 'var(--text-secondary)', flexDirection: 'column', gap: '12px' }}>
                        <Info size={32} style={{ color: 'var(--text-muted)' }} />
                        <span>No exams have been scheduled yet. Check back later!</span>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {exams.map(exam => {
                          const alreadyTaken = studentResults.some(r => r.exam_id === exam.id);
                          return (
                            <div key={exam.id} className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>{exam.title}</h3>
                                <div style={{ display: 'flex', gap: '16px', marginTop: '8px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                                  <span><strong>Duration:</strong> {exam.duration} mins</span>
                                  <span><strong>Total Marks:</strong> {exam.total_marks}</span>
                                </div>
                              </div>
                              
                              {alreadyTaken ? (
                                <button className="btn btn-secondary" style={{ cursor: 'not-allowed' }} disabled>
                                  <CheckCircle size={16} className="text-success" />
                                  Attempted
                                </button>
                              ) : (
                                <button 
                                  onClick={() => startExamVerification(exam)} 
                                  className="btn btn-primary"
                                >
                                  <Play size={16} />
                                  Start Exam
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Results History */}
                  <div>
                    <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Award className="text-gradient" /> Exam History
                    </h2>
                    
                    {studentResults.length === 0 ? (
                      <div className="glass-card flex-center" style={{ padding: '32px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                        No exam submissions found.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {studentResults.map(res => (
                          <div 
                            key={res.id} 
                            className="glass-card" 
                            style={{ padding: '16px', cursor: 'pointer' }}
                            onClick={() => navigate(`/results/${res.exam_id}`)}
                          >
                            <h4 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px' }}>{res.exam_title}</h4>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Score: {res.score}/{res.total_marks} ({res.percentage}%)</span>
                              <span className={`badge ${res.percentage >= 40 ? 'badge-success' : 'badge-danger'}`}>
                                {res.percentage >= 40 ? 'Pass' : 'Fail'}
                              </span>
                            </div>
                            <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                              <span>Rank: #{res.rank}</span>
                              <span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>View Details →</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              /* Verification Screen */
              <div className="glass-card animate-fade-in" style={{ maxWidth: '640px', margin: '0 auto', padding: '36px' }}>
                <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '12px' }}>Exam Safety & Proctor Setup</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
                  You are about to start <strong>{verifyingExam.title}</strong>. Please complete the security checklist to proceed.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
                  {/* Step 1: Camera */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-tertiary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <Video className={cameraPermissionGranted ? 'text-success' : 'text-secondary'} />
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 700, fontSize: '14px' }}>Webcam Device Permission</span>
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Used for continuous live proctor monitoring</span>
                      </div>
                    </div>
                    {cameraPermissionGranted ? (
                      <span className="badge badge-success">Enabled</span>
                    ) : (
                      <button 
                        onClick={requestCameraAccess} 
                        className="btn btn-primary" 
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                        disabled={requestingCamera}
                      >
                        {requestingCamera ? 'Requesting...' : 'Grant Access'}
                      </button>
                    )}
                  </div>

                  {/* Step 2: Policy */}
                  <div style={{ padding: '16px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-tertiary)', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <p style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>Rules Agreement:</p>
                    <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <li>Do not switch browser tabs or exit fullscreen mode. Doing so is flagged immediately.</li>
                      <li>Ensure your face is clearly visible in the camera frame at all times.</li>
                      <li>The examination timer will start immediately and automatically submit at expiration.</li>
                    </ul>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                  <button onClick={() => setVerifyingExam(null)} className="btn btn-secondary">Cancel</button>
                  <button 
                    onClick={() => enterExam(verifyingExam.id)} 
                    className="btn btn-primary"
                    disabled={!cameraPermissionGranted}
                  >
                    Start Assessment
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- ADMIN / EXAMINER VIEW --- */}
        {user.role !== 'student' && (
          <div>
            {/* Header statistics */}
            {analytics && (
              <div className="grid-cols-dashboard" style={{ marginBottom: '32px' }}>
                <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary-color)' }}>
                    <BookOpen size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Exams</span>
                    <h3 style={{ fontSize: '24px', fontWeight: 800 }}>{analytics.examsCount}</h3>
                  </div>
                </div>

                <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'rgba(139, 92, 246, 0.1)', color: 'var(--accent-color)' }}>
                    <Users size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>Students Registered</span>
                    <h3 style={{ fontSize: '24px', fontWeight: 800 }}>{analytics.studentsCount}</h3>
                  </div>
                </div>

                <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>
                    <CheckCircle size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>Submissions Evaluated</span>
                    <h3 style={{ fontSize: '24px', fontWeight: 800 }}>{analytics.totalSubmissions}</h3>
                  </div>
                </div>

                <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)' }}>
                    <Percent size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>Average Score</span>
                    <h3 style={{ fontSize: '24px', fontWeight: 800 }}>{analytics.avgPercentage}%</h3>
                  </div>
                </div>
              </div>
            )}

            {/* Live Proctor alerts & Visual Analytics */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '32px', marginBottom: '32px' }}>
              {/* Live proctor feed */}
              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--danger)' }}>
                  <ShieldAlert /> Live Proctor Security alerts
                </h3>
                
                <div style={{ flexGrow: 1, maxHeight: '310px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '12px', background: 'var(--bg-tertiary)' }}>
                  {socketLogs.length === 0 ? (
                    <div className="flex-center" style={{ height: '100%', color: 'var(--text-secondary)', fontSize: '13px', textAlign: 'center', padding: '24px 0' }}>
                      Monitoring channels... Real-time incident logs from students taking exams will stream here.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {socketLogs.map((log, idx) => (
                        <div key={idx} className="proctor-alert-item new-alert" style={{ background: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid rgba(239, 68, 68, 0.2)', fontSize: '12px' }}>
                          <div>
                            <span style={{ fontWeight: 700 }}>{log.student_name}</span> switched/triggered:
                            <div style={{ color: 'var(--danger)', fontWeight: 800, marginTop: '2px' }}>{log.event_type}</div>
                          </div>
                          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{new Date(log.timestamp).toLocaleTimeString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Graphic charts */}
              <div className="glass-card">
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Award className="text-gradient" /> Class Statistics & Performance
                </h3>
                
                {analytics && analytics.totalSubmissions > 0 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '16px', alignItems: 'center', height: '270px' }}>
                    <div style={{ height: '180px' }}>
                      <Pie 
                        data={pieData} 
                        options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { family: 'Plus Jakarta Sans', size: 10 } } } } }} 
                      />
                    </div>
                    <div style={{ height: '230px' }}>
                      <Bar 
                        data={barData} 
                        options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, max: 100 } } }} 
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex-center" style={{ height: '230px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    No performance metrics available yet. Standard metrics load after exams are completed.
                  </div>
                )}
              </div>
            </div>

            {/* Exam Builder */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '32px' }}>
              {/* Create Exam Panel & List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                <div className="glass-card">
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>Schedule New Exam</h3>
                  <form onSubmit={handleCreateExam}>
                    <div className="form-group">
                      <label className="form-label">Exam Title</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="e.g. Python Programming" 
                        value={newExam.title}
                        onChange={(e) => setNewExam({ ...newExam, title: e.target.value })}
                        required
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                      <div className="form-group">
                        <label className="form-label">Duration (Mins)</label>
                        <input 
                          type="number" 
                          className="form-input" 
                          value={newExam.duration}
                          onChange={(e) => setNewExam({ ...newExam, duration: parseInt(e.target.value) })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Total Marks</label>
                        <input 
                          type="number" 
                          className="form-input" 
                          value={newExam.total_marks}
                          onChange={(e) => setNewExam({ ...newExam, total_marks: parseInt(e.target.value) })}
                          required
                        />
                      </div>
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }}>
                      <Plus size={16} /> Create Exam
                    </button>
                  </form>
                </div>

                <div className="glass-card">
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>Scheduled Exams</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {exams.map(exam => (
                      <div 
                        key={exam.id} 
                        style={{ 
                          padding: '12px 16px', 
                          borderRadius: '8px', 
                          border: `1px solid ${selectedExamId === exam.id ? 'var(--primary-color)' : 'var(--border-color)'}`,
                          background: selectedExamId === exam.id ? 'rgba(99, 102, 241, 0.03)' : '#fff',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          cursor: 'pointer'
                        }}
                        onClick={() => handleSelectExam(exam.id)}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px' }}>{exam.title}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            {exam.duration} mins | Marks: {exam.total_marks}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px' }} onClick={e => e.stopPropagation()}>
                          <button 
                            onClick={() => handleDeleteExam(exam.id)} 
                            className="btn-icon" 
                            style={{ padding: '6px', color: 'var(--danger)' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Question Bank Manager */}
              <div className="glass-card">
                {selectedExamId ? (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                      <h3 style={{ fontSize: '18px', fontWeight: 700 }}>
                        Manage Questions: <span className="text-gradient">{exams.find(e => e.id === selectedExamId)?.title}</span>
                      </h3>
                      <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => handleSelectExam('')}>Close</button>
                    </div>

                    <form onSubmit={handleAddQuestion} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '24px', marginBottom: '24px' }}>
                      <div className="form-group">
                        <label className="form-label">Question Text</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="Type question query here..." 
                          value={newQuestion.question}
                          onChange={(e) => setNewQuestion({ ...newQuestion, question: e.target.value })}
                          required
                        />
                      </div>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                        <div>
                          <label className="form-label">Option A</label>
                          <input type="text" className="form-input" placeholder="Option A" value={newQuestion.option_a} onChange={(e) => setNewQuestion({ ...newQuestion, option_a: e.target.value })} required />
                        </div>
                        <div>
                          <label className="form-label">Option B</label>
                          <input type="text" className="form-input" placeholder="Option B" value={newQuestion.option_b} onChange={(e) => setNewQuestion({ ...newQuestion, option_b: e.target.value })} required />
                        </div>
                        <div>
                          <label className="form-label">Option C</label>
                          <input type="text" className="form-input" placeholder="Option C" value={newQuestion.option_c} onChange={(e) => setNewQuestion({ ...newQuestion, option_c: e.target.value })} required />
                        </div>
                        <div>
                          <label className="form-label">Option D</label>
                          <input type="text" className="form-input" placeholder="Option D" value={newQuestion.option_d} onChange={(e) => setNewQuestion({ ...newQuestion, option_d: e.target.value })} required />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div className="form-group">
                          <label className="form-label">Correct Option</label>
                          <select 
                            className="form-input" 
                            value={newQuestion.correct_answer}
                            onChange={(e) => setNewQuestion({ ...newQuestion, correct_answer: e.target.value })}
                          >
                            <option value="A">Option A</option>
                            <option value="B">Option B</option>
                            <option value="C">Option C</option>
                            <option value="D">Option D</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Marks Alloc</label>
                          <input 
                            type="number" 
                            className="form-input" 
                            value={newQuestion.marks}
                            onChange={(e) => setNewQuestion({ ...newQuestion, marks: parseInt(e.target.value) })}
                            required
                          />
                        </div>
                      </div>
                      
                      <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                        <Plus size={16} /> Add to Question Bank
                      </button>
                    </form>

                    <h4 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '12px' }}>Current Question Pool ({questions.length})</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '300px', overflowY: 'auto' }}>
                      {questions.map((q, idx) => (
                        <div key={q.id} style={{ padding: '16px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-tertiary)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ fontWeight: 600, fontSize: '14px' }}>Q{idx + 1}. {q.question}</div>
                            <button 
                              onClick={() => handleDeleteQuestion(q.id)} 
                              className="btn-icon" 
                              style={{ color: 'var(--danger)', padding: '4px' }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>
                            <div>A: {q.option_a}</div>
                            <div>B: {q.option_b}</div>
                            <div>C: {q.option_c}</div>
                            <div>D: {q.option_d}</div>
                          </div>
                          <div style={{ display: 'flex', gap: '12px', fontSize: '11px', marginTop: '10px', borderTop: '1px dashed var(--border-color)', paddingTop: '6px' }}>
                            <span style={{ color: 'var(--success)', fontWeight: 700 }}>Answer: {q.correct_answer}</span>
                            <span style={{ color: 'var(--text-muted)' }}>Marks: {q.marks}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex-center" style={{ height: '300px', flexDirection: 'column', color: 'var(--text-secondary)', gap: '12px' }}>
                    <Info size={32} style={{ color: 'var(--text-muted)' }} />
                    <span>Select an exam from the left list to manage its questions bank.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
