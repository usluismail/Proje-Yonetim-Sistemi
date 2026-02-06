import { createBrowserRouter } from "react-router-dom";
import Layout from "./shared/Layout";
import Login from "./pages/Login";
import AdminDashboard from "./pages/admin/AdminDashboard";
import StudentDashboard from "./pages/student/StudentDashboard";
import ProtectedRoute from "./auth/ProtectedRoute";
import StudentsPage from "./pages/admin/StudentsPage"; 
import ProjectsPage from "./pages/admin/ProjectsPage"; 
import MyApplicationsPage from "./pages/student/MyApplicationsPage"; 
import RegisterPage from "./pages/auth/RegisterPage"; 

const router = createBrowserRouter([ 
  { path: "/register", element: <RegisterPage /> },
  { 
    
    path: "/",
    element: <Layout />,
    children: [
      // İstersen burada landing koyabilirsin; şimdilik login:
      { index: true, element: <Login /> },
      { path: "login", element: <Login /> },
      
      {
        path: "admin",
        element: (
          <ProtectedRoute allow={["Admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        ),
      }, 
      {
        path: "admin/students",
        element: (
          <ProtectedRoute allow={["Admin"]}>
            <StudentsPage />
          </ProtectedRoute>
        ),
      }, 
      {
        path: "admin/projects",
        element: (
          <ProtectedRoute allow={["Admin"]}>
            <ProjectsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "student",
        element: (
          <ProtectedRoute allow={["Student"]}>
            <StudentDashboard />
          </ProtectedRoute>
        ),
      }, 
      {
        path: "student/applications",
        element: (
          <ProtectedRoute allow={["Student"]}>
            <MyApplicationsPage />
          </ProtectedRoute>
        ),
      },  
      { path: "*", element: <div style={{padding:20}}>NO MATCH</div> }
 
    ],
  },
]);

export default router;
