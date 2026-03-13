const analyzeSkills = (jdSkills, resumeSkills) => {
  const resumeSkillSet = new Set((resumeSkills || []).map((skill) => skill.toLowerCase()));

  return (jdSkills || []).map((skill) => ({
    skill,
    presentInResume: resumeSkillSet.has(skill.toLowerCase())
  }));
};

const calculateMatchingScore = (skillsAnalysis) => {
  if (!skillsAnalysis || !skillsAnalysis.length) return 0;

  const matchedCount = skillsAnalysis.filter((item) => item.presentInResume).length;
  return Number(((matchedCount / skillsAnalysis.length) * 100).toFixed(2));
};

const matchResumeToJobs = (resumeData, jobs) => {
  const matchingJobs = jobs.map((job) => {
    const skillsAnalysis = analyzeSkills(job.jdSkills, resumeData.resumeSkills);

    return {
      jobId: job.jobId,
      role: job.role,
      aboutRole: job.aboutRole,
      skillsAnalysis,
      matchingScore: calculateMatchingScore(skillsAnalysis)
    };
  });

  return {
    name: resumeData.name,
    salary: resumeData.salary,
    yearOfExperience: resumeData.yearOfExperience,
    resumeSkills: resumeData.resumeSkills,
    matchingJobs
  };
};

module.exports = {
  analyzeSkills,
  calculateMatchingScore,
  matchResumeToJobs
};
