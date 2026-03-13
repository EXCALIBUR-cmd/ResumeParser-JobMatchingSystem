# Rule-Based Resume Parsing and Job Matching System

This project implements a **rule-based** Resume Parsing and Job Matching System in **Node.js** without any LLMs or generative AI APIs.

## Features

- Extracts from Job Description (JD):
  - Salary
  - Years of Experience
  - Skills
  - Required Skills
  - Optional Skills
  - About Role summary
- Extracts from Resume:
  - Name
  - Salary
  - Years of Experience (explicit or computed from date ranges)
  - Resume skills
- Skill mapping with highlighting:
  - `{ "skill": "Java", "presentInResume": true }`
- Matching score:
  - `Matching Score = (Matched JD Skills / Total JD Skills) * 100`

## Tech Constraints Compliance

- No OpenAI / Gemini / Claude / AI parsing APIs used.
- Uses only deterministic rule-based logic (regex + dictionary matching).

## Project Structure

- `src/skillDictionary.js` - skill dictionary + alias matching
- `src/parsers/jdParser.js` - JD extraction logic
- `src/parsers/resumeParser.js` - Resume extraction logic
- `src/matcher.js` - skill analysis + matching score
- `src/index.js` - CLI runner
- `src/server.js` - lightweight API + static frontend server
- `src/db.js` - SQLite persistence layer for saved analyses
- `public/` - frontend UI files
- `data/` - generated SQLite database files
- `samples/` - sample resume and JD inputs

## How to Run

Prerequisite: Node.js 18+

Install dependencies:

```bash
npm install
```

```bash
node src/index.js --resume samples/resume_john_doe.txt --jd samples/jd_riverside.txt --jd samples/jd_capgemini.txt --output samples/output.json
```

The command prints JSON and also writes output to `samples/output.json`.

Additional JD samples are available in `samples/`:
- `jd_sample_03_adobe.txt`
- `jd_sample_04_astra.txt`
- `jd_sample_05_lockheed_muos.txt`
- `jd_sample_06_applied_materials.txt`
- `jd_sample_07_meta.txt`
- `jd_sample_08_accenture_federal.txt`
- `jd_sample_09_spacex.txt`
- `jd_sample_10_bcore.txt`
- `jd_sample_11_fisheye.txt`
- `jd_sample_11b_lockheed_fullstack.txt`
- `jd_sample_12_bigbear.txt`
- `jd_sample_13_mid_swe.txt`
- `jd_sample_14_altamira.txt`
- `jd_sample_15_swe_poly.txt`

## Frontend (Fabulous UI)

Run the web app:

```bash
npm start
```

Then open:

```text
http://localhost:3000
```

Use **Load Sample Data** and click **Analyze Match**.

## API Endpoints

- `POST /api/match` - parse resume + JDs, compute matches, and persist the run to SQLite
- `GET /api/history?limit=8` - fetch recent persisted analyses

## Database Integration

- Persistence is implemented with SQLite using `sql.js`
- Database file path: `data/app.sqlite`
- Each analysis run stores:
  - candidate summary
  - resume text and extracted resume skills
  - matching result JSON
  - per-job score and skill analysis

The frontend includes a **Recent Analyses** panel powered by the database.

## Docker Support

Build the container:

```bash
docker build -t resume-matcher .
```

Run the container:

```bash
docker run -p 3000:3000 resume-matcher
```

Then open:

```text
http://localhost:3000
```

## Expected Output Format

```json
{
  "name": "John Doe",
  "salary": "18 LPA",
  "yearOfExperience": 8.7,
  "resumeSkills": ["Java", "Spring Boot"],
  "matchingJobs": [
    {
      "jobId": "JD001",
      "role": "Backend Developer",
      "aboutRole": "Responsible for backend development.",
      "skillsAnalysis": [
        { "skill": "Java", "presentInResume": true },
        { "skill": "Kafka", "presentInResume": false }
      ],
      "matchingScore": 50
    }
  ]
}
```

## Notes on Extraction

- Salary supports patterns like:
  - `12 LPA`
  - `CTC: ₹10,00,000 per annum`
  - `$180,000 - $220,000`
- Experience supports:
  - `4 years of experience`
  - `5+ years`
  - `Fresher`, `Entry-Level`
  - Date ranges in resume, e.g. `Jan 2020 - Present`
