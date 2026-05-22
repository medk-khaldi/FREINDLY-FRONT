import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function ForgotPasswordAdmin() {
  const [step, setStep] = useState(1); // 1: Email, 2: Code, 3: New Password
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSendCode = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!validateEmail(email)) {
      setMessage("❌ Veuillez entrer un email valide");
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${API_BASE}/auth/forgot-password`, { email });
      setMessage("✅ Code de sécurité envoyé à votre adresse administrateur");
      setStep(2);
    } catch (err) {
      setMessage(err.response?.data?.message || "❌ Erreur lors de l'envoi du code de sécurité");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setMessage("");

    if (code.length !== 6) {
      setMessage("❌ Le code de sécurité doit contenir 6 chiffres");
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${API_BASE}/auth/verify-reset-code`, { email, code });
      setMessage("✅ Code de sécurité vérifié avec succès");
      setStep(3);
    } catch (err) {
      setMessage(err.response?.data?.message || "❌ Code de sécurité invalide ou expiré");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setMessage("");

    if (newPassword.length < 6) {
      setMessage("❌ Le nouveau mot de passe doit contenir au moins 6 caractères");
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage("❌ Les mots de passe ne correspondent pas");
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${API_BASE}/auth/reset-password`, {
        email,
        code,
        newPassword
      });
      setMessage("✨ Mot de passe réinitialisé avec succès !");
      setTimeout(() => {
        navigate("/login-admin");
      }, 2000);
    } catch (err) {
      setMessage(err.response?.data?.message || "❌ Erreur lors de la réinitialisation sécurisée");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative px-4 py-8 overflow-hidden">
      {/* Background Image with Overlay (Same as LoginAdmin) */}
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: 'url("/assets/marche.jpg")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'brightness(0.5) saturate(1.2)'
        }}
      />

      {/* Subtle Overlay Pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/50 via-transparent to-black/70 z-1" />

      <div className="relative bg-white dark:bg-slate-900 shadow-2xl rounded-3xl p-8 md:p-10 w-full max-w-md backdrop-blur-md bg-opacity-90 dark:bg-opacity-95 border border-gray-100 dark:border-slate-800">
        {/* Security Badge */}
        <div className="absolute -top-4 -right-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-1 rounded-full text-xs font-bold shadow-lg flex items-center uppercase tracking-wider">
          <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          Sécurité Renforcée
        </div>

        {/* Logo et Titre */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-600 to-pink-600 rounded-3xl mb-6 shadow-xl ring-4 ring-purple-500/20">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-2 tracking-tight">Récupération Admin</h1>
          <p className="text-gray-600 dark:text-slate-400">
            {step === 1 && "Identifiez votre compte superviseur"}
            {step === 2 && "Vérification de l'identité administrateur"}
            {step === 3 && "Sécurisation du nouveau mot de passe"}
          </p>
        </div>

        {/* Security Notice */}
        <div className="mb-8 p-4 bg-purple-50 dark:bg-purple-900/30 border-l-4 border-purple-600 dark:border-purple-500 rounded-r-xl">
          <div className="flex items-start">
            <svg className="w-5 h-5 text-purple-600 dark:text-purple-400 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <p className="text-xs text-purple-900 dark:text-purple-200 leading-relaxed">
              <strong>Avertissement :</strong> Toute tentative de récupération est tracée. Seul le superviseur principal peut utiliser cette interface.
            </p>
          </div>
        </div>

        {/* Step 1: Email */}
        {step === 1 && (
          <form onSubmit={handleSendCode} className="space-y-6">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-bold text-gray-500 dark:text-slate-500 uppercase tracking-widest mb-2 px-1">
                Email Administrateur
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-purple-500 transition-colors">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                  </svg>
                </div>
                <input
                  id="admin-email"
                  type="email"

                  className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all text-gray-900 dark:text-white shadow-inner"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold rounded-2xl shadow-lg shadow-purple-600/20 transform hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Authentification...</span>
                </>
              ) : (
                <span>Envoyer le code de sécurité</span>
              )}
            </button>
          </form>
        )}

        {/* Step 2: Code Verification */}
        {step === 2 && (
          <form onSubmit={handleVerifyCode} className="space-y-6">
            <div className="text-center p-4 bg-gray-50 dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700">
              <p className="text-sm text-gray-500 dark:text-slate-400 mb-1">Code envoyé à</p>
              <p className="text-purple-600 dark:text-purple-400 font-bold break-all">{email}</p>
            </div>

            <div>
              <label htmlFor="code" className="block text-xs font-bold text-gray-500 dark:text-slate-500 uppercase tracking-widest mb-2 px-1">
                Code de sécurité (6 chiffres)
              </label>
              <input
                id="code"
                type="text"
                placeholder="000 000"
                maxLength="6"
                className="w-full px-4 py-5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600 text-center text-3xl tracking-[0.5em] font-black text-gray-900 dark:text-white shadow-inner"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || code.length !== 6}
              className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-2xl shadow-lg shadow-purple-600/20 transform hover:scale-[1.02] transition-all disabled:opacity-50"
            >
              {isLoading ? 'Vérification...' : 'Valider mon identité'}
            </button>

            <button
              type="button"
              onClick={handleSendCode}
              disabled={isLoading}
              className="w-full text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 font-semibold transition-colors"
            >
              Renvoyer un nouveau code
            </button>
          </form>
        )}

        {/* Step 3: New Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-slate-500 uppercase tracking-widest mb-2 px-1">
                  Nouveau Mot de Passe Maître
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="w-full pl-4 pr-12 py-4 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600 text-gray-900 dark:text-white shadow-inner"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400"
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-slate-500 uppercase tracking-widest mb-2 px-1">
                  Confirmer le Mot de Passe
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  className="w-full px-4 py-4 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600 text-gray-900 dark:text-white shadow-inner"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-2xl shadow-lg shadow-purple-600/20 transform hover:scale-[1.02] transition-all"
            >
              {isLoading ? 'Sécurisation...' : 'Mettre à jour le mot de passe'}
            </button>
          </form>
        )}

        {/* Message Alert */}
        {message && (
          <div className={`mt-8 p-4 rounded-2xl flex items-start space-x-3 animate-fade-in ${message.includes('❌')
            ? 'bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800'
            : 'bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800'
            }`} role="alert">
            <div className={`mt-0.5 flex-shrink-0 ${message.includes('❌') ? 'text-red-600' : 'text-green-600'}`}>
              {message.includes('❌') ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
              ) : (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
              )}
            </div>
            <p className={`text-sm font-semibold ${message.includes('❌') ? 'text-red-800 dark:text-red-300' : 'text-green-800 dark:text-green-300'
              }`}>
              {message}
            </p>
          </div>
        )}

        {/* Footer Link */}
        <div className="mt-10 pt-8 border-t border-gray-100 dark:border-slate-800 text-center">
          <button
            onClick={() => navigate("/login-admin")}
            className="group inline-flex items-center text-gray-500 hover:text-purple-600 dark:text-slate-400 dark:hover:text-purple-400 transition-colors font-bold text-sm"
          >
            <svg className="mr-2 w-4 h-4 transform group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Retour à l'accès sécurisé
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>
    </div>
  );
}
