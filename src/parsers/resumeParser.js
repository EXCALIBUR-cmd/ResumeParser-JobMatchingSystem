const { extractSkillsFromText } = require('../skillDictionary');
const { extractSalary, extractExperience } = require('./jdParser');

const normalizeWhitespace = (text) => (text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();

const extractName = (resumeText) => {
  const text = normalizeWhitespace(resumeText);
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);

  const explicitNameLine = lines.find((line) => /^name\s*:/i.test(line));
  if (explicitNameLine) {
    return explicitNameLine.split(':').slice(1).join(':').trim();
  }

  const firstLine = lines[0] || 'Unknown Candidate';
  const simpleNamePattern = /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}$/;
  return simpleNamePattern.test(firstLine) ? firstLine : 'Unknown Candidate';
};

const parseDateToken = (token) => {
  const cleaned = token.toLowerCase().trim();
  if (/present|current|now/.test(cleaned)) {
    const today = new Date();
    return { year: today.getUTCFullYear(), month: today.getUTCMonth() + 1 };
  }

  const monthMap = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
  };

  const monthMatch = cleaned.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{4})/i);
  if (monthMatch) {
    return { year: parseInt(monthMatch[2], 10), month: monthMap[monthMatch[1].slice(0, 3)] };
  }

  const yearMatch = cleaned.match(/(19|20)\d{2}/);
  if (yearMatch) {
    return { year: parseInt(yearMatch[0], 10), month: 1 };
  }

  return null;
};

const calculateExperienceFromDateRanges = (resumeText) => {
  const text = normalizeWhitespace(resumeText);
  const dateRangePattern = /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?\s*(?:19|20)\d{2})\s*[-–to]{1,3}\s*((?:present|current|now)|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?\s*(?:19|20)\d{2})/gi;

  const ranges = [];
  let match = dateRangePattern.exec(text);

  while (match) {
    const start = parseDateToken(match[1]);
    const end = parseDateToken(match[2]);

    if (start && end) {
      const startMonths = (start.year * 12) + start.month;
      const endMonths = (end.year * 12) + end.month;

      if (endMonths >= startMonths) {
        ranges.push([startMonths, endMonths]);
      }
    }

    match = dateRangePattern.exec(text);
  }

  if (!ranges.length) return null;

  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [ranges[0]];

  for (let i = 1; i < ranges.length; i += 1) {
    const [currentStart, currentEnd] = ranges[i];
    const last = merged[merged.length - 1];

    if (currentStart <= last[1]) {
      last[1] = Math.max(last[1], currentEnd);
    } else {
      merged.push([currentStart, currentEnd]);
    }
  }

  const totalMonths = merged.reduce((sum, [start, end]) => sum + (end - start), 0);
  return Number((totalMonths / 12).toFixed(1));
};

const parseResume = (resumeText) => {
  const name = extractName(resumeText);
  const salary = extractSalary(resumeText);
  const explicitExperience = extractExperience(resumeText);
  const calculatedExperience = calculateExperienceFromDateRanges(resumeText);
  const yearOfExperience = explicitExperience ?? calculatedExperience ?? 0;

  return {
    name,
    salary,
    yearOfExperience,
    resumeSkills: extractSkillsFromText(resumeText)
  };
};

module.exports = {
  parseResume,
  extractName,
  calculateExperienceFromDateRanges
};
