import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { Role } from './api/types';
import { useAuth } from './auth/AuthContext';
import Layout from './components/Layout';
import { Loader } from './components/ui';
import AdminUsers from './pages/admin/AdminUsers';
import ClassDetail from './pages/admin/ClassDetail';
import SchoolAdmin from './pages/admin/SchoolAdmin';
import SchoolSettings from './pages/admin/SchoolSettings';
import SyncStatusPage from './pages/admin/SyncStatusPage';
import AdmissionDetail from './pages/admissions/AdmissionDetail';
import Admissions from './pages/admissions/Admissions';
import PublicAdmission, { AdmissionTrack } from './pages/admissions/PublicAdmission';
import Fees from './pages/Fees';
import Finance from './pages/finance/Finance';
import StudentFinance from './pages/finance/StudentFinance';
import Receipt from './pages/Receipt';
import RollCall from './pages/schoollife/RollCall';
import SchoolLife from './pages/schoollife/SchoolLife';
import AssessmentTake from './pages/AssessmentTake';
import Assessments from './pages/Assessments';
import ChildDetail from './pages/parent/ChildDetail';
import Children from './pages/parent/Children';
import CourseDetail from './pages/CourseDetail';
import Courses from './pages/Courses';
import Grades from './pages/Grades';
import Help from './pages/Help';
import Home from './pages/Home';
import LessonPage from './pages/LessonPage';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import Progress from './pages/Progress';
import Register from './pages/Register';
import ReportCardPage from './pages/ReportCardPage';
import SubmissionPage from './pages/SubmissionPage';
import Tutor from './pages/Tutor';
import AssessmentEditor from './pages/teaching/AssessmentEditor';
import CourseEditor from './pages/teaching/CourseEditor';
import Corrections from './pages/teaching/Corrections';
import ManageCourses from './pages/teaching/ManageCourses';
import TeacherGrades from './pages/teaching/TeacherGrades';

function Protected({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

const STAFF: Role[] = ['TEACHER', 'ADMIN'];
const FINANCE: Role[] = ['ADMIN', 'ACCOUNTANT'];

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Loader />;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
      <Route path="/inscription" element={<PublicAdmission />} />
      <Route path="/inscription/suivi" element={<AdmissionTrack />} />
      <Route path="/inscription/:code" element={<PublicAdmission />} />

      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Home />} />
        <Route path="courses" element={<Protected roles={['STUDENT', 'PARENT', ...STAFF]}><Courses /></Protected>} />
        <Route path="courses/:id" element={<CourseDetail />} />
        <Route path="lessons/:id" element={<LessonPage />} />
        <Route path="school-life" element={<Protected roles={['STUDENT', 'TEACHER']}><SchoolLife /></Protected>} />
        <Route path="attendance/:slotId" element={<Protected roles={STAFF}><RollCall /></Protected>} />
        <Route path="fees" element={<Protected roles={['STUDENT', 'PARENT']}><Fees /></Protected>} />
        <Route path="receipts/:id" element={<Receipt />} />
        <Route path="finance" element={<Protected roles={FINANCE}><Finance /></Protected>} />
        <Route path="finance/students/:id" element={<Protected roles={FINANCE}><StudentFinance /></Protected>} />
        <Route path="admissions" element={<Protected roles={['ADMIN']}><Admissions /></Protected>} />
        <Route path="admissions/:id" element={<Protected roles={['ADMIN']}><AdmissionDetail /></Protected>} />
        <Route path="admin/school" element={<Protected roles={['ADMIN']}><SchoolAdmin /></Protected>} />
        <Route path="admin/classes/:id" element={<Protected roles={['ADMIN']}><ClassDetail /></Protected>} />
        <Route path="assessments" element={<Protected roles={['STUDENT', ...STAFF]}><Assessments /></Protected>} />
        <Route path="assessments/:id" element={<AssessmentTake />} />
        <Route path="submissions/:id" element={<SubmissionPage />} />
        <Route path="report-cards/:id" element={<ReportCardPage />} />
        <Route path="progress" element={<Protected roles={['STUDENT']}><Progress /></Protected>} />
        <Route path="grades" element={<Protected roles={['STUDENT']}><Grades /></Protected>} />
        <Route path="tutor" element={<Protected roles={['STUDENT']}><Tutor /></Protected>} />
        <Route path="tutor/:id" element={<Protected roles={['STUDENT']}><Tutor /></Protected>} />
        <Route path="children" element={<Protected roles={['PARENT']}><Children /></Protected>} />
        <Route path="children/:id" element={<Protected roles={['PARENT']}><ChildDetail /></Protected>} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />
        <Route path="help" element={<Help />} />

        <Route path="teaching/courses" element={<Protected roles={STAFF}><ManageCourses /></Protected>} />
        <Route path="teaching/courses/new" element={<Protected roles={STAFF}><CourseEditor /></Protected>} />
        <Route path="teaching/courses/:id" element={<Protected roles={STAFF}><CourseEditor /></Protected>} />
        <Route path="teaching/assessments/new" element={<Protected roles={STAFF}><AssessmentEditor /></Protected>} />
        <Route path="teaching/corrections" element={<Protected roles={STAFF}><Corrections /></Protected>} />
        <Route path="teaching/grades" element={<Protected roles={STAFF}><TeacherGrades /></Protected>} />
        <Route path="admin/users" element={<Protected roles={['ADMIN']}><AdminUsers /></Protected>} />
        <Route path="admin/settings" element={<Protected roles={['ADMIN']}><SchoolSettings /></Protected>} />
        <Route path="admin/sync" element={<Protected roles={['ADMIN']}><SyncStatusPage /></Protected>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
