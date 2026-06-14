import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, AlertTriangle, ShieldCheck } from 'lucide-react';
import api from '../utils/api';
import io from 'socket.io-client';

const ProctorCamera = ({ examId, onViolationAlert }) => {
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [flagged, setFlagged] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [socket, setSocket] = useState(null);

  // Initialize socket connection
  useEffect(() => {
    const backendUrl = import.meta.env.DEV ? 'http://localhost:5000' : window.location.origin;
    const newSocket = io(backendUrl);
    setSocket(newSocket);

    // Join room
    const token = localStorage.getItem('token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      newSocket.emit('join_exam', { exam_id: examId, user_id: payload.id });
    }

    return () => {
      newSocket.disconnect();
    };
  }, [examId]);

  // Request camera stream
  useEffect(() => {
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setStream(mediaStream);
        setCameraActive(true);
      } catch (err) {
        console.error('Error accessing webcam:', err);
        setCameraActive(false);
        logProctorViolation('Camera Access Denied');
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Log and Broadcast Proctor Violations
  const logProctorViolation = async (type) => {
    setFlagged(true);
    setFlagReason(type);

    // Reset flag indicator visually after 4s
    setTimeout(() => {
      setFlagged(false);
    }, 4000);

    try {
      // 1. Post to API
      const res = await api.post('/proctoring/log', {
        exam_id: examId,
        event_type: type
      });

      // 2. Broadcast via socket
      if (socket) {
        const token = localStorage.getItem('token');
        const payload = token ? JSON.parse(atob(token.split('.')[1])) : {};
        socket.emit('proctor_violation', {
          exam_id: examId,
          student_id: payload.id,
          student_name: payload.name || 'Student',
          event_type: type,
          timestamp: new Date().toISOString()
        });
      }

      if (onViolationAlert) {
        onViolationAlert(type);
      }
    } catch (err) {
      console.error('Error logging proctor incident:', err);
    }
  };

  // Visibility/Tab change listener
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        logProctorViolation('Tab Switch Detected');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [socket]);

  // Simulate AI face tracking flags periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (cameraActive) {
        const randomVal = Math.random();
        if (randomVal < 0.12) {
          const violations = ['Multiple Faces Detected', 'Looking Away From Screen', 'No Face Detected'];
          const randomViolation = violations[Math.floor(Math.random() * violations.length)];
          logProctorViolation(randomViolation);
        }
      }
    }, 30000); // Check/flag periodically every 30s

    return () => clearInterval(interval);
  }, [cameraActive, socket]);

  return (
    <div className="glass-card" style={{ padding: '16px', position: 'relative' }}>
      <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Camera size={18} className="text-gradient" /> Live Proctor Stream
      </h3>
      
      <div className={`camera-feed-box ${flagged ? 'flagged' : 'secure'}`}>
        {cameraActive ? (
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted 
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div className="flex-center" style={{ width: '100%', height: '100%', flexDirection: 'column', gap: '8px', color: '#ff4d4f' }}>
            <CameraOff size={32} />
            <span style={{ fontSize: '12px', fontWeight: 600 }}>Camera Offline</span>
          </div>
        )}

        <div className="camera-status-overlay">
          {flagged ? (
            <>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--danger)' }} />
              <span>Flagged: {flagReason}</span>
            </>
          ) : (
            <>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
              <span>Secured Monitoring</span>
            </>
          )}
        </div>
      </div>

      <div style={{ marginTop: '12px', fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
        {flagged ? (
          <AlertTriangle size={14} className="text-danger" style={{ flexShrink: 0, marginTop: '2px' }} />
        ) : (
          <ShieldCheck size={14} className="text-success" style={{ flexShrink: 0, marginTop: '2px' }} />
        )}
        <span>
          {flagged 
            ? `Security Warning: ${flagReason} logged. Continuous violation may result in automatic exam termination.` 
            : 'Webcam feed and tab state are actively monitored. Do not switch tabs or exit fullscreen.'}
        </span>
      </div>
    </div>
  );
};

export default ProctorCamera;
