import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { getVoyagesByChauffeur, demarrerVoyage, terminerVoyage } from "../services/voyageService";
import { getAllDeliveries, updateDeliveryStatus, reportProductFailure } from "../services/deliveryService";

import { getUserNotifications } from "../services/notificationService";
import { lireVoyageActuelAvantDemarrage, afficherResumeVoyage } from "../utils/voyageDataReader";
import Notification from "../components/common/Notification";
import ResponsableNotificationPanel from "../components/common/ResponsableNotificationPanel";
import ConfirmModal from "../components/common/ConfirmModal";
import useDriverTracking from "../hooks/useDriverTracking";
import useDashboardSocket from "../hooks/useDashboardSocket";
import PaymentModal from '../components/chauffeur/PaymentModal';
import { calculateLivraisonTotal } from '../utils/livraisonUtils';
import { useLoading } from '../contexts/LoadingContext';
import { useTheme } from "../contexts/ThemeContext";

import { ArrowRightOnRectangleIcon, MapIcon, CalendarDaysIcon, UserIcon, TruckIcon, BellIcon, ChatBubbleLeftEllipsisIcon, SunIcon, MoonIcon } from "@heroicons/react/24/outline";

import { getImageUrl } from "../utils/imageUtils";

// Import des nouveaux composants modulaires
import {
    PlanningTab,
    ProfilTab,
    VoyageDetailsModal,
    EchecLivraisonModal,
    B2BActuelTab
} from "../components/chauffeur";
import MessengerTab from "../components/dashboard/MessengerTab";




