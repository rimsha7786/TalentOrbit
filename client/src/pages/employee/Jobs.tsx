import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, Building2, Search } from "lucide-react";
import { commonApi } from "../../api/common";
import { employeeApi } from "../../api/employee";
import { MatchBar } from "../../components/MatchPanels";
import { PageHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, Loading } from "../../components/ui/Feedback";
import { useDebounce } from "../../hooks/useDebounce";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import { formatDate } from "../../utils/format";

export default function EmployeeJobs() {
  usePageTitle("Job Opportunities");
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const debouncedSearch = useDebounce(search); // wait until typing stops

  const departments = useFetch(() => commonApi.getDepartments());
  const jobs = useFetch(
    () => employeeApi.listJobs({ search: debouncedSearch, department_id: departmentId }),
    [debouncedSearch, departmentId]
  );

  const isFiltering = debouncedSearch !== "" || departmentId !== "";

  return (
    <>
      <PageHeader title="Job Opportunities" subtitle="Open internal vacancies, with your skill match for each." />

      <div className="filters">
        <div className="search-box">
          <Search size={18} />
          <input
            className="input"
            type="search"
            placeholder="Search by job title..."
            aria-label="Search jobs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input filter-select"
          aria-label="Filter by department"
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
        >
          <option value="">All departments</option>
          {(departments.data?.departments ?? []).map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {jobs.loading ? (
        <Loading />
      ) : jobs.error || !jobs.data ? (
        <ErrorState message={jobs.error} onRetry={jobs.reload} />
      ) : jobs.data.jobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase size={24} />}
          title={isFiltering ? "No jobs match your search" : "No open jobs right now"}
          message={isFiltering ? "Try a different title or department." : "Check back later for new vacancies."}
        />
      ) : (
        <div className={`grid-cards ${jobs.fetching ? "table-dim" : ""}`}>
          {jobs.data.jobs.map((job) => (
            <Link key={job.id} to={`/employee/jobs/${job.id}`} className="card job-card">
              <div className="job-card-top">
                <h3>{job.title}</h3>
                {job.has_applied && <span className="badge badge-success">Applied</span>}
              </div>
              <p className="job-card-dept">
                <Building2 size={14} /> {job.department_name ?? "No department"}
              </p>
              <p className="job-card-text">{job.short_description}</p>
              <div className="job-card-bottom">
                <MatchBar percentage={job.match_percentage} />
                <span className="muted small">Posted {formatDate(job.created_at)}</span>
              </div>
              <span className="job-card-link">
                View details <ArrowRight size={15} />
              </span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
