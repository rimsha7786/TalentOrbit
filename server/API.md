# TalentOrbit API reference

Base URL: `http://localhost:4000`. All bodies and responses are JSON with `snake_case` keys.
Protected routes need the header `Authorization: Bearer <token>`.
Errors look like `{ "message": "..." }` with status 400 (invalid input), 401 (not logged in),
403 (wrong role), 404 (not found / not yours), 409 (conflict, e.g. duplicate).

## Public
| Method | Path | Body |
|---|---|---|
| GET | `/api/health` | |
| POST | `/api/auth/register` | `name, email, password, confirm_password?` (always creates EMPLOYEE; `role` is ignored) |
| POST | `/api/auth/login` | `email, password` -> `{ token, user }` |

## Any logged-in user
| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/logout` | client deletes its token |
| GET | `/api/auth/me` | current user |
| GET | `/api/departments` | for dropdowns |
| GET | `/api/skills` | skills catalog |

## Employee  (`/api/employee`, role EMPLOYEE)
| Method | Path | Body / query |
|---|---|---|
| GET | `/dashboard` | |
| GET | `/profile` | |
| PUT | `/profile` | `name, phone?, job_title?` |
| GET | `/skills` | |
| POST | `/skills` | `skill_name, proficiency_level` |
| PUT | `/skills/:id` | `proficiency_level` |
| DELETE | `/skills/:id` | |
| GET | `/jobs` | `?search=&department_id=` (published only, with `match_percentage`) |
| GET | `/jobs/:id` | job + `required_skills` + `match` (matching / weaker / missing) |
| POST | `/jobs/:id/apply` | |
| GET | `/applications` | own applications and statuses |

## Manager  (`/api/manager`, role MANAGER)
| Method | Path | Body |
|---|---|---|
| GET | `/dashboard` | |
| GET | `/team` | employees whose manager is me |
| GET | `/applications` | only applications assigned to me |
| GET | `/applications/:id` | applicant skills, job requirements, match, my review |
| PUT | `/applications/:id/review` | `recommendation` ("Recommended" / "Not Recommended"), `comments?` |

## HR Admin  (`/api/hr`, role HR_ADMIN)
| Method | Path | Body / query |
|---|---|---|
| GET | `/dashboard` | |
| GET | `/employees` | `?search=&role=&department_id=` |
| GET | `/employees/:id` | `:id` = employee_id |
| PUT | `/employees/:id` | `name, job_title, phone, department_id, manager_id` (replaces all) |
| PATCH | `/employees/:id/role` | `role` (HR_ADMIN / MANAGER / EMPLOYEE) |
| POST | `/users` | `name, email, password, role, department_id?, manager_id?, job_title?` |
| POST | `/departments` | `name` |
| GET | `/jobs` | `?status=Draft|Published|Closed` |
| POST | `/jobs` | `title, department_id, description, status? (Draft/Published), skills: [{ skill_name, required_level }]` |
| GET | `/jobs/:id` | |
| PUT | `/jobs/:id` | `title, department_id, description, skills` (skills are replaced) |
| PATCH | `/jobs/:id/status` | `status` ("Published" / "Closed") |
| DELETE | `/jobs/:id` | only if the job has no applications |
| GET | `/applications` | `?status=&job_id=` (with `match_percentage`) |
| GET | `/applications/:id` | applicant, job, match, manager review |
| PATCH | `/applications/:id/assign` | `manager_id` (the manager's **user** id) -> status "Under Review" |
| PATCH | `/applications/:id/status` | `status` ("Selected" / "Rejected") |

## Application status flow
`Submitted` -> `Under Review` (HR assigns a manager) -> `Selected` or `Rejected` (HR only).
The manager's recommendation is stored separately and never changes the status.
