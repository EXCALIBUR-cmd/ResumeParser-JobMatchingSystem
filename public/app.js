const jdContainer = document.getElementById('jdContainer');
const resumeText = document.getElementById('resumeText');
const runBtn = document.getElementById('runBtn');
const loadSampleBtn = document.getElementById('loadSampleBtn');
const addJdBtn = document.getElementById('addJdBtn');
const statusEl = document.getElementById('status');
const resultsEl = document.getElementById('results');
const candidateMeta = document.getElementById('candidateMeta');
const resumeSkills = document.getElementById('resumeSkills');
const jobsResult = document.getElementById('jobsResult');
const jsonOutput = document.getElementById('jsonOutput');
const copyBtn = document.getElementById('copyBtn');
const refreshHistoryBtn = document.getElementById('refreshHistoryBtn');
const historyMeta = document.getElementById('historyMeta');
const historyList = document.getElementById('historyList');

let jdCounter = 0;
let lastResultJson = '';

const SAMPLE_JDS = [
  { role: 'Scientific Programmer', file: 'jd_riverside.txt' },
  { role: 'Software Engineer', file: 'jd_capgemini.txt' },
  { role: 'Software Engineer', file: 'jd_sample_03_adobe.txt' },
  { role: 'Software Engineer', file: 'jd_sample_04_astra.txt' },
  { role: 'Software Engineer', file: 'jd_sample_05_lockheed_muos.txt' },
  { role: 'Software Engineer', file: 'jd_sample_06_applied_materials.txt' },
  { role: 'Software Engineer, Infrastructure', file: 'jd_sample_07_meta.txt' },
  { role: 'Software Application Developer / Engineer', file: 'jd_sample_08_accenture_federal.txt' },
  { role: 'Full Stack Software Engineer', file: 'jd_sample_09_spacex.txt' },
  { role: 'Software Engineer', file: 'jd_sample_10_bcore.txt' },
  { role: 'C++ Software Engineer', file: 'jd_sample_11_fisheye.txt' },
  { role: 'Full-Stack Software Engineer', file: 'jd_sample_11b_lockheed_fullstack.txt' },
  { role: 'Software Engineer', file: 'jd_sample_12_bigbear.txt' },
  { role: 'Software Engineer - Mid', file: 'jd_sample_13_mid_swe.txt' },
  { role: 'Software Engineer', file: 'jd_sample_14_altamira.txt' },
  { role: 'Software Engineer (SWE)', file: 'jd_sample_15_swe_poly.txt' }
];

