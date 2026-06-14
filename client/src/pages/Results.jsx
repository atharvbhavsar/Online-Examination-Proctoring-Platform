import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../utils/api';
import { Award, ArrowLeft, Trophy, CheckCircle, XCircle, BarChart3, ListOrdered } from 'lucide-react';

const Results = () => {
  const { examId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [exam, setExam] = useState(null);
  const [rankings, setRankings] = useState([]);

  useEffect(() => {
    const fetchResultsData = async () => {
      try {
        // 1. Fetch exam details
        const examRes = await api.get(`/exams/${examId}`);
        setExam(examRes.data);

        // 2. Fetch specific student results
        const resultRes = await api.get(`/results/student`);
        const matchingResult = resultRes.data.find(r => r.exam_id === parseInt(examId));
        setResult(matchingResult);

        // 3. Fetch all students ranking details for this exam (accessible for details display)
        try {
          const rankRes = await api.get(`/results/exam/${examId}`);
          setRankings(rankRes.data);
        } catch (rankErr) {
          // If student role is restricted, we gracefully omit leaderboard table or show a limited list
          console.warn('Could not fetch leaderboard data:', rankErr);
        }
      } catch (err) {
        console.error('Error compiling results page:', err);
        alert('Could not compile results data.');
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchResultsData();
  }, [examId]);

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '100vh', background: 'var(--bg-primary)' }}>
        <h3>Compiling assessment report card...</h3>
      </div>
    );
  }

  const isPassed = result ? result.percentage >= 40 : false;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
      <Navbar />

      <main className="container animate-fade-in" style={{ padding: '32px 24px' }}>
        <button 
          onClick={() => navigate('/dashboard')} 
          className="btn btn-secondary" 
          style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={16} /> Return to Dashboard
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '32px', alignItems: 'flex-start' }}>
          
          {/* Result Card */}
          {result && (
            <div className="glass-card" style={{ textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
              {/* Header Splash Decorator */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '8px',
                backgroundColor: isPassed ? 'var(--success)' : 'var(--danger)'
              }} />

              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: isPassed ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                color: isPassed ? 'var(--success)' : 'var(--danger)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px'
              }}>
                <Award size={36} />
              </div>

              <h2 style={{ fontSize: '24px', fontWeight: 800 }}>Assessment Results</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{exam?.title}</p>

              {/* Huge Grade Display */}
              <div style={{ margin: '32px 0' }}>
                <span style={{ fontSize: '64px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: '1' }}>
                  {result.score}
                </span>
                <span style={{ fontSize: '20px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  /{exam?.total_marks}
                </span>
                <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--primary-color)', marginTop: '4px' }}>
                  {result.percentage}% Marks Scored
                </div>
              </div>

              {/* Status Indicator */}
              <div className="flex-center" style={{ gap: '8px', marginBottom: '24px' }}>
                <span className={`badge ${isPassed ? 'badge-success' : 'badge-danger'}`} style={{ padding: '8px 16px', fontSize: '14px', borderRadius: '8px' }}>
                  {isPassed ? 'Passed' : 'Failed'}
                </span>
                <span className="badge badge-primary" style={{ padding: '8px 16px', fontSize: '14px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Trophy size={14} /> Rank #{result.rank}
                </span>
              </div>

              {/* Metrics grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>Correct Actions</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px', color: 'var(--success)', fontWeight: 700 }}>
                    <CheckCircle size={14} /> Eligible Score
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600 }}>Class Average</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px', color: 'var(--primary-color)', fontWeight: 700 }}>
                    <BarChart3 size={14} /> ~{rankings.length > 0 ? (rankings.reduce((sum, r) => sum + parseFloat(r.percentage), 0) / rankings.length).toFixed(1) : 0}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Leaderboard Rankings */}
          <div className="glass-card">
            <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ListOrdered className="text-gradient" /> Exam Leaderboard
            </h3>

            {rankings.length === 0 ? (
              <div className="flex-center" style={{ height: '200px', color: 'var(--text-secondary)' }}>
                Leaderboard metrics is limited to admins or examiner staff roles.
              </div>
            ) : (
              <div className="custom-table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Student</th>
                      <th>Score</th>
                      <th>Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rankings.map(row => {
                      const isMe = result && row.student_id === result.student_id;
                      return (
                        <tr key={row.id} style={{ backgroundColor: isMe ? 'rgba(99, 102, 241, 0.04)' : 'transparent', fontWeight: isMe ? '700' : 'normal' }}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {row.rank === 1 && <Trophy size={14} className="text-warning" />}
                              <span>#{row.rank}</span>
                            </div>
                          </td>
                          <td>{row.student_name} {isMe && <span style={{ fontSize: '10px', color: 'var(--primary-color)', marginLeft: '4px' }}>(You)</span>}</td>
                          <td>{row.score}/{exam?.total_marks}</td>
                          <td>{row.percentage}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
};

export default Results;
