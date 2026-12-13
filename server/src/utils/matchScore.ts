import { ProficiencyLevel } from "../constants";

// Beginner = 1, Intermediate = 2, Advanced = 3, Expert = 4
export const LEVEL_POINTS: Record<ProficiencyLevel, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
  Expert: 4,
};

export type RequiredSkill = {
  skill_id: number;
  skill_name: string;
  required_level: ProficiencyLevel;
};

export type OwnedSkill = {
  skill_id: number;
  proficiency_level: ProficiencyLevel;
};

export type MatchResult = {
  percentage: number; // e.g. 71.4
  total_required_points: number;
  total_earned_points: number;
  matching_skills: { skill_name: string; required_level: string; employee_level: string }[];
  weaker_skills: { skill_name: string; required_level: string; employee_level: string }[];
  missing_skills: { skill_name: string; required_level: string }[];
};

// Rule-based skill match (no AI, no machine learning):
//   missing skill                -> 0 points
//   employee level below needed  -> the employee's own points (partial credit)
//   employee level meets/exceeds -> the required points (no extra credit)
//   Match Score = earned points / required points x 100
export function calculateMatch(required: RequiredSkill[], owned: OwnedSkill[]): MatchResult {
  const ownedLevels = new Map(owned.map((s) => [s.skill_id, s.proficiency_level]));

  let totalRequired = 0;
  let totalEarned = 0;
  const matching: MatchResult["matching_skills"] = [];
  const weaker: MatchResult["weaker_skills"] = [];
  const missing: MatchResult["missing_skills"] = [];

  for (const skill of required) {
    const requiredPoints = LEVEL_POINTS[skill.required_level];
    totalRequired += requiredPoints;

    const employeeLevel = ownedLevels.get(skill.skill_id);

    if (employeeLevel === undefined) {
      missing.push({ skill_name: skill.skill_name, required_level: skill.required_level });
      continue;
    }

    const employeePoints = LEVEL_POINTS[employeeLevel];

    if (employeePoints >= requiredPoints) {
      totalEarned += requiredPoints;
      matching.push({
        skill_name: skill.skill_name,
        required_level: skill.required_level,
        employee_level: employeeLevel,
      });
    } else {
      totalEarned += employeePoints;
      weaker.push({
        skill_name: skill.skill_name,
        required_level: skill.required_level,
        employee_level: employeeLevel,
      });
    }
  }

  // A job with no required skills cannot be scored (avoids dividing by zero).
  const percentage =
    totalRequired === 0 ? 0 : Math.round((totalEarned / totalRequired) * 1000) / 10;

  return {
    percentage,
    total_required_points: totalRequired,
    total_earned_points: totalEarned,
    matching_skills: matching,
    weaker_skills: weaker,
    missing_skills: missing,
  };
}