const isLiveServer = (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')
  && window.location.port === '5500';

const apiCandidates = isLiveServer
  ? ['http://localhost:3000/api/match']
  : ['/api/match'];

const historyCandidates = isLiveServer
  ? ['http://localhost:3000/api/history?limit=8']
  : ['/api/history?limit=8'];

const fetchTextWithFallback = async (paths) => {
  for (const path of paths) {
    try {
      const response = await fetch(path);
      if (response.ok) {
        return response.text();
      }
    } catch (error) {
      // continue trying fallback paths
    }
  }

  throw new Error('Unable to load sample files.');
};

const buildSamplePaths = (fileName) => (
  isLiveServer
    ? [`http://localhost:3000/samples/${fileName}`]
    : [`/samples/${fileName}`, `../samples/${fileName}`]
);

const pickRandomItems = (items, count) => {
  const shuffled = [...items].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
};

const setStatus = (text, isError = false) => {
  statusEl.textContent = text;
  statusEl.style.color = isError ? '#ff9ca7' : '#a9b7d9';
};

const createJdCard = (seed = {}) => {
  jdCounter += 1;
  const card = document.createElement('div');
  card.className = 'jd-card';
  card.innerHTML = `
    <div class="role-row">
      <input type="text" class="job-id" placeholder="Job ID (e.g., JD001)" value="${seed.jobId || `JD${String(jdCounter).padStart(3, '0')}`}" />
      <input type="text" class="role" placeholder="Role (e.g., Backend Developer)" value="${seed.role || ''}" />
      <button type="button" class="btn ghost remove">Remove</button>
    </div>
    <textarea class="jd-text" rows="8" placeholder="Paste JD text here...">${seed.text || ''}</textarea>
  `;

  card.querySelector('.remove').addEventListener('click', () => {
    card.remove();
  });

  jdContainer.appendChild(card);
};

const getJds = () => {
  const cards = [...jdContainer.querySelectorAll('.jd-card')];
  return cards
    .map((card) => ({
      jobId: card.querySelector('.job-id').value.trim(),
      role: card.querySelector('.role').value.trim(),
      text: card.querySelector('.jd-text').value.trim()
    }))
    .filter((jd) => jd.text);
};

const renderMeta = (label, value) => `
  <div class="meta">
    <div class="label">${label}</div>
    <div>${value ?? '-'}</div>
  </div>
`;

const renderResult = (data) => {
  candidateMeta.innerHTML = [
    renderMeta('Name', data.name),
    renderMeta('Salary', data.salary || '-'),
    renderMeta('Years of Experience', data.yearOfExperience)
  ].join('');

  resumeSkills.innerHTML = (data.resumeSkills || [])
    .map((skill) => `<span class="chip">${skill}</span>`)
    .join('');

  jobsResult.innerHTML = (data.matchingJobs || []).map((job) => {
    const skillsHtml = (job.skillsAnalysis || []).map((item) => `
      <div class="skill-row">
        <span>${item.skill}</span>
        <span class="badge ${item.presentInResume ? 'ok' : 'no'}">${item.presentInResume ? 'Present' : 'Missing'}</span>
      </div>
    `).join('');

    return `
      <article class="job-card">
        <div class="row between center">
          <h3>${job.role} <small>(${job.jobId})</small></h3>
          <strong>${job.matchingScore}%</strong>
        </div>
        <p>${job.aboutRole || ''}</p>
        <div class="score-wrap">
          <div class="score-track">
            <div class="score-bar" style="width: ${Math.max(0, Math.min(100, job.matchingScore))}%"></div>
          </div>
        </div>
        <div>${skillsHtml}</div>
      </article>
    `;
  }).join('');

  lastResultJson = JSON.stringify(data, null, 2);
  jsonOutput.textContent = lastResultJson;
  resultsEl.classList.remove('hidden');
};

const renderHistory = (payload) => {
  historyMeta.textContent = payload.databasePath
    ? `Stored in: ${payload.databasePath}`
    : 'No database information available.';

  if (!payload.items || !payload.items.length) {
    historyList.innerHTML = '<div class="history-empty">No saved analyses yet.</div>';
    return;
  }

  historyList.innerHTML = payload.items.map((item) => {
    const bestScore = Math.max(...((item.result?.matchingJobs || []).map((job) => Number(job.matchingScore) || 0)), 0);
    return `
      <article class="history-card">
        <div class="row between center">
          <strong>${item.candidateName || 'Unknown Candidate'}</strong>
          <span class="history-date">${item.createdAt}</span>
        </div>
        <div class="history-subline">${item.resumeSkills.length} resume skills • Best match ${bestScore}%</div>
      </article>
    `;
  }).join('');
};

const loadHistory = async () => {
  let lastError = 'Unable to load history.';

  for (const endpoint of historyCandidates) {
    try {
      const response = await fetch(endpoint);
      const data = await response.json();

      if (!response.ok) {
        lastError = data.error || lastError;
        continue;
      }

      renderHistory(data);
      return;
    } catch (error) {
      lastError = error.message;
    }
  }

  historyMeta.textContent = 'History unavailable.';
  historyList.innerHTML = `<div class="history-empty">${lastError}</div>`;
};

const runAnalysis = async () => {
  const resume = resumeText.value.trim();
  const jds = getJds();

  if (!resume) {
    setStatus('Please paste resume text first.', true);
    return;
  }

  if (!jds.length) {
    setStatus('Please add at least one JD.', true);
    return;
  }

  setStatus('Analyzing...');
  runBtn.disabled = true;

  try {
    let data;
    let success = false;
    let lastError = 'Request failed';

    for (const endpoint of apiCandidates) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText: resume, jds })
        });

        data = await response.json();
        if (!response.ok) {
          lastError = data.error || 'Request failed';
          continue;
        }

        success = true;
        break;
      } catch (error) {
        lastError = error.message;
      }
    }

    if (!success) {
      throw new Error(lastError || 'Unable to reach API. Start node src/server.js and refresh the page.');
    }

    renderResult(data);
    loadHistory();
    setStatus('Analysis complete.');
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    runBtn.disabled = false;
  }
};

const loadSampleData = async () => {
  setStatus('Loading sample data...');

  const selectedSamples = pickRandomItems(SAMPLE_JDS, 3);

  const [resume, ...sampleTexts] = await Promise.all([
    fetchTextWithFallback(buildSamplePaths('resume_john_doe.txt')),
    ...selectedSamples.map((sample) => fetchTextWithFallback(buildSamplePaths(sample.file)))
  ]);

  resumeText.value = resume;
  jdContainer.innerHTML = '';
  jdCounter = 0;

  selectedSamples.forEach((sample, index) => {
    createJdCard({
      jobId: `JD${String(index + 1).padStart(3, '0')}`,
      role: sample.role,
      text: sampleTexts[index]
    });
  });

  setStatus(`Loaded ${selectedSamples.length} random JD samples. Click Analyze Match.`);
};

copyBtn.addEventListener('click', async () => {
  if (!lastResultJson) {
    setStatus('No JSON to copy yet.', true);
    return;
  }

  await navigator.clipboard.writeText(lastResultJson);
  setStatus('JSON copied to clipboard.');
});

addJdBtn.addEventListener('click', () => createJdCard());
runBtn.addEventListener('click', runAnalysis);
loadSampleBtn.addEventListener('click', loadSampleData);
refreshHistoryBtn.addEventListener('click', loadHistory);

createJdCard();
loadHistory();
setStatus('Ready. Paste data or load samples.');
