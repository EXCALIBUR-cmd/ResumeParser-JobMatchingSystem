const http = require('http');
const fs = require('fs');
const path = require('path');
const { parseResume } = require('./parsers/resumeParser');
const { parseJobDescription } = require('./parsers/jdParser');
const { matchResumeToJobs } = require('./matcher');
const { getDatabase, saveMatchRun, getRecentMatchRuns, DB_PATH } = require('./db');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const SAMPLES_DIR = path.join(__dirname, '..', 'samples');

const contentTypeByExt = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png'
};

const sendJson = (res, statusCode, payload) => {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
};

const readBody = (req) => new Promise((resolve, reject) => {
  let raw = '';
  req.on('data', (chunk) => {
    raw += chunk;
    if (raw.length > 5 * 1024 * 1024) {
      reject(new Error('Request body too large'));
      req.destroy();
    }
  });
  req.on('end', () => resolve(raw));
  req.on('error', reject);
});

const handleMatch = async (req, res) => {
  try {
    const raw = await readBody(req);
    const data = JSON.parse(raw || '{}');

    const resumeText = typeof data.resumeText === 'string' ? data.resumeText : '';
    const jds = Array.isArray(data.jds) ? data.jds : [];

    if (!resumeText.trim()) {
      sendJson(res, 400, { error: 'resumeText is required' });
      return;
    }

    if (!jds.length) {
      sendJson(res, 400, { error: 'At least one JD is required in jds[]' });
      return;
    }

    const resumeData = parseResume(resumeText);
    const parsedJobs = jds
      .filter((jd) => jd && typeof jd.text === 'string' && jd.text.trim())
      .map((jd, index) => {
        const fallbackId = `JD${String(index + 1).padStart(3, '0')}`;
        return parseJobDescription(
          jd.jobId || fallbackId,
          jd.role || `Role ${index + 1}`,
          jd.text
        );
      });

    const result = matchResumeToJobs(resumeData, parsedJobs);
    const persistedRunId = await saveMatchRun({
      resumeText,
      resumeData,
      parsedJobs,
      result,
      rawJds: jds
    });

    result.persistedRunId = persistedRunId;
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, 500, { error: error.message || 'Internal server error' });
  }
};

const handleHistory = async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const limit = Number.parseInt(url.searchParams.get('limit') || '8', 10);
    const history = await getRecentMatchRuns(limit);
    sendJson(res, 200, { items: history, databasePath: DB_PATH });
  } catch (error) {
    sendJson(res, 500, { error: error.message || 'Internal server error' });
  }
};

const serveStatic = (req, res) => {
  const requested = req.url === '/' ? 'index.html' : decodeURIComponent(req.url).replace(/^\/+/, '');
  const safePath = path.normalize(requested).replace(/^([.][.][/\\])+/, '');

  const baseDir = safePath.startsWith('samples/') ? SAMPLES_DIR : PUBLIC_DIR;
  const relativePath = safePath.startsWith('samples/') ? safePath.replace(/^samples\//, '') : safePath;
  const filePath = path.join(baseDir, relativePath);

  if (!filePath.startsWith(baseDir)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        sendJson(res, 404, { error: 'Not found' });
      } else {
        sendJson(res, 500, { error: 'Unable to read file' });
      }
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = contentTypeByExt[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': content.length
    });
    res.end(content);
  });
};

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/api/match') {
    handleMatch(req, res);
    return;
  }

  if (req.method === 'GET' && req.url.startsWith('/api/history')) {
    handleHistory(req, res);
    return;
  }

  if (req.method === 'GET' && req.url === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET') {
    serveStatic(req, res);
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed' });
});

getDatabase()
  .then(() => {
    server.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`Frontend available at http://localhost:${PORT}`);
      // eslint-disable-next-line no-console
      console.log(`SQLite database ready at ${DB_PATH}`);
    });
  })
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error(`Failed to initialize database: ${error.message}`);
    process.exit(1);
  });
