import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Loader } from './components/ui.jsx';
import Landing from './pages/Landing.jsx';
import { Login, Register } from './pages/Auth.jsx';
import { Wallet, Profile, Notifications } from './pages/Shared.jsx';
import { StudentDashboard, StudentBatches, StudentProjects, StudentWork, StudentJobs, StudentApplications } from './pages/Student.jsx';
import { TrainerDashboard, TrainerBatches, TrainerStudents, TrainerReferrals } from './pages/Trainer.jsx';
import { CompanyDashboard, CompanyProjects, CompanyJobs, CompanyTalent } from './pages/Company.jsx';
import { CollegeDashboard, CollegeStudents, CollegeBatches, CollegePlacements } from './pages/College.jsx';
import { AdminDashboard, AdminUsers, AdminColleges, AdminTransactions, AdminSettings } from './pages/Admin.jsx';

// Protects a group of routes: must be logged in, and (optionally) have one of the given roles
function Protected({ roles }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={`/${user.role}`} replace />;
  return <Layout />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<Protected />}>
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/notifications" element={<Notifications />} />
      </Route>

      <Route element={<Protected roles={['student']} />}>
        <Route path="/student" element={<StudentDashboard />} />
        <Route path="/student/batches" element={<StudentBatches />} />
        <Route path="/student/projects" element={<StudentProjects />} />
        <Route path="/student/work" element={<StudentWork />} />
        <Route path="/student/jobs" element={<StudentJobs />} />
        <Route path="/student/applications" element={<StudentApplications />} />
      </Route>

      <Route element={<Protected roles={['trainer']} />}>
        <Route path="/trainer" element={<TrainerDashboard />} />
        <Route path="/trainer/batches" element={<TrainerBatches />} />
        <Route path="/trainer/students" element={<TrainerStudents />} />
        <Route path="/trainer/referrals" element={<TrainerReferrals />} />
      </Route>

      <Route element={<Protected roles={['company']} />}>
        <Route path="/company" element={<CompanyDashboard />} />
        <Route path="/company/projects" element={<CompanyProjects />} />
        <Route path="/company/jobs" element={<CompanyJobs />} />
        <Route path="/company/talent" element={<CompanyTalent />} />
      </Route>

      <Route element={<Protected roles={['college']} />}>
        <Route path="/college" element={<CollegeDashboard />} />
        <Route path="/college/students" element={<CollegeStudents />} />
        <Route path="/college/batches" element={<CollegeBatches />} />
        <Route path="/college/placements" element={<CollegePlacements />} />
      </Route>

      <Route element={<Protected roles={['admin']} />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/colleges" element={<AdminColleges />} />
        <Route path="/admin/transactions" element={<AdminTransactions />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
