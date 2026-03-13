const SKILL_DICTIONARY = [
  { canonical: 'Java', aliases: ['java', 'core java'] },
  { canonical: 'Spring Boot', aliases: ['spring boot', 'springboot'] },
  { canonical: 'MySQL', aliases: ['mysql'] },
  { canonical: 'Python', aliases: ['python'] },
  { canonical: 'React', aliases: ['react', 'reactjs', 'react.js'] },
  { canonical: 'Angular', aliases: ['angular', 'angularjs'] },
  { canonical: 'Docker', aliases: ['docker', 'containerization'] },
  { canonical: 'Kubernetes', aliases: ['kubernetes', 'k8s'] },
  { canonical: 'Kafka', aliases: ['kafka'] },
  { canonical: 'Microservices', aliases: ['microservices', 'micro services'] },
  { canonical: 'REST API', aliases: ['rest api', 'restful api', 'api development'] },
  { canonical: 'SQL Server', aliases: ['sql server', 'microsoft sql server', 'mssql'] },
  { canonical: 'DB2', aliases: ['db2', 'udbdb2', 'udb db2'] },
  { canonical: 'NoSQL', aliases: ['nosql', 'no sql'] },
  { canonical: 'Linux', aliases: ['linux', 'unix', 'unix-like systems'] },
  { canonical: 'C', aliases: [' c ', ' c,', ' c++', 'language c'] },
  { canonical: 'C++', aliases: ['c++'] },
  { canonical: 'Fortran', aliases: ['fortran'] },
  { canonical: 'Shell Scripting', aliases: ['shell scripting', 'unix shell scripting', 'bash'] },
  { canonical: 'Git', aliases: ['git', 'version control'] },
  { canonical: 'SDLC', aliases: ['sdlc', 'software development lifecycle'] },
  { canonical: 'MPI', aliases: ['mpi'] },
  { canonical: 'OpenMP', aliases: ['openmp'] },
  { canonical: 'Windows', aliases: ['windows'] },
  { canonical: 'Linear Algebra', aliases: ['linear algebra'] },
  { canonical: 'Numerical Algorithms', aliases: ['numerical algorithms', 'numerical solutions techniques'] },
  { canonical: 'Azure', aliases: ['azure'] },
  { canonical: 'DevOps', aliases: ['devops'] },
  { canonical: 'CI/CD', aliases: ['cicd', 'ci/cd', 'jenkins', 'teamcity'] },
  { canonical: 'Machine Learning', aliases: ['machine learning', 'ml', 'aiml', 'ai/ml'] },
  { canonical: 'HPC', aliases: ['high performance computing', 'hpc'] },
  { canonical: 'Software Engineering', aliases: ['software engineering'] },
  { canonical: 'Distributed Systems', aliases: ['distributed platforms', 'distributed systems'] },
  { canonical: 'Financial Domain', aliases: ['core banking', 'wealth management', 'financial domain'] }
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const aliasToPattern = (alias) => {
  const normalizedAlias = alias.trim();

  if (normalizedAlias === ' c ') {
    return /(?:^|[^a-zA-Z0-9+#])c(?:[^a-zA-Z0-9+#]|$)/i;
  }

  return new RegExp(`(?:^|[^a-zA-Z0-9+#])${escapeRegex(normalizedAlias)}(?:[^a-zA-Z0-9+#]|$)`, 'i');
};

const extractSkillsFromText = (text) => {
  if (!text) return [];

  const found = new Set();

  for (const skill of SKILL_DICTIONARY) {
    for (const alias of skill.aliases) {
      const pattern = aliasToPattern(alias);
      if (pattern.test(` ${text} `)) {
        found.add(skill.canonical);
        break;
      }
    }
  }

  return [...found].sort((a, b) => a.localeCompare(b));
};

module.exports = {
  SKILL_DICTIONARY,
  extractSkillsFromText
};
