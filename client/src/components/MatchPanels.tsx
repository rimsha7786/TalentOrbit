import type { MatchResult, RequiredSkill } from "../types";
import { Card } from "./ui/Card";
import { LevelBadge, SkillMatchBadge } from "./ui/Badges";
import { Alert } from "./ui/Feedback";

// ----- Small bar used in lists -----
export function MatchBar({ percentage }: { percentage: number }) {
  return (
    <div className="match-bar" title={`${percentage}% skill match`}>
      <div className="match-bar-track">
        <div className="match-bar-fill" style={{ width: `${Math.min(percentage, 100)}%` }} />
      </div>
      <span className="match-bar-value">{percentage}%</span>
    </div>
  );
}

// ----- Big circle + counts, used on detail pages -----
export function MatchCard({ match }: { match: MatchResult }) {
  return (
    <Card title="Skill match">
      <div className="match-circle-wrap">
        <div className="match-circle" style={{ ["--percent" as string]: match.percentage }}>
          <div className="match-circle-inner">
            <strong>{match.percentage}%</strong>
            <span>match</span>
          </div>
        </div>
        <ul className="match-counts">
          <li>
            <span className="dot dot-success" /> {match.matching_skills.length} matching
          </li>
          <li>
            <span className="dot dot-warning" /> {match.weaker_skills.length} below required level
          </li>
          <li>
            <span className="dot dot-danger" /> {match.missing_skills.length} missing
          </li>
        </ul>
      </div>
      <p className="muted small">
        Points earned: {match.total_earned_points} of {match.total_required_points}. A missing skill scores 0;
        a skill below the required level counts at its own level.
      </p>
      <Alert type="info">
        This score is only a guide. It never selects or rejects anyone. People make the final decision.
      </Alert>
    </Card>
  );
}

// ----- Table: each required skill, the person's level, and whether it matches -----
export function RequiredSkillsTable({
  requiredSkills,
  match,
  levelColumnLabel,
}: {
  requiredSkills: RequiredSkill[];
  match: MatchResult;
  levelColumnLabel: string; // "Your level" or "Applicant's level"
}) {
  if (requiredSkills.length === 0) {
    return <p className="muted">No required skills were listed for this job.</p>;
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Skill</th>
            <th>Required</th>
            <th>{levelColumnLabel}</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>
          {requiredSkills.map((skill) => {
            const matching = match.matching_skills.find((s) => s.skill_name === skill.skill_name);
            const weaker = match.weaker_skills.find((s) => s.skill_name === skill.skill_name);
            const level = matching?.employee_level ?? weaker?.employee_level;
            return (
              <tr key={skill.skill_id}>
                <td className="cell-strong">{skill.skill_name}</td>
                <td>
                  <LevelBadge level={skill.required_level} />
                </td>
                <td>{level ? <LevelBadge level={level} /> : <span className="muted">Not added</span>}</td>
                <td>
                  <SkillMatchBadge result={matching ? "match" : weaker ? "weaker" : "missing"} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

