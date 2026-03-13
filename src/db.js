const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'app.sqlite');

let databasePromise;

const ensureDataDirectory = () => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
};

const persistDatabase = (db) => {
  ensureDataDirectory();
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
};

const mapRows = (statement) => {
  const rows = [];
  while (statement.step()) {
    rows.push(statement.getAsObject());
  }
  statement.free();
  return rows;
};

const initializeSchema = (db) => {
  db.run(`
    CREATE TABLE IF NOT EXISTS match_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      candidate_name TEXT,
      salary TEXT,
      year_of_experience REAL,
      resume_text TEXT,
      resume_skills_json TEXT,
      result_json TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS job_matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id INTEGER NOT NULL,
      job_id TEXT,
      role TEXT,
      about_role TEXT,
      matching_score REAL,
      jd_text TEXT,
      jd_skills_json TEXT,
      skills_analysis_json TEXT,
      FOREIGN KEY (run_id) REFERENCES match_runs(id)
    );
  `);
};

const getDatabase = async () => {
  if (!databasePromise) {
    databasePromise = (async () => {
      ensureDataDirectory();
      const SQL = await initSqlJs({
        locateFile: (file) => path.join(path.dirname(require.resolve('sql.js/dist/sql-wasm.js')), file)
      });

      const buffer = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH) : null;
      const db = buffer ? new SQL.Database(buffer) : new SQL.Database();
      initializeSchema(db);
      persistDatabase(db);
      return db;
    })();
  }

  return databasePromise;
};

const saveMatchRun = async ({ resumeText, resumeData, parsedJobs, result, rawJds }) => {
  const db = await getDatabase();

  db.run('BEGIN TRANSACTION');
  try {
    db.run(
      `INSERT INTO match_runs (candidate_name, salary, year_of_experience, resume_text, resume_skills_json, result_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        resumeData.name,
        resumeData.salary || null,
        resumeData.yearOfExperience,
        resumeText,
        JSON.stringify(resumeData.resumeSkills || []),
        JSON.stringify(result)
      ]
    );

    const idResult = db.exec('SELECT last_insert_rowid() AS id');
    const runId = idResult[0].values[0][0];

    (result.matchingJobs || []).forEach((jobResult) => {
      const parsedJob = parsedJobs.find((item) => item.jobId === jobResult.jobId) || {};
      const rawJob = (rawJds || []).find((item) => item.jobId === jobResult.jobId) || {};

      db.run(
        `INSERT INTO job_matches (run_id, job_id, role, about_role, matching_score, jd_text, jd_skills_json, skills_analysis_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          runId,
          jobResult.jobId,
          jobResult.role,
          jobResult.aboutRole || null,
          jobResult.matchingScore,
          rawJob.text || null,
          JSON.stringify(parsedJob.jdSkills || []),
          JSON.stringify(jobResult.skillsAnalysis || [])
        ]
      );
    });

    db.run('COMMIT');
    persistDatabase(db);
    return runId;
  } catch (error) {
    db.run('ROLLBACK');
    throw error;
  }
};

const getRecentMatchRuns = async (limit = 10) => {
  const db = await getDatabase();
  const normalizedLimit = Number.isFinite(limit) ? Math.max(1, Math.min(50, limit)) : 10;

  const runStatement = db.prepare(
    `SELECT id, candidate_name, salary, year_of_experience, resume_skills_json, result_json, created_at
     FROM match_runs
     ORDER BY id DESC
     LIMIT ?`
  );
  runStatement.bind([normalizedLimit]);
  const runs = mapRows(runStatement);

  return runs.map((run) => ({
    id: run.id,
    candidateName: run.candidate_name,
    salary: run.salary,
    yearOfExperience: run.year_of_experience,
    resumeSkills: JSON.parse(run.resume_skills_json || '[]'),
    result: JSON.parse(run.result_json || '{}'),
    createdAt: run.created_at
  }));
};

module.exports = {
  getDatabase,
  saveMatchRun,
  getRecentMatchRuns,
  DB_PATH
};
