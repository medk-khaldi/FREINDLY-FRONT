import React, { useEffect, useState } from "react";
import axios from "axios";
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
import { useAuth } from "../contexts/AuthContext";

export default function AssignRole() {
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState("");
  const { user: currentUser } = useAuth();
  const currentRole = currentUser?.role;

  const fetchPending = async () => {
    try {
      const res = await axios.get(`${API_BASE}/users/pending`);
      setUsers(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => { 
    fetchPending(); 
  }, []);

  const assignRole = async (id, role) => {
    try {
      const res = await axios.patch(
        `${API_BASE}/users/assign-role/${id}`,
        { role }
      );
      setMessage(res.data.message);
      setUsers(users.filter(u => u._id !== id));
    } catch (err) {
      setMessage(err.response?.data?.message || "Erreur assignation rôle");
    }
  };

  return (
    <div className="p-4 bg-white rounded-lg shadow">
      <h2 className="text-xl font-bold mb-4">Assignation des rôles</h2>
      {message && (
        <div className={`p-3 rounded mb-4 ${message.includes('❌') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
          {message}
        </div>
      )}
      
      {users.length === 0 ? (
        <p className="text-gray-500 italic">Aucun utilisateur en attente de rôle.</p>
      ) : (
        <div className="space-y-4">
          {users.map(user => (
            <div key={user._id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex flex-col">
                <span className="font-semibold text-gray-900">{user.username}</span>
                <span className="text-sm text-gray-500">{user.email}</span>
              </div>
              
              <div className="flex space-x-2">
                {currentRole === "admin" && (
                  <>
                    <button 
                      onClick={() => assignRole(user._id, "responsableEntrepot")}
                      className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded hover:bg-emerald-700 transition-colors"
                    >
                      Admin
                    </button>
                    <button 
                      onClick={() => assignRole(user._id, "chauffeur")}
                      className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded hover:bg-indigo-700 transition-colors"
                    >
                      Chauffeur
                    </button>
                  </>
                )}
                {currentRole === "responsableEntrepot" && (
                  <button 
                    onClick={() => assignRole(user._id, "chauffeur")}
                    className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded hover:bg-indigo-700 transition-colors"
                  >
                    Chauffeur
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
