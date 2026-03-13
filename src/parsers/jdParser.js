const { extractSkillsFromText } = require('../skillDictionary');

const normalizeWhitespace = (text) => (text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');

const extractSalary = (jdText) => {
  const text = normalizeWhitespace(jdText);

  const salaryPatterns = [
    /(salary|ctc|compensation|global comp|base compensation range)\s*[:\-]?\s*(₹|rs\.?|inr|\$)?\s*([\d,]+(?:\.\d+)?)\s*(lpa|lakhs?|lac|per annum|annum|pa|k)?(?:\s*[-to]+\s*(₹|rs\.?|inr|\$)?\s*([\d,]+(?:\.\d+)?)\s*(lpa|lakhs?|lac|per annum|annum|pa|k)?)?/i,
    /(₹|rs\.?|inr|\$)\s*([\d,]+(?:\.\d+)?)\s*(lpa|lakhs?|lac|per annum|annum|pa|k)?\s*[-to]+\s*(₹|rs\.?|inr|\$)?\s*([\d,]+(?:\.\d+)?)\s*(lpa|lakhs?|lac|per annum|annum|pa|k)?/i,
    /(₹|rs\.?|inr|\$)\s*([\d,]+(?:\.\d+)?)\s*(lpa|lakhs?|lac|per annum|annum|pa|k)/i
  ];

  for (const pattern of salaryPatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[0].replace(/\s+/g, ' ').trim();
    }
  }

  return null;
};

const extractExperience = (jdText) => {
  const text = normalizeWhitespace(jdText);
  const lowerText = text.toLowerCase();

  if (/\b(fresher|entry[-\s]?level|0\+\s*years?)\b/i.test(lowerText)) {
    return 0;
  }

  const values = [];

  const plusPattern = /(\d+(?:\.\d+)?)\s*\+?\s*years?\s+of\s+experience/gi;
  let match = plusPattern.exec(text);
  while (match) {
    values.push(parseFloat(match[1]));
    match = plusPattern.exec(text);
  }

  const genericYearsPattern = /(\d+(?:\.\d+)?)\s*\+?\s*years?/gi;
  match = genericYearsPattern.exec(text);
  while (match) {
    const value = parseFloat(match[1]);
    if (value <= 40) values.push(value);
    match = genericYearsPattern.exec(text);
  }

  const rangePattern = /(\d+(?:\.\d+)?)\s*[-–to]{1,3}\s*(\d+(?:\.\d+)?)\s*years?/gi;
  match = rangePattern.exec(text);
  while (match) {
    const start = parseFloat(match[1]);
    const end = parseFloat(match[2]);
    if (start <= 40 && end <= 40) values.push(Math.max(start, end));
    match = rangePattern.exec(text);
  }

  if (!values.length) {
    return null;
  }

  return Math.max(...values);
};

const extractSectionText = (text, sectionHeaders) => {
  const lines = text.split('\n');
  const lowerHeaders = sectionHeaders.map((header) => header.toLowerCase());
  let startIdx = -1;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].toLowerCase().trim();
    if (lowerHeaders.some((header) => line.includes(header))) {
      startIdx = i;
      break;
    }
  }

  if (startIdx === -1) return '';

  const buffer = [];
  for (let i = startIdx + 1; i < lines.length; i += 1) {
    const current = lines[i].trim();
    if (!current) {
      if (buffer.length > 0) break;
      continue;
    }

    const isNextHeading = /^[A-Z][A-Za-z\s]{2,}:?$/.test(current) || /^(responsibilities|qualifications|required qualifications|desired qualifications|about role|job description|closing statement)$/i.test(current);
    if (isNextHeading && buffer.length > 0) break;

    buffer.push(current);
  }

  return buffer.join(' ');
};

const extractAboutRole = (jdText) => {
  const text = normalizeWhitespace(jdText);

  const aboutRoleSection = extractSectionText(text, ['position overview', 'job description', 'about role']);
  if (aboutRoleSection) {
    return aboutRoleSection.slice(0, 400).trim();
  }

  const firstParagraph = text.split('\n\n')[0] || '';
  return firstParagraph.slice(0, 400).trim();
};

const splitRequiredOptionalSkills = (jdText) => {
  const text = normalizeWhitespace(jdText);
  const requiredText = [
    extractSectionText(text, ['required qualifications', 'must have', 'requirements']),
    extractSectionText(text, ['job responsibilities', 'responsibilities'])
  ].join(' ');

  const optionalText = [
    extractSectionText(text, ['desired qualifications', 'good to have', 'preferred qualifications']),
    extractSectionText(text, ['nice to have'])
  ].join(' ');

  const requiredSkills = extractSkillsFromText(requiredText);
  const optionalSkills = extractSkillsFromText(optionalText).filter((skill) => !requiredSkills.includes(skill));
  const allSkills = extractSkillsFromText(text);

  return {
    allSkills,
    requiredSkills: requiredSkills.length ? requiredSkills : allSkills,
    optionalSkills
  };
};

const parseJobDescription = (jobId, role, jdText) => {
  const { allSkills, requiredSkills, optionalSkills } = splitRequiredOptionalSkills(jdText);

  return {
    jobId,
    role,
    salary: extractSalary(jdText),
    yearOfExperience: extractExperience(jdText),
    aboutRole: extractAboutRole(jdText),
    jdSkills: allSkills,
    requiredSkills,
    optionalSkills
  };
};

module.exports = {
  parseJobDescription,
  extractSalary,
  extractExperience
};
