-- TalentOrbit database schema (PostgreSQL)
-- Safe to run more than once: every table uses IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,          -- always stored in lowercase
  password_hash VARCHAR(255) NOT NULL,                 -- bcrypt hash, never the password
  role          VARCHAR(20)  NOT NULL
                CHECK (role IN ('HR_ADMIN', 'MANAGER', 'EMPLOYEE')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS departments (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

-- One row per user (employees, managers and HR admins all have one).
CREATE TABLE IF NOT EXISTS employees (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  manager_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,   -- the manager's user id
  job_title     VARCHAR(100),
  phone         VARCHAR(30)
);

CREATE TABLE IF NOT EXISTS skills (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL
);
-- "react" and "React" are the same skill
CREATE UNIQUE INDEX IF NOT EXISTS skills_name_unique ON skills (LOWER(name));

CREATE TABLE IF NOT EXISTS employee_skills (
  id                SERIAL PRIMARY KEY,
  employee_id       INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  skill_id          INTEGER NOT NULL REFERENCES skills(id) ON DELETE RESTRICT,
  proficiency_level VARCHAR(20) NOT NULL
                    CHECK (proficiency_level IN ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
  UNIQUE (employee_id, skill_id)
);

CREATE TABLE IF NOT EXISTS job_postings (
  id            SERIAL PRIMARY KEY,
  title         VARCHAR(150) NOT NULL,
  department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  description   TEXT NOT NULL,
  status        VARCHAR(20) NOT NULL DEFAULT 'Draft'
                CHECK (status IN ('Draft', 'Published', 'Closed')),
  created_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_skills (
  id             SERIAL PRIMARY KEY,
  job_id         INTEGER NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
  skill_id       INTEGER NOT NULL REFERENCES skills(id) ON DELETE RESTRICT,
  required_level VARCHAR(20) NOT NULL
                 CHECK (required_level IN ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
  UNIQUE (job_id, skill_id)
);

CREATE TABLE IF NOT EXISTS applications (
  id                  SERIAL PRIMARY KEY,
  job_id              INTEGER NOT NULL REFERENCES job_postings(id) ON DELETE RESTRICT,
  employee_id         INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  assigned_manager_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status              VARCHAR(20) NOT NULL DEFAULT 'Submitted'
                      CHECK (status IN ('Submitted', 'Under Review', 'Selected', 'Rejected')),
  applied_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (job_id, employee_id)          -- one application per employee per job
);

-- A manager's feedback. One review per application (it can be edited).
CREATE TABLE IF NOT EXISTS application_reviews (
  id             SERIAL PRIMARY KEY,
  application_id INTEGER NOT NULL UNIQUE REFERENCES applications(id) ON DELETE CASCADE,
  manager_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  comments       TEXT NOT NULL DEFAULT '' CHECK (LENGTH(comments) <= 2000),
  recommendation VARCHAR(20) NOT NULL
                 CHECK (recommendation IN ('Recommended', 'Not Recommended')),
  reviewed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for columns that are filtered often
CREATE INDEX IF NOT EXISTS idx_employees_manager      ON employees(manager_id);
CREATE INDEX IF NOT EXISTS idx_applications_employee  ON applications(employee_id);
CREATE INDEX IF NOT EXISTS idx_applications_manager   ON applications(assigned_manager_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status            ON job_postings(status);
