import assert from "node:assert/strict";
import { calculateMatch, RequiredSkill } from "../utils/matchScore";

// npm run test:match  -> checks the skill-matching formula with known examples.

const html: RequiredSkill = { skill_id: 1, skill_name: "HTML", required_level: "Advanced" };
const css: RequiredSkill = { skill_id: 2, skill_name: "CSS", required_level: "Intermediate" };
const react: RequiredSkill = { skill_id: 3, skill_name: "React", required_level: "Intermediate" };

// Example from the project specification: 5 / 7 = 71.4%
{
  const result = calculateMatch(
    [html, css, react],
    [
      { skill_id: 1, proficiency_level: "Advanced" },
      { skill_id: 2, proficiency_level: "Intermediate" },
    ]
  );
  assert.equal(result.total_required_points, 7);
  assert.equal(result.total_earned_points, 5);
  assert.equal(result.percentage, 71.4);
  assert.deepEqual(result.matching_skills.map((s) => s.skill_name), ["HTML", "CSS"]);
  assert.deepEqual(result.missing_skills.map((s) => s.skill_name), ["React"]);
  assert.equal(result.weaker_skills.length, 0);
}

// Below the required level -> partial credit (Beginner CSS = 1 of 2 points): (3 + 1) / (3 + 2)
{
  const result = calculateMatch([html, css], [
    { skill_id: 1, proficiency_level: "Advanced" },
    { skill_id: 2, proficiency_level: "Beginner" },
  ]);
  assert.equal(result.percentage, 80); // 4 / 5
  assert.deepEqual(result.weaker_skills.map((s) => s.skill_name), ["CSS"]);
}

// Exceeding the requirement gives no extra points
{
  const result = calculateMatch([css], [{ skill_id: 2, proficiency_level: "Expert" }]);
  assert.equal(result.percentage, 100);
  assert.equal(result.total_earned_points, 2);
}

// No matching skills at all -> 0%
{
  const result = calculateMatch([html, css, react], []);
  assert.equal(result.percentage, 0);
  assert.equal(result.missing_skills.length, 3);
}

// A job with no required skills cannot be scored (no division by zero)
{
  const result = calculateMatch([], [{ skill_id: 1, proficiency_level: "Expert" }]);
  assert.equal(result.percentage, 0);
}

console.log("matchScore: all tests passed");
