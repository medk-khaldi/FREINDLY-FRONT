import React, { useState } from "react";
import axios from "axios";
import { ShieldCheckIcon, EnvelopeIcon, LockClosedIcon, KeyIcon, CheckCircleIcon } from "@heroicons/react/24/outline";

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function SecuritySettings({ currentUser, showMessage }) {
    const [step, setStep] = useState(1); // 1: Credentials, 2: Code 1, 3: New Email, 4: Code 2
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [code, setCode] = useState("");
    const [code2, setCode2] = useState("");
    const [newEmail, setNewEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleRequestCode1 = async (e) => {
        e.preventDefault();
        if (email !== currentUser.email) {
            showMessage("❌ L'email saisi ne correspond pas à votre compte actuel");
            return;
        }

        setIsLoading(true);
        try {
            const response = await axios.post(`${API_BASE}/auth/admin/request-email-change-code`, { 
                email, 
                password 
            }, { withCredentials: true });
            
            showMessage(`✅ ${response.data.message}`);
            setStep(2);
        } catch (err) {
            showMessage("❌ " + (err.response?.data?.message || "Erreur lors de la vérification"));
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyCode1 = async (e) => {
        if (e) e.preventDefault();
        setIsLoading(true);
        try {
            await axios.post(`${API_BASE}/auth/admin/verify-current-email-code`, {
                code
            }, { withCredentials: true });
            setStep(3);
        } catch (error) {
            showMessage("❌ " + (error.response?.data?.message || "Code invalide"));
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerify1AndRequestNew = async (e) => {
        e.preventDefault();
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(newEmail)) {
            showMessage("❌ Veuillez entrer une adresse email valide");
            return;
        }

        if (newEmail === currentUser.email) {
            showMessage("❌ Le nouvel email doit être différent de l'actuel");
            return;
        }

        setIsLoading(true);
        try {
            const response = await axios.post(`${API_BASE}/auth/admin/verify-and-request-new`, {
                email,
                code,
                newEmail
            }, { withCredentials: true });
            
            showMessage(`✅ ${response.data.message}`);
            setStep(4);
        } catch (err) {
            showMessage("❌ " + (err.response?.data?.message || "Erreur lors de la validation"));
        } finally {
            setIsLoading(false);
        }
    };

    const handleFinalizeChange = async (e) => {
        e.preventDefault();
        
        setIsLoading(true);
        try {
            const response = await axios.put(`${API_BASE}/auth/admin/finalize-email-change`, {
                code: code2
            }, { withCredentials: true });
            
            showMessage(`✨ ${response.data.message}`);
            
            setTimeout(() => {
                window.location.reload();
            }, 2000);

            setStep(1);
        } catch (err) {
            showMessage("❌ " + (err.response?.data?.message || "Erreur finale"));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
            {/* Header Card */}
            <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-8 -mr-8 h-48 w-48 bg-white/10 rounded-full blur-3xl"></div>
                <div className="relative z-10 flex items-center gap-6">
                    <div className="h-16 w-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30">
                        <EnvelopeIcon className="w-10 h-10 text-white" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black tracking-tight">Modification de l'Email Maître</h2>
                        <p className="text-blue-100 text-sm font-bold opacity-90">Validation double authentification</p>
                    </div>
                </div>
            </div>

            {/* Stepper Info */}
            <div className="flex justify-between items-center px-4 overflow-x-auto pb-4">
                {[
                    { s: 1, label: "Identification", icon: <LockClosedIcon className="w-4 h-4" /> },
                    { s: 2, label: "Code Actuel", icon: <KeyIcon className="w-4 h-4" /> },
                    { s: 3, label: "Nouvel Email", icon: <EnvelopeIcon className="w-4 h-4" /> },
                    { s: 4, label: "Code Nouveau", icon: <KeyIcon className="w-4 h-4" /> }
                ].map((item) => (
                    <div key={item.s} className="flex flex-col items-center gap-2 min-w-[80px]">
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                            step >= item.s 
                                ? "bg-indigo-600 text-white shadow-lg ring-4 ring-indigo-500/20" 
                                : "bg-slate-200 dark:bg-slate-800 text-slate-400"
                        }`}>
                            {step > item.s ? <CheckCircleIcon className="w-6 h-6" /> : item.icon}
                        </div>
                        <span className={`text-[10px] font-black uppercase tracking-widest text-center ${
                            step >= item.s ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400"
                        }`}>
                            {item.label}
                        </span>
                    </div>
                ))}
            </div>

            {/* Form Card */}
            <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 md:p-10 border border-slate-100 dark:border-slate-700/50 shadow-soft">
                {step === 1 && (
                    <form onSubmit={handleRequestCode1} className="space-y-6" autoComplete="off">
                        <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 border-l-4 border-indigo-500 rounded-r-xl mb-6">
                            <p className="text-xs text-indigo-800 dark:text-indigo-300 font-bold leading-relaxed">
                                Étape 1 : Vérification de vos accès actuels. Vous devez saisir vos identifiants manuellement pour confirmer votre identité.
                            </p>
                        </div>
                        
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] px-1">
                                    Email actuel
                                </label>
                                <input
                                    type="email"
                                    className="w-full pl-6 pr-4 py-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900 dark:text-white shadow-inner"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    autoComplete="off"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] px-1">
                                    Mot de passe actuel
                                </label>
                                <div className="relative group">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        className="w-full pl-6 pr-12 py-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900 dark:text-white shadow-inner"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        autoComplete="new-password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400"
                                    >
                                        {showPassword ? "Masquer" : "Voir"}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-4 bg-indigo-600 text-white font-black text-[10px] uppercase tracking-widest rounded-2xl shadow-lg active:scale-[0.98] transition-all"
                        >
                            {isLoading ? "Chargement..." : "Vérifier et envoyer code actuel"}
                        </button>
                    </form>
                )}

                {step === 2 && (
                    <div className="space-y-6">
                        <div className="text-center space-y-2 mb-8">
                            <p className="text-xs text-slate-500 font-bold">Entrez le code envoyé à votre email actuel.</p>
                        </div>
                        <input
                            type="text"
                            maxLength="6"
                            placeholder="000000"
                            className="w-full max-w-[240px] mx-auto block px-4 py-6 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 text-center text-3xl font-black tracking-[0.5em] text-slate-900 dark:text-white shadow-inner"
                            value={code}
                            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                        />
                        <button
                            onClick={handleVerifyCode1}
                            disabled={code.length !== 6 || isLoading}
                            className="w-full py-4 bg-indigo-600 text-white font-black text-[10px] uppercase tracking-widest rounded-2xl shadow-lg active:scale-[0.98] transition-all disabled:opacity-50"
                        >
                            {isLoading ? "Vérification..." : "Suivant : Choisir nouvel email"}
                        </button>
                    </div>
                )}

                {step === 3 && (
                    <form onSubmit={handleVerify1AndRequestNew} className="space-y-6">
                        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 border-l-4 border-emerald-500 rounded-r-xl mb-6">
                            <p className="text-xs text-emerald-800 dark:text-emerald-300 font-bold">
                                Étape 2 : Saisissez la nouvelle adresse. Un code de confirmation y sera envoyé.
                            </p>
                        </div>
                        <input
                            type="email"
                            placeholder="nouvel-email@exemple.com"
                            className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 font-bold text-slate-900 dark:text-white shadow-inner"
                            value={newEmail}
                            onChange={(e) => setNewEmail(e.target.value)}
                            required
                        />
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-4 bg-emerald-600 text-white font-black text-[10px] uppercase tracking-widest rounded-2xl shadow-lg active:scale-[0.98] transition-all"
                        >
                            {isLoading ? "Envoi..." : "Envoyer code au nouvel email"}
                        </button>
                    </form>
                )}

                {step === 4 && (
                    <form onSubmit={handleFinalizeChange} className="space-y-6 text-center">
                        <div className="space-y-2 mb-8">
                            <p className="text-xs text-slate-500 font-bold">Confirmez la validité du nouvel email :</p>
                            <p className="text-sm font-black text-indigo-600">{newEmail}</p>
                        </div>
                        <input
                            type="text"
                            maxLength="6"
                            placeholder="000000"
                            className="w-full max-w-[240px] mx-auto block px-4 py-6 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 text-center text-3xl font-black tracking-[0.5em] text-slate-900 dark:text-white shadow-inner"
                            value={code2}
                            onChange={(e) => setCode2(e.target.value.replace(/\D/g, ''))}
                            required
                        />
                        <button
                            type="submit"
                            disabled={isLoading || code2.length !== 6}
                            className="w-full py-4 bg-gradient-to-r from-indigo-600 to-emerald-600 text-white font-black text-[10px] uppercase tracking-widest rounded-2xl shadow-lg active:scale-[0.98] transition-all disabled:opacity-50"
                        >
                            {isLoading ? "Finalisation..." : "Confirmer et mettre à jour"}
                        </button>
                    </form>
                )}
            </div>

            <style jsx>{`
                .animate-fade-in {
                    animation: fadeIn 0.5s ease-out;
                }
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
}
