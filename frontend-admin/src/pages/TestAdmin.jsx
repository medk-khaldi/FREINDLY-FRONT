import React, { useState } from "react";
import axios from "axios";

export default function TestAdmin() {
  const [message, setMessage] = useState("");

  const handleTest = async () => {
    try {
      const apiBase = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
      // 🔹 Login avec l'admin seed
      const loginRes = await axios.post(`${apiBase}/auth/login`, {
        email: "superviseur@platform.com",
        password: "123456" // le mot de passe du seed
      });

      // 🔹 Test route protégée : création d'un utilisateur
      const createRes = await axios.post(
        `${apiBase}/users/create`,
        {
          username: "testUser",
          email: "testuser@platform.com",
          password: "123456",
          role: "responsableEntrepot"
        }
      );

      setMessage(`✅ Test réussi : ${createRes.data.message}`);
    } catch (err) {
      setMessage(`❌ Erreur : ${err.response?.data?.message || err.message}`);
    }
  };

  return (
    <div>
      <h2>Test Admin Seed</h2>
      <button onClick={handleTest}>Tester admin seed et création utilisateur</button>
      {message && <p>{message}</p>}
    </div>
  );
}
