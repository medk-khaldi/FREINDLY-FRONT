import React, { useState } from "react";
import axios from "axios";
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
import { useAuth } from "../contexts/AuthContext";

export default function CreateUser() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("chauffeur");
  const [message, setMessage] = useState("");
  const { user: currentUser } = useAuth();
  const currentRole = currentUser?.role;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(
        `${API_BASE}/users/create`,
        { username, email, password, role }
      );
      setMessage(`✅ ${res.data.message}`);
      setUsername(""); setEmail(""); setPassword("");
    } catch (err) {
      setMessage(`❌ ${err.response?.data?.message || "Erreur création utilisateur"}`);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-xl shadow-md border border-gray-100">
      <h2 className="text-xl font-bold mb-6 text-gray-900 border-b pb-4">Créer un utilisateur</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nom d'utilisateur</label>
          <input 
            type="text" 
            placeholder="Nom" 
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            value={username} onChange={e => setUsername(e.target.value)} required 
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input 
            type="email" 
            placeholder="Email" 
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            value={email} onChange={e => setEmail(e.target.value)} required 
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
          <input 
            type="password" 
            placeholder="Mot de passe" 
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            value={password} onChange={e => setPassword(e.target.value)} required 
          />
        </div>

        {currentRole === "admin" && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Rôle</label>
            <select 
              value={role} 
              onChange={e => setRole(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white"
            >
              <option value="responsableEntrepot">Admin</option>
              <option value="chauffeur">Chauffeur</option>
            </select>
          </div>
        )}

        {currentRole === "responsableEntrepot" && (
          <input type="hidden" value="chauffeur" />
        )}

        <button 
          type="submit"
          className="w-full py-2.5 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-all shadow-sm hover:shadow-md mt-4"
        >
          Créer l'utilisateur
        </button>
        
        {message && (
          <div className={`mt-4 p-3 rounded-lg text-sm font-medium text-center ${message.includes('❌') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            {message}
          </div>
        )}
      </form>
    </div>
  );
}