export default function ChauffeurDashboard() {
    const { user: currentUser, logout, setUser: setAuthUser } = useAuth();
    const { theme, isDark, changeTheme } = useTheme();
    const { startLoading, stopLoading } = useLoading();
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState(() => {
        return localStorage.getItem('chauffeurDashboard_activeTab') || "actuel";
    });
    const [voyages, setVoyages] = useState([]);
    const [livraisons, setLivraisons] = useState([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("info");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [selectedVoyage, setSelectedVoyage] = useState(null);
    const [showVoyageDetails, setShowVoyageDetails] = useState(false);
    const [voyageDetailsLivraisons, setVoyageDetailsLivraisons] = useState([]);
    const [showEchecModal, setShowEchecModal] = useState(false);
    const [selectedLivraisonForEchec, setSelectedLivraisonForEchec] = useState(null);
    // États pour les problèmes de produits spécifiques
    const [showProductEchecModal, setShowProductEchecModal] = useState(false);
    const [selectedProductForEchec, setSelectedProductForEchec] = useState(null);
    const [selectedLivraisonForProductEchec, setSelectedLivraisonForProductEchec] = useState(null);
    const [notificationOpen, setNotificationOpen] = useState(false);
    const [unreadNotifCount, setUnreadNotifCount] = useState(0);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [activeLivraisonForPayment, setActiveLivraisonForPayment] = useState(null);
    const [confirmModalState, setConfirmModalState] = useState({
        isOpen: false,
        action: null,
        voyageId: null,
        title: "",
        message: "",
        confirmText: "",
        confirmColor: "",
        icon: "question"
    });
    // ✅ OPTIMISATION: Obtenir le voyage actuel (En cours, sinon le plus proche en attente)
    const currentVoyage = useMemo(() => {
        const enCours = voyages.find(v => v.statut === 'EN_COURS');
        if (enCours) return enCours;

        const enAttente = voyages.filter(v => v.statut === 'EN_ATTENTE');
        if (enAttente.length > 0) {
            // Priorité : Voyage d'aujourd'hui
            const maintenant = new Date();
            const aujourdhuiStr = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate()).getTime();
            
            const aujourdhuiVoyage = enAttente.find(v => {
                const d = new Date(v.date_depart);
                const dOnly = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
                return dOnly === aujourdhuiStr;
            });
            
            if (aujourdhuiVoyage) return aujourdhuiVoyage;

            // Sinon : Le plus proche (trié par date_depart)
            return [...enAttente].sort((a, b) => new Date(a.date_depart) - new Date(b.date_depart))[0];
        }
        return null;
    }, [voyages]);

    // États pour le tracking GPS (V2 Socket.IO)
    useDriverTracking(
        null, // Token géré par cookie
        currentVoyage?._id,
        !!user // Actif dès que l'utilisateur est connecté
    );

    
    const [highlightVoyageId, setHighlightVoyageId] = useState(null);
    const navigate = useNavigate();

    // Ref pour éviter de recharger les données quand elles sont déjà chargées
    const dataLoadedRef = useRef(false);

    const showMessage = useCallback((msg, duration = 3000) => {
        // Détecter automatiquement le type de message basé sur le contenu
        let type = "info";
        let cleanMsg = msg;

        if (msg.startsWith("✅") || msg.includes("succès") || msg.includes("démarré") || msg.includes("terminé") || msg.includes("livrée")) {
            type = "success";
            cleanMsg = msg.replace(/^✅\s*/, "");
        } else if (msg.startsWith("❌") || msg.includes("Erreur") || msg.includes("erreur")) {
            type = "error";
            cleanMsg = msg.replace(/^❌\s*/, "");
        } else if (msg.startsWith("⚠️") || msg.includes("Attention") || msg.includes("attention") || msg.includes("déjà")) {
            type = "warning";
            cleanMsg = msg.replace(/^⚠️\s*/, "");
        }

        setMessage(cleanMsg);
        setMessageType(type);
        setTimeout(() => {
            setMessage("");
            setMessageType("info");
        }, duration);
    }, []);

    const loadVoyages = useCallback(async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
            // ✅ OPTIMISATION: Filtrage côté serveur - ne charge que les voyages du chauffeur connecté
            const data = await getVoyagesByChauffeur(user.id);
            setVoyages(data);
        } catch (err) {
            showMessage("❌ Erreur chargement voyages: " + err.message);
        } finally {
            setLoading(false);
        }
    }, [user?.id, showMessage]);

    // ✅ OPTIMISATION: Charge voyages ET livraisons en parallèle
    // Le backend filtre déjà par chauffeur - pas de filter côté client
    const loadVoyagesAndLivraisons = useCallback(async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
            // getVoyagesByChauffeur filtre côté serveur - beaucoup plus rapide
            const [mesVoyagesData, allLivraisonsData] = await Promise.all([
                getVoyagesByChauffeur(user.id),
                getAllDeliveries()
            ]);
            setVoyages(mesVoyagesData);
            const mesVoyagesIds = mesVoyagesData.map(v => v._id);
            const mesLivraisons = allLivraisonsData.filter(l => {
                const voyageId = l.voyage?._id || l.voyage;
                return voyageId && mesVoyagesIds.some(id => id.toString() === voyageId.toString());
            });
            setLivraisons(mesLivraisons);
        } catch (err) {
            showMessage("❌ Erreur chargement: " + err.message);
        } finally {
            setLoading(false);
        }
    }, [user?.id, showMessage]);

    useDashboardSocket(useMemo(() => ({
        new_delivery: () => {
            loadVoyagesAndLivraisons();
        },
        delivery_status_changed: () => {
            loadVoyagesAndLivraisons();
        },
        voyage_created: () => {
            loadVoyagesAndLivraisons();
        },
        voyage_started: () => {
            loadVoyagesAndLivraisons();
        },
        voyage_finished: () => {
            loadVoyagesAndLivraisons();
        },
        voyage_cancelled: () => {
            loadVoyagesAndLivraisons();
        },
        voyage_updated: () => {
            loadVoyagesAndLivraisons();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [loadVoyagesAndLivraisons]));

    const fetchUnread = useCallback(async () => {
        try {
            if (currentUser?.id) {
                const response = await getUserNotifications(currentUser.id, { unreadOnly: true, limit: 1 });
                setUnreadNotifCount(response.unreadCount || 0);
            }
        } catch (e) { /* silencieux */ }
    }, [currentUser?.id]);

    // ✅ Nettoyage des anciennes données obsolètes de localStorage
    useEffect(() => {
        if (localStorage.getItem('highlightVoyageId')) {
            localStorage.removeItem('highlightVoyageId');
        }
    }, []);

    useEffect(() => {
        if (currentUser) {
            setUser(currentUser);
            fetchUnread();
            
            // Refresh notifications every 60 seconds
            const interval = setInterval(fetchUnread, 60000);
            
            return () => {
                clearInterval(interval);
            };
        }
    }, [currentUser, fetchUnread]);

    useEffect(() => {
        if (!user) return;
        
        // Charger les données de base une seule fois (optimisation: pas de rechargement à chaque changement d'onglet)
        if (!dataLoadedRef.current) {
            loadVoyagesAndLivraisons();
            dataLoadedRef.current = true;
        } else if (activeTab === "profil" && voyages.length === 0) {
            // Charger les voyages seulement si non encore chargés
            loadVoyages();
        }
    }, [user, activeTab, voyages.length, loadVoyagesAndLivraisons, loadVoyages]);

    // Sauvegarder l'onglet actuel dans localStorage
    useEffect(() => {
        localStorage.setItem('chauffeurDashboard_activeTab', activeTab);
    }, [activeTab]);

    // Effacer le highlight après un certain temps
    useEffect(() => {
        if (highlightVoyageId) {
            const timer = setTimeout(() => {
                setHighlightVoyageId(null);
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [highlightVoyageId]);

    const handleImageClick = () => {
        const input = document.getElementById('avatar-input-chauffeur');
        if (input) input.click();
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('image', file);

        try {
            const { updateProfileImage } = await import('../services/userservice');
            const response = await updateProfileImage(formData);
            if (response.user) {
                setAuthUser(response.user);
                showMessage("✅ Photo de profil mise à jour avec succès");
            }
        } catch (err) {
            showMessage("❌ Erreur lors de l'envoi de l'image");
            console.error(err);
        }
    };


    // Les fonctions de tracking GPS sont maintenant gérées automatiquement par le hook useDriverTracking
    // quand le voyage passe au statut EN_COURS.

    const handleDemarrerVoyage = useCallback((voyageId) => {
        if (user?.id) {
            const donneesVoyage = lireVoyageActuelAvantDemarrage(voyages, livraisons, user.id);
            afficherResumeVoyage(donneesVoyage);
            if (!donneesVoyage.peutDemarrer) {
                showMessage("❌ Impossible de démarrer le voyage: " + donneesVoyage.validations.errors.join(", "));
                return;
            }
        }
        setConfirmModalState({
            isOpen: true,
            action: 'demarrer',
            voyageId: voyageId,
            title: "Démarrage du Voyage",
            message: "Êtes-vous sûr de vouloir démarrer ce trajet maintenant ? Le suivi GPS en direct sera activé sur votre appareil.",
            confirmText: "Démarrer le voyage",
            confirmColor: "bg-blue-600 hover:bg-blue-700 shadow-blue-600/20",
            icon: "play"
        });
    }, [user, voyages, livraisons, showMessage]);


    const handleTerminerVoyage = useCallback((voyageId) => {
        setConfirmModalState({
            isOpen: true,
            action: 'terminer',
            voyageId: voyageId,
            title: "Clôture du Voyage",
            message: "Avez-vous effectué toutes les livraisons et êtes-vous de retour au dépôt ? En confirmant, ce trajet sera définitivement clôturé.",
            confirmText: "Terminer le voyage",
            confirmColor: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20",
            icon: "check"
        });
    }, []);

    const handleConfirmAction = async () => {
        const { action, voyageId } = confirmModalState;
        setConfirmModalState(prev => ({ ...prev, isOpen: false }));

        if (action === 'demarrer') {
            startLoading("Démarrage du voyage en cours...");
            setLoading(true);
            try {
                await demarrerVoyage(voyageId);
                await loadVoyagesAndLivraisons();
                showMessage("✅ Voyage démarré");
                setActiveTab("actuel");
                localStorage.setItem('chauffeurDashboard_activeTab', "actuel");
            } catch (err) {
                showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
            } finally {
                setLoading(false);
                stopLoading();
            }
        } else if (action === 'terminer') {
            startLoading("Fin de voyage en cours...");
            setLoading(true);
            try {
                await terminerVoyage(voyageId);
                await loadVoyagesAndLivraisons();
                showMessage("✅ Voyage terminé");
            } catch (err) {
                showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
            } finally {
                setLoading(false);
                stopLoading();
            }
        }
    };

    const handleChangeLivraisonStatus = useCallback(async (livraisonId, newStatus, extraData = null) => {
        if (loading) {
            showMessage("⚠️ Opération en cours, veuillez patienter...");
            return;
        }

        // Si on marque comme LIVREE et qu'on n'a pas encore de données de paiement,
        // on ouvre d'abord le modal de paiement
        if (newStatus === 'LIVREE' && !extraData) {
            const livraison = livraisons.find(l => l._id === livraisonId);
            if (livraison) {
                setActiveLivraisonForPayment(livraison);
                setShowPaymentModal(true);
                return;
            }
        }

        startLoading("Mise à jour de la livraison...");
        setLoading(true);
        try {
            // Dans notre flux, extraData peut être soit une raisonEchec (string) soit un paymentData (object)
            let raisonEchec = null;
            let paymentData = {};

            if (typeof extraData === 'string') {
                raisonEchec = extraData;
            } else if (extraData && typeof extraData === 'object') {
                paymentData = extraData;
            }

            await updateDeliveryStatus(livraisonId, newStatus, raisonEchec, paymentData);
            await loadVoyagesAndLivraisons();
            showMessage(`✅ Livraison ${newStatus === 'LIVREE' ? 'livrée' : newStatus === 'ECHEC' ? 'marquée en échec' : 'mise à jour'}`);
        } catch (err) {
            const errorMessage = err.response?.data?.message || err.message || "Erreur inconnue";
            showMessage("❌ Erreur: " + errorMessage);
        } finally {
            setLoading(false);
            stopLoading();
        }
    }, [loading, loadVoyagesAndLivraisons, showMessage, livraisons]);
    const handleOpenEchecModal = (livraison) => {
        setSelectedLivraisonForEchec(livraison);
        setShowEchecModal(true);
    };

    // Nouvelle fonction pour gérer les problèmes de produits spécifiques
    const handleOpenProductEchecModal = (livraison, product, productIndex) => {
        setSelectedLivraisonForProductEchec(livraison);
        setSelectedProductForEchec({ ...product, index: productIndex });
        setShowProductEchecModal(true);
    };

    const handleConfirmEchec = async (raison) => {
        if (selectedLivraisonForEchec) {
            await handleChangeLivraisonStatus(selectedLivraisonForEchec._id, 'ECHEC', raison);
            setShowEchecModal(false);
            setSelectedLivraisonForEchec(null);
        }
    };

    // Nouvelle fonction pour confirmer le problème de produit spécifique
    const handleConfirmProductEchec = async (raison) => {
        if (selectedLivraisonForProductEchec && selectedProductForEchec) {
            try {
                setLoading(true);
                
                console.log('🔍 [DEBUG] Signalement produit:', {
                    livraisonId: selectedLivraisonForProductEchec._id,
                    productIndex: selectedProductForEchec.index,
                    productId: selectedProductForEchec.produit?._id || selectedProductForEchec.produit,
                    raison: raison,
                    productInfo: {
                        nom: selectedProductForEchec.nom,
                        quantite: selectedProductForEchec.quantite,
                        quantite_lots: selectedProductForEchec.quantite_lots
                    }
                });
                
                // Legacy fetch code removed
                
                // Appeler l'API pour marquer un produit spécifique en échec via le service
                const failureData = {
                    productIndex: selectedProductForEchec.index,
                    productId: selectedProductForEchec.produit?._id || selectedProductForEchec.produit,
                    raison: raison,
                    productInfo: {
                        nom: selectedProductForEchec.nom,
                        quantite: selectedProductForEchec.quantite,
                        quantite_lots: selectedProductForEchec.quantite_lots
                    }
                };

                console.log('📡 [DEBUG] Envoi signalement échec produit:', failureData);
                
                const result = await reportProductFailure(selectedLivraisonForProductEchec._id, failureData);
                console.log('✅ [DEBUG] Succès:', result);


                // Recharger les données pour mettre à jour l'interface
                await loadVoyagesAndLivraisons();
                showMessage(`✅ Problème signalé pour le produit: ${selectedProductForEchec.nom}`);
                
            } catch (error) {
                console.error('❌ [DEBUG] Erreur signalement problème produit:', error);
                showMessage("❌ Erreur: " + error.message);
            } finally {
                setLoading(false);
            }
            
            setShowProductEchecModal(false);
            setSelectedProductForEchec(null);
            setSelectedLivraisonForProductEchec(null);
        }
    };

    // ✅ OPTIMISATION: Utilise les livraisons déjà chargées en mémoire
    // Plus besoin de faire un appel API supplémentaire à chaque ouverture du modal
    const handleOpenVoyageDetails = useCallback((voyage) => {
        setSelectedVoyage(voyage);
        const voyageLivraisons = livraisons.filter(l => {
            const voyageId = l.voyage?._id || l.voyage;
            return voyageId && voyageId.toString() === voyage._id.toString();
        });
        setVoyageDetailsLivraisons(voyageLivraisons);
        setShowVoyageDetails(true);
    }, [livraisons]);

    const handleCloseVoyageDetails = () => {
        setShowVoyageDetails(false);
        setSelectedVoyage(null);
        setVoyageDetailsLivraisons([]);
    };

    const openInMaps = (target) => {
        if (!target) return;
        
        let latitude = null;
        let longitude = null;
        let addr = null;

        if (typeof target === 'object') {
            latitude = target.latitude;
            longitude = target.longitude;
            
            // Fallback: extraire depuis localisation_gps si nécessaire (format "lat,lng")
            if ((!latitude || !longitude) && target.localisation_gps) {
                const coords = target.localisation_gps.split(',');
                if (coords.length === 2) {
                    const lat = parseFloat(coords[0].trim());
                    const lng = parseFloat(coords[1].trim());
                    if (!isNaN(lat) && !isNaN(lng)) {
                        latitude = lat;
                        longitude = lng;
                    }
                }
            }
            addr = target.adresse || target.address || target.nom;
        } else if (typeof target === 'string') {
            addr = target;
        }

        // Si on a des coordonnées GPS valides, les utiliser en priorité
        if (latitude !== null && longitude !== null && !isNaN(latitude) && !isNaN(longitude) && (latitude !== 0 || longitude !== 0)) {
            window.open(`https://www.google.com/maps?q=loc:${latitude},${longitude}`, '_blank');
            return;
        }

        // Fallback sur l'adresse encodée
        if (addr) {
            const encodedAddress = encodeURIComponent(addr);
            window.open(`https://www.google.com/maps?q=${encodedAddress}`, '_blank');
        }
    };

    const callPhone = (phone) => {
        window.location.href = `tel:${phone}`;
    };

    const handleLogout = async () => {
        await logout();
        navigate("/");
    };
    

    // ✅ OPTIMISATION: useMemo évite le recalcul à chaque render
    // Ces calculs ne sont refaits que quand voyages ou livraisons changent réellement


    // ✅ OPTIMISATION: Livraisons du voyage actuel pré-filtrées (plus de filter inline dans JSX)
    const currentVoyageLivraisons = useMemo(() => {
        const vId = currentVoyage?._id;
        if (!vId) return [];
        return livraisons.filter(l => {
            const lId = l.voyage?._id || l.voyage;
            return lId && vId.toString() === lId.toString();
        });
    }, [currentVoyage, livraisons]);

    const tabs = [
        { id: "actuel", label: "Actuel", icon: <MapIcon className="w-6 h-6 text-emerald-500 drop-shadow-sm" /> },
        { id: "planning", label: "Planning", icon: <CalendarDaysIcon className="w-6 h-6 text-blue-500 drop-shadow-sm" /> },
        { id: "messenger", label: "Messages", icon: <ChatBubbleLeftEllipsisIcon className="w-6 h-6 text-brand-600 drop-shadow-sm" /> },
        { id: "profil", label: "Profil", icon: <UserIcon className="w-6 h-6 text-slate-500 drop-shadow-sm" /> },
    ];
    return (
        <div className="h-screen overflow-hidden bg-slate-50 dark:bg-slate-900 flex font-sans text-slate-900 dark:text-slate-100 font-medium transition-colors duration-200">
            {/* Desktop Sidebar */}
            <aside className={`hidden md:flex flex-col bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 h-screen sticky top-0 transition-all duration-300 shadow-soft dark:shadow-soft-dark z-10 ${sidebarCollapsed ? 'w-20' : 'w-64'}`}>
                <div className="flex items-center justify-between h-20 border-b border-slate-100 dark:border-slate-700 px-4">
                    {!sidebarCollapsed && (
                        <div className="flex items-center overflow-hidden">
                            <div className="h-12 w-12 shrink-0 bg-brand-50 dark:bg-brand-900 rounded-2xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 transition-all duration-300 hover:scale-105 overflow-hidden shadow-lg shadow-brand-500/10 ring-4 ring-brand-500/5 group">
                                {currentUser?.profileImage ? (
                                    <img 
                                        src={getImageUrl(currentUser.profileImage)} 
                                        alt="Avatar" 
                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                                    />
                                ) : (
                                    <UserIcon className="w-7 h-7 opacity-80" />
                                )}
                            </div>
                            <div className="ml-3.5 flex flex-col min-w-0">
                                <span className="text-base font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">Chauffeur</span>
                                <span className="text-xs text-slate-500 dark:text-slate-400 truncate font-medium">{currentUser?.username || "Admin"}</span>
                            </div>
                        </div>
                    )}
                    {sidebarCollapsed && (
                        <div className="h-10 w-10 bg-white dark:bg-slate-700 rounded-xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-slate-200 dark:border-slate-600 mx-auto transition-all duration-300 hover:scale-105 overflow-hidden shadow-sm shadow-brand-500/10 group">
                            <UserIcon className="w-6 h-6" />
                        </div>
                    )}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                            className={`p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300 transition-colors ${sidebarCollapsed ? 'mx-auto mt-2' : ''}`}
                            title={sidebarCollapsed ? "Ouvrir le menu" : "Fermer le menu"}
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                {sidebarCollapsed ? (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                                ) : (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
                    <ul className="space-y-2">
                        {tabs.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <li key={tab.id}>
                                    <button
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : ''} px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 group ${isActive
                                            ? "bg-brand-50 dark:bg-brand-900 text-brand-700 dark:text-brand-300 ring-1 ring-brand-100 dark:ring-brand-800 shadow-sm"
                                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-200"
                                        }`}
                                        title={sidebarCollapsed ? tab.label : ''}
                                    >
                                         <span className={`transition-transform duration-200 group-hover:scale-110 ${isActive ? 'opacity-100' : 'opacity-70'} ${!sidebarCollapsed ? 'mr-3' : ''}`}>
                                            {tab.icon}
                                        </span>
                                        {!sidebarCollapsed && tab.label}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className="p-4 border-t border-slate-100 dark:border-slate-700 mt-auto space-y-2">
                    {/* Aligned Notification Button */}
                    <button
                        onClick={() => setNotificationOpen(true)}
                        className={`w-full flex items-center justify-center px-4 py-3 text-sm font-semibold text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all active:scale-95 border border-slate-100 dark:border-slate-700/50 shadow-sm shadow-slate-500/5 relative group`}
                        title={sidebarCollapsed ? "Notifications" : ''}
                    >
                        <BellIcon className={`w-5 h-5 ${!sidebarCollapsed ? 'mr-2' : ''} text-slate-500 dark:text-slate-400 group-hover:scale-110 transition-transform`} />
                        {!sidebarCollapsed && (
                            <div className="flex items-center">
                                <span>Notifications</span>
                                {unreadNotifCount > 0 && (
                                    <span className="ml-2 h-5 w-5 flex items-center justify-center text-[10px] font-black text-white bg-rose-500 rounded-full shadow-sm animate-pulse">
                                        {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                                    </span>
                                )}
                            </div>
                        )}
                        {unreadNotifCount > 0 && sidebarCollapsed && (
                            <span className="absolute top-2 right-2 h-2 w-2 bg-rose-500 rounded-full animate-pulse shadow-sm"></span>
                        )}
                    </button>

                    {/* Theme Toggle Button */}
                    <button
                        onClick={() => changeTheme(isDark ? 'light' : 'dark')}
                        className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-center'} px-4 py-3 text-sm font-semibold text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all active:scale-95 border border-slate-100 dark:border-slate-700/50 shadow-sm shadow-slate-500/5`}
                        title={sidebarCollapsed ? (isDark ? "Mode Clair" : "Mode Sombre") : ''}
                    >
                        {isDark ? (
                            <SunIcon className={`w-5 h-5 ${!sidebarCollapsed ? 'mr-2' : ''} text-amber-500`} />
                        ) : (
                            <MoonIcon className={`w-5 h-5 ${!sidebarCollapsed ? 'mr-2' : ''} text-indigo-600`} />
                        )}
                        {!sidebarCollapsed && (isDark ? 'Mode Clair' : 'Mode Sombre')}
                    </button>

                    {/* Logout Button */}
                    <button
                        onClick={handleLogout}
                        className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-center'} px-4 py-3 text-sm font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-xl transition-all active:scale-95 border border-rose-100 dark:border-rose-900/30 shadow-sm shadow-rose-500/5`}
                        title={sidebarCollapsed ? "Déconnexion" : ''}
                    >
                        <ArrowRightOnRectangleIcon className={`w-5 h-5 ${!sidebarCollapsed ? 'mr-2' : ''}`} />
                        {!sidebarCollapsed && 'Déconnexion'}
                    </button>
                </div>


            </aside>

            {/* Mobile Sidebar Overlay */}
            {mobileMenuOpen && (
                <div className="fixed inset-0 z-40 md:hidden animate-fade-in">
                    <div className="fixed inset-0 bg-slate-900/40 dark:bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={() => setMobileMenuOpen(false)}></div>
                    <nav className="fixed top-0 left-0 bottom-0 h-full flex flex-col w-72 bg-white dark:bg-slate-800 shadow-xl z-[10001] animate-slide-in pb-safe">
                        {/* Mobile Header */}
                        <div className="flex items-center justify-between h-20 px-6 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
                            <div className="flex items-center overflow-hidden">
                                <div className="h-12 w-12 bg-brand-50 dark:bg-brand-900 rounded-2xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 shrink-0 overflow-hidden shadow-lg shadow-brand-500/10 ring-4 ring-brand-500/5">
                                    {currentUser?.profileImage ? (
                                        <img 
                                            src={getImageUrl(currentUser.profileImage)} 
                                            alt="Avatar" 
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <UserIcon className="w-7 h-7" />
                                    )}
                                </div>
                                <div className="ml-3.5 flex flex-col min-w-0">
                                    <span className="text-base font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">Chauffeur</span>
                                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate font-medium">{currentUser?.username || "Admin"}</span>
                                </div>
                            </div>
                            <button
                                onClick={() => setMobileMenuOpen(false)}
                                className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 bg-slate-50 dark:bg-slate-700 p-2 rounded-full transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Mobile Navigation */}
                        <div className="flex-1 px-6 py-6 space-y-2 overflow-y-auto">
                            <ul className="space-y-2">
                                {tabs.map((tab) => {
                                    const isActive = activeTab === tab.id;
                                    return (
                                        <li key={tab.id}>
                                            <button
                                                onClick={() => {
                                                    setActiveTab(tab.id);
                                                    setMobileMenuOpen(false);
                                                }}
                                                className={`w-full flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-200 ${isActive
                                                    ? "bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 ring-1 ring-brand-100 dark:ring-brand-800 shadow-sm"
                                                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
                                                }`}
                                            >
                                                 <span className={`mr-3 transition-transform ${isActive ? 'opacity-100' : 'opacity-60'}`}>
                                                    {tab.icon}
                                                </span>
                                                {tab.label}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>

                        {/* Mobile Logout Button - Fixed at bottom */}
                        <div className="p-6 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 mt-auto mb-16">
                            <button
                                onClick={handleLogout}
                                className="w-full flex items-center justify-center px-4 py-3 text-sm font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-xl transition-all active:scale-95 border border-rose-100 dark:border-rose-900/30 shadow-sm shadow-rose-500/5"
                            >
                                <ArrowRightOnRectangleIcon className="w-5 h-5 mr-2" />
                                Déconnexion
                            </button>
                        </div>


                    </nav>
                </div>
            )}

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Mobile Header */}
                <header className="md:hidden bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-700 px-4 py-3 sticky top-0 z-30 shadow-sm flex items-center justify-between">
                    <div className="flex items-center">
                        <button
                            onClick={() => setMobileMenuOpen(true)}
                            className="p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300 transition-colors mr-3"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                        <div className="flex items-center">
                            <div className="h-9 w-9 bg-brand-50 dark:bg-brand-900 rounded-lg flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800">
                                <TruckIcon className="w-5 h-5" />
                            </div>
                            <div className="ml-2">
                                <h1 className="text-lg font-display font-bold text-slate-900 dark:text-slate-100">Chauffeur</h1>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => changeTheme(isDark ? 'light' : 'dark')}
                            className="h-10 w-10 bg-brand-50 dark:bg-brand-900 rounded-xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 shadow-sm active:scale-95 transition-transform"
                        >
                            {isDark ? (
                                <SunIcon className="w-5 h-5 text-amber-500" />
                            ) : (
                                <MoonIcon className="w-5 h-5 text-indigo-600" />
                            )}
                        </button>

                        <button
                            onClick={() => setNotificationOpen(true)}
                        className="h-10 w-10 bg-brand-50 dark:bg-brand-900 rounded-xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 relative shadow-sm active:scale-95 transition-transform"
                    >
                        <BellIcon className="w-5 h-5" />
                        {unreadNotifCount > 0 && (
                            <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-white dark:border-slate-800 animate-pulse">
                                {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                            </span>
                        )}
                        </button>
                    </div>
                </header>

                <input
                    type="file"
                    id="avatar-input-chauffeur"
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileChange}
                />

                {/* Alert Messages */}
                {message && (
                    <div className="fixed top-4 right-4 z-50 w-full max-w-md">
                        <Notification
                            message={message}
                            type={messageType}
                            duration={3000}
                            onClose={() => {
                                setMessage("");
                                setMessageType("info");
                            }}
                        />
                    </div>
                )}

                {/* Main Content */}
                <main className="flex-1 p-4 sm:p-6 md:p-8 pb-24 md:pb-8 overflow-auto">
                    {loading ? (
                        // ✅ OPTIMISATION UX: Skeleton loading non-bloquant
                        // Affiche une structure vide animée pendant le chargement
                        <div className="animate-pulse space-y-4">
                            <div className="h-32 bg-slate-200 dark:bg-slate-700 rounded-2xl w-full"></div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="h-24 bg-slate-200 dark:bg-slate-700 rounded-2xl"></div>
                                <div className="h-24 bg-slate-200 dark:bg-slate-700 rounded-2xl"></div>
                            </div>
                            <div className="h-48 bg-slate-200 dark:bg-slate-700 rounded-2xl w-full"></div>
                            <div className="h-24 bg-slate-200 dark:bg-slate-700 rounded-2xl w-3/4"></div>
                        </div>
                    ) : (
                        <>
                            {/* Tab Content */}
                            {activeTab === "actuel" && (
                                <B2BActuelTab
                                    currentVoyage={currentVoyage}
                                    isPending={!voyages.some(v => v.statut === 'EN_COURS')}
                                    voyageLivraisons={currentVoyageLivraisons}
                                    currentTime={new Date()}
                                    onNavigate={openInMaps}
                                    onCall={callPhone}
                                    onChangeStatus={handleChangeLivraisonStatus}
                                    onOpenEchecModal={handleOpenEchecModal}
                                    onOpenProductEchecModal={handleOpenProductEchecModal}
                                    onDemarrerVoyage={handleDemarrerVoyage}
                                    onTerminerVoyage={handleTerminerVoyage}
                                    onOpenDetails={handleOpenVoyageDetails}
                                />
                            )}

                            {activeTab === "planning" && (
                                <PlanningTab
                                    voyages={voyages}
                                    livraisons={livraisons}
                                    highlightVoyageId={highlightVoyageId}
                                    onOpenDetails={handleOpenVoyageDetails}
                                    onDemarrer={handleDemarrerVoyage}
                                    onNavigate={openInMaps}
                                    onCall={callPhone}
                                />
                            )}

                            {activeTab === "messenger" && (
                                <div className="animate-fade-in p-4">
                                    <MessengerTab />
                                </div>
                            )}

                            {activeTab === "profil" && (
                                <ProfilTab
                                    user={user || currentUser}
                                    voyages={voyages}
                                    livraisons={livraisons}
                                    onImageClick={handleImageClick}
                                />
                            )}
                        </>
                    )}
                </main>
            </div>

            {/* Bottom Navigation for Mobile */}
            <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 z-50 px-2 pb-safe">
                <div className="flex items-center justify-around h-16">
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={`bottom-nav-${tab.id}`}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex flex-col items-center justify-center w-full h-full transition-all duration-200 relative ${isActive
                                    ? "text-brand-600 dark:text-brand-400"
                                    : "text-slate-500 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                                }`}
                            >
                                {isActive && (
                                    <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-brand-600 dark:bg-brand-400 rounded-b-full"></span>
                                )}
                                <div className={`transition-transform duration-200 ${isActive ? 'scale-110 -translate-y-0.5' : 'scale-90'}`}>
                                    {tab.icon}
                                </div>
                                <span className={`text-[10px] font-bold mt-1 uppercase tracking-wider transition-all ${isActive ? 'opacity-100 scale-100' : 'opacity-60 scale-90'}`}>
                                    {tab.label}
                                </span>
                                {tab.id === 'messenger' && (
                                    <span className="absolute top-2 right-1/4 h-2 w-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-800"></span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Modal Détails du Voyage */}
            <VoyageDetailsModal
                voyage={selectedVoyage}
                livraisons={voyageDetailsLivraisons}
                isOpen={showVoyageDetails}
                onClose={handleCloseVoyageDetails}
                onNavigate={openInMaps}
                onCall={callPhone}
                onUpdate={(updatedVoyage) => {
                    setSelectedVoyage(updatedVoyage);
                    setVoyages(prev => prev.map(v => v._id === updatedVoyage._id ? updatedVoyage : v));
                }}
            />

            {/* Modal Échec de Livraison */}
            <EchecLivraisonModal
                isOpen={showEchecModal}
                onClose={() => {
                    setShowEchecModal(false);
                    setSelectedLivraisonForEchec(null);
                }}
                onConfirm={handleConfirmEchec}
                livraison={selectedLivraisonForEchec}
            />

            {/* Modal Échec de Produit Spécifique */}
            <EchecLivraisonModal
                isOpen={showProductEchecModal}
                onClose={() => {
                    setShowProductEchecModal(false);
                    setSelectedProductForEchec(null);
                    setSelectedLivraisonForProductEchec(null);
                }}
                onConfirm={handleConfirmProductEchec}
                livraison={selectedLivraisonForProductEchec}
                product={selectedProductForEchec}
                isProductSpecific={true}
            />

            {/* Notification Panel */}
            <ResponsableNotificationPanel
                isOpen={notificationOpen}
                onClose={() => {
                    setNotificationOpen(false);
                    fetchUnread();
                }}
                onNavigateAction={(notification) => {
                    if (notification.data?.voyageId && (notification.type === 'VOYAGE_ASSIGNED' || notification.type === 'NEW_DELIVERY' || notification.type === 'ADDRESS_CHANGE')) {
                        const voyageId = notification.data.voyageId;
                        setActiveTab("planning");
                        setHighlightVoyageId(typeof voyageId === 'object' ? (voyageId._id || voyageId) : voyageId);
                        loadVoyagesAndLivraisons();
                    }
                }}
                onCountUpdate={setUnreadNotifCount}
            />

            {/* Modal de Paiement Centralisé */}
            {activeLivraisonForPayment && (
                <PaymentModal
                    isOpen={showPaymentModal}
                    onClose={() => {
                        setShowPaymentModal(false);
                        setActiveLivraisonForPayment(null);
                    }}
                    livraison={activeLivraisonForPayment}
                    totalAmount={calculateLivraisonTotal(activeLivraisonForPayment)}
                    onConfirm={(paymentData) => {
                        setShowPaymentModal(false);
                        handleChangeLivraisonStatus(activeLivraisonForPayment._id, 'LIVREE', paymentData);
                        setActiveLivraisonForPayment(null);
                    }}
                />
            )}

            {/* Modal de Confirmation Premium */}
            <ConfirmModal
                isOpen={confirmModalState.isOpen}
                onClose={() => setConfirmModalState(prev => ({ ...prev, isOpen: false }))}
                onConfirm={handleConfirmAction}
                title={confirmModalState.title}
                message={confirmModalState.message}
                confirmText={confirmModalState.confirmText}
                confirmColor={confirmModalState.confirmColor}
                icon={confirmModalState.icon}
                isLoading={loading}
            />
        </div>
    );
}