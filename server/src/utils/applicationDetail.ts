import { Db } from "../config/db";
import { AppError } from "./AppError";
import { calculateMatch } from "./matchScore";
import { getEmployeeSkills, getJobSkills } from "./queries";

type Options = {
  // Manager view: only return the application if it is assigned to this manager,
  // and hide the applicant's email and phone.
  forManagerId?: number;
};

// Everything needed to review one application: applicant, job, match score, review.
// Returns null if the application does not exist (or is not visible to this manager).
export async function getApplicationDetail(db: Db, applicationId: number, options: Options = {}) {
  const isManagerView = options.forManagerId !== undefined;

  const params: number[] = [applicationId];
  let managerFilter = "";
  if (isManagerView) {
    params.push(options.forManagerId as number);
    managerFilter = "AND a.assigned_manager_id = $2";
  }

  const result = await db.query(
    `SELECT a.id, a.status, a.applied_at, a.assigned_manager_id, am.name AS assigned_manager_name,
            j.id AS job_id, j.title AS job_title, j.description AS job_description,
            j.status AS job_status, jd.name AS job_department,
            e.id AS employee_id, u.name AS employee_name, u.email AS employee_email,
            e.phone AS employee_phone, e.job_title AS employee_job_title,
            ed.name AS employee_department
     FROM applications a
     JOIN job_postings j ON j.id = a.job_id
     LEFT JOIN departments jd ON jd.id = j.department_id
     JOIN employees e ON e.id = a.employee_id
     JOIN users u ON u.id = e.user_id
     LEFT JOIN departments ed ON ed.id = e.department_id
     LEFT JOIN users am ON am.id = a.assigned_manager_id
     WHERE a.id = $1 ${managerFilter}`,
    params
  );

  const row = result.rows[0];
  if (!row) return null;

  const applicantSkills = await getEmployeeSkills(db, row.employee_id);
  const requiredSkills = await getJobSkills(db, row.job_id);
  const match = calculateMatch(requiredSkills, applicantSkills);

  const reviewResult = await db.query(
    `SELECT r.comments, r.recommendation, r.reviewed_at, m.name AS manager_name
     FROM application_reviews r
     LEFT JOIN users m ON m.id = r.manager_id
     WHERE r.application_id = $1`,
    [applicationId]
  );

  const applicant: Record<string, unknown> = {
    employee_id: row.employee_id,
    name: row.employee_name,
    job_title: row.employee_job_title,
    department: row.employee_department,
    skills: applicantSkills,
  };
  if (!isManagerView) {
    applicant.email = row.employee_email;
    applicant.phone = row.employee_phone;
  }

  return {
    id: row.id,
    status: row.status,
    applied_at: row.applied_at,
    assigned_manager: row.assigned_manager_id
      ? { id: row.assigned_manager_id, name: row.assigned_manager_name }
      : null,
    applicant,
    job: {
      id: row.job_id,
      title: row.job_title,
      department: row.job_department,
      description: row.job_description,
      status: row.job_status,
      required_skills: requiredSkills,
    },
    match,
    review: reviewResult.rows[0] ?? null,
  };
}

export async function getApplicationDetailOrFail(
  db: Db,
  applicationId: number,
  options: Options = {}
) {
  const detail = await getApplicationDetail(db, applicationId, options);
  if (!detail) throw new AppError(404, "Application not found");
  return detail;
}
