import React from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";

export default function UserDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="p-8 text-center">
      <h2 className="text-2xl font-bold mb-4">Dashboard Utilisateur</h2>
      <p className="mb-4">Connecté en tant que : {user?.username} ({user?.role})</p>
      <button 
        onClick={handleLogout}
        className="px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors"
      >
        Se déconnecter
      </button>
    </div>
  );
}
