import type { ProficiencyLevel, Role } from "../../types";
import { roleLabel } from "../../utils/format";

type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "purple" | "navy";

function Badge({ tone, children }: { tone: Tone; children: string }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

// One badge for every status in the app (application, job and recommendation).
const STATUS_TONES: Record<string, Tone> = {
  Submitted: "info",
  "Under Review": "warning",
  Selected: "success",
  Rejected: "danger",
  Draft: "neutral",
  Published: "success",
  Closed: "neutral",
  Recommended: "success",
  "Not Recommended": "danger",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONES[status] ?? "neutral"}>{status}</Badge>;
}

const LEVEL_TONES: Record<ProficiencyLevel, Tone> = {
  Beginner: "neutral",
  Intermediate: "info",
  Advanced: "purple",
  Expert: "navy",
};

export function LevelBadge({ level }: { level: string }) {
  return <Badge tone={LEVEL_TONES[level as ProficiencyLevel] ?? "neutral"}>{level}</Badge>;
}

export function RoleBadge({ role }: { role: Role }) {
  const tone: Tone = role === "HR_ADMIN" ? "navy" : role === "MANAGER" ? "purple" : "info";
  return <Badge tone={tone}>{roleLabel(role)}</Badge>;
}

// Result of comparing one required skill with the employee's skills.
export function SkillMatchBadge({ result }: { result: "match" | "weaker" | "missing" }) {
  if (result === "match") return <Badge tone="success">Matches</Badge>;
  if (result === "weaker") return <Badge tone="warning">Below required</Badge>;
  return <Badge tone="danger">Missing</Badge>;
}
