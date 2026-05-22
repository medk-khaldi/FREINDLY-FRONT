import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from "./contexts/ThemeContext";
import { AuthProvider } from "./contexts/AuthContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import { LoadingProvider } from "./contexts/LoadingContext";
import GlobalLoadingOverlay from "./components/common/GlobalLoadingOverlay";
import GlobalNotificationRenderer from "./components/common/GlobalNotificationRenderer";
import MessageNotificationListener from "./components/messaging/MessageNotificationListener";

// Pages
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ForgotPasswordAdmin from "./pages/ForgotPasswordAdmin";
import LoginAdmin from "./pages/LoginAdmin";
import TestAdmin from "./pages/TestAdmin";
import AdminDashboard from "./pages/AdminDashboard";
import ResponsableDashboard from "./pages/ResponsableDashboard";
import ChauffeurDashboard from "./pages/ChauffeurDashboard";
import UserDashboard from "./pages/UserDashboard";
import PrivateRoute from "./components/PrivateRoute";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      cacheTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false;
        }
        return failureCount < 2;
      }
    },
    mutations: {
      retry: 1
    }
  }
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LoadingProvider>
        <ThemeProvider>
          <AuthProvider>
            <NotificationProvider>
              <Router>
                <GlobalLoadingOverlay />
                <GlobalNotificationRenderer />
              <MessageNotificationListener />
              <Routes>
                {/* Authentification */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/forgot-password-admin" element={<ForgotPasswordAdmin />} />
                <Route path="/login-admin" element={<LoginAdmin />} />
                <Route path="/test-admin" element={<TestAdmin />} />

                {/* Dashboard Admin Superviseur */}
                <Route
                  path="/admin-dashboard"
                  element={
                    <PrivateRoute allowedRoles={["admin"]}>
                      <AdminDashboard />
                    </PrivateRoute>
                  }
                />

                {/* Dashboard Responsable */}
                <Route
                  path="/responsable-dashboard"
                  element={
                    <PrivateRoute allowedRoles={["responsableEntrepot"]}>
                      <ResponsableDashboard />
                    </PrivateRoute>
                  }
                />

                {/* Dashboard Chauffeur */}
                <Route
                  path="/chauffeur-dashboard"
                  element={
                    <PrivateRoute allowedRoles={["chauffeur"]}>
                      <ChauffeurDashboard />
                    </PrivateRoute>
                  }
                />

                {/* Legacy */}
                <Route
                  path="/user-dashboard"
                  element={
                    <PrivateRoute allowedRoles={["chauffeur"]}>
                      <UserDashboard />
                    </PrivateRoute>
                  }
                />

                {/* Redirect root to login */}
                <Route path="/" element={<Login />} />
              </Routes>
            </Router>
          </NotificationProvider>
        </AuthProvider>
      </ThemeProvider>
    </LoadingProvider>
  </QueryClientProvider>
  );
}

export default App;
