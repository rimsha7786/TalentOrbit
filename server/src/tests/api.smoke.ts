// npm run test:api
// Runs the whole workflow from the specification against a RUNNING server
// (npm run dev in another terminal, database set up and seeded), and checks the
// security rules. It creates fresh test data each time, so it can be repeated.

const BASE = process.env.API_URL ?? "http://localhost:4000";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

let passed = 0;
let failed = 0;

async function call(method: string, path: string, token?: string, body?: unknown) {
  const response = await fetch(BASE + path, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data: Json = await response.json().catch(() => null);
  return { status: response.status, data };
}

function check(name: string, condition: boolean, details?: unknown) {
  if (condition) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    console.log(`  FAIL  ${name}`, details !== undefined ? JSON.stringify(details) : "");
  }
}

async function login(email: string, password: string) {
  const { status, data } = await call("POST", "/api/auth/login", undefined, { email, password });
  if (status !== 200) throw new Error(`Login failed for ${email}. Did you run npm run db:seed?`);
  return data.token as string;
}

async function main() {
  const stamp = Date.now();

  console.log("\n1. Health and login");
  check("health check works", (await call("GET", "/api/health")).data?.server === "ok");
  const hr = await login("hr@talentorbit.test", "Hr@12345");
  const manager = await login("manager@talentorbit.test", "Manager@123");
  const demoEmployee = await login("employee@talentorbit.test", "Employee@123");
  check("3 demo accounts can log in", Boolean(hr && manager && demoEmployee));
  check(
    "wrong password -> 401",
    (await call("POST", "/api/auth/login", undefined, { email: "hr@talentorbit.test", password: "Wrong@1234" })).status === 401
  );
  check("no token -> 401", (await call("GET", "/api/employee/dashboard")).status === 401);
  check("fake token -> 401", (await call("GET", "/api/employee/dashboard", "abc.def.ghi")).status === 401);

  console.log("\n2. Registration is Employee-only");
  const email = `test.${stamp}@talentorbit.test`;
  const register = await call("POST", "/api/auth/register", undefined, {
    name: "Test Employee",
    email,
    password: "Test@12345",
    confirm_password: "Test@12345",
    role: "HR_ADMIN", // an attacker trying to pick a role
  });
  check("register -> 201", register.status === 201, register.data);
  check("role is forced to EMPLOYEE", register.data?.user?.role === "EMPLOYEE", register.data);
  check("no password hash in response", !JSON.stringify(register.data).includes("password"));
  check("duplicate email -> 409", (await call("POST", "/api/auth/register", undefined, { name: "Test", email, password: "Test@12345" })).status === 409);
  check("weak password -> 400", (await call("POST", "/api/auth/register", undefined, { name: "Test", email: `x${stamp}@t.test`, password: "short" })).status === 400);
  check("invalid email -> 400", (await call("POST", "/api/auth/register", undefined, { name: "Test", email: "nope", password: "Test@12345" })).status === 400);
  const employee = register.data.token as string;
  const me = await call("GET", "/api/auth/me", employee);
  check("GET /auth/me works", me.data?.user?.email === email);

  console.log("\n3. Role-based access");
  check("employee -> HR route = 403", (await call("GET", "/api/hr/dashboard", employee)).status === 403);
  check("employee -> manager route = 403", (await call("GET", "/api/manager/dashboard", employee)).status === 403);
  check("manager -> HR route = 403", (await call("GET", "/api/hr/jobs", manager)).status === 403);
  check("manager -> employee route = 403", (await call("GET", "/api/employee/jobs", manager)).status === 403);
  check("HR -> employee route = 403", (await call("GET", "/api/employee/dashboard", hr)).status === 403);
  check("employee cannot create accounts = 403", (await call("POST", "/api/hr/users", employee, { name: "X Y", email: `y${stamp}@t.test`, password: "Test@12345", role: "HR_ADMIN" })).status === 403);

  console.log("\n4. HR creates a vacancy");
  const departments = (await call("GET", "/api/departments", hr)).data.departments as Json[];
  const departmentId = departments.find((d) => d.name === "Software Engineering").id;
  const jobBody = {
    title: `Frontend Developer ${stamp}`,
    department_id: departmentId,
    description: "Build the user interface of our internal tools.",
    skills: [
      { skill_name: "HTML", required_level: "Advanced" },
      { skill_name: "CSS", required_level: "Intermediate" },
      { skill_name: "React", required_level: "Intermediate" },
    ],
  };
  const created = await call("POST", "/api/hr/jobs", hr, jobBody);
  check("create job (Draft) -> 201", created.status === 201 && created.data.job.status === "Draft", created.data);
  const jobId = created.data.job.id as number;
  check("employee cannot see Draft job", (await call("GET", `/api/employee/jobs/${jobId}`, employee)).status === 404);
  check("invalid skill level -> 400", (await call("POST", "/api/hr/jobs", hr, { ...jobBody, skills: [{ skill_name: "HTML", required_level: "Genius" }] })).status === 400);
  const noSkills = await call("POST", "/api/hr/jobs", hr, { ...jobBody, title: `Empty ${stamp}`, skills: [] });
  check("cannot publish a job without skills -> 400", (await call("PATCH", `/api/hr/jobs/${noSkills.data.job.id}/status`, hr, { status: "Published" })).status === 400);
  check("delete unused job -> 200", (await call("DELETE", `/api/hr/jobs/${noSkills.data.job.id}`, hr)).status === 200);
  check("publish -> 200", (await call("PATCH", `/api/hr/jobs/${jobId}/status`, hr, { status: "Published" })).status === 200);

  console.log("\n5. Employee skills and match score");
  const html = await call("POST", "/api/employee/skills", employee, { skill_name: "html", proficiency_level: "Advanced" });
  check("add skill (name matched case-insensitively) -> 201", html.status === 201 && html.data.skill.skill_name === "HTML", html.data);
  const css = await call("POST", "/api/employee/skills", employee, { skill_name: "CSS", proficiency_level: "Intermediate" });
  const js = await call("POST", "/api/employee/skills", employee, { skill_name: "JavaScript", proficiency_level: "Beginner" });
  check("duplicate skill -> 409", (await call("POST", "/api/employee/skills", employee, { skill_name: "CSS", proficiency_level: "Expert" })).status === 409);
  check("invalid level -> 400", (await call("POST", "/api/employee/skills", employee, { skill_name: "Go", proficiency_level: "Wizard" })).status === 400);
  check("edit skill", (await call("PUT", `/api/employee/skills/${js.data.skill.id}`, employee, { proficiency_level: "Intermediate" })).data?.skill?.proficiency_level === "Intermediate");
  check("delete skill", (await call("DELETE", `/api/employee/skills/${js.data.skill.id}`, employee)).status === 200);

  const otherEmployee = (await call("POST", "/api/auth/register", undefined, { name: "Other Person", email: `other.${stamp}@talentorbit.test`, password: "Test@12345" })).data.token as string;
  check("another employee cannot edit my skill -> 404", (await call("PUT", `/api/employee/skills/${css.data.skill.id}`, otherEmployee, { proficiency_level: "Expert" })).status === 404);
  check("another employee cannot delete my skill -> 404", (await call("DELETE", `/api/employee/skills/${css.data.skill.id}`, otherEmployee)).status === 404);

  const detail = await call("GET", `/api/employee/jobs/${jobId}`, employee);
  check("match = 71.4% (spec example)", detail.data?.match?.percentage === 71.4, detail.data?.match);
  check("matching skills = HTML, CSS", JSON.stringify(detail.data.match.matching_skills.map((s: Json) => s.skill_name)) === '["CSS","HTML"]', detail.data.match.matching_skills);
  check("missing skill = React", detail.data.match.missing_skills.length === 1 && detail.data.match.missing_skills[0].skill_name === "React");
  await call("PUT", `/api/employee/skills/${css.data.skill.id}`, employee, { proficiency_level: "Beginner" });
  const weaker = await call("GET", `/api/employee/jobs/${jobId}`, employee);
  check("weaker skill detected, match = 57.1%", weaker.data.match.percentage === 57.1 && weaker.data.match.weaker_skills[0]?.skill_name === "CSS", weaker.data.match);
  await call("PUT", `/api/employee/skills/${css.data.skill.id}`, employee, { proficiency_level: "Intermediate" });
  const list = await call("GET", "/api/employee/jobs", employee);
  check("job list shows match percentage", list.data.jobs.find((j: Json) => j.id === jobId)?.match_percentage === 71.4);
  const profile = await call("PUT", "/api/employee/profile", employee, { name: "Test Employee", phone: "+92 300 1234567", job_title: "Junior Developer" });
  check("update profile", profile.data?.profile?.job_title === "Junior Developer", profile.data);

  console.log("\n6. Apply (no duplicates)");
  const apply = await call("POST", `/api/employee/jobs/${jobId}/apply`, employee);
  check("apply -> 201", apply.status === 201, apply.data);
  const applicationId = apply.data.application.id as number;
  check("apply twice -> 409", (await call("POST", `/api/employee/jobs/${jobId}/apply`, employee)).status === 409);
  const mine = await call("GET", "/api/employee/applications", employee);
  check("employee sees status Submitted", mine.data.applications[0]?.status === "Submitted", mine.data);
  check("other employee sees none of my applications", (await call("GET", "/api/employee/applications", otherEmployee)).data.applications.length === 0);

  console.log("\n7. HR assigns a manager");
  const managers = (await call("GET", "/api/hr/employees?role=MANAGER", hr)).data.employees as Json[];
  const managerUserId = managers.find((m) => m.email === "manager@talentorbit.test").user_id as number;
  check("assign to a non-manager is rejected -> 400", (await call("PATCH", `/api/hr/applications/${applicationId}/assign`, hr, { manager_id: me.data.user.id })).status === 400);
  const assigned = await call("PATCH", `/api/hr/applications/${applicationId}/assign`, hr, { manager_id: managerUserId });
  check("assign -> status Under Review", assigned.data?.application?.status === "Under Review", assigned.data);
  const hrDetail = await call("GET", `/api/hr/applications/${applicationId}`, hr);
  check("HR sees applicant email and match", hrDetail.data.application.applicant.email === email && hrDetail.data.application.match.percentage === 71.4);
  const hrList = await call("GET", "/api/hr/applications?status=Under%20Review", hr);
  check("HR list filter works", hrList.data.applications.some((a: Json) => a.id === applicationId));

  console.log("\n8. Manager reviews (only assigned applications)");
  const secondManagerEmail = `manager2.${stamp}@talentorbit.test`;
  const createManager = await call("POST", "/api/hr/users", hr, { name: "Second Manager", email: secondManagerEmail, password: "Test@12345", role: "MANAGER" });
  check("HR creates a Manager account -> 201", createManager.status === 201 && createManager.data.user.role === "MANAGER", createManager.data);
  const manager2 = await login(secondManagerEmail, "Test@12345");
  check("other manager cannot open it -> 404", (await call("GET", `/api/manager/applications/${applicationId}`, manager2)).status === 404);
  check("other manager cannot review it -> 404", (await call("PUT", `/api/manager/applications/${applicationId}/review`, manager2, { recommendation: "Recommended" })).status === 404);
  const dash = await call("GET", "/api/manager/dashboard", manager);
  check("manager dashboard counts pending review", dash.data.pending_reviews >= 1, dash.data);
  const mgrDetail = await call("GET", `/api/manager/applications/${applicationId}`, manager);
  check("manager sees applicant skills + match", mgrDetail.data.application.applicant.skills.length === 2 && mgrDetail.data.application.match.percentage === 71.4);
  check("manager does NOT see applicant email/phone", mgrDetail.data.application.applicant.email === undefined && mgrDetail.data.application.applicant.phone === undefined);
  check("bad recommendation -> 400", (await call("PUT", `/api/manager/applications/${applicationId}/review`, manager, { recommendation: "Maybe" })).status === 400);
  const review = await call("PUT", `/api/manager/applications/${applicationId}/review`, manager, { recommendation: "Recommended", comments: "Strong HTML and CSS. Needs React practice." });
  check("save review", review.data?.review?.recommendation === "Recommended", review.data);
  const edited = await call("PUT", `/api/manager/applications/${applicationId}/review`, manager, { recommendation: "Recommended", comments: "Updated comment." });
  check("review can be edited (still one review)", edited.data?.review?.comments === "Updated comment.");
  check("manager application list", (await call("GET", "/api/manager/applications", manager)).data.applications.some((a: Json) => a.id === applicationId && a.has_review === true));
  check("manager cannot make final decision = 403", (await call("PATCH", `/api/hr/applications/${applicationId}/status`, manager, { status: "Selected" })).status === 403);

  console.log("\n9. HR decides, employee sees it");
  const hrWithReview = await call("GET", `/api/hr/applications/${applicationId}`, hr);
  check("HR sees manager recommendation", hrWithReview.data.application.review?.recommendation === "Recommended");
  check("invalid final status -> 400", (await call("PATCH", `/api/hr/applications/${applicationId}/status`, hr, { status: "Hired" })).status === 400);
  check("HR sets Selected", (await call("PATCH", `/api/hr/applications/${applicationId}/status`, hr, { status: "Selected" })).data?.application?.status === "Selected");
  const after = await call("GET", "/api/employee/applications", employee);
  check("employee sees Selected", after.data.applications[0]?.status === "Selected", after.data);
  check("employee response hides manager comments", !JSON.stringify(after.data).includes("Updated comment"));
  check("manager cannot review after decision -> 409", (await call("PUT", `/api/manager/applications/${applicationId}/review`, manager, { recommendation: "Not Recommended" })).status === 409);
  check("job with applications cannot be deleted -> 409", (await call("DELETE", `/api/hr/jobs/${jobId}`, hr)).status === 409);
  check("HR dashboard works", (await call("GET", "/api/hr/dashboard", hr)).data?.total_applications >= 1);
  check("employee dashboard works", (await call("GET", "/api/employee/dashboard", employee)).data?.applications_count === 1);

  console.log("\n10. Misc");
  check("close job -> 200", (await call("PATCH", `/api/hr/jobs/${jobId}/status`, hr, { status: "Closed" })).status === 200);
  check("closed job rejects new applications -> 409", (await call("POST", `/api/employee/jobs/${jobId}/apply`, otherEmployee)).status === 409);
  check("HR cannot change own role -> 400", (await call("PATCH", `/api/hr/employees/${(await call("GET", "/api/hr/employees?role=HR_ADMIN", hr)).data.employees.find((e: Json) => e.email === "hr@talentorbit.test").employee_id}/role`, hr, { role: "EMPLOYEE" })).status === 400);
  check("unknown route -> 404", (await call("GET", "/api/nothing")).status === 404);
  check("bad id -> 400", (await call("GET", "/api/hr/jobs/abc", hr)).status === 400);
  const badJson = await fetch(BASE + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{broken" });
  check("broken JSON -> 400", badJson.status === 400);

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error("\nTest run stopped:", err.message);
  process.exitCode = 1;
});
