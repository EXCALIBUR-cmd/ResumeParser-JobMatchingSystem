const fs = require('fs');
const path = require('path');
const { parseResume } = require('./parsers/resumeParser');
const { parseJobDescription } = require('./parsers/jdParser');
const { matchResumeToJobs } = require('./matcher');

const readFileSafe = (filePath) => fs.readFileSync(path.resolve(filePath), 'utf8');

const parseArgs = (argv) => {
  const args = { resume: null, jds: [], output: null };

  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];

    if (token === '--resume') {
      args.resume = argv[i + 1];
      i += 1;
    } else if (token === '--jd') {
      args.jds.push(argv[i + 1]);
      i += 1;
    } else if (token === '--output') {
      args.output = argv[i + 1];
      i += 1;
    }
  }

  return args;
};

const inferRoleFromFileName = (filePath, fallbackId) => {
  const base = path.basename(filePath, path.extname(filePath));
  const cleaned = base.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return `Role ${fallbackId}`;
  return cleaned
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

const run = () => {
  const args = parseArgs(process.argv);

  if (!args.resume || !args.jds.length) {
    // eslint-disable-next-line no-console
    console.error('Usage: node src/index.js --resume <resume.txt> --jd <jd1.txt> [--jd <jd2.txt>] [--output <output.json>]');
    process.exit(1);
  }

  const resumeText = readFileSafe(args.resume);
  const resumeData = parseResume(resumeText);

  const jobs = args.jds.map((jdPath, index) => {
    const jdText = readFileSafe(jdPath);
    return parseJobDescription(`JD${String(index + 1).padStart(3, '0')}`, inferRoleFromFileName(jdPath, index + 1), jdText);
  });

  const result = matchResumeToJobs(resumeData, jobs);
  const output = JSON.stringify(result, null, 2);

  if (args.output) {
    fs.writeFileSync(path.resolve(args.output), output, 'utf8');
  }

  // eslint-disable-next-line no-console
  console.log(output);
};

run();
