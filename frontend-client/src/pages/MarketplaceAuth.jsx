import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import MarketplaceNavbar from '../components/MarketplaceNavbar';
import MarketplaceFooter from '../components/MarketplaceFooter';
import { register, registerPDV, verifyEmail, resendCode, forgotPassword, verifyResetCode, resetPassword } from '../services/authService';
import LocationPicker from '../components/common/LocationPicker';
import { getShortPlusCode } from '../utils/plusCodeUtils';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const MarketplaceAuth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  // --- UI STATE ---
  const [activeTab, setActiveTab] = React.useState(searchParams.get('tab') === 'register' ? 'register' : 'login'); // 'login' or 'register'
  const [regStep, setRegStep] = React.useState('role_selection'); // 'role_selection', 'form', 'verification', 'success_pdv'

  React.useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'register') {
      setActiveTab('register');
      setRegStep('role_selection');
    } else if (tab === 'login') {
      setActiveTab('login');
    }
  }, [searchParams]);
  const [selectedRole, setSelectedRole] = useState(null); // 'client' or 'pdv'

  // --- LOGIN STATE ---
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // --- REGISTER STATE (Common) ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [telephone, setTelephone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // --- CLIENT FIELDS ---
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [clientLat, setClientLat] = useState('');
  const [clientLng, setClientLng] = useState('');
  const [clientGov, setClientGov] = useState('');

  // --- PDV FIELDS ---
  const [magasinNom, setMagasinNom] = useState('');
  const [responsableNom, setResponsableNom] = useState('');
  const [adresse, setAdresse] = useState('');
  const [matriculeFiscale, setMatriculeFiscale] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [typeDocument, setTypeDocument] = useState('registre_commerce');
  const [documentFile, setDocumentFile] = useState(null);

  // --- VERIFICATION STATE ---
  const [verificationCode, setVerificationCode] = useState('');
  const [verifying, setVerifying] = useState(false);

  // --- FORGOT PASSWORD STATE ---
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState('email'); // 'email', 'code', 'password', 'success'
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');

  // --- HANDLERS ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const response = await axios.post(`${API_BASE}/client/auth/login`, {
        email: loginEmail,
        password: loginPassword
      });
      
      login(response.data);
      navigate('/');
    } catch (err) {
      const msg = err.response?.data?.message || "Email ou mot de passe incorrect";
      setLoginError(msg);
      
      if (err.response?.data?.needsVerification) {
        setEmail(loginEmail);
        setActiveTab('register');
        setRegStep('verification');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleForgotEmailSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotLoading(true);
    try {
      await forgotPassword(resetEmail);
      setForgotStep('code');
    } catch (err) {
      setForgotError(err.message || "Erreur lors de l'envoi du code");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleForgotCodeSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotLoading(true);
    try {
      await verifyResetCode(resetEmail, resetCode);
      setForgotStep('password');
    } catch (err) {
      setForgotError(err.message || "Code invalide ou expiré");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      return setForgotError("Les mots de passe ne correspondent pas");
    }
    setForgotError('');
    setForgotLoading(true);
    try {
      await resetPassword(resetEmail, resetCode, newPassword);
      setForgotStep('success');
      setTimeout(() => {
        setIsForgotMode(false);
        setForgotStep('email');
        setActiveTab('login');
      }, 3000);
    } catch (err) {
      setForgotError(err.message || "Erreur lors de la réinitialisation");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const setErrorWithScroll = (msg) => {
      setError(msg);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    
    setError('');
    
    if (password !== confirmPassword) {
      setErrorWithScroll("Les mots de passe ne correspondent pas");
      return;
    }

    // Email validation (standard regex)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorWithScroll("Veuillez entrer une adresse e-mail valide (ex: contact@domaine.com)");
      return;
    }

    // Telephone validation (must be numeric and 8 digits for Tunisia)
    const phoneRegex = /^[0-9]{8,15}$/;
    if (!phoneRegex.test(telephone)) {
      setErrorWithScroll("Le numéro de téléphone doit contenir entre 8 et 15 chiffres");
      return;
    }

    setLoading(true);
    try {
      if (selectedRole === 'client') {
        if (!clientLat || !clientLng) {
          setErrorWithScroll("Veuillez désigner précisément votre adresse de livraison sur la carte.");
          setLoading(false);
          return;
        }

        const plusCode = getShortPlusCode(Number(clientLat), Number(clientLng));
        const suffix = clientGov ? ` ${clientGov}` : '';
        await register({
          nom,
          prenom,
          email,
          password,
          telephone,
          adresse: {
            latitude: Number(clientLat),
            longitude: Number(clientLng),
            rue: plusCode ? `📍 ${plusCode}${suffix}` : 'Point sur la carte',
            gouvernorat: clientGov || 'Tunisie'
          }
        });
        setRegStep('verification');
      } else {
        // PDV Specific Validations
        if (!documentFile) {
          setErrorWithScroll("Veuillez télécharger un document d'approbation (Registre Commerce, Patente, etc.)");
          setLoading(false);
          return;
        }

        if (!latitude || !longitude) {
          setErrorWithScroll("Veuillez sélectionner l'emplacement de votre magasin sur la carte");
          setLoading(false);
          return;
        }

        const formData = new FormData();
        formData.append('nom', magasinNom);
        formData.append('responsable_nom', responsableNom);
        formData.append('email', email);
        formData.append('password', password);
        formData.append('telephone', telephone);
        formData.append('adresse', adresse);
        if (matriculeFiscale) formData.append('matricule_fiscale', matriculeFiscale);
        if (latitude) formData.append('latitude', parseFloat(latitude));
        if (longitude) formData.append('longitude', parseFloat(longitude));
        formData.append('type_document', typeDocument);
        if (documentFile) formData.append('document', documentFile);

        await registerPDV(formData);
        setRegStep('verification');
      }
    } catch (err) {
      setError(err.message || "Erreur lors de l'inscription");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setVerifying(true);

    try {
      const result = await verifyEmail(email, verificationCode);
      if (selectedRole === 'pdv' || result.needsApproval) {
        setRegStep('success_pdv');
      } else {
        login(result);
        navigate('/');
      }
    } catch (err) {
      setError(err.message || "Code invalide ou expiré");
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    try {
      await resendCode(email);
      setSuccess("Nouveau code envoyé !");
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="marketplace-body min-h-screen bg-gray-50 flex flex-col font-sans">
      <MarketplaceNavbar />
      
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className={`w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100 p-8 transition-all duration-500 ${selectedRole === 'pdv' && activeTab === 'register' && regStep === 'form' ? 'max-w-4xl' : 'max-w-md'}`}>
          
          {/* TABS SELECTOR */}
          <div className="flex bg-gray-100 p-1.5 rounded-2xl mb-8">
            <button 
              onClick={() => setActiveTab('login')}
              className={`flex-1 py-3 text-sm font-black rounded-xl transition-all ${activeTab === 'login' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-800'}`}
            >
              Connexion
            </button>
            <button 
              onClick={() => {
                setActiveTab('register');
                setRegStep('role_selection');
              }}
              className={`flex-1 py-3 text-sm font-black rounded-xl transition-all ${activeTab === 'register' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-500 hover:text-gray-800'}`}
            >
              Inscription
            </button>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-3xl font-black text-blue-900 mb-2">
              {activeTab === 'login' ? 'Bon Retour !' : 
               regStep === 'verification' ? 'Vérifiez votre Email' :
               regStep === 'success_pdv' ? 'Presque prêt !' :
               'Créer un Compte'}
            </h2>
            <div className="w-12 h-1.5 bg-blue-600 mx-auto rounded-full"></div>
          </div>

          {/* --- LOGIN FORM --- */}
          {activeTab === 'login' && !isForgotMode && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              {loginError && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start text-red-700 text-sm">
                  <svg className="w-5 h-5 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-6">
                <input 
                  type="email" 
                  required 
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-700"
                  placeholder="E-mail *"
                />
                <div className="space-y-2">
                  <input 
                    type="password" 
                    required 
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-700"
                    placeholder="Mot de passe *"
                  />
                  <div className="text-right">
                    <button 
                      type="button"
                      onClick={() => setIsForgotMode(true)}
                      className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors"
                    >
                      Mot de passe oublié ?
                    </button>
                  </div>
                </div>
                <button 
                  type="submit" 
                  disabled={loginLoading}
                  className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-100 flex justify-center items-center"
                >
                  {loginLoading ? 'Connexion...' : 'Me connecter'}
                </button>
              </form>
            </div>
          )}

          {/* --- FORGOT PASSWORD FLOW --- */}
          {activeTab === 'login' && isForgotMode && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <button 
                onClick={() => setIsForgotMode(false)}
                className="text-blue-600 font-black text-sm mb-6 flex items-center gap-2 hover:translate-x-[-4px] transition-transform"
              >
                ← Retour à la connexion
              </button>

              {forgotError && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-bold">
                  {forgotError}
                </div>
              )}

              {forgotStep === 'email' && (
                <form onSubmit={handleForgotEmailSubmit} className="space-y-6">
                  <div className="text-center mb-6">
                    <p className="text-gray-500 font-bold text-sm">Entrez votre email pour recevoir un code de réinitialisation.</p>
                  </div>
                  <input 
                    type="email" 
                    required 
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full px-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-700"
                    placeholder="Votre E-mail *"
                  />
                  <button 
                    type="submit" 
                    disabled={forgotLoading}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-100 flex justify-center items-center"
                  >
                    {forgotLoading ? 'Envoi...' : 'Envoyer le code'}
                  </button>
                </form>
              )}

              {forgotStep === 'code' && (
                <form onSubmit={handleForgotCodeSubmit} className="space-y-6">
                  <div className="text-center mb-6">
                    <p className="text-gray-500 font-bold text-sm">Un code a été envoyé à <span className="text-blue-600">{resetEmail}</span></p>
                  </div>
                  <input 
                    type="text" 
                    required 
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    className="w-full px-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none font-black text-center text-2xl tracking-widest text-gray-700"
                    placeholder="000000"
                  />
                  <button 
                    type="submit" 
                    disabled={forgotLoading}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-100 flex justify-center items-center"
                  >
                    {forgotLoading ? 'Vérification...' : 'Vérifier le code'}
                  </button>
                  <div className="text-center">
                    <button 
                      type="button"
                      onClick={handleForgotEmailSubmit}
                      disabled={forgotLoading}
                      className="text-sm font-bold text-gray-400 hover:text-blue-600 transition-colors"
                    >
                      Renvoyer le code
                    </button>
                  </div>
                </form>
              )}

              {forgotStep === 'password' && (
                <form onSubmit={handleResetPasswordSubmit} className="space-y-6">
                  <div className="text-center mb-6">
                    <p className="text-gray-500 font-bold text-sm">Définissez votre nouveau mot de passe.</p>
                  </div>
                  <input 
                    type="password" 
                    required 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-700"
                    placeholder="Nouveau mot de passe *"
                  />
                  <input 
                    type="password" 
                    required 
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="w-full px-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-700"
                    placeholder="Confirmer le mot de passe *"
                  />
                  <button 
                    type="submit" 
                    disabled={forgotLoading}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-100 flex justify-center items-center"
                  >
                    {forgotLoading ? 'Réinitialisation...' : 'Changer le mot de passe'}
                  </button>
                </form>
              )}

              {forgotStep === 'success' && (
                <div className="text-center py-8 space-y-4">
                  <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-4xl mx-auto animate-bounce">
                    ✅
                  </div>
                  <h3 className="text-xl font-black text-gray-900">Succès !</h3>
                  <p className="text-gray-500 font-bold">Votre mot de passe a été mis à jour. Redirection vers la connexion...</p>
                </div>
              )}
            </div>
          )}

          {/* --- REGISTER FLOW --- */}
          {activeTab === 'register' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              
              {/* STEP 1: ROLE SELECTION */}
              {regStep === 'role_selection' && (
                <div className="space-y-4">
                  <p className="text-gray-500 text-center font-medium mb-6">Choisissez votre type de compte</p>
                  <button 
                    onClick={() => { setSelectedRole('client'); setRegStep('form'); }}
                    className="w-full p-6 border-2 border-gray-100 rounded-3xl hover:border-blue-500 hover:bg-blue-50 transition-all flex items-center gap-6 group"
                  >
                    <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">🛍️</div>
                    <div className="text-left">
                      <h4 className="font-black text-blue-900 text-lg">Client Particulier</h4>
                      <p className="text-sm text-gray-500 font-bold">Pour vos achats personnels</p>
                    </div>
                  </button>

                  <button 
                    onClick={() => { setSelectedRole('pdv'); setRegStep('form'); }}
                    className="w-full p-6 border-2 border-gray-100 rounded-3xl hover:border-blue-500 hover:bg-blue-50 transition-all flex items-center gap-6 group"
                  >
                    <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">🏪</div>
                    <div className="text-left">
                      <h4 className="font-black text-indigo-900 text-lg">Magasin / PDV</h4>
                      <p className="text-sm text-gray-500 font-bold">Pour votre activité professionnelle</p>
                    </div>
                  </button>
                </div>
              )}

              {/* STEP 2: FORM */}
              {regStep === 'form' && (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <button 
                    type="button"
                    onClick={() => setRegStep('role_selection')}
                    className="text-blue-600 font-black text-sm mb-4 flex items-center gap-2 hover:translate-x-[-4px] transition-transform"
                  >
                    ← Retour au choix du rôle
                  </button>

                  {error && <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm font-bold border border-red-100">{error}</div>}

                  {selectedRole === 'client' ? (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <input type="text" required value={prenom} onChange={(e)=>setPrenom(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold text-gray-700" placeholder="Prénom *" />
                        <input type="text" required value={nom} onChange={(e)=>setNom(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold text-gray-700" placeholder="Nom *" />
                      </div>

                      <div className="space-y-2 mt-4">
                        <label className="block text-xs font-bold text-gray-700">Désigner la position de livraison exacte sur la carte *</label>
                        <div className="rounded-2xl overflow-hidden border border-gray-200">
                          <LocationPicker 
                            onChange={(coords) => {
                              setClientLat(coords.latitude.toString());
                              setClientLng(coords.longitude.toString());
                              setClientGov(coords.governorate || '');
                            }}
                          />
                        </div>
                        {clientLat && clientLng ? (
                          <p className="text-[10px] font-bold text-green-600 uppercase tracking-widest font-mono">✓ Position : {clientLat}, {clientLng}</p>
                        ) : (
                          <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">⚠ Veuillez désigner votre adresse sur la carte</p>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input type="text" required value={magasinNom} onChange={(e)=>setMagasinNom(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold" placeholder="Nom du Magasin *" />
                        <input type="text" required value={responsableNom} onChange={(e)=>setResponsableNom(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold" placeholder="Nom du Responsable *" />
                        <input type="text" required value={adresse} onChange={(e)=>setAdresse(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold" placeholder="Adresse du Magasin *" />
                        <input type="text" value={matriculeFiscale} onChange={(e)=>setMatriculeFiscale(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold" placeholder="Matricule Fiscale (Optionnel)" />
                      </div>

                      <div className="space-y-4">
                        <label className="block text-sm font-bold text-gray-700">Document d'approbation *</label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {[
                            { id: 'registre_commerce', label: 'Registre Commerce' },
                            { id: 'patente', label: 'Patente' },
                            { id: 'facture_officielle', label: 'Facture Officielle' }
                          ].map(doc => (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => setTypeDocument(doc.id)}
                              className={`px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                                typeDocument === doc.id 
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-100' 
                                  : 'bg-white text-gray-500 border-gray-100 hover:border-blue-200'
                              }`}
                            >
                              {doc.label}
                            </button>
                          ))}
                        </div>
                        
                        <div className="relative">
                          <input 
                            type="file" 
                            id="pdv-doc-upload"
                            onChange={(e) => setDocumentFile(e.target.files[0])}
                            className="hidden"
                            accept=".pdf,image/*"
                          />
                          <label 
                            htmlFor="pdv-doc-upload"
                            className="flex items-center justify-center gap-3 w-full p-4 border-2 border-dashed border-gray-200 rounded-2xl cursor-pointer hover:bg-gray-50 transition-all group"
                          >
                            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                            </div>
                            <div className="text-left">
                              <p className="text-xs font-black text-slate-900 uppercase tracking-widest">
                                {documentFile ? documentFile.name : "Choisir un document"}
                              </p>
                              <p className="text-[10px] font-bold text-gray-400">PDF ou Image (Max 10MB)</p>
                            </div>
                          </label>
                        </div>
                      </div>
                      
                      <div className="col-span-1 md:col-span-2">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Localisation du Magasin (Maps) *</label>
                        <div className="rounded-2xl overflow-hidden border border-gray-200">
                          <LocationPicker 
                            onChange={(coords) => {
                              setLatitude(coords.latitude.toString());
                              setLongitude(coords.longitude.toString());
                              
                              const plusCode = getShortPlusCode(Number(coords.latitude), Number(coords.longitude));
                              const suffix = coords.governorate ? ` ${coords.governorate}` : '';
                              if (plusCode) {
                                setAdresse(prev => {
                                  if (!prev || prev === 'Point sur la carte' || prev === 'Sélectionné sur la carte') {
                                    return `📍 ${plusCode}${suffix}`;
                                  } else if (!prev.includes('+')) {
                                    return `${prev} (📍 ${plusCode}${suffix})`;
                                  }
                                  return prev;
                                });
                              }
                            }}
                          />
                        </div>
                        {(latitude && longitude) ? (
                          <p className="mt-2 text-[10px] font-bold text-green-600 uppercase tracking-widest">✓ Position sélectionnée : {latitude}, {longitude}</p>
                        ) : (
                          <p className="mt-2 text-[10px] font-bold text-amber-500 uppercase tracking-widest">⚠ Veuillez cliquer sur la carte pour définir la position</p>
                        )}
                      </div>
                    </>
                  )}

                  <div className={selectedRole === 'pdv' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-4'}>
                    <input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold" placeholder="E-mail *" />
                    <input type="tel" required value={telephone} onChange={(e)=>setTelephone(e.target.value.replace(/\D/g, ''))} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold" placeholder="Téléphone *" />
                    
                    <div className="grid grid-cols-2 gap-4 col-span-full">
                      <input type="password" required value={password} onChange={(e)=>setPassword(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold" placeholder="MDP *" />
                      <input type="password" required value={confirmPassword} onChange={(e)=>setConfirmPassword(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold" placeholder="Confirmer *" />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={loading}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-100 mt-4"
                  >
                    {loading ? 'Inscription...' : "S'inscrire"}
                  </button>
                </form>
              )}

              {/* STEP 3: VERIFICATION */}
              {regStep === 'verification' && (
                <div className="space-y-6">
                  <div className="text-center p-4 bg-blue-50 rounded-2xl border border-blue-100">
                    <p className="text-sm text-blue-800 font-bold">Un code a été envoyé à <strong>{email}</strong></p>
                  </div>

                  {error && <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm font-bold border border-red-100">{error}</div>}
                  {success && <div className="p-4 bg-green-50 text-green-700 rounded-xl text-sm font-bold border border-green-100">{success}</div>}

                  <form onSubmit={handleVerify} className="space-y-6">
                    <input 
                      type="text" 
                      maxLength="6"
                      required
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      className="w-full px-4 py-6 bg-gray-50 border-2 border-gray-200 rounded-3xl focus:border-blue-500 outline-none font-black text-center text-4xl tracking-[1rem] transition-all"
                      placeholder="000000"
                    />

                    <button 
                      type="submit"
                      disabled={verifying}
                      className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-100"
                    >
                      {verifying ? 'Vérification...' : 'Vérifier mon compte'}
                    </button>
                  </form>

                  <button 
                    onClick={handleResend}
                    className="w-full text-sm font-black text-blue-600 hover:underline"
                  >
                    Renvoyer le code
                  </button>
                </div>
              )}

              {/* STEP 4: SUCCESS PDV */}
              {regStep === 'success_pdv' && (
                <div className="text-center space-y-6 py-8 animate-in zoom-in duration-500">
                  <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-5xl mx-auto shadow-inner">✓</div>
                  <div>
                    <h4 className="text-2xl font-black text-gray-900 mb-2">Inscription Réussie !</h4>
                    <p className="text-gray-500 font-medium px-4">
                      Votre demande est maintenant en cours de validation par notre équipe. 
                      Vous recevrez un email dès que votre compte sera activé.
                    </p>
                  </div>
                  <button 
                    onClick={() => { setActiveTab('login'); setRegStep('role_selection'); }}
                    className="w-full py-4 bg-gray-900 text-white rounded-2xl font-black text-lg hover:bg-gray-800 transition-all"
                  >
                    Retour à la connexion
                  </button>
                </div>
              )}

            </div>
          )}
        </div>
      </div>
      <MarketplaceFooter />
    </div>
  );
};

export default MarketplaceAuth;
