import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function PrivateRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  console.log("🔒 PrivateRoute checking access...");

  // ✅ Attendre la fin du chargement de la session
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // ✅ Si user n'existe pas ou pas de rôle défini
  if (!user || !user.role) {
    console.log("❌ No user or role, redirecting to login");
    // Si la route nécessite le rôle admin, on redirige vers le login admin spécifique
    const redirectPath = allowedRoles.includes("admin") ? "/login-admin" : "/";
    return <Navigate to={redirectPath} replace />;
  }

  console.log("✅ User role:", user.role);
  console.log("🔑 Allowed roles:", allowedRoles);

  // ✅ Vérification rôle
  if (!allowedRoles.includes(user.role)) {
    console.log("❌ Role not allowed, redirecting to login");
    const redirectPath = allowedRoles.includes("admin") ? "/login-admin" : "/";
    return <Navigate to={redirectPath} replace />;
  }

  console.log("✅ Access granted, rendering children");
  return children;
}
