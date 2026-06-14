const { db } = require('../config/db');

// --- Exam Actions ---

const createExam = async (req, res) => {
  const { title, duration, total_marks, start_time, end_time } = req.body;

  if (!title || !duration || !total_marks) {
    return res.status(400).json({ message: 'Title, duration and total marks are required.' });
  }

  try {
    const result = await db.query(
      'INSERT INTO exams (title, duration, total_marks, start_time, end_time) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [title, duration, total_marks, start_time || null, end_time || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating exam:', error);
    res.status(500).json({ message: 'Server error creating exam.' });
  }
};

const getExams = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM exams');
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching exams:', error);
    res.status(500).json({ message: 'Server error fetching exams.' });
  }
};

const getExamById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('SELECT * FROM exams WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Exam not found.' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching exam:', error);
    res.status(500).json({ message: 'Server error fetching exam details.' });
  }
};

const deleteExam = async (req, res) => {
  const { id } = req.params;
  try {
    const check = await db.query('SELECT * FROM exams WHERE id = $1', [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: 'Exam not found.' });
    }
    await db.query('DELETE FROM exams WHERE id = $1', [id]);
    res.json({ message: 'Exam deleted successfully.' });
  } catch (error) {
    console.error('Error deleting exam:', error);
    res.status(500).json({ message: 'Server error deleting exam.' });
  }
};

// --- Question Actions ---

const addQuestion = async (req, res) => {
  const { exam_id, question, option_a, option_b, option_c, option_d, correct_answer, marks } = req.body;

  if (!exam_id || !question || !option_a || !option_b || !option_c || !option_d || !correct_answer) {
    return res.status(400).json({ message: 'All fields are required to add a question.' });
  }

  try {
    const result = await db.query(
      'INSERT INTO questions (exam_id, question, option_a, option_b, option_c, option_d, correct_answer, marks) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
      [exam_id, question, option_a, option_b, option_c, option_d, correct_answer.toUpperCase(), marks || 1]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error adding question:', error);
    res.status(500).json({ message: 'Server error adding question.' });
  }
};

const getQuestionsByExam = async (req, res) => {
  const { examId } = req.params;
  try {
    const result = await db.query('SELECT * FROM questions WHERE exam_id = $1', [examId]);
    
    // Security: Strip correct answer for students
    if (req.user && req.user.role === 'student') {
      const sanitized = result.rows.map(q => {
        const { correct_answer, ...safeQ } = q;
        return safeQ;
      });
      return res.json(sanitized);
    }

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching questions:', error);
    res.status(500).json({ message: 'Server error fetching questions.' });
  }
};

const deleteQuestion = async (req, res) => {
  const { id } = req.params;
  try {
    const check = await db.query('SELECT * FROM questions WHERE id = $1', [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: 'Question not found.' });
    }
    await db.query('DELETE FROM questions WHERE id = $1', [id]);
    res.json({ message: 'Question deleted successfully.' });
  } catch (error) {
    console.error('Error deleting question:', error);
    res.status(500).json({ message: 'Server error deleting question.' });
  }
};

module.exports = {
  createExam,
  getExams,
  getExamById,
  deleteExam,
  addQuestion,
  getQuestionsByExam,
  deleteQuestion
};
