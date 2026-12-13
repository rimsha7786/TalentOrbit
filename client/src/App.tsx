import { Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { ProtectedRoute, PublicOnlyRoute } from "./components/ProtectedRoute";

import Landing from "./pages/public/Landing";
import Login from "./pages/public/Login";
import NotFound from "./pages/public/NotFound";
import Signup from "./pages/public/Signup";

import EmployeeApplications from "./pages/employee/Applications";
import EmployeeDashboard from "./pages/employee/Dashboard";
import EmployeeJobDetails from "./pages/employee/JobDetails";
import EmployeeJobs from "./pages/employee/Jobs";
import EmployeeProfile from "./pages/employee/Profile";

import ManagerDashboard from "./pages/manager/Dashboard";
import ManagerReviewDetail from "./pages/manager/ReviewDetail";
import ManagerReviews from "./pages/manager/Reviews";
import ManagerTeam from "./pages/manager/Team";

import HrApplicationDetail from "./pages/hr/ApplicationDetail";
import HrApplications from "./pages/hr/Applications";
import HrDashboard from "./pages/hr/Dashboard";
import HrEmployees from "./pages/hr/Employees";
import HrJobForm from "./pages/hr/JobForm";
import HrJobs from "./pages/hr/Jobs";

// All page addresses (routes) of the app.
// <ProtectedRoute role="..."> only lets that role in; AppLayout adds the sidebar + top bar.
export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>

      {/* Employee */}
      <Route element={<ProtectedRoute role="EMPLOYEE" />}>
        <Route element={<AppLayout />}>
          <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
          <Route path="/employee/profile" element={<EmployeeProfile />} />
          <Route path="/employee/jobs" element={<EmployeeJobs />} />
          <Route path="/employee/jobs/:id" element={<EmployeeJobDetails />} />
          <Route path="/employee/applications" element={<EmployeeApplications />} />
        </Route>
      </Route>

      {/* Manager */}
      <Route element={<ProtectedRoute role="MANAGER" />}>
        <Route element={<AppLayout />}>
          <Route path="/manager/dashboard" element={<ManagerDashboard />} />
          <Route path="/manager/team" element={<ManagerTeam />} />
          <Route path="/manager/reviews" element={<ManagerReviews />} />
          <Route path="/manager/reviews/:id" element={<ManagerReviewDetail />} />
        </Route>
      </Route>

      {/* HR Admin */}
      <Route element={<ProtectedRoute role="HR_ADMIN" />}>
        <Route element={<AppLayout />}>
          <Route path="/hr/dashboard" element={<HrDashboard />} />
          <Route path="/hr/employees" element={<HrEmployees />} />
          <Route path="/hr/jobs" element={<HrJobs />} />
          <Route path="/hr/jobs/new" element={<HrJobForm />} />
          <Route path="/hr/jobs/:id/edit" element={<HrJobForm />} />
          <Route path="/hr/applications" element={<HrApplications />} />
          <Route path="/hr/applications/:id" element={<HrApplicationDetail />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
