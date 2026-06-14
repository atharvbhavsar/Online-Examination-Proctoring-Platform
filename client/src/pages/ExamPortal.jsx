import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import ProctorCamera from '../components/ProctorCamera';
import { Clock, CheckSquare, Bookmark, ChevronLeft, ChevronRight, AlertOctagon } from 'lucide-react';

const ExamPortal = () => {
  const { examId } = useParams();
  const navigate = useNavigate();

  // Data states
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  // Exam answers & review status
  const [answers, setAnswers] = useState({}); // { [questionId]: 'A' | 'B' | ... }
  const [flagged, setFlagged] = useState({}); // { [questionId]: true | false }

  // Timer states
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const timerRef = useRef(null);

  // Security fullscreen locks
  const portalRef = useRef(null);
  const [fullscreenActive, setFullscreenActive] = useState(false);

  // Fetch exam and questions
  useEffect(() => {
    const fetchExamData = async () => {
      try {
        const examRes = await api.get(`/exams/${examId}`);
        setExam(examRes.data);
        setTimeLeft(examRes.data.duration * 60);

        const qRes = await api.get(`/questions/exam/${examId}`);
        setQuestions(qRes.data);
      } catch (err) {
        console.error('Error fetching exam data:', err);
        alert('Could not load exam data.');
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchExamData();
  }, [examId]);

  // Request fullscreen on start
  const enterFullscreen = () => {
    const docEl = document.documentElement;
    if (docEl.requestFullscreen) {
      docEl.requestFullscreen();
    } else if (docEl.mozRequestFullScreen) { /* Firefox */
      docEl.mozRequestFullScreen();
    } else if (docEl.webkitRequestFullscreen) { /* Chrome, Safari & Opera */
      docEl.webkitRequestFullscreen();
    } else if (docEl.msRequestFullscreen) { /* IE/Edge */
      docEl.msRequestFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFs = !!document.fullscreenElement;
      setFullscreenActive(isFs);
      if (!isFs && !loading && exam) {
        // Log violation if exiting fullscreen
        api.post('/proctoring/log', {
          exam_id: examId,
          event_type: 'Exited Fullscreen Mode'
        }).catch(err => console.error(err));
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, [loading, exam]);

  // Timer countdown
  useEffect(() => {
    if (timeLeft > 0 && !loading) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            autoSubmitExam();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timeLeft, loading]);

  const autoSubmitExam = () => {
    console.log('Timer expired! Submitting answers automatically...');
    handleSubmit(true);
  };

  const selectOption = (questionId, option) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: option
    }));
  };

  const toggleFlag = (questionId) => {
    setFlagged(prev => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  const handleSubmit = async (isAuto = false) => {
    if (!isAuto && !window.confirm('Are you sure you want to submit the exam? Answers cannot be changed.')) return;
    
    // Stop timer
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      // Exit fullscreen if active
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(err => console.log(err));
      }

      await api.post('/results/submit', {
        exam_id: examId,
        answers
      });

      navigate(`/results/${examId}`);
    } catch (err) {
      console.error('Error submitting exam:', err);
      alert('Error submitting exam. Please contact proctor administration.');
    }
  };

  // Format seconds to MM:SS
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '100vh', background: 'var(--bg-primary)' }}>
        <h3>Loading assessment modules...</h3>
      </div>
    );
  }

  const currentQuestion = questions[currentIdx];

  // Fullscreen trigger block screen
  if (!fullscreenActive) {
    return (
      <div className="flex-center animate-fade-in" style={{ height: '100vh', background: 'var(--bg-primary)', flexDirection: 'column', gap: '20px', padding: '24px' }}>
        <div className="glass-card" style={{ maxWidth: '500px', textAlign: 'center' }}>
          <AlertOctagon size={48} className="text-danger" style={{ marginBottom: '16px' }} />
          <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>Security Shield Triggered</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>
            This exam must be taken in Fullscreen Mode. Returning to browser view or navigating away triggers security flags.
          </p>
          <button onClick={enterFullscreen} className="btn btn-primary" style={{ width: '100%' }}>
            Restore Fullscreen Secure View
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={portalRef} style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      
      {/* Top Banner (Exam details & Time left) */}
      <div style={{
        height: '64px',
        backgroundColor: '#fff',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px'
      }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary-color)', textTransform: 'uppercase', tracking: '0.05em' }}>Assessment Mode</span>
          <h2 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '-2px' }}>{exam?.title}</h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: timeLeft < 120 ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-tertiary)',
            color: timeLeft < 120 ? 'var(--danger)' : 'var(--text-primary)',
            padding: '8px 16px',
            borderRadius: '24px',
            fontWeight: 800,
            fontSize: '15px',
            border: timeLeft < 120 ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid var(--border-color)',
            animation: timeLeft < 120 ? 'pulseBorder 1.5s infinite' : 'none'
          }}>
            <Clock size={16} />
            <span>Time Left: {formatTime(timeLeft)}</span>
          </div>

          <button onClick={() => handleSubmit(false)} className="btn btn-primary" style={{ padding: '8px 20px', fontSize: '13px' }}>
            Submit Exam
          </button>
        </div>
      </div>

      {/* Main body: Left navigation / questions, right proctoring */}
      <div className="container" style={{ display: 'grid', gridTemplateColumns: '2.4fr 1fr', gap: '32px', padding: '24px 0', flexGrow: 1, alignItems: 'flex-start' }}>
        
        {/* Question Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Question Box */}
          {currentQuestion && (
            <div className="glass-card" style={{ minHeight: '380px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '20px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span style={{ fontSize: '12px', padding: '4px 8px', borderRadius: '4px', backgroundColor: 'var(--bg-tertiary)', fontWeight: 600 }}>
                  Marks: {currentQuestion.marks}
                </span>
              </div>

              <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '24px' }}>
                {currentQuestion.question}
              </h3>

              {/* MCQs options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flexGrow: 1 }}>
                {['a', 'b', 'c', 'd'].map(opt => {
                  const optUpper = opt.toUpperCase();
                  const isSelected = answers[currentQuestion.id] === optUpper;
                  return (
                    <div 
                      key={opt}
                      onClick={() => selectOption(currentQuestion.id, optUpper)}
                      style={{
                        padding: '16px 20px',
                        borderRadius: '8px',
                        border: `1px solid ${isSelected ? 'var(--primary-color)' : 'var(--border-color)'}`,
                        background: isSelected ? 'rgba(99, 102, 241, 0.05)' : '#fff',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        transition: 'var(--transition)'
                      }}
                    >
                      <div style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        border: `2px solid ${isSelected ? 'var(--primary-color)' : 'var(--text-muted)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        fontWeight: 700,
                        backgroundColor: isSelected ? 'var(--primary-color)' : 'transparent',
                        color: isSelected ? '#fff' : 'var(--text-secondary)'
                      }}>
                        {optUpper}
                      </div>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {currentQuestion[`option_${opt}`]}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Controls bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '32px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button 
                    onClick={() => toggleFlag(currentQuestion.id)} 
                    className="btn btn-secondary"
                    style={{ color: flagged[currentQuestion.id] ? 'var(--warning)' : 'var(--text-primary)', borderColor: flagged[currentQuestion.id] ? 'var(--warning)' : 'var(--border-color)', background: flagged[currentQuestion.id] ? 'rgba(245, 158, 11, 0.05)' : 'var(--bg-tertiary)' }}
                  >
                    <Bookmark size={16} />
                    {flagged[currentQuestion.id] ? 'Flagged' : 'Mark for Review'}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <button 
                    onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))} 
                    className="btn btn-secondary"
                    disabled={currentIdx === 0}
                  >
                    <ChevronLeft size={16} /> Previous
                  </button>
                  <button 
                    onClick={() => setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1))} 
                    className="btn btn-secondary"
                    disabled={currentIdx === questions.length - 1}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Side Proctoring and Navigation panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Proctor stream overlay */}
          <ProctorCamera examId={examId} />

          {/* Questions Navigation drawer */}
          <div className="glass-card">
            <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckSquare size={16} className="text-gradient" /> Question Tracker
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
              {questions.map((q, idx) => {
                const isAnswered = !!answers[q.id];
                const isFlagged = flagged[q.id];
                const isCurrent = currentIdx === idx;
                
                let bg = 'var(--bg-tertiary)';
                let color = 'var(--text-primary)';
                let border = '1px solid var(--border-color)';

                if (isAnswered) {
                  bg = 'rgba(99, 102, 241, 0.1)';
                  color = 'var(--primary-color)';
                  border = '1px solid rgba(99, 102, 241, 0.2)';
                }
                if (isFlagged) {
                  bg = 'rgba(245, 158, 11, 0.1)';
                  color = 'var(--warning)';
                  border = '1px solid rgba(245, 158, 11, 0.2)';
                }
                if (isCurrent) {
                  border = '2px solid var(--primary-color)';
                }

                return (
                  <div 
                    key={q.id}
                    onClick={() => setCurrentIdx(idx)}
                    style={{
                      aspectRatio: '1',
                      borderRadius: '6px',
                      background: bg,
                      color: color,
                      border: border,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'var(--transition)'
                    }}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '20px', fontSize: '11px', color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--border-color)' }} />
                <span>Unattempted Question</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'rgba(99, 102, 241, 0.4)' }} />
                <span>Attempted Answer</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'rgba(245, 158, 11, 0.4)' }} />
                <span>Marked for Review</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default ExamPortal;
