const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const usePostgres = !!process.env.DATABASE_URL;
let pool = null;

const JSON_DB_PATH = path.join(__dirname, '..', 'data', 'database.json');

// Ensure data folder exists
const dataDir = path.dirname(JSON_DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Default JSON Database Structure
const defaultDb = {
  users: [],
  exams: [],
  questions: [],
  student_exams: [],
  proctoring_logs: [],
  results: []
};

// Helper for JSON DB
function readJsonDb() {
  if (!fs.existsSync(JSON_DB_PATH)) {
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(defaultDb, null, 2));
    return defaultDb;
  }
  try {
    const data = fs.readFileSync(JSON_DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading JSON DB, resetting to default:', err);
    return defaultDb;
  }
}

function writeJsonDb(data) {
  fs.writeFileSync(JSON_DB_PATH, JSON.stringify(data, null, 2));
}

// Initialize Database
async function initDb() {
  if (usePostgres) {
    console.log('Connecting to PostgreSQL database...');
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('neon') || process.env.DATABASE_URL.includes('supabase') 
        ? { rejectUnauthorized: false } 
        : false
    });

    try {
      // Create tables if they do not exist
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          role VARCHAR(50) NOT NULL DEFAULT 'student'
        );

        CREATE TABLE IF NOT EXISTS exams (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          duration INTEGER NOT NULL, -- in minutes
          total_marks INTEGER NOT NULL,
          start_time TIMESTAMP,
          end_time TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS questions (
          id SERIAL PRIMARY KEY,
          exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
          question TEXT NOT NULL,
          option_a TEXT NOT NULL,
          option_b TEXT NOT NULL,
          option_c TEXT NOT NULL,
          option_d TEXT NOT NULL,
          correct_answer VARCHAR(10) NOT NULL,
          marks INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS student_exams (
          id SERIAL PRIMARY KEY,
          student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
          score INTEGER DEFAULT 0,
          status VARCHAR(50) DEFAULT 'started',
          UNIQUE(student_id, exam_id)
        );

        CREATE TABLE IF NOT EXISTS proctoring_logs (
          id SERIAL PRIMARY KEY,
          student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
          event_type VARCHAR(255) NOT NULL,
          timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS results (
          id SERIAL PRIMARY KEY,
          student_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          exam_id INTEGER REFERENCES exams(id) ON DELETE CASCADE,
          score INTEGER NOT NULL,
          percentage DECIMAL(5,2) NOT NULL,
          rank INTEGER,
          UNIQUE(student_id, exam_id)
        );
      `);
      console.log('PostgreSQL tables verified/created successfully.');
      
      // Seed default accounts in PostgreSQL if empty
      const userCheck = await pool.query('SELECT count(*) FROM users');
      if (parseInt(userCheck.rows[0].count) === 0) {
        console.log('Seeding initial users into PostgreSQL...');
        const bcrypt = require('bcryptjs');
        const adminHash = bcrypt.hashSync('admin123', 10);
        const studentHash = bcrypt.hashSync('student123', 10);
        await pool.query(`
          INSERT INTO users (name, email, password, role) VALUES
          ('Default Admin', 'admin@proctorcore.com', '${adminHash}', 'admin'),
          ('Default Student', 'student@proctorcore.com', '${studentHash}', 'student')
        `);
      }

      // Seed some demo exams if empty
      const examCheck = await pool.query('SELECT count(*) FROM exams');
      if (parseInt(examCheck.rows[0].count) === 0) {
        console.log('Seeding initial exams into PostgreSQL...');
        const examRes = await pool.query(`
          INSERT INTO exams (title, duration, total_marks) 
          VALUES ('JavaScript Web Fundamentals', 10, 30) RETURNING id
        `);
        const examId = examRes.rows[0].id;
        
        await pool.query(`
          INSERT INTO questions (exam_id, question, option_a, option_b, option_c, option_d, correct_answer, marks) VALUES
          (${examId}, 'Which of the following is correct about features of JavaScript?', 'It is a lightweight, interpreted programming language.', 'It is designed for creating network-centric applications.', 'It is complementary to and integrated with Java.', 'All of the above.', 'D', 10),
          (${examId}, 'Which built-in method returns the calling string value converted to lower case?', 'toLowerCase()', 'toLower()', 'changeCase(lower)', 'None of the above.', 'A', 10),
          (${examId}, 'Which of the following function of String object returns the characters in a string between two indexes into the string?', 'slice()', 'split()', 'substr()', 'substring()', 'D', 10)
        `);
      }
    } catch (err) {
      console.error('PostgreSQL Connection/Migration Error, using JSON DB fallback:', err);
      // Fallback to json db if Postgres fails
      process.env.DATABASE_URL = '';
    }
  } else {
    console.log('Using local JSON File Database system.');
    const db = readJsonDb();
    
    // Seed default accounts in JSON if empty
    if (!db.users || db.users.length === 0) {
      console.log('Seeding initial users into JSON database...');
      const bcrypt = require('bcryptjs');
      const adminHash = bcrypt.hashSync('admin123', 10);
      const studentHash = bcrypt.hashSync('student123', 10);
      db.users = [
        {
          id: 1,
          name: 'Default Admin',
          email: 'admin@proctorcore.com',
          password: adminHash,
          role: 'admin'
        },
        {
          id: 2,
          name: 'Default Student',
          email: 'student@proctorcore.com',
          password: studentHash,
          role: 'student'
        }
      ];
    }

    // Seed initial demo exams in JSON if empty
    if (db.exams.length === 0) {
      console.log('Seeding initial exams into JSON database...');
      db.exams.push({
        id: 1,
        title: 'JavaScript Web Fundamentals',
        duration: 10,
        total_marks: 30,
        start_time: new Date(Date.now() - 3600000).toISOString(),
        end_time: new Date(Date.now() + 86400000).toISOString()
      });

      db.questions.push(
        {
          id: 1,
          exam_id: 1,
          question: 'Which of the following is correct about features of JavaScript?',
          option_a: 'It is a lightweight, interpreted programming language.',
          option_b: 'It is designed for creating network-centric applications.',
          option_c: 'It is complementary to and integrated with Java.',
          option_d: 'All of the above.',
          correct_answer: 'D',
          marks: 10
        },
        {
          id: 2,
          exam_id: 1,
          question: 'Which built-in method returns the calling string value converted to lower case?',
          option_a: 'toLowerCase()',
          option_b: 'toLower()',
          option_c: 'changeCase(lower)',
          option_d: 'None of the above.',
          correct_answer: 'A',
          marks: 10
        },
        {
          id: 3,
          exam_id: 1,
          question: 'Which of the following function of String object returns the characters in a string between two indexes into the string?',
          option_a: 'slice()',
          option_b: 'split()',
          option_c: 'substr()',
          option_d: 'substring()',
          correct_answer: 'D',
          marks: 10
        }
      );
    }
    writeJsonDb(db);
  }
}

// Query Wrapper Object
const db = {
  // Generic SQL runner or JSON simulator
  query: async (text, params = []) => {
    if (usePostgres && pool) {
      return await pool.query(text, params);
    }

    // SIMULATE SQL INTERFACE FOR LOCAL JSON DB
    const data = readJsonDb();
    
    // Simple mock routing based on query syntax
    const cleanText = text.replace(/\s+/g, ' ').trim().toLowerCase();

    // 0. COUNT QUERIES
    if (cleanText.includes('select count(*) from results')) {
      return { rows: [{ count: data.results.length }] };
    }
    if (cleanText.includes('select count(*) from users')) {
      if (cleanText.includes("role = 'student'")) {
        const count = data.users.filter(u => u.role === 'student').length;
        return { rows: [{ count }] };
      }
      return { rows: [{ count: data.users.length }] };
    }

    // 1. SELECT USERS
    if (cleanText.includes('from users where email =')) {
      const email = params[0];
      const rows = data.users.filter(u => u.email === email);
      return { rows };
    }
    if (cleanText.includes('from users where id =')) {
      const id = parseInt(params[0]);
      const rows = data.users.filter(u => u.id === id);
      return { rows };
    }
    if (cleanText.includes("from users where role = 'student'")) {
      const rows = data.users.filter(u => u.role === 'student');
      return { rows };
    }
    if (cleanText.includes("from users")) {
      return { rows: data.users };
    }

    // 2. INSERT USER
    if (cleanText.includes('insert into users')) {
      const id = data.users.length > 0 ? Math.max(...data.users.map(u => u.id)) + 1 : 1;
      const newUser = {
        id,
        name: params[0],
        email: params[1],
        password: params[2],
        role: params[3] || 'student'
      };
      data.users.push(newUser);
      writeJsonDb(data);
      return { rows: [newUser] };
    }

    // 3. SELECT EXAMS
    if (cleanText.includes('select * from exams where id =')) {
      const id = parseInt(params[0]);
      const rows = data.exams.filter(e => e.id === id);
      return { rows };
    }
    if (cleanText.includes('select * from exams') || cleanText.includes('select count(*) from exams')) {
      if (cleanText.includes('count(*)')) {
        return { rows: [{ count: data.exams.length }] };
      }
      return { rows: data.exams };
    }

    // 4. INSERT EXAM
    if (cleanText.includes('insert into exams')) {
      const id = data.exams.length > 0 ? Math.max(...data.exams.map(e => e.id)) + 1 : 1;
      const newExam = {
        id,
        title: params[0],
        duration: parseInt(params[1]),
        total_marks: parseInt(params[2]),
        start_time: params[3] || new Date().toISOString(),
        end_time: params[4] || new Date(Date.now() + 86400000).toISOString()
      };
      data.exams.push(newExam);
      writeJsonDb(data);
      return { rows: [newExam] };
    }

    // 5. DELETE EXAM
    if (cleanText.includes('delete from exams where id =')) {
      const id = parseInt(params[0]);
      data.exams = data.exams.filter(e => e.id !== id);
      data.questions = data.questions.filter(q => q.exam_id !== id);
      data.student_exams = data.student_exams.filter(se => se.exam_id !== id);
      data.results = data.results.filter(r => r.exam_id !== id);
      data.proctoring_logs = data.proctoring_logs.filter(p => p.exam_id !== id);
      writeJsonDb(data);
      return { rowCount: 1 };
    }

    // 6. SELECT QUESTIONS
    if (cleanText.includes('select * from questions where exam_id =')) {
      const exam_id = parseInt(params[0]);
      const rows = data.questions.filter(q => q.exam_id === exam_id);
      return { rows };
    }
    if (cleanText.includes('select * from questions where id =')) {
      const id = parseInt(params[0]);
      const rows = data.questions.filter(q => q.id === id);
      return { rows };
    }

    // 7. INSERT QUESTION
    if (cleanText.includes('insert into questions')) {
      const id = data.questions.length > 0 ? Math.max(...data.questions.map(q => q.id)) + 1 : 1;
      const newQuestion = {
        id,
        exam_id: parseInt(params[0]),
        question: params[1],
        option_a: params[2],
        option_b: params[3],
        option_c: params[4],
        option_d: params[5],
        correct_answer: params[6],
        marks: parseInt(params[7] || 1)
      };
      data.questions.push(newQuestion);
      writeJsonDb(data);
      return { rows: [newQuestion] };
    }

    // 8. DELETE QUESTION
    if (cleanText.includes('delete from questions where id =')) {
      const id = parseInt(params[0]);
      data.questions = data.questions.filter(q => q.id !== id);
      writeJsonDb(data);
      return { rowCount: 1 };
    }

    // 9. STUDENT EXAMS (ATTEMPTS)
    if (cleanText.includes('select * from student_exams where student_id =') && cleanText.includes('exam_id =')) {
      const student_id = parseInt(params[0]);
      const exam_id = parseInt(params[1]);
      const rows = data.student_exams.filter(se => se.student_id === student_id && se.exam_id === exam_id);
      return { rows };
    }
    if (cleanText.includes('select * from student_exams where student_id =')) {
      const student_id = parseInt(params[0]);
      const rows = data.student_exams.filter(se => se.student_id === student_id);
      return { rows };
    }
    if (cleanText.includes('insert into student_exams') || cleanText.includes('insert into student_exams')) {
      const id = data.student_exams.length > 0 ? Math.max(...data.student_exams.map(se => se.id)) + 1 : 1;
      const student_id = parseInt(params[0]);
      const exam_id = parseInt(params[1]);
      
      // Prevent duplicate
      const existing = data.student_exams.find(se => se.student_id === student_id && se.exam_id === exam_id);
      if (existing) return { rows: [existing] };

      const newSe = {
        id,
        student_id,
        exam_id,
        score: parseInt(params[2] || 0),
        status: params[3] || 'started'
      };
      data.student_exams.push(newSe);
      writeJsonDb(data);
      return { rows: [newSe] };
    }
    if (cleanText.includes('update student_exams set')) {
      // UPDATE student_exams SET score = $1, status = $2 WHERE student_id = $3 AND exam_id = $4
      const score = parseInt(params[0]);
      const status = params[1];
      const student_id = parseInt(params[2]);
      const exam_id = parseInt(params[3]);
      let updated = null;
      data.student_exams = data.student_exams.map(se => {
        if (se.student_id === student_id && se.exam_id === exam_id) {
          updated = { ...se, score, status };
          return updated;
        }
        return se;
      });
      writeJsonDb(data);
      return { rows: updated ? [updated] : [] };
    }

    // 10. PROCTORING LOGS
    if (cleanText.includes('select * from proctoring_logs where exam_id =')) {
      const exam_id = parseInt(params[0]);
      const rows = data.proctoring_logs.filter(p => p.exam_id === exam_id);
      // Join with user details in-memory
      const joinedRows = rows.map(r => {
        const student = data.users.find(u => u.id === r.student_id) || {};
        return {
          ...r,
          student_name: student.name,
          student_email: student.email
        };
      });
      return { rows: joinedRows };
    }
    if (cleanText.includes('insert into proctoring_logs')) {
      const id = data.proctoring_logs.length > 0 ? Math.max(...data.proctoring_logs.map(p => p.id)) + 1 : 1;
      const newLog = {
        id,
        student_id: parseInt(params[0]),
        exam_id: parseInt(params[1]),
        event_type: params[2],
        timestamp: new Date().toISOString()
      };
      data.proctoring_logs.push(newLog);
      writeJsonDb(data);
      return { rows: [newLog] };
    }

    // 11. RESULTS
    if (cleanText.includes('select * from results where exam_id =')) {
      const exam_id = parseInt(params[0]);
      const rows = data.results.filter(r => r.exam_id === exam_id);
      // Join in user details
      const joinedRows = rows.map(r => {
        const student = data.users.find(u => u.id === r.student_id) || {};
        return {
          ...r,
          student_name: student.name,
          student_email: student.email
        };
      });
      return { rows: joinedRows };
    }
    if (cleanText.includes('select * from results where student_id =') && cleanText.includes('exam_id =')) {
      const student_id = parseInt(params[0]);
      const exam_id = parseInt(params[1]);
      const rows = data.results.filter(r => r.student_id === student_id && r.exam_id === exam_id);
      return { rows };
    }
    if (cleanText.includes('select * from results where student_id =')) {
      const student_id = parseInt(params[0]);
      const rows = data.results.filter(r => r.student_id === student_id);
      // Join exam details
      const joinedRows = rows.map(r => {
        const exam = data.exams.find(e => e.id === r.exam_id) || {};
        return {
          ...r,
          exam_title: exam.title,
          total_marks: exam.total_marks
        };
      });
      return { rows: joinedRows };
    }
    if (cleanText.includes('insert into results') || cleanText.includes('insert into results')) {
      const id = data.results.length > 0 ? Math.max(...data.results.map(r => r.id)) + 1 : 1;
      const student_id = parseInt(params[0]);
      const exam_id = parseInt(params[1]);
      const score = parseInt(params[2]);
      const percentage = parseFloat(params[3]);
      const rank = params[4] ? parseInt(params[4]) : null;

      // Prevent duplicate
      const existingIdx = data.results.findIndex(r => r.student_id === student_id && r.exam_id === exam_id);
      const newResult = { id, student_id, exam_id, score, percentage, rank };
      
      if (existingIdx !== -1) {
        data.results[existingIdx] = { ...data.results[existingIdx], score, percentage, rank };
      } else {
        data.results.push(newResult);
      }
      
      // Re-rank all results for this exam
      const examResults = data.results
        .filter(r => r.exam_id === exam_id)
        .sort((a, b) => b.score - a.score);
      
      examResults.forEach((r, idx) => {
        r.rank = idx + 1;
      });

      writeJsonDb(data);
      return { rows: [newResult] };
    }

    console.warn('Unhandled Simulated SQL query:', text);
    return { rows: [] };
  }
};

module.exports = {
  initDb,
  db,
  usePostgres
};
