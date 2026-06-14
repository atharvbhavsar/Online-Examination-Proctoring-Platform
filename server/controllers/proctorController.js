const { db } = require('../config/db');

const logEvent = async (req, res) => {
  const { exam_id, event_type } = req.body;
  const student_id = req.user.id;

  if (!exam_id || !event_type) {
    return res.status(400).json({ message: 'Exam ID and Event Type are required.' });
  }

  try {
    const result = await db.query(
      'INSERT INTO proctoring_logs (student_id, exam_id, event_type) VALUES ($1, $2, $3) RETURNING *',
      [student_id, exam_id, event_type]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error logging proctoring event:', error);
    res.status(500).json({ message: 'Server error saving log.' });
  }
};

const getLogsByExam = async (req, res) => {
  const { examId } = req.params;
  try {
    const result = await db.query('SELECT * FROM proctoring_logs WHERE exam_id = $1 ORDER BY timestamp DESC', [examId]);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching proctoring logs:', error);
    res.status(500).json({ message: 'Server error fetching logs.' });
  }
};

module.exports = {
  logEvent,
  getLogsByExam
};
