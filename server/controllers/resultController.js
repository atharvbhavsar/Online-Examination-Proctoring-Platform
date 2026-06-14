const { db } = require('../config/db');

const submitExam = async (req, res) => {
  const { exam_id, answers } = req.body; // answers: { [question_id]: 'A' | 'B' | ... }
  const student_id = req.user.id;

  if (!exam_id || !answers) {
    return res.status(400).json({ message: 'Exam ID and answers are required.' });
  }

  try {
    // 1. Fetch exam questions and marks
    const questionsRes = await db.query('SELECT * FROM questions WHERE exam_id = $1', [exam_id]);
    const questions = questionsRes.rows;

    const examRes = await db.query('SELECT * FROM exams WHERE id = $1', [exam_id]);
    if (examRes.rows.length === 0) {
      return res.status(404).json({ message: 'Exam not found.' });
    }
    const exam = examRes.rows[0];

    // 2. Evaluate answers
    let score = 0;
    let correctCount = 0;
    let incorrectCount = 0;

    questions.forEach(q => {
      const studentAns = answers[q.id];
      if (studentAns && studentAns.toUpperCase() === q.correct_answer.toUpperCase()) {
        score += q.marks;
        correctCount++;
      } else if (studentAns) {
        incorrectCount++;
        // Optional negative marking can be added here, let's keep it simple (0)
      }
    });

    const percentage = parseFloat(((score / exam.total_marks) * 100).toFixed(2));

    // 3. Insert or update student_exams status to 'completed'
    await db.query(
      'INSERT INTO student_exams (student_id, exam_id, score, status) VALUES ($1, $2, $3, $4) ON CONFLICT (student_id, exam_id) DO UPDATE SET score = $3, status = $4',
      [student_id, exam_id, score, 'completed']
    );

    // 4. Save result
    const resultInsert = await db.query(
      'INSERT INTO results (student_id, exam_id, score, percentage) VALUES ($1, $2, $3, $4) ON CONFLICT (student_id, exam_id) DO UPDATE SET score = $3, percentage = $4 RETURNING *',
      [student_id, exam_id, score, percentage]
    );

    // Re-rank results for this exam
    const allResults = await db.query('SELECT * FROM results WHERE exam_id = $1 ORDER BY score DESC', [exam_id]);
    
    let studentRank = 1;
    for (let i = 0; i < allResults.rows.length; i++) {
      const currentRes = allResults.rows[i];
      const rank = i + 1;
      await db.query('UPDATE results SET rank = $1 WHERE id = $2', [rank, currentRes.id]);
      if (currentRes.student_id === student_id) {
        studentRank = rank;
      }
    }

    res.json({
      message: 'Exam submitted successfully.',
      score,
      total_marks: exam.total_marks,
      percentage,
      rank: studentRank,
      correctCount,
      incorrectCount,
      totalQuestions: questions.length
    });
  } catch (error) {
    console.error('Error submitting exam:', error);
    res.status(500).json({ message: 'Server error during submission evaluation.' });
  }
};

const getStudentResults = async (req, res) => {
  const student_id = req.user.id;
  try {
    const result = await db.query('SELECT * FROM results WHERE student_id = $1', [student_id]);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching student results:', error);
    res.status(500).json({ message: 'Server error fetching results.' });
  }
};

const getExamResults = async (req, res) => {
  const { examId } = req.params;
  try {
    const result = await db.query('SELECT * FROM results WHERE exam_id = $1 ORDER BY score DESC', [examId]);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching exam results:', error);
    res.status(500).json({ message: 'Server error fetching results.' });
  }
};

const getAnalytics = async (req, res) => {
  try {
    // 1. Core aggregates
    const examsCountRes = await db.query('SELECT count(*) FROM exams');
    const studentsCountRes = await db.query("SELECT count(*) FROM users WHERE role = 'student'");
    const totalSubmissionsRes = await db.query('SELECT count(*) FROM results');
    
    const examsCount = parseInt(examsCountRes.rows[0].count) || 0;
    const studentsCount = parseInt(studentsCountRes.rows[0].count) || 0;
    const totalSubmissions = parseInt(totalSubmissionsRes.rows[0].count) || 0;

    // 2. Average score and pass percentage (>= 40% percentage is a pass)
    const statsRes = await db.query(`
      SELECT 
        AVG(score) as avg_score, 
        AVG(percentage) as avg_percentage,
        SUM(CASE WHEN percentage >= 40.0 THEN 1 ELSE 0 END) as pass_count
      FROM results
    `);
    
    const stats = statsRes.rows[0] || {};
    const avgScore = parseFloat(stats.avg_score || 0).toFixed(2);
    const avgPercentage = parseFloat(stats.avg_percentage || 0).toFixed(2);
    const passCount = parseInt(stats.pass_count || 0);
    const failCount = totalSubmissions - passCount;

    // 3. Top performers across all exams
    const topPerformersRes = await db.query(`
      SELECT r.score, r.percentage, u.name as student_name, e.title as exam_title
      FROM results r
      JOIN users u ON r.student_id = u.id
      JOIN exams e ON r.exam_id = e.id
      ORDER BY r.percentage DESC LIMIT 5
    `);

    // 4. Performance per Exam
    const examPerformanceRes = await db.query(`
      SELECT 
        e.id, 
        e.title, 
        count(r.id) as attempts,
        avg(r.percentage) as avg_percentage
      FROM exams e
      LEFT JOIN results r ON e.id = r.exam_id
      GROUP BY e.id, e.title
    `);

    res.json({
      examsCount,
      studentsCount,
      totalSubmissions,
      avgScore,
      avgPercentage,
      passCount,
      failCount,
      topPerformers: topPerformersRes.rows,
      examPerformance: examPerformanceRes.rows
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ message: 'Server error compiling analytics.' });
  }
};

const getStudentsList = async (req, res) => {
  try {
    const result = await db.query("SELECT id, name, email, role FROM users WHERE role = 'student'");
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching student list:', error);
    res.status(500).json({ message: 'Server error fetching students.' });
  }
};

module.exports = {
  submitExam,
  getStudentResults,
  getExamResults,
  getAnalytics,
  getStudentsList
};
