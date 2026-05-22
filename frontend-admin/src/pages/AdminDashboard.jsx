import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import useDashboardSocket from "../hooks/useDashboardSocket";
import { logout as authLogout } from "../services/authService";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { getAllUsers, assignUserRole, deleteUser, restoreUser } from "../services/userservice";
import { getAllStocks, updateStock } from "../services/stockService";
import { getAllChauffeurs, restoreChauffeur, deleteChauffeur } from "../services/chauffeurService";
import { getStocksConsolides } from "../services/stockConsolideService";
import { getAllOrders } from "../services/orderService";
import { getAllDeliveries } from "../services/deliveryService";
import { getAllVoyages, getVoyageById } from "../services/voyageService";
import { getAllCategories } from "../services/categorieService";
import { getAllMarques } from "../services/marqueService";
import { getAllUnites } from "../services/uniteService";
import { getAllPointsDeVente } from "../services/pointDeVenteService";
import { getAllProducts, bulkDeleteProducts, bulkUpdateProducts } from "../services/productService";
import { getAllFormats } from "../services/formatService";
import { getAllLots } from "../services/lotService";
import pdvStatsService from "../services/pdvStatsService";
import * as clientService from "../services/clientService";
import { ChartPieIcon, UserGroupIcon, UserIcon, DocumentTextIcon, ClipboardDocumentListIcon, PresentationChartLineIcon, ArrowRightOnRectangleIcon, TruckIcon, ClockIcon, TrashIcon, ArrowPathIcon, ExclamationTriangleIcon, MapPinIcon, MapIcon, ChatBubbleLeftEllipsisIcon, ChatBubbleLeftRightIcon, CubeIcon, ShieldCheckIcon, CheckBadgeIcon, SunIcon, MoonIcon, QrCodeIcon } from "@heroicons/react/24/outline";
import { TagIcon } from "@heroicons/react/24/solid";
import { useLoading } from "../contexts/LoadingContext";

// Components
import ConsolidatedStock from "../components/dashboard/ConsolidatedStock";
import MouvementsTab from "../components/dashboard/MouvementsTab";
import AdminOrdersTable from "../components/dashboard/AdminOrdersTable";
import AdminVoyagesTable from "../components/dashboard/AdminVoyagesTable";
import RetoursTable from "../components/dashboard/RetoursTable";
import SystemActivityTable from "../components/dashboard/SystemActivityTable";
import StatistiquesCurves from "../components/dashboard/StatistiquesCurves";
import DashboardAnalytics from "../components/dashboard/DashboardAnalytics";
import InventoryMetrics from "../components/dashboard/InventoryMetrics";
import PDVListTable from "../components/dashboard/PDVListTable";
import ClientsListTable from "../components/dashboard/ClientsListTable";
import PDVProfileView from "../components/dashboard/PDVProfileView";
import ProductsManagement from "../components/dashboard/ProductsManagement";
import LivraisonsTable from "../components/dashboard/LivraisonsTable";
import NotificationComponent from "../components/common/Notification";
import ResponsableNotificationPanel from "../components/common/ResponsableNotificationPanel";
import Modal from "../components/common/Modal";
import SearchBar from "../components/common/SearchBar";
import CodeBadge from "../components/common/CodeBadge";
import CreateRetourModal from "../components/dashboard/CreateRetourModal";
import RetoursStats from "../components/dashboard/RetoursStats";
import { formatDateTimeComplete } from "../utils/dateFormatter";
import { getFormattedCommandeCode, getFormattedVoyageCode, getFormattedLivraisonCode } from "../utils/codeUtils";
import { formatIdBadge } from "../utils/idFormatter";
import { getClientInfo } from "../utils/clientInfoUtils";

import { getImageUrl } from "../utils/imageUtils";
import FacturesTab from "../components/dashboard/FacturesTab";
import LiveTrackingTab from "../components/dashboard/LiveTrackingTab";
import PromotionsManagement from "../components/dashboard/PromotionsManagement";
import MessengerTab from "../components/dashboard/MessengerTab";
import SupportTab from "../components/dashboard/SupportTab";
import CodePromoManagement from "../components/dashboard/CodePromoManagement";
import DashboardOverviewSkeleton from "../components/skeletons/DashboardOverviewSkeleton";
import TableSkeleton from "../components/skeletons/TableSkeleton";
import LivraisonDetailContent from "../components/dashboard/LivraisonDetailContent";
import SecuritySettings from "../components/dashboard/SecuritySettings";
import VoyageDetailsContent from "../components/dashboard/VoyageDetailsContent";
import DepotConfigTab from "../components/dashboard/DepotConfigTab";
import MarketplaceConfigTab from "../components/dashboard/MarketplaceConfigTab";
import { BuildingOfficeIcon, ShoppingBagIcon } from "@heroicons/react/24/outline";

const TabHeader = ({ title, icon, subtitle = "Administration", actions = null }) => (
    <div className="relative mb-6 sm:mb-10 p-4 sm:p-7 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
        {/* Decorative subtle background accents */}
        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-brand-500/5 dark:bg-brand-400/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-emerald-500/5 dark:bg-emerald-400/10 rounded-full blur-2xl"></div>

        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-5">
                <div className="h-14 w-14 bg-brand-50 dark:bg-brand-900/30 rounded-2xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800/50 shadow-sm ring-8 ring-brand-500/5 transition-transform hover:scale-105">
                    {icon && React.cloneElement(icon, { className: "w-7 h-7 sm:w-8 sm:h-8" })}
                </div>
                <div>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight transition-colors">
                        {title}
                    </h1>
                    <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.2em] mt-1 transition-colors">
                        {subtitle}
                    </p>
                </div>
            </div>
            {actions && (
                <div className="w-full md:w-auto flex flex-wrap items-center gap-3 mt-4 md:mt-0">
                    {actions}
                </div>
            )}
        </div>
    </div>
);

export default function AdminDashboard() {
    const { user: currentUser, logout } = useAuth();
    const { theme, isDark, changeTheme } = useTheme();
    const { startLoading, stopLoading } = useLoading();
    const [activeTab, setActiveTab] = useState(() => {
        return localStorage.getItem('adminDashboard_activeTab') || "overview";
    });
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("info");
    const navigate = useNavigate();

    // Data states
    const [users, setUsers] = useState([]);
    const [chauffeurs, setChauffeurs] = useState([]);
    const [stocks, setStocks] = useState([]);
    const [stocksConsolides, setStocksConsolides] = useState([]);
    const [orders, setOrders] = useState([]);
    const [deliveries, setDeliveries] = useState([]);
    const [voyages, setVoyages] = useState([]);
    const [categories, setCategories] = useState([]);
    const [marques, setMarques] = useState([]);
    const [unites, setUnites] = useState([]);
    const [camions, setCamions] = useState([]);
    const [products, setProducts] = useState([]);
    const [pointsDeVente, setPointsDeVente] = useState([]);
    const [pendingPointsDeVente, setPendingPointsDeVente] = useState([]);
    const [formats, setFormats] = useState([]);
    const [lots, setLots] = useState([]);
    const [pdvs, setPdvs] = useState([]);
    const [clients, setClients] = useState([]);
    const [activityStats, setActivityStats] = useState(null);
    const [loading, setLoading] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [assigning, setAssigning] = useState(false);
    const [showDeleted, setShowDeleted] = useState(false);

    // Modal states
    const [showOrderDetailsModal, setShowOrderDetailsModal] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [showLivraisonDetailsModal, setShowLivraisonDetailsModal] = useState(false);
    const [selectedLivraison, setSelectedLivraison] = useState(null);
    const [showVoyageDetailsModal, setShowVoyageDetailsModal] = useState(false);
    const [selectedVoyage, setSelectedVoyage] = useState(null);
    const [showRetourDetailsModal, setShowRetourDetailsModal] = useState(false);
    const [selectedRetour, setSelectedRetour] = useState(null);
    const [isViewingPDVStats, setIsViewingPDVStats] = useState(false);
    const [currentPDVStatsId, setCurrentPDVStatsId] = useState(null);
    const [selectedClient, setSelectedClient] = useState(null);
    const [showClientEditModal, setShowClientEditModal] = useState(false);

    // Soft delete confirmation modal states
    const [showConfirmDeleteModal, setShowConfirmDeleteModal] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [deleteType, setDeleteType] = useState(null); // 'user' or 'chauffeur'

    // Retours States
    const [retoursRefreshKey, setRetoursRefreshKey] = useState(0);

    // Retours Filter State
    const [retoursDateFilter, setRetoursDateFilter] = useState({
        dateDebut: '',
        dateFin: '',
        period: 'all'
    });

    // Sauvegarder l'onglet actuel dans localStorage
    useEffect(() => {
        localStorage.setItem('adminDashboard_activeTab', activeTab);
    }, [activeTab]);
    const [voyageDetailsPage, setVoyageDetailsPage] = useState(1);

    // Cache des onglets déjà chargés
    const loadedTabsRef = useRef(new Set());

    // 🔔 Notification state
    const [notificationOpen, setNotificationOpen] = useState(false);
    const [unreadNotifCount, setUnreadNotifCount] = useState(0);

    // Search states for roles/users
    const [responsableSearchTerm, setResponsableSearchTerm] = useState("");
    const [chauffeurSearchTerm, setChauffeurSearchTerm] = useState("");
    const [rolesSearchTerm, setRolesSearchTerm] = useState("");

    const [targetConversationId, setTargetConversationId] = useState(null);

    const handleLogout = async () => {
        await logout();
        navigate("/login-admin");
    };

    const showMessage = (msg, duration = 3000) => {
        if (!msg) return; // Don't show empty messages

        let type = "info";
        let cleanMsg = msg;

        if (msg.startsWith("✅") || msg.includes("succès")) {
            type = "success";
            cleanMsg = msg.replace(/^✅\s*/, "");
        } else if (msg.startsWith("❌") || msg.includes("Erreur")) {
            type = "error";
            cleanMsg = msg.replace(/^❌\s*/, "");
        }

        setMessage(cleanMsg);
        setMessageType(type);
        setTimeout(() => {
            setMessage("");
            setMessageType("info");
        }, duration);
    };
    // Lazy loading par onglet
    const markTabLoaded = (tab) => {
        loadedTabsRef.current.add(tab);
    };

    const loadTabData = async (tab) => {
        if (loadedTabsRef.current.has(tab)) return;
        setLoading(true);
        try {
            switch (tab) {
                case 'overview': {
                    const { getAllProducts } = await import('../services/productService');
                    const { getActivityStats } = await import('../services/systemActivityService');
                    const [u, ch, sc, o, d, v, c, m, un, p, pdv, stats] = await Promise.all([
                        getAllUsers(), getAllChauffeurs(), getStocksConsolides(), getAllOrders(), getAllDeliveries(),
                        getAllVoyages(), getAllCategories(), getAllMarques(), getAllUnites(), getAllProducts(),
                        getAllPointsDeVente(),
                        getActivityStats()
                    ]);
                    setUsers(Array.isArray(u) ? u : []);
                    setChauffeurs(Array.isArray(ch) ? ch.sort((a, b) => {
                        const dateA = new Date(a.createdAt || a.date_creation || 0);
                        const dateB = new Date(b.createdAt || b.date_creation || 0);
                        return dateB - dateA; // Plus récent en premier
                    }) : []);
                    setStocksConsolides(Array.isArray(sc) ? sc : []);
                    setOrders(Array.isArray(o) ? o : []);
                    setDeliveries(Array.isArray(d) ? d : []);
                    setVoyages(Array.isArray(v) ? v : []);
                    setCategories(Array.isArray(c) ? c : []);
                    setMarques(Array.isArray(m) ? m : []);
                    setUnites(Array.isArray(un) ? un : []);
                    setProducts(Array.isArray(p) ? p : []);
                    setPointsDeVente(Array.isArray(pdv) ? pdv : []);
                    setActivityStats(stats);
                    break;
                }
                case 'roles': {
                    const u = await getAllUsers(showDeleted);
                    setUsers(Array.isArray(u) ? u : []);
                    break;
                }
                case 'responsables': {
                    const u = await getAllUsers(showDeleted);
                    setUsers(Array.isArray(u) ? u : []);
                    break;
                }
                case 'chauffeurs': {
                    const ch = await getAllChauffeurs(showDeleted);
                    setChauffeurs(Array.isArray(ch) ? ch.sort((a, b) => {
                        const dateA = new Date(a.createdAt || a.date_creation || 0);
                        const dateB = new Date(b.createdAt || b.date_creation || 0);
                        return dateB - dateA; // Plus récent en premier
                    }) : []);
                    break;
                }
                case 'consolidated': {
                    const [sc, s, c, m, un] = await Promise.all([
                        getStocksConsolides(), getAllStocks(), getAllCategories(), getAllMarques(), getAllUnites()
                    ]);
                    setStocksConsolides(Array.isArray(sc) ? sc : []);
                    setStocks(Array.isArray(s) ? s : []);
                    setCategories(Array.isArray(c) ? c : []);
                    setMarques(Array.isArray(m) ? m : []);
                    setUnites(Array.isArray(un) ? un : []);
                    break;
                }
                case 'mouvements': {
                    markTabLoaded('mouvements');
                    return;
                }
                case 'orders': {
                    const [o, d] = await Promise.all([getAllOrders(), getAllDeliveries()]);
                    setOrders(Array.isArray(o) ? o : []);
                    setDeliveries(Array.isArray(d) ? d : []);
                    break;
                }
                case 'voyages': {
                    const { getAllCamions } = await import('../services/camionService');
                    const [v, c, ch] = await Promise.all([getAllVoyages(), getAllCamions(), getAllChauffeurs()]);
                    setVoyages(Array.isArray(v) ? v : []);
                    setCamions(Array.isArray(c) ? c : []);
                    setChauffeurs(Array.isArray(ch) ? ch.sort((a, b) => {
                        const dateA = new Date(a.createdAt || a.date_creation || 0);
                        const dateB = new Date(b.createdAt || b.date_creation || 0);
                        return dateB - dateA;
                    }) : []);
                    break;
                }
                case 'retours': {
                    // RetoursTable loads its own data
                    markTabLoaded('retours');
                    return;
                }
                case 'products': {
                    const [p, c, m, u, f, l] = await Promise.all([
                        getAllProducts(),
                        getAllCategories(),
                        getAllMarques(),
                        getAllUnites(),
                        getAllFormats(),
                        getAllLots()
                    ]);
                    setProducts(Array.isArray(p) ? p : []);
                    setCategories(Array.isArray(c) ? c : []);
                    setMarques(Array.isArray(m) ? m : []);
                    setUnites(Array.isArray(u) ? u : []);
                    setFormats(Array.isArray(f) ? f : []);
                    setLots(Array.isArray(l) ? l : []);
                    break;
                }
                case 'livraisons': {
                    const d = await getAllDeliveries();
                    setDeliveries(Array.isArray(d) ? d : []);
                    break;
                }
                case 'factures': {
                    const pdv = await getAllPointsDeVente();
                    setPointsDeVente(Array.isArray(pdv) ? pdv : []);
                    break;
                }
                case 'pdv': {
                    const data = await pdvStatsService.getAllPDVsWithStats();
                    setPdvs(Array.isArray(data) ? data : []);
                    break;
                }
                case 'inscriptions_pdv': {
                    const { getPendingPDVs } = await import('../services/pointDeVenteService');
                    const data = await getPendingPDVs();
                    setPendingPointsDeVente(Array.isArray(data) ? data : []);
                    break;
                }
                case 'promotions': {
                    const { getAllProducts } = await import('../services/productService');
                    const p = await getAllProducts();
                    setProducts(Array.isArray(p) ? p : []);
                    break;
                }
                case 'codepromo': {
                    markTabLoaded('codepromo');
                    break;
                }
                case 'clients': {
                    const c = await clientService.getAllClients();
                    setClients(Array.isArray(c) ? c : []);
                    break;
                }

                default:
                    break;
            }
            markTabLoaded(tab);
        } catch (err) {
            showMessage("❌ Erreur lors du chargement: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    const triggerTabRefresh = useCallback((tabsToRefresh) => {
        tabsToRefresh.forEach(tab => {
            loadedTabsRef.current.delete(tab);
        });
        if (tabsToRefresh.includes(activeTab)) {
            loadTabData(activeTab);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab]);

    useDashboardSocket(useMemo(() => ({
        new_order: () => {
            triggerTabRefresh(['overview', 'orders']);
        },
        order_status_changed: () => {
            triggerTabRefresh(['overview', 'orders']);
        },
        new_delivery: () => {
            triggerTabRefresh(['overview', 'orders', 'livraisons', 'voyages']);
        },
        delivery_status_changed: () => {
            triggerTabRefresh(['overview', 'orders', 'livraisons', 'voyages']);
        },
        voyage_created: () => {
            triggerTabRefresh(['overview', 'voyages', 'livraisons']);
        },
        voyage_started: () => {
            triggerTabRefresh(['overview', 'voyages', 'livraisons']);
        },
        voyage_finished: () => {
            triggerTabRefresh(['overview', 'voyages', 'livraisons']);
        },
        voyage_cancelled: () => {
            triggerTabRefresh(['overview', 'voyages', 'livraisons']);
        },
        voyage_updated: () => {
            triggerTabRefresh(['overview', 'voyages', 'livraisons']);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [activeTab, triggerTabRefresh]));

    useEffect(() => {
        // Forcer le rechargement des données si showDeleted change
        loadedTabsRef.current.clear();
        loadTabData(activeTab);
    }, [activeTab, showDeleted]);

    // 🔔 Polling count non lus (toutes les 60 secondes)
    // 🔔 Polling count non lus (toutes les 60 secondes)
    const fetchUnread = async () => {
        try {
            const { getUserNotifications } = await import('../services/notificationService');
            if (currentUser?.id) {
                const res = await getUserNotifications(currentUser.id, { unreadOnly: true, limit: 1 });
                setUnreadNotifCount(res.unreadCount || 0);
            }
        } catch (e) { /* silencieux */ }
    };

    useEffect(() => {
        fetchUnread();
        const interval = setInterval(fetchUnread, 60000);
        return () => clearInterval(interval);
    }, [currentUser]);

    const handleAssignRole = async (userId, role) => {
        startLoading("Assignation du rôle...");
        setAssigning(true);
        try {
            showMessage(`✅ Rôle "${role}" assigné avec succès`);
            // Mettre à jour la liste des utilisateurs
            setUsers(users.map(u => (u._id === userId ? { ...u, role } : u)));
        } catch (err) {
            showMessage("❌ " + (err.response?.data?.message || "Erreur assignation rôle"));
        } finally {
            setAssigning(false);
            stopLoading();
        }
    };

    const handleConfirmDelete = async () => {
        if (!itemToDelete) return;

        startLoading("Suppression en cours...");
        try {
            if (deleteType === 'user') {
                await deleteUser(itemToDelete._id);
                showMessage("✅ Utilisateur supprimé avec succès");
                setUsers(users.filter(u => u._id !== itemToDelete._id));
            } else if (deleteType === 'chauffeur') {
                const chauffeurId = itemToDelete._id;
                if (typeof chauffeurId === 'string' && chauffeurId.startsWith('virtual_')) {
                    // C'est un chauffeur virtuel (utilisateur avec rôle chauffeur mais pas d'entrée Chauffeur)
                    const userId = chauffeurId.replace('virtual_', '');
                    await deleteUser(userId);
                } else {
                    await deleteChauffeur(chauffeurId);
                }
                showMessage("✅ Chauffeur supprimé avec succès");
                setChauffeurs(chauffeurs.filter(c => c._id !== itemToDelete._id));
            }
            setShowConfirmDeleteModal(false);
            setItemToDelete(null);
        } catch (err) {
            showMessage("❌ " + (err.response?.data?.message || "Erreur lors de la suppression"));
        } finally {
            stopLoading();
        }
    };

    const handleRestore = async (id, type) => {
        startLoading("Restauration en cours...");
        try {
            if (type === 'user') {
                await restoreUser(id);
                showMessage("✅ Utilisateur restauré avec succès");
            } else if (type === 'chauffeur') {
                if (typeof id === 'string' && id.startsWith('virtual_')) {
                    // Restaurer l'utilisateur associé si c'est un chauffeur virtuel
                    const userId = id.replace('virtual_', '');
                    await restoreUser(userId);
                } else {
                    await restoreChauffeur(id);
                }
                showMessage("✅ Chauffeur restauré avec succès");
            }
            // Recharger les données
            loadedTabsRef.current.clear();
            loadTabData(activeTab);
        } catch (err) {
            showMessage("❌ " + (err.response?.data?.message || "Erreur lors de la restauration"));
        } finally {
            stopLoading();
        }
    };

    const getRoleBadge = (role) => {
        switch (role) {
            case "admin":
                return <span className="px-3 py-1 text-xs font-semibold text-brand-700 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30 rounded-full border border-brand-200 dark:border-brand-800">Admin Superviseur</span>;
            case "responsableEntrepot":
                return <span className="px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 rounded-full border border-emerald-200 dark:border-emerald-800">Admin</span>;
            case "chauffeur":
                return <span className="px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 rounded-full border border-amber-200 dark:border-amber-800">Chauffeur</span>;
            default:
                return <span className="px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/50 rounded-full border border-slate-200 dark:border-slate-600">En attente</span>;
        }
    };

    // Filtrer les utilisateurs par rôle
    const responsables = useMemo(() => {
        return users
            .filter(user => {
                const isResponsable = user.role === 'responsableEntrepot';
                const matchesSearch = user.username?.toLowerCase().includes(responsableSearchTerm.toLowerCase()) ||
                    user.email?.toLowerCase().includes(responsableSearchTerm.toLowerCase());
                return isResponsable && matchesSearch;
            })
            .sort((a, b) => {
                // Trier par date de création (plus récent en premier)
                const dateA = new Date(a.createdAt || a.date_creation || 0);
                const dateB = new Date(b.createdAt || b.date_creation || 0);
                return dateB - dateA; // Ordre décroissant (plus récent en premier)
            });
    }, [users, responsableSearchTerm]);

    // Filtrer les chauffeurs par nom/email
    const filteredChauffeurs = useMemo(() => {
        return chauffeurs
            .filter(ch => {
                const username = ch.utilisateur?.username || "";
                const email = ch.utilisateur?.email || "";
                const immat = ch.camion_assigne?.immatriculation || "";

                return username.toLowerCase().includes(chauffeurSearchTerm.toLowerCase()) ||
                    email.toLowerCase().includes(chauffeurSearchTerm.toLowerCase()) ||
                    immat.toLowerCase().includes(chauffeurSearchTerm.toLowerCase());
            })
            .sort((a, b) => {
                const dateA = new Date(a.createdAt || a.date_creation || 0);
                const dateB = new Date(b.createdAt || b.date_creation || 0);
                return dateB - dateA;
            });
    }, [chauffeurs, chauffeurSearchTerm]);

    // Filtrer les utilisateurs pour exclure l'utilisateur connecté (superviseur)
    useEffect(() => {
        if (currentUser) {
            // Pas besoin de refetch, on a déjà currentUser du contexte
        }
    }, [currentUser]);

    const filteredUsers = useMemo(() => {
        if (!currentUser?.id) return users;

        return users
            .filter(user => {
                const isNotCurrent = user._id !== currentUser.id;
                const matchesSearch = user.username?.toLowerCase().includes(rolesSearchTerm.toLowerCase()) ||
                    user.email?.toLowerCase().includes(rolesSearchTerm.toLowerCase());
                return isNotCurrent && matchesSearch;
            })
            .sort((a, b) => {
                // Trier par date de création (plus récent en premier)
                const dateA = new Date(a.createdAt || a.date_creation || 0);
                const dateB = new Date(b.createdAt || b.date_creation || 0);
                return dateB - dateA; // Ordre décroissant (plus récent en premier)
            });
    }, [users, currentUser, rolesSearchTerm]);

    // Order handlers for read-only access
    const handleViewOrderDetails = (order) => {
        setSelectedOrder(order);
        setShowOrderDetailsModal(true);
    };

    // Voyage handlers for read-only access
    const handleViewVoyageDetails = async (voyage) => {
        try {
            // Charger les détails complets du voyage avec les livraisons
            const voyageComplet = await getVoyageById(voyage._id);
            setSelectedVoyage(voyageComplet);
            setShowVoyageDetailsModal(true);
        } catch (error) {
            console.error("Erreur lors du chargement des détails du voyage:", error);
            showMessage("❌ Erreur lors du chargement des détails du voyage");
        }
    };

    const handleViewRetourDetails = (retour) => {
        setSelectedRetour(retour);
        setShowRetourDetailsModal(true);
    };

    const handleViewPDVStats = (pdv) => {
        setCurrentPDVStatsId(pdv._id);
        setIsViewingPDVStats(true);
    };

    const handleToggleClientStatus = async (client) => {
        try {
            await clientService.toggleClientStatus(client._id);
            setClients(clients.map(c => c._id === client._id ? { ...c, isActive: !c.isActive } : c));
            showMessage(`✅ Client ${client.isActive ? 'désactivé' : 'activé'} avec succès`);
        } catch (error) {
            showMessage("❌ Erreur lors du changement de statut");
        }
    };

    const handleEditClient = (client) => {
        setSelectedClient(client);
        setShowClientEditModal(true);
    };

    const handleUpdateClient = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            nom: formData.get('nom'),
            prenom: formData.get('prenom'),
            telephone: formData.get('telephone'),
            isActive: formData.get('isActive') === 'on'
        };

        try {
            const updated = await clientService.updateClient(selectedClient._id, data);
            setClients(clients.map(c => c._id === updated._id ? updated : c));
            setShowClientEditModal(false);
            showMessage("✅ Profil client mis à jour");
        } catch (error) {
            showMessage("❌ Erreur lors de la mise à jour");
        }
    };

    const handleBulkDeleteProducts = async (productIds) => {
        try {
            await bulkDeleteProducts(productIds);
            loadedTabsRef.current.clear();
            await loadTabData('products');
            showMessage(`✅ ${productIds.length} produits supprimés avec succès`);
        } catch (err) {
            console.error('Erreur bulkDelete:', err);
            showMessage("❌ Erreur suppression en masse: " + (err.response?.data?.message || err.message));
        }
    };

    const handleBulkUpdateProducts = async (productIds, updates) => {
        try {
            await bulkUpdateProducts(productIds, updates);
            loadedTabsRef.current.clear();
            await loadTabData('products');
            showMessage(`✅ ${productIds.length} produits mis à jour avec succès`);
        } catch (err) {
            console.error('Erreur bulkUpdate:', err);
            showMessage("❌ Erreur mise à jour en masse: " + (err.response?.data?.message || err.message));
        }
    };

    const handleBulkAddStock = async (productIds, stockData) => {
        try {
            startLoading();
            // Générer un ID unique pour ce groupe d'opérations
            const batchId = `bulk-stock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

            // Importation dynamique si nécessaire
            const { createStock } = await import('../services/stockService');
            
            const results = await Promise.allSettled(
                productIds.map(productId => {
                    // Construire un payload propre - ne pas envoyer les champs vides
                    const payload = {
                        produit: productId,
                        quantite: parseFloat(stockData.quantite),
                        batch_id: batchId
                    };
                    if (stockData.lot_selectionne) payload.lot_selectionne = stockData.lot_selectionne;
                    if (stockData.prix_unitaire) payload.prix_unitaire = parseFloat(stockData.prix_unitaire);
                    if (stockData.commentaire) payload.commentaire = stockData.commentaire;
                    return createStock(payload);
                })
            );
            
            const successCount = results.filter(r => r.status === 'fulfilled').length;
            const failCount = results.length - successCount;
            
            loadedTabsRef.current.clear();
            await loadTabData('products');
            
            if (failCount === 0) {
                showMessage(`✅ Stock ajouté pour ${successCount} produits avec succès`);
            } else {
                showMessage(`⚠️ Stock ajouté pour ${successCount} produits. Échec pour ${failCount} produits.`, "warning");
            }
        } catch (err) {
            console.error('Erreur bulkAddStock:', err);
            showMessage("❌ Erreur lors de l'ajout de stock en masse: " + (err.response?.data?.message || err.message));
        } finally {
            stopLoading();
        }
    };

    const handleEditStock = async (stockId, stockData) => {
        try {
            startLoading("Mise à jour du stock...");
            // Nettoyer les données pour le backend (on ne doit pas envoyer _id)
            const { _id, ...cleanData } = stockData;
            await updateStock(stockId, cleanData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Stock mis à jour avec succès");
        } catch (err) {
            showMessage("❌ Erreur modification stock: " + (err.response?.data?.message || err.message));
        } finally {
            stopLoading();
        }
    };

    const handleAddMarque = async (marqueData) => {
        try {
            const { createMarque } = await import('../services/marqueService');
            const result = await createMarque(marqueData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Marque ajoutée avec succès");
            return result;
        } catch (err) {
            showMessage("❌ Erreur ajout marque: " + (err.response?.data?.message || err.message));
            return null;
        }
    };

    const handleAddUnite = async (uniteData) => {
        try {
            const { createUnite } = await import('../services/uniteService');
            const result = await createUnite(uniteData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Unité ajoutée avec succès");
            return result;
        } catch (err) {
            showMessage("❌ Erreur ajout unité: " + (err.response?.data?.message || err.message));
            return null;
        }
    };

    const handleAddFormat = async (formatData) => {
        try {
            const { createFormat } = await import('../services/formatService');
            const result = await createFormat(formatData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Format ajouté avec succès");
            return result;
        } catch (err) {
            showMessage("❌ Erreur ajout format: " + (err.response?.data?.message || err.message));
            return null;
        }
    };

    const handleApprovePDV = async (pdvId) => {
        try {
            const { approvePDV } = await import('../services/pointDeVenteService');
            await approvePDV(pdvId);
            setPendingPointsDeVente(pendingPointsDeVente.filter(p => p._id !== pdvId));
            loadedTabsRef.current.delete('pdv'); // Recharger PDV approuvés
            showMessage("✅ Point de Vente approuvé avec succès");
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
        }
    };

    const handleRejectPDV = async (pdvId) => {
        if (!window.confirm("Voulez-vous rejeter cette inscription ?")) return;
        try {
            const { rejectPDV } = await import('../services/pointDeVenteService');
            await rejectPDV(pdvId);
            setPendingPointsDeVente(pendingPointsDeVente.filter(p => p._id !== pdvId));
            showMessage("✅ Inscription rejetée");
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
        }
    };

    const handleNotificationNavigate = (notification) => {
        const type = notification.type;

        if (type === 'NEW_MESSAGE') {
            const convId = notification.data?.conversationId;
            if (convId) {
                setTargetConversationId(convId);
                setActiveTab('messenger');
            }
            return;
        }

        if (type === 'VOYAGE_STARTED' || type === 'VOYAGE_FINISHED' || type === 'LIVRAISON_LIVREE' || type === 'LIVRAISON_CREEE') {
            setActiveTab('voyages');
        } else if (type === 'LIVRAISON_ECHEC' || type === 'PRODUIT_ECHEC' || type === 'RETOUR_CREE') {
            setActiveTab('mouvements');
        } else if (type === 'STOCK_DEPASSE_SEUIL' || type === 'REMISE_STOCK' || type === 'STOCK_AJOUTE') {
            setActiveTab('consolidated');
        }
    };

    const tabs = [
        { id: "overview", label: "Vue d'ensemble", icon: <ChartPieIcon className="w-6 h-6 text-emerald-500 drop-shadow-sm" />, category: "SUPERVISION" },
        { id: "roles", label: "Affectation Rôles", icon: <UserIcon className="w-6 h-6 text-brand-600 drop-shadow-sm" />, category: "ADMINISTRATION" },
        { id: "responsables", label: "Admins", icon: <UserGroupIcon className="w-6 h-6 text-emerald-600 drop-shadow-sm" />, category: "ADMINISTRATION" },
        { id: "chauffeurs", label: "Chauffeurs", icon: <UserGroupIcon className="w-6 h-6 text-amber-600 drop-shadow-sm" />, category: "ADMINISTRATION" },
        { id: "consolidated", label: "Stock Consolidé", icon: <PresentationChartLineIcon className="w-6 h-6 text-indigo-400 drop-shadow-sm" />, category: "INVENTAIRE" },
        { id: "mouvements", label: "Mouvements Stock", icon: <DocumentTextIcon className="w-6 h-6 text-teal-500 drop-shadow-sm" />, category: "INVENTAIRE" },
        { id: "products", label: "Produits", icon: <CubeIcon className="w-6 h-6 text-indigo-500 drop-shadow-sm" />, category: "INVENTAIRE" },
        { id: "voyages", label: "Voyages", icon: <TruckIcon className="w-6 h-6 text-blue-500 drop-shadow-sm" />, category: "LOGISTIQUE" },
        { id: "livraisons", label: "Livraisons", icon: <TruckIcon className="w-6 h-6 text-emerald-600 drop-shadow-sm" />, category: "LOGISTIQUE" },
        { id: "tracking", label: "Suivi Live", icon: <MapIcon className="w-6 h-6 text-blue-600 drop-shadow-sm" />, category: "LOGISTIQUE" },
        { id: "retours", label: "Retours", icon: <ArrowPathIcon className="w-6 h-6 text-orange-500 drop-shadow-sm" />, category: "LOGISTIQUE" },
        { id: "depot_config", label: "Paramètres Dépôt", icon: <BuildingOfficeIcon className="w-6 h-6 text-indigo-500 drop-shadow-sm" />, category: "LOGISTIQUE" },
        { id: "orders", label: "Commandes", icon: <ClipboardDocumentListIcon className="w-6 h-6 text-slate-400 drop-shadow-sm" />, category: "VENTES & FINANCE" },
        { id: "factures", label: "Factures", icon: <DocumentTextIcon className="w-6 h-6 text-rose-500 drop-shadow-sm" />, category: "VENTES & FINANCE" },
        { id: "promotions", label: "Promotions", icon: <TagIcon className="w-6 h-6 text-amber-500 drop-shadow-sm" />, category: "VENTES & FINANCE" },
        { id: "codepromo", label: "Codes Promo", icon: <TagIcon className="w-6 h-6 text-brand-500 drop-shadow-sm" />, category: "VENTES & FINANCE" },
        { id: "pdv", label: "Points de Vente", icon: <MapPinIcon className="w-6 h-6 text-emerald-500 drop-shadow-sm" />, category: "VENTES & FINANCE" },
        { id: "inscriptions_pdv", label: "Inscriptions PDV", icon: <CheckBadgeIcon className="w-6 h-6 text-amber-500 drop-shadow-sm" />, category: "VENTES & FINANCE" },
        { id: "clients", label: "Clients Particuliers", icon: <UserGroupIcon className="w-6 h-6 text-brand-600 drop-shadow-sm" />, category: "VENTES & FINANCE" },
        { id: "messenger", label: "Messagerie", icon: <ChatBubbleLeftEllipsisIcon className="w-6 h-6 text-brand-500 drop-shadow-sm" />, category: "COMMUNICATION" },
        { id: "support", label: "Support Client", icon: <ChatBubbleLeftRightIcon className="w-6 h-6 text-indigo-500 drop-shadow-sm" />, category: "COMMUNICATION" },
        { id: "security", label: "Sécurité & Compte", icon: <ShieldCheckIcon className="w-6 h-6 text-purple-500 drop-shadow-sm" />, category: "ADMINISTRATION" },
    ];
    return (
        <div className="h-screen overflow-hidden bg-slate-50 dark:bg-slate-900 flex font-sans text-slate-900 dark:text-slate-100 font-medium transition-colors duration-200">
            {/* Desktop Sidebar */}
            <aside className={`hidden md:flex flex-col bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 h-screen sticky top-0 transition-all duration-300 shadow-soft dark:shadow-soft-dark z-10 ${sidebarCollapsed ? 'w-20' : 'w-64'}`}>
                <div className="flex items-center justify-between h-20 border-b border-slate-100 dark:border-slate-700 px-4">
                    {!sidebarCollapsed && (
                        <div className="flex items-center">
                            <div className="h-10 w-10 bg-brand-50 dark:bg-brand-900/30 rounded-xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 transition-transform hover:scale-105">
                                <UserIcon className="w-6 h-6" />
                            </div>
                            <span className="ml-3 text-xl font-display font-bold text-slate-900 dark:text-white tracking-tight">Admin Superviseur</span>
                        </div>
                    )}
                    {sidebarCollapsed && (
                        <div className="h-10 w-10 bg-brand-50 dark:bg-brand-900/30 rounded-xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 mx-auto transition-transform hover:scale-105">
                            <UserIcon className="w-6 h-6" />
                        </div>
                    )}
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

                <nav className="flex-1 overflow-y-auto py-6 custom-scrollbar">
                    {["SUPERVISION", "ADMINISTRATION", "INVENTAIRE", "LOGISTIQUE", "VENTES & FINANCE", "COMMUNICATION"].map((category) => {
                        const categoryTabs = tabs.filter(t => t.category === category);
                        if (categoryTabs.length === 0) return null;

                        return (
                            <div key={category} className="mb-6">
                                {!sidebarCollapsed && (
                                    <h2 className="px-6 mb-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">
                                        {category}
                                    </h2>
                                )}
                                <ul className="space-y-1 px-3">
                                    {categoryTabs.map((tab) => {
                                        const isActive = activeTab === tab.id;
                                        return (
                                            <li key={tab.id}>
                                                <button
                                                    onClick={() => setActiveTab(tab.id)}
                                                    className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : ''} px-4 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 group ${isActive
                                                        ? "bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 ring-1 ring-brand-100 dark:ring-brand-800 shadow-sm"
                                                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:text-slate-900 dark:hover:text-white"
                                                        }`}
                                                    title={sidebarCollapsed ? tab.label : ''}
                                                >
                                                    <span className={`transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 dark:text-slate-500'} ${!sidebarCollapsed ? 'mr-3' : ''} relative`}>
                                                        {tab.icon}
                                                        {tab.id === 'inscriptions_pdv' && pendingPointsDeVente.length > 0 && (
                                                            <span className={`absolute ${sidebarCollapsed ? '-top-1 -right-1' : '-top-1.5 -right-1.5'} flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white ring-2 ring-white dark:ring-slate-800 animate-pulse`}>
                                                                {pendingPointsDeVente.length}
                                                            </span>
                                                        )}
                                                    </span>
                                                    {!sidebarCollapsed && (
                                                        <span className="truncate">{tab.label}</span>
                                                    )}
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                                {!sidebarCollapsed && <div className="mx-6 mt-4 border-b border-slate-50 dark:border-slate-700/50"></div>}
                            </div>
                        );
                    })}
                </nav>
                <div className="p-4 border-t border-slate-100 dark:border-slate-700 space-y-2">
                    {/* Theme Toggle Button */}
                    <button
                        onClick={() => changeTheme(isDark ? 'light' : 'dark')}
                        className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-center'} px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors mb-1`}
                        title={sidebarCollapsed ? (isDark ? "Mode Clair" : "Mode Sombre") : ''}
                    >
                        {isDark ? (
                            <SunIcon className={`w-5 h-5 ${!sidebarCollapsed ? 'mr-2' : ''} text-amber-500`} />
                        ) : (
                            <MoonIcon className={`w-5 h-5 ${!sidebarCollapsed ? 'mr-2' : ''} text-indigo-600`} />
                        )}
                        {!sidebarCollapsed && (isDark ? 'Mode Clair' : 'Mode Sombre')}
                    </button>

                    {/* Notifications bell */}
                    <button
                        onClick={() => { setNotificationOpen(true); setUnreadNotifCount(0); }}
                        className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-center'} px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors relative`}
                        title="Notifications"
                    >
                        <svg className={`w-5 h-5 ${!sidebarCollapsed ? 'mr-2' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                        </svg>
                        {!sidebarCollapsed && 'Notifications'}
                        {unreadNotifCount > 0 && (
                            <span className="absolute top-1.5 right-1.5 h-5 w-5 flex items-center justify-center text-xs font-bold text-white bg-red-500 rounded-full">
                                {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={handleLogout}
                        className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-center'} px-4 py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-xl transition-colors`}
                        title={sidebarCollapsed ? "Déconnexion" : ''}
                    >
                        <ArrowRightOnRectangleIcon className={`w-5 h-5 ${!sidebarCollapsed ? 'mr-2' : ''}`} />
                        {!sidebarCollapsed && 'Déconnexion'}
                    </button>
                </div>
            </aside>

            {/* 🔔 Notification panel */}
            <ResponsableNotificationPanel
                isOpen={notificationOpen}
                onClose={() => {
                    setNotificationOpen(false);
                    fetchUnread();
                }}
                onNavigateAction={handleNotificationNavigate}
            />

            {/* Mobile Sidebar Overlay */}
            {mobileMenuOpen && (
                <div className="fixed inset-0 z-[10000] md:hidden animate-fade-in">
                    <div className="fixed inset-0 bg-slate-600/50 dark:bg-slate-900/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}></div>
                    <div className="relative h-full flex flex-col max-w-xs w-full bg-white dark:bg-slate-800 shadow-xl z-[10001] animate-slide-in">
                        <div className="flex items-center justify-between h-20 border-b border-slate-100 dark:border-slate-700 px-4">
                            <div className="flex items-center">
                                <div className="h-10 w-10 bg-brand-50 dark:bg-brand-900/30 rounded-xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800">
                                    <UserIcon className="w-6 h-6" />
                                </div>
                                <span className="ml-3 text-xl font-display font-bold text-slate-900 dark:text-white tracking-tight">Admin Superviseur</span>
                            </div>
                            <button
                                onClick={() => setMobileMenuOpen(false)}
                                className="p-2 rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <nav className="flex-1 overflow-y-auto py-6">
                            {["SUPERVISION", "ADMINISTRATION", "INVENTAIRE", "LOGISTIQUE", "VENTES & FINANCE", "COMMUNICATION"].map((category) => {
                                const categoryTabs = tabs.filter(t => t.category === category);
                                if (categoryTabs.length === 0) return null;

                                return (
                                    <div key={category} className="mb-6">
                                        <h2 className="px-6 mb-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                                            {category}
                                        </h2>
                                        <ul className="space-y-1 px-4">
                                            {categoryTabs.map((tab) => {
                                                const isActive = activeTab === tab.id;
                                                return (
                                                    <li key={tab.id}>
                                                        <button
                                                            onClick={() => {
                                                                setActiveTab(tab.id);
                                                                setMobileMenuOpen(false);
                                                            }}
                                                            className={`w-full flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-200 ${isActive
                                                                ? "bg-brand-50 text-brand-700 ring-1 ring-brand-100 shadow-sm"
                                                                : "text-slate-600 hover:bg-slate-50"
                                                                }`}
                                                        >
                                                            <span className={`mr-3 transition-transform ${isActive ? 'text-brand-600' : 'text-slate-400'} relative`}>
                                                                {tab.icon}
                                                                {tab.id === 'inscriptions_pdv' && pendingPointsDeVente.length > 0 && (
                                                                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white ring-2 ring-white animate-pulse">
                                                                        {pendingPointsDeVente.length}
                                                                    </span>
                                                                )}
                                                            </span>
                                                            {tab.label}
                                                        </button>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                );
                            })}
                        </nav>
                        <div className="p-6 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 mt-auto space-y-3">
                            <button
                                onClick={() => changeTheme(isDark ? 'light' : 'dark')}
                                className="w-full flex items-center justify-center px-4 py-3 text-sm font-semibold text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-xl transition-all border border-slate-200 dark:border-slate-600 shadow-sm"
                            >
                                {isDark ? (
                                    <><SunIcon className="w-5 h-5 mr-2 text-amber-500" /> Mode Clair</>
                                ) : (
                                    <><MoonIcon className="w-5 h-5 mr-2 text-indigo-600" /> Mode Sombre</>
                                )}
                            </button>
                            <button
                                onClick={handleLogout}
                                className="w-full flex items-center justify-center px-4 py-3 text-sm font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-xl transition-colors"
                            >
                                <ArrowRightOnRectangleIcon className="w-5 h-5 mr-2" />
                                Déconnexion
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Main Content */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Desktop/Mobile Header */}
                <header className="md:hidden bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-700 px-4 sm:px-8 py-4 flex items-center justify-between sticky top-0 z-[400] shadow-sm">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setMobileMenuOpen(true)}
                            className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 bg-brand-50 rounded-xl flex items-center justify-center text-brand-600 border border-brand-100 shadow-sm ring-4 ring-brand-500/5">
                                <ShieldCheckIcon className="w-6 h-6" />
                            </div>
                            <div className="flex flex-col">
                                <h1 className="text-lg font-display font-bold text-slate-900 tracking-tight leading-tight">
                                    Admin Superviseur
                                </h1>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Notification Button */}
                        <button
                            onClick={() => { setNotificationOpen(true); setUnreadNotifCount(0); }}
                            className="h-10 w-10 bg-white hover:bg-slate-50 rounded-xl flex items-center justify-center text-slate-500 hover:text-brand-600 border border-slate-200 hover:border-brand-200 transition-all shadow-sm group relative"
                        >
                            <svg className="w-5 h-5 transition-transform group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                            {unreadNotifCount > 0 && (
                                <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-white animate-pulse">
                                    {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                                </span>
                            )}
                        </button>
                    </div>
                </header>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto">
                    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
                        {/* Notification */}
                        {message && (
                            <div className="fixed top-4 right-4 z-50">
                                <NotificationComponent
                                    message={message}
                                    type={messageType}
                                    onClose={() => {
                                        setMessage("");
                                        setMessageType("info");
                                    }}
                                />
                            </div>
                        )}

                        {loading ? (
                            activeTab === "overview" ? <DashboardOverviewSkeleton /> : <TableSkeleton />
                        ) : (
                            <>
                                {/* Overview Tab */}
                                {activeTab === "overview" && (
                                    <div className="space-y-8 animate-fade-in">
                                        <TabHeader
                                            title="Vue d'ensemble Holistique"
                                            icon={<PresentationChartLineIcon />}
                                            subtitle="Supervision du Système"
                                        />

                                        {/* Métriques principales d'inventaire */}
                                        <InventoryMetrics
                                            stocksConsolides={stocksConsolides}
                                            products={products}
                                            orders={orders}
                                            deliveries={deliveries}
                                        />

                                        {/* Stats Cards Système - Responsive Grid */}
                                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                                            <div className="bg-white dark:bg-slate-800 p-4 sm:p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 group hover:shadow-md transition-all">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] sm:text-sm font-medium text-slate-600 dark:text-slate-400 truncate">Utilisateurs</p>
                                                        <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{filteredUsers.length}</p>
                                                    </div>
                                                    <UserGroupIcon className="w-6 h-6 sm:w-8 sm:h-8 text-slate-400 dark:text-slate-500 shrink-0" />
                                                </div>
                                            </div>

                                            <div className="bg-white dark:bg-slate-800 p-4 sm:p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 group hover:shadow-md transition-all">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] sm:text-sm font-medium text-slate-600 dark:text-slate-400 truncate">Voyages Actifs</p>
                                                        <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                                                            {voyages.filter(v => v.statut === 'EN_COURS' || v.statut === 'EN_ATTENTE').length}
                                                        </p>
                                                    </div>
                                                    <TruckIcon className="w-6 h-6 sm:w-8 sm:h-8 text-blue-500 dark:text-blue-400 shrink-0" />
                                                </div>
                                            </div>

                                            <div className="bg-white dark:bg-slate-800 p-4 sm:p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 group hover:shadow-md transition-all">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] sm:text-sm font-medium text-slate-600 dark:text-slate-400 truncate">Chauffeurs</p>
                                                        <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{chauffeurs.length}</p>
                                                    </div>
                                                    <UserGroupIcon className="w-6 h-6 sm:w-8 sm:h-8 text-amber-500 dark:text-amber-400 shrink-0" />
                                                </div>
                                            </div>

                                            <div className="bg-white dark:bg-slate-800 p-4 sm:p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 group hover:shadow-md transition-all">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] sm:text-sm font-medium text-slate-600 dark:text-slate-400 truncate">Commandes</p>
                                                        <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{orders.length}</p>
                                                    </div>
                                                    <ClipboardDocumentListIcon className="w-6 h-6 sm:w-8 sm:h-8 text-slate-500 dark:text-slate-400 shrink-0" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Statistiques Curves (Commandes & Voyages) */}
                                        <StatistiquesCurves
                                            orders={orders}
                                            voyages={voyages}
                                        />

                                        {/* Business Analytics (Best Sellers, Customers, Revenue) */}
                                        <DashboardAnalytics />

                                        {/* Quick Actions - Responsive Grid */}
                                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                                            <button
                                                onClick={() => setActiveTab("roles")}
                                                className="flex flex-col items-center p-4 sm:p-6 bg-brand-50 dark:bg-brand-900/20 hover:bg-brand-100 dark:hover:bg-brand-900/40 rounded-xl transition-all duration-200 border border-brand-200 dark:border-brand-800/50 group hover:-translate-y-1 hover:shadow-md"
                                            >
                                                <UserIcon className="w-8 h-8 sm:w-12 sm:h-12 text-brand-600 dark:text-brand-400 mb-2 sm:mb-3 group-hover:scale-110 transition-transform" />
                                                <h3 className="text-xs sm:text-lg font-semibold text-brand-900 dark:text-brand-100 mb-1 sm:mb-2 text-center">Rôles</h3>
                                                <p className="hidden sm:block text-sm text-brand-700 dark:text-brand-300 text-center">Assigner des rôles</p>
                                            </button>

                                            <button
                                                onClick={() => setActiveTab("voyages")}
                                                className="flex flex-col items-center p-4 sm:p-6 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-xl transition-all duration-200 border border-blue-200 dark:border-blue-800/50 group hover:-translate-y-1 hover:shadow-md"
                                            >
                                                <TruckIcon className="w-8 h-8 sm:w-12 sm:h-12 text-blue-600 dark:text-blue-400 mb-2 sm:mb-3 group-hover:scale-110 transition-transform" />
                                                <h3 className="text-xs sm:text-lg font-semibold text-blue-900 dark:text-blue-100 mb-1 sm:mb-2 text-center">Voyages</h3>
                                                <p className="hidden sm:block text-sm text-blue-700 dark:text-blue-300 text-center">Superviser les flux</p>
                                            </button>

                                            <button
                                                onClick={() => setActiveTab("pdv")}
                                                className="flex flex-col items-center p-4 sm:p-6 bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/40 rounded-xl transition-all duration-200 border border-purple-200 dark:border-purple-800/50 group hover:-translate-y-1 hover:shadow-md"
                                            >
                                                <MapPinIcon className="w-8 h-8 sm:w-12 sm:h-12 text-purple-600 dark:text-purple-400 mb-2 sm:mb-3 group-hover:scale-110 transition-transform" />
                                                <h3 className="text-xs sm:text-lg font-semibold text-purple-900 dark:text-purple-100 mb-1 sm:mb-2 text-center">Points de Vente</h3>
                                                <p className="hidden sm:block text-sm text-purple-700 dark:text-purple-300 text-center">Gestion & Stats</p>
                                            </button>

                                            <button
                                                onClick={() => setActiveTab("consolidated")}
                                                className="flex flex-col items-center p-4 sm:p-6 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 rounded-xl transition-all duration-200 border border-indigo-200 dark:border-indigo-800/50 group hover:-translate-y-1 hover:shadow-md"
                                            >
                                                <PresentationChartLineIcon className="w-8 h-8 sm:w-12 sm:h-12 text-indigo-600 dark:text-indigo-400 mb-2 sm:mb-3 group-hover:scale-110 transition-transform" />
                                                <h3 className="text-xs sm:text-lg font-semibold text-indigo-900 dark:text-indigo-100 mb-1 sm:mb-2 text-center">Inventaire</h3>
                                                <p className="hidden sm:block text-sm text-indigo-700 dark:text-indigo-300 text-center">Stocks consolidés</p>
                                            </button>
                                        </div>
                                    </div>
                                )}
                                {/* Roles Tab */}
                                {activeTab === "roles" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Affectation des Rôles"
                                            icon={<UserIcon />}
                                            subtitle="Gestion des Accès"
                                            actions={
                                                <div className="flex items-center gap-4 w-full md:w-auto">
                                                    <div className="flex-1 md:w-72">
                                                        <SearchBar
                                                            value={rolesSearchTerm}
                                                            onChange={setRolesSearchTerm}
                                                            placeholder="Rechercher..."
                                                        />
                                                    </div>
                                                    <div className="flex items-center space-x-3 bg-slate-100 dark:bg-slate-700 p-1.5 rounded-xl border border-slate-200 dark:border-slate-600 shrink-0">
                                                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 px-2 uppercase tracking-wider">Archivés</span>
                                                        <button
                                                            onClick={() => setShowDeleted(!showDeleted)}
                                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${showDeleted ? 'bg-brand-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                                                        >
                                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showDeleted ? 'translate-x-6' : 'translate-x-1'}`} />
                                                        </button>
                                                    </div>
                                                </div>
                                            }
                                        />



                                        <div className="bg-white dark:bg-slate-800 shadow-soft rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700">
                                            {/* Desktop Table View */}
                                            <div className="hidden md:block overflow-x-auto">
                                                <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                                                    <thead className="bg-slate-50 dark:bg-slate-900/50">
                                                        <tr>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Utilisateur</th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Email</th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Rôle Actuel</th>
                                                            <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700">
                                                        {filteredUsers && filteredUsers.length > 0 ? filteredUsers.map((user) => (
                                                            <tr key={user._id || Math.random()} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors duration-150 group">
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    <div className="flex items-center">
                                                                        <div className="h-10 w-10 rounded-full bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 transition-transform group-hover:scale-105">
                                                                            {(user.username && user.username.charAt(0).toUpperCase()) || "?"}
                                                                        </div>
                                                                        <div className="ml-4">
                                                                            <div className="text-sm font-semibold text-slate-900 dark:text-white">{user.username || "Inconnu"}</div>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    <div className="text-sm font-medium text-slate-500 dark:text-slate-400">{user.email || "N/A"}</div>
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    {user.isDeleted ? (
                                                                        <span className="px-3 py-1 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 rounded-full border border-rose-200 dark:border-rose-800">Désactivé</span>
                                                                    ) : getRoleBadge(user.role)}
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                                                    <div className="flex items-center justify-end space-x-3">
                                                                        {(user.role === "en_attente" || !user.role) && !user.isDeleted && (
                                                                            <>
                                                                                <button
                                                                                    onClick={() => handleAssignRole(user._id, "responsableEntrepot")}
                                                                                    disabled={assigning}
                                                                                    className="text-white bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-lg text-xs font-semibold transition-all shadow-sm hover:shadow hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
                                                                                >
                                                                                    Responsable
                                                                                </button>
                                                                                <button
                                                                                    onClick={() => handleAssignRole(user._id, "chauffeur")}
                                                                                    disabled={assigning}
                                                                                    className="text-white bg-amber-500 hover:bg-amber-600 px-4 py-2 rounded-lg text-xs font-semibold transition-all shadow-sm hover:shadow hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
                                                                                >
                                                                                    Chauffeur
                                                                                </button>
                                                                            </>
                                                                        )}

                                                                        {user.isDeleted ? (
                                                                            <button
                                                                                onClick={() => handleRestore(user._id, 'user')}
                                                                                className="p-2 text-brand-600 hover:bg-brand-50 rounded-lg transition-colors border border-brand-100 shadow-sm"
                                                                                title="Restaurer cet utilisateur"
                                                                            >
                                                                                <ArrowPathIcon className="w-5 h-5" />
                                                                            </button>
                                                                        ) : (
                                                                            user.role && user.role !== 'admin' && user.role !== 'en_attente' && (
                                                                                <button
                                                                                    onClick={() => {
                                                                                        setItemToDelete(user);
                                                                                        setDeleteType('user');
                                                                                        setShowConfirmDeleteModal(true);
                                                                                    }}
                                                                                    className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-rose-100 shadow-sm"
                                                                                    title="Désactiver cet utilisateur"
                                                                                >
                                                                                    <TrashIcon className="w-5 h-5" />
                                                                                </button>
                                                                            )
                                                                        )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        )) : (
                                                            <tr>
                                                                <td colSpan="4" className="px-6 py-16 text-center">
                                                                    <UserGroupIcon className="h-16 w-16 text-slate-200 dark:text-slate-700 mx-auto mb-4" />
                                                                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Aucun utilisateur</h3>
                                                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Il n'y a aucun utilisateur inscrit pour le moment.</p>
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Mobile Card View */}
                                            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700">
                                                {filteredUsers && filteredUsers.length > 0 ? filteredUsers.map((user) => (
                                                    <div key={user._id || Math.random()} className="p-4 space-y-4 hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center">
                                                                <div className="h-10 w-10 rounded-full bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800">
                                                                    {(user.username && user.username.charAt(0).toUpperCase()) || "?"}
                                                                </div>
                                                                <div className="ml-3">
                                                                    <div className="text-sm font-bold text-slate-900 dark:text-white">{user.username || "Inconnu"}</div>
                                                                    <div className="text-xs text-slate-500 dark:text-slate-400">{user.email || "N/A"}</div>
                                                                </div>
                                                            </div>
                                                            <div>
                                                                {user.isDeleted ? (
                                                                    <span className="px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 rounded-full border border-rose-200 dark:border-rose-800">Archivé</span>
                                                                ) : getRoleBadge(user.role)}
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center justify-end space-x-2 pt-2">
                                                            {(user.role === "en_attente" || !user.role) && !user.isDeleted && (
                                                                <>
                                                                    <button
                                                                        onClick={() => handleAssignRole(user._id, "responsableEntrepot")}
                                                                        disabled={assigning}
                                                                        className="text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-sm"
                                                                    >
                                                                        Responsable
                                                                    </button>
                                                                    <button
                                                                        onClick={() => handleAssignRole(user._id, "chauffeur")}
                                                                        disabled={assigning}
                                                                        className="text-white bg-amber-500 hover:bg-amber-600 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-sm"
                                                                    >
                                                                        Chauffeur
                                                                    </button>
                                                                </>
                                                            )}

                                                            {user.isDeleted ? (
                                                                <button
                                                                    onClick={() => handleRestore(user._id, 'user')}
                                                                    className="p-2 text-brand-600 hover:bg-brand-50 rounded-lg border border-brand-100"
                                                                >
                                                                    <ArrowPathIcon className="w-4 h-4" />
                                                                </button>
                                                            ) : (
                                                                user.role && user.role !== 'admin' && user.role !== 'en_attente' && (
                                                                    <button
                                                                        onClick={() => {
                                                                            setItemToDelete(user);
                                                                            setDeleteType('user');
                                                                            setShowConfirmDeleteModal(true);
                                                                        }}
                                                                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg border border-rose-100"
                                                                    >
                                                                        <TrashIcon className="w-4 h-4" />
                                                                    </button>
                                                                )
                                                            )}
                                                        </div>
                                                    </div>
                                                )) : (
                                                    <div className="px-6 py-12 text-center">
                                                        <UserGroupIcon className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                                                        <p className="text-sm text-slate-500 font-medium">Aucun utilisateur trouvé</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                                {/* Responsables Tab */}
                                {activeTab === "responsables" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Liste des Responsables"
                                            icon={<UserGroupIcon />}
                                            subtitle="Gestion du Personnel"
                                            actions={
                                                <div className="flex items-center gap-4 w-full md:w-auto">
                                                    <div className="flex-1 md:w-72">
                                                        <SearchBar
                                                            value={responsableSearchTerm}
                                                            onChange={setResponsableSearchTerm}
                                                            placeholder="Rechercher..."
                                                        />
                                                    </div>
                                                    <div className="flex items-center space-x-3 bg-slate-100 dark:bg-slate-700 p-1.5 rounded-xl border border-slate-200 dark:border-slate-600 shrink-0">
                                                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 px-2 uppercase tracking-wider">Archivés</span>
                                                        <button
                                                            onClick={() => setShowDeleted(!showDeleted)}
                                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${showDeleted ? 'bg-brand-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                                                        >
                                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showDeleted ? 'translate-x-6' : 'translate-x-1'}`} />
                                                        </button>
                                                    </div>
                                                </div>
                                            }
                                        />



                                        <div className="bg-white dark:bg-slate-800 shadow-soft rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700">
                                            {/* Desktop Table View */}
                                            <div className="hidden md:block overflow-x-auto">
                                                <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                                                    <thead className="bg-slate-50 dark:bg-slate-900/50">
                                                        <tr>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Responsable</th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Email</th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Statut</th>
                                                            <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Date d'inscription</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700">
                                                        {responsables.length > 0 ? responsables.map((user) => (
                                                            <tr key={user._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors duration-150 group">
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    <div className="flex items-center">
                                                                        <div className="h-10 w-10 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800 transition-transform group-hover:scale-105 overflow-hidden">
                                                                            {user.profileImage ? (
                                                                                <img
                                                                                    src={getImageUrl(user.profileImage)}
                                                                                    alt="Avatar"
                                                                                    className="h-full w-full object-cover"
                                                                                />
                                                                            ) : (
                                                                                (user.username && user.username.charAt(0).toUpperCase()) || "?"
                                                                            )}
                                                                        </div>
                                                                        <div className="ml-4">
                                                                            <div className="text-sm font-semibold text-slate-900 dark:text-white">{user.username || "Inconnu"}</div>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    <div className="text-sm font-medium text-slate-500 dark:text-slate-400">{user.email || "N/A"}</div>
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    {user.isDeleted ? (
                                                                        <span className="px-3 py-1 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 rounded-full border border-rose-200 dark:border-rose-800">Désactivé</span>
                                                                    ) : (
                                                                        <span className="px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 rounded-full border border-emerald-200 dark:border-emerald-800">Actif</span>
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 font-medium">
                                                                    <div className="flex items-center space-x-3">
                                                                        {user.isDeleted ? (
                                                                            <button
                                                                                onClick={() => handleRestore(user._id, 'user')}
                                                                                className="p-1.5 text-brand-600 hover:bg-brand-50 rounded-lg transition-colors border border-brand-100 shadow-sm"
                                                                                title="Restaurer ce responsable"
                                                                            >
                                                                                <ArrowPathIcon className="w-5 h-5" />
                                                                            </button>
                                                                        ) : (
                                                                            <button
                                                                                onClick={() => {
                                                                                    setItemToDelete(user);
                                                                                    setDeleteType('user');
                                                                                    setShowConfirmDeleteModal(true);
                                                                                }}
                                                                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-rose-100 shadow-sm"
                                                                                title="Désactiver ce responsable"
                                                                            >
                                                                                <TrashIcon className="w-5 h-5" />
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                                                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString('fr-FR') : 'N/A'}
                                                                </td>
                                                            </tr>
                                                        )) : (
                                                            <tr>
                                                                <td colSpan="5" className="px-6 py-16 text-center">
                                                                    <UserGroupIcon className="h-16 w-16 text-slate-200 dark:text-slate-700 mx-auto mb-4" />
                                                                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Aucun responsable</h3>
                                                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">Aucun utilisateur avec le rôle responsable pour le moment.</p>
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Mobile Card View */}
                                            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700">
                                                {responsables.length > 0 ? responsables.map((user) => (
                                                    <div key={user._id} className="p-4 space-y-3 hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center">
                                                                <div className="h-10 w-10 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800 overflow-hidden">
                                                                    {user.profileImage ? (
                                                                        <img src={getImageUrl(user.profileImage)} alt="Avatar" className="h-full w-full object-cover" />
                                                                    ) : (
                                                                        (user.username && user.username.charAt(0).toUpperCase()) || "?"
                                                                    )}
                                                                </div>
                                                                <div className="ml-3">
                                                                    <div className="text-sm font-bold text-slate-900 dark:text-white">{user.username || "Inconnu"}</div>
                                                                    <div className="text-xs text-slate-500 dark:text-slate-400">{user.email || "N/A"}</div>
                                                                </div>
                                                            </div>
                                                            <div>
                                                                {user.isDeleted ? (
                                                                    <span className="px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 rounded-full border border-rose-200 dark:border-rose-800">Archivé</span>
                                                                ) : (
                                                                    <span className="px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 rounded-full border border-emerald-200 dark:border-emerald-800">Actif</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-50">
                                                            <span className="text-slate-500">Inscrit le {user.createdAt ? new Date(user.createdAt).toLocaleDateString('fr-FR') : 'N/A'}</span>
                                                            <div className="flex space-x-2">
                                                                {user.isDeleted ? (
                                                                    <button
                                                                        onClick={() => handleRestore(user._id, 'user')}
                                                                        className="p-1.5 text-brand-600 hover:bg-brand-50 rounded-lg border border-brand-100"
                                                                    >
                                                                        <ArrowPathIcon className="w-4 h-4" />
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        onClick={() => {
                                                                            setItemToDelete(user);
                                                                            setDeleteType('user');
                                                                            setShowConfirmDeleteModal(true);
                                                                        }}
                                                                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg border border-rose-100"
                                                                    >
                                                                        <TrashIcon className="w-4 h-4" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )) : (
                                                    <div className="px-6 py-12 text-center">
                                                        <UserGroupIcon className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                                                        <p className="text-sm text-slate-500 font-medium">Aucun responsable trouvé</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                                {/* Chauffeurs Tab */}
                                {activeTab === "chauffeurs" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Liste des Chauffeurs"
                                            icon={<TruckIcon />}
                                            subtitle="Gestion de la Flotte"
                                            actions={
                                                <div className="flex items-center gap-4 w-full md:w-auto">
                                                    <div className="flex-1 md:w-72">
                                                        <SearchBar
                                                            value={chauffeurSearchTerm}
                                                            onChange={setChauffeurSearchTerm}
                                                            placeholder="Rechercher..."
                                                        />
                                                    </div>
                                                    <div className="flex items-center space-x-3 bg-slate-100 dark:bg-slate-700 p-1.5 rounded-xl border border-slate-200 dark:border-slate-600 shrink-0">
                                                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 px-2 uppercase tracking-wider">Archivés</span>
                                                        <button
                                                            onClick={() => setShowDeleted(!showDeleted)}
                                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${showDeleted ? 'bg-brand-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                                                        >
                                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showDeleted ? 'translate-x-6' : 'translate-x-1'}`} />
                                                        </button>
                                                    </div>
                                                </div>
                                            }
                                        />



                                        <div className="bg-white dark:bg-slate-800 shadow-soft rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700">
                                            {/* Desktop Table View */}
                                            <div className="hidden md:block overflow-x-auto">
                                                <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                                                    <thead className="bg-slate-50 dark:bg-slate-900/50">
                                                        <tr>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Chauffeur</th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Email</th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Camion Assigné</th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Disponibilité</th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Statut</th>
                                                            <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Date d'inscription</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700">
                                                        {filteredChauffeurs.length > 0 ? filteredChauffeurs.map((chauffeur) => (
                                                            <tr key={chauffeur._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors duration-150 group">
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    <div className="flex items-center">
                                                                        <div className="h-10 w-10 rounded-full bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-800 transition-transform group-hover:scale-105 overflow-hidden">
                                                                            {chauffeur.utilisateur?.profileImage ? (
                                                                                <img
                                                                                    src={getImageUrl(chauffeur.utilisateur.profileImage)}
                                                                                    alt="Avatar"
                                                                                    className="h-full w-full object-cover"
                                                                                />
                                                                            ) : (
                                                                                (chauffeur.utilisateur?.username && chauffeur.utilisateur.username.charAt(0).toUpperCase()) || "?"
                                                                            )}
                                                                        </div>
                                                                        <div className="ml-4">
                                                                            <div className="text-sm font-semibold text-slate-900 dark:text-white">{chauffeur.utilisateur?.username || "Inconnu"}</div>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    <div className="text-sm font-medium text-slate-500 dark:text-slate-400">{chauffeur.utilisateur?.email || "N/A"}</div>
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    {chauffeur.camion_assigne ? (
                                                                        <div className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700/50 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-600 shadow-sm transition-all group-hover:border-slate-300 dark:group-hover:border-slate-500">
                                                                            <TruckIcon className="w-4 h-4 mr-2 text-slate-400 dark:text-slate-500" />
                                                                            <span className="text-xs font-bold tracking-tight">{chauffeur.camion_assigne.immatriculation}</span>
                                                                        </div>
                                                                    ) : (
                                                                        <div className="flex items-center text-slate-400 dark:text-slate-600">
                                                                            <TruckIcon className="w-4 h-4 mr-2 opacity-30" />
                                                                            <span className="text-xs italic font-medium">Aucun camion</span>
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    {chauffeur.statut === 'en service' ? (
                                                                        <span className="inline-flex items-center px-3 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 rounded-full border border-emerald-200 dark:border-emerald-800/50 shadow-sm shadow-emerald-500/10">
                                                                            <span className="relative flex h-2 w-2 mr-2">
                                                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                                                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                                                            </span>
                                                                            En service
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-flex items-center px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/30 rounded-full border border-slate-200 dark:border-slate-800 shadow-sm">
                                                                            <span className="h-2 w-2 mr-2 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                                                                            {chauffeur.statut || 'hors service'}
                                                                        </span>
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    {(chauffeur.utilisateur?.isDeleted || chauffeur.isDeleted) ? (
                                                                        <span className="px-3 py-1 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 rounded-full border border-rose-200 dark:border-rose-800">Désactivé</span>
                                                                    ) : (
                                                                        <span className="px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 rounded-full border border-emerald-200 dark:border-emerald-800">Actif</span>
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                                    <div className="flex items-center justify-end space-x-3">
                                                                        {(chauffeur.utilisateur?.isDeleted || chauffeur.isDeleted) ? (
                                                                            <button
                                                                                onClick={() => handleRestore(chauffeur._id, 'chauffeur')}
                                                                                className="p-1.5 text-brand-600 hover:bg-brand-50 rounded-lg transition-colors border border-brand-100 shadow-sm"
                                                                                title="Restaurer ce chauffeur"
                                                                            >
                                                                                <ArrowPathIcon className="w-5 h-5" />
                                                                            </button>
                                                                        ) : (
                                                                            <button
                                                                                onClick={() => {
                                                                                    setItemToDelete(chauffeur);
                                                                                    setDeleteType('chauffeur');
                                                                                    setShowConfirmDeleteModal(true);
                                                                                }}
                                                                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-rose-100 shadow-sm"
                                                                                title="Désactiver ce chauffeur"
                                                                            >
                                                                                <TrashIcon className="w-5 h-5" />
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                                                    {(() => {
                                                                        const userCreatedAt = chauffeur.utilisateur?.createdAt;
                                                                        const chauffeurCreatedAt = chauffeur.createdAt;

                                                                        if (userCreatedAt) {
                                                                            return new Date(userCreatedAt).toLocaleDateString('fr-FR');
                                                                        } else if (chauffeurCreatedAt) {
                                                                            return new Date(chauffeurCreatedAt).toLocaleDateString('fr-FR');
                                                                        } else {
                                                                            return 'N/A';
                                                                        }
                                                                    })()}
                                                                </td>
                                                            </tr>
                                                        )) : (
                                                            <tr>
                                                                <td colSpan="7" className="px-6 py-16 text-center">
                                                                    <UserGroupIcon className="h-16 w-16 text-slate-200 mx-auto mb-4" />
                                                                    <h3 className="text-sm font-semibold text-slate-900">Aucun chauffeur</h3>
                                                                    <p className="text-sm text-slate-500 mt-1 font-medium">Aucun chauffeur enregistré pour le moment.</p>
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Mobile Card View */}
                                            <div className="md:hidden divide-y divide-slate-100">
                                                {filteredChauffeurs.length > 0 ? filteredChauffeurs.map((chauffeur) => (
                                                    <div key={chauffeur._id} className="p-4 space-y-3">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center">
                                                                <div className="h-10 w-10 rounded-full bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 dark:text-amber-400 font-bold text-lg border border-amber-100 dark:border-amber-800 overflow-hidden">
                                                                    {chauffeur.utilisateur?.profileImage ? (
                                                                        <img src={getImageUrl(chauffeur.utilisateur.profileImage)} alt="Avatar" className="h-full w-full object-cover" />
                                                                    ) : (
                                                                        (chauffeur.utilisateur?.username && chauffeur.utilisateur.username.charAt(0).toUpperCase()) || "?"
                                                                    )}
                                                                </div>
                                                                <div className="ml-3">
                                                                    <div className="text-sm font-bold text-slate-900">{chauffeur.utilisateur?.username || "Inconnu"}</div>
                                                                    <div className="text-xs text-slate-500">{chauffeur.utilisateur?.email || "N/A"}</div>
                                                                </div>
                                                            </div>
                                                            <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${chauffeur.statut === 'en service' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-slate-600 bg-slate-50 border-slate-200'}`}>
                                                                {chauffeur.statut || 'hors service'}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-between text-xs">
                                                            <div className="flex flex-col">
                                                                <span className="text-slate-500">Camion: {chauffeur.camion_assigne?.immatriculation || 'Aucun'}</span>
                                                                <span className="text-slate-500">Statut: {(chauffeur.utilisateur?.isDeleted || chauffeur.isDeleted) ? 'Archivé' : 'Actif'}</span>
                                                            </div>
                                                            <div className="flex space-x-2">
                                                                {(chauffeur.utilisateur?.isDeleted || chauffeur.isDeleted) ? (
                                                                    <button
                                                                        onClick={() => handleRestore(chauffeur._id, 'chauffeur')}
                                                                        className="p-1.5 text-brand-600 hover:bg-brand-50 rounded-lg border border-brand-100"
                                                                    >
                                                                        <ArrowPathIcon className="w-4 h-4" />
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        onClick={() => {
                                                                            setItemToDelete(chauffeur);
                                                                            setDeleteType('chauffeur');
                                                                            setShowConfirmDeleteModal(true);
                                                                        }}
                                                                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg border border-rose-100"
                                                                    >
                                                                        <TrashIcon className="w-4 h-4" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )) : (
                                                    <div className="px-6 py-12 text-center">
                                                        <UserGroupIcon className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                                                        <p className="text-sm text-slate-500 font-medium">Aucun chauffeur trouvé</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                                {/* Stock Consolidé Tab */}
                                {activeTab === "consolidated" && (
                                    <div className="space-y-6 animate-fade-in">

                                        <TabHeader
                                            title="Stock Consolidé par Produit"
                                            icon={<CubeIcon />}
                                            subtitle="Administration des Stocks"
                                        />
                                        <ConsolidatedStock
                                            categories={categories}
                                            marques={marques}
                                            unites={unites}
                                            stocks={stocks}
                                            onEdit={handleEditStock}
                                            hideHeader={true}
                                        />
                                    </div>
                                )}

                                {/* Mouvements Stock Tab */}
                                {activeTab === "mouvements" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Historique des Mouvements"
                                            icon={<ArrowPathIcon />}
                                            subtitle="Administration Logistique"
                                        />
                                        <MouvementsTab hideHeader={true} />
                                    </div>
                                )}

                                {/* Orders Tab */}
                                {activeTab === "orders" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Détails des Commandes"
                                            icon={<ClipboardDocumentListIcon />}
                                            subtitle="Suivi des Ventes"
                                        />
                                        <AdminOrdersTable
                                            orders={orders}
                                            onViewDetails={handleViewOrderDetails}
                                        />
                                    </div>
                                )}

                                {/* Retours Tab */}
                                {activeTab === "retours" && (
                                    <div className="space-y-6 animate-fade-in transition-colors">
                                        <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                            <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-rose-500/5 dark:bg-rose-400/10 rounded-full blur-3xl"></div>
                                            <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-amber-500/5 dark:bg-amber-400/10 rounded-full blur-2xl"></div>
                                            
                                            <div className="relative">
                                                <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight mb-1">
                                                    Gestion des Retours
                                                </h2>
                                                <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                                                    Gérez les retours de marchandises, les réintégrations en stock et les avoirs clients. Assurez un suivi rigoureux de la qualité.
                                                </p>
                                            </div>
                                        </div>
                                        <RetoursStats 
                                            dateFilter={retoursDateFilter}
                                            onFilterChange={setRetoursDateFilter}
                                        />
                                        <RetoursTable
                                            key={`${retoursRefreshKey}-${JSON.stringify(retoursDateFilter)}`}
                                            showRemettreButton={false}
                                            onViewDetails={handleViewRetourDetails}
                                            dateFilter={retoursDateFilter}
                                            onFilterChange={setRetoursDateFilter}
                                        />
                                    </div>
                                )}

                                {/* Voyages Tab */}
                                {activeTab === "voyages" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Détails des Voyages"
                                            icon={<TruckIcon />}
                                            subtitle="Logistique & Transport"
                                        />
                                        <AdminVoyagesTable
                                            voyages={voyages}
                                            chauffeurs={chauffeurs}
                                            camions={camions}
                                            onViewDetails={handleViewVoyageDetails}
                                        />
                                    </div>
                                )}

                                {/* Points de Vente Tab */}
                                {activeTab === "pdv" && (
                                    <div className="space-y-6 animate-fade-in">
                                        {isViewingPDVStats ? (
                                            <PDVProfileView
                                                pdvId={currentPDVStatsId}
                                                onBack={() => setIsViewingPDVStats(false)}
                                            />
                                        ) : (
                                            <>
                                                <TabHeader
                                                    title="Gestion des Points de Vente"
                                                    icon={<MapPinIcon />}
                                                    subtitle="Réseau Distribution"
                                                />
                                                <PDVListTable
                                                    pdvs={pdvs}
                                                    onViewStats={handleViewPDVStats}
                                                />
                                            </>
                                        )}
                                    </div>
                                )}

                                {activeTab === "clients" && (
                                    <div className="animate-fade-in">
                                        <TabHeader
                                            title="Gestion des Clients"
                                            subtitle="Client Particulier / B2C"
                                            icon={<UserGroupIcon />}
                                        />
                                        <ClientsListTable
                                            clients={clients}
                                            onToggleStatus={handleToggleClientStatus}
                                            onEditClient={handleEditClient}
                                        />
                                    </div>
                                )}

                                {activeTab === "livraisons" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Liste des Livraisons"
                                            icon={<DocumentTextIcon />}
                                            subtitle="Preuves de Livraison"
                                        />
                                        <LivraisonsTable
                                            livraisons={deliveries}
                                            readOnly={true}
                                            onViewDetails={(liv) => {
                                                setSelectedLivraison(liv);
                                                setShowLivraisonDetailsModal(true);
                                            }}
                                        />
                                    </div>
                                )}

                                {activeTab === "products" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Gestion des Produits"
                                            icon={<CubeIcon />}
                                            subtitle="Catalogue & Stock"
                                        />
                                        <ProductsManagement
                                            readOnly={true}
                                            hideHeader={true}
                                            products={products}
                                            categories={categories}
                                            marques={marques}
                                            unites={unites}
                                            formats={formats}
                                            lots={lots}
                                            onBulkDelete={handleBulkDeleteProducts}
                                            onBulkUpdate={handleBulkUpdateProducts}
                                            onBulkAddStock={handleBulkAddStock}
                                        />
                                    </div>
                                )}

                                {activeTab === "inscriptions_pdv" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Inscriptions Points de Vente"
                                            icon={<ShieldCheckIcon className="w-6 h-6" />}
                                            subtitle="Validation des nouveaux partenaires"
                                        />

                                        {pendingPointsDeVente.length > 0 ? (
                                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                                {pendingPointsDeVente.map((pdv) => (
                                                    <div key={pdv._id} className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-soft border border-slate-100 dark:border-slate-700/50 transition-all hover:shadow-lg group">
                                                        <div className="flex justify-between items-start mb-6">
                                                            <div className="flex items-center gap-4">
                                                                <div className="h-14 w-14 rounded-2xl bg-brand-50 dark:bg-slate-700 flex items-center justify-center text-brand-600 dark:text-brand-400 font-black text-2xl border border-brand-100 dark:border-slate-600">
                                                                    {pdv.nom ? pdv.nom.charAt(0).toUpperCase() : '?'}
                                                                </div>
                                                                <div>
                                                                    <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">{pdv.nom}</h3>
                                                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest">{pdv.responsable_nom || 'Responsable inconnu'}</p>
                                                                </div>
                                                            </div>
                                                            <div className="flex flex-col items-end gap-2">
                                                                 <span className="px-3 py-1 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 text-[10px] font-black rounded-full uppercase tracking-widest border border-amber-100 dark:border-amber-800/50">
                                                                     En attente
                                                                 </span>
                                                                 <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500">
                                                                     Inscrit le {new Date(pdv.createdAt).toLocaleDateString()}
                                                                 </p>
                                                             </div>
                                                        </div>

                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                                                            <div className="space-y-1">
                                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest">Email</p>
                                                                <p className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate">{pdv.email}</p>
                                                            </div>
                                                            <div className="space-y-1">
                                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest">Téléphone</p>
                                                                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{pdv.telephone}</p>
                                                            </div>
                                                            <div className="space-y-1 sm:col-span-2">
                                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest">Adresse</p>
                                                                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{pdv.adresse}</p>
                                                            </div>
                                                            <div className="space-y-1 sm:col-span-2">
                                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest">Matricule Fiscale</p>
                                                                <p className="text-sm font-mono font-bold text-slate-700 dark:text-slate-300">{pdv.matricule_fiscale || 'Non spécifié'}</p>
                                                            </div>
                                                            <div className="space-y-1">
                                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest">Localisation</p>
                                                                <a 
                                                                   href={`https://www.google.com/maps?q=${pdv.latitude},${pdv.longitude}`} 
                                                                   target="_blank" 
                                                                   rel="noopener noreferrer"
                                                                   className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                                                                >
                                                                   📍 Voir sur la carte
                                                                </a>
                                                            </div>
                                                        </div>

                                                        {/* Document d'approbation */}
                                                        <div className="mb-8 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                                                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest mb-3">Document d'approbation</p>
                                                            {pdv.document_approbation ? (
                                                                <div className="flex items-center justify-between">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="w-10 h-10 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center text-blue-500 dark:text-blue-400 shadow-sm border border-slate-100 dark:border-slate-700">
                                                                            {pdv.document_approbation.filename?.toLowerCase().endsWith('.pdf') ? (
                                                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                                                                            ) : (
                                                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                                                            )}
                                                                        </div>
                                                                        <div>
                                                                            <p className="text-xs font-black text-slate-900 dark:text-white uppercase">
                                                                                {pdv.document_approbation.type_document?.replace('_', ' ')}
                                                                            </p>
                                                                            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500">Fichier vérifiable</p>
                                                                        </div>
                                                                    </div>
                                                                    <a 
                                                                        href={`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/uploads/${pdv.document_approbation.path}`}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="px-4 py-2 bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 rounded-lg text-[10px] font-black uppercase tracking-widest border border-blue-100 dark:border-slate-600 hover:bg-blue-600 dark:hover:bg-blue-500 hover:text-white transition-all shadow-sm"
                                                                    >
                                                                        Visualiser
                                                                    </a>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center gap-2 text-amber-600 italic">
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                                                                    <span className="text-[11px] font-bold">Aucun document fourni</span>
                                                                </div>
                                                            )}
                                                         </div>

                                                        <div className="flex gap-3">
                                                            <button
                                                                onClick={() => handleApprovePDV(pdv._id)}
                                                                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-sm uppercase tracking-wider transition-all shadow-lg shadow-emerald-100 dark:shadow-none"
                                                            >
                                                                Approuver
                                                            </button>
                                                            <button
                                                                onClick={() => handleRejectPDV(pdv._id)}
                                                                className="flex-1 py-3 bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50 hover:bg-rose-50 dark:hover:bg-slate-600 rounded-xl font-black text-sm uppercase tracking-wider transition-all"
                                                            >
                                                                Rejeter
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="py-20 text-center bg-white dark:bg-slate-800 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
                                                <div className="flex flex-col items-center">
                                                    <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center mb-4">
                                                        <MapPinIcon className="h-10 w-10 text-slate-300 dark:text-slate-600" />
                                                    </div>
                                                    <h3 className="text-lg font-black text-slate-900 dark:text-white">Aucune inscription en attente</h3>
                                                    <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Tous les Points de Vente ont été traités.</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                 {activeTab === "messenger" && (
                                    <div className="animate-fade-in space-y-6">
                                        <TabHeader
                                            title="Centre de Communication"
                                            icon={<ChatBubbleLeftEllipsisIcon />}
                                            subtitle="Messagerie Interne"
                                        />
                                        <MessengerTab initialConversationId={targetConversationId} />
                                    </div>
                                )}

                                {activeTab === "support" && (
                                    <div className="animate-fade-in space-y-6">
                                        <TabHeader
                                            title="Support Client & Escalades"
                                            icon={<ChatBubbleLeftRightIcon />}
                                            subtitle="Intervention Humaine (Sami AI)"
                                        />
                                        <SupportTab initialConversationId={targetConversationId} />
                                    </div>
                                )}

                                {/* Factures Tab */}
                                {activeTab === "factures" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Factures & Recouvrement"
                                            icon={<DocumentTextIcon />}
                                            subtitle="Administration Financière"
                                        />
                                        <FacturesTab readOnly={true} pointsDeVente={pointsDeVente} hideHeader={true} />
                                    </div>
                                )}

                                {/* Live Tracking Tab */}
                                {activeTab === "tracking" && (
                                    <div className="animate-fade-in space-y-6">
                                        <TabHeader
                                            title="Suivi Live de la Flotte"
                                            icon={<MapIcon />}
                                            subtitle="Supervision Géographique"
                                        />
                                        <LiveTrackingTab />
                                    </div>
                                )}

                                {/* Promotions Tab */}
                                {activeTab === "promotions" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Promotions Produits"
                                            icon={<TagIcon />}
                                            subtitle="Marketing & Ventes"
                                        />
                                        <PromotionsManagement
                                            products={products}
                                            onRefresh={() => loadTabData('promotions')}
                                            hideHeader={true}
                                            readOnly={true}
                                        />
                                    </div>
                                )}

                                {/* Codes Promo Tab */}
                                {activeTab === "codepromo" && (
                                    <div className="space-y-6 animate-fade-in">
                                        <TabHeader
                                            title="Codes Promotionnels"
                                            icon={<TagIcon />}
                                            subtitle="Marketing & Ventes"
                                        />
                                        <CodePromoManagement
                                            readOnly={true}
                                        />
                                    </div>
                                )}

                                {activeTab === "depot_config" && (
                                    <div className="animate-fade-in">
                                        <TabHeader
                                            title="Paramètres Dépôt"
                                            icon={<BuildingOfficeIcon className="w-6 h-6" />}
                                            subtitle="Logistique & Dépôt"
                                        />
                                        <DepotConfigTab showMessage={showMessage} />
                                    </div>
                                )}

                                {activeTab === "marketplace_config" && (
                                    <div className="animate-fade-in">
                                        <TabHeader
                                            title="Configuration Marketplace"
                                            icon={<ShoppingBagIcon className="w-6 h-6" />}
                                            subtitle="Paramètres des Limites d'Achat"
                                        />
                                        <MarketplaceConfigTab showMessage={showMessage} />
                                    </div>
                                )}

                                {activeTab === "security" && (
                                    <div className="animate-fade-in">
                                        <TabHeader
                                            title="Sécurité & Compte"
                                            icon={<ShieldCheckIcon className="w-6 h-6" />}
                                            subtitle="Paramètres de Sécurité"
                                        />
                                        <SecuritySettings currentUser={currentUser} showMessage={showMessage} />
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </main>

            {/* Order Details Modal */}
            {selectedOrder && (
                <Modal
                    isOpen={showOrderDetailsModal}
                    onClose={() => {
                        setShowOrderDetailsModal(false);
                        setSelectedOrder(null);
                    }}
                    title="Détails de la Commande"
                    size="xl"
                >
                    {(() => {
                        // Filtrer les livraisons associées à cette commande pour les calculs globaux
                        const livraisonsAssociees = deliveries.filter(liv =>
                            liv.commande?._id === selectedOrder._id ||
                            liv.commande === selectedOrder._id
                        );

                        // Calculer le montant livré VALIDE (excluant les échecs)
                        const montantLivreValide = livraisonsAssociees.reduce((acc, liv) => {
                            if (liv.statut === 'ECHEC') return acc;
                            return acc + (liv.montant_total || 0);
                        }, 0);

                        // Calculer le montant CHARGÉ (somme de TOUTES les livraisons lors de leur création)
                        const montantCharge = livraisonsAssociees.reduce((acc, liv) => {
                            return acc + (liv.montant_total || 0);
                        }, 0);

                        // Calculer le montant RÉCUPÉRÉ (somme des paiements de toutes les livraisons)
                        const totalMontantRecupere = livraisonsAssociees.reduce((acc, liv) => acc + (liv.montant_paye || 0), 0);

                        // Extraire les méthodes de paiement uniques
                        const modalPaymentMethods = [...new Set(livraisonsAssociees.flatMap(liv =>
                            (liv.paiements || []).map(p => p.methode)
                        ))].filter(Boolean);

                        const globalPayStatut = totalMontantRecupere >= (montantLivreValide || 0) && (montantLivreValide || 0) > 0 ? 'PAYEE' :
                            totalMontantRecupere > 0 ? 'PARTIEL' : 'NON PAYEE';

                        // Calculer le prix total basé sur les quantités réellement commandées (non annulées/libérées)
                        const prixTotalCalcule = selectedOrder.lignesCommande?.reduce((sum, ligne) => {
                            const qteReelleUnites = ligne.quantite_reellement_commandee !== undefined
                                ? ligne.quantite_reellement_commandee
                                : (ligne.quantite - (ligne.quantite_annulee || 0) * (ligne.lot?.quantite_unitaire || 1));

                            // Correction : Convertir les unités en lots si nécessaire pour le calcul du prix
                            const qtePourPrix = ligne.lot
                                ? qteReelleUnites / (ligne.lot.quantite_unitaire || 1)
                                : qteReelleUnites;

                            const sousTotal = qtePourPrix * (ligne.prix_unitaire || 0);
                            return sum + sousTotal;
                        }, 0) || 0;

                        return (
                            <div className="space-y-6">
                                {/* Informations générales */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800 transition-colors">
                                    <div>
                                        <p className="text-sm text-gray-500 dark:text-slate-400">ID Commande</p>
                                        <p className="font-mono font-semibold text-slate-900 dark:text-slate-100">{selectedOrder.id_formate || formatIdBadge(selectedOrder, 'commande')}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500 dark:text-slate-400">Statut</p>
                                        {(() => {
                                            const pourcentageLivraison = selectedOrder.pourcentage_livraison;
                                            const statutAffiche = selectedOrder.statut_calcule || selectedOrder.statut;

                                            const getStatusConfig = (status, pourcentage = null) => {
                                                const statusLower = status?.toLowerCase();
                                                const configs = {
                                                    'en_attente': { label: 'En attente', color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50' },
                                                    'en_cours': { label: 'En cours', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/50' },
                                                    'preparee': { label: 'Préparée', color: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800/50' },
                                                    'en_livraison': { label: 'En livraison', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/50' },
                                                    'livree': { label: 'Livrée', color: 'bg-blue-600 dark:bg-blue-500 text-white border-blue-700 dark:border-blue-400' },
                                                    'annulee': { label: 'Annulée', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/50' }
                                                };

                                                const config = configs[statusLower] || configs['en_attente'];
                                                if (pourcentage && pourcentage > 0 && pourcentage < 100) {
                                                    config.label = `${config.label} (${pourcentage}%)`;
                                                }
                                                return config;
                                            };

                                            const statusConfig = getStatusConfig(statutAffiche, pourcentageLivraison);

                                            return (
                                                <div className="flex flex-col gap-2">
                                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${statusConfig.color}`}>
                                                        {statusConfig.label}
                                                    </span>

                                                    {pourcentageLivraison && pourcentageLivraison > 0 && pourcentageLivraison < 100 && (
                                                        <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2 mt-1 overflow-hidden">
                                                            <div
                                                                className={`h-2 rounded-full transition-all duration-300 ${statutAffiche?.toLowerCase() === 'livree' ? 'bg-teal-500' :
                                                                    statutAffiche?.toLowerCase() === 'en_livraison' ? 'bg-purple-500' : 'bg-blue-500'
                                                                    }`}
                                                                style={{ width: `${pourcentageLivraison}%` }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                    <div>
                                        {(() => {
                                            const clientInfo = getClientInfo(selectedOrder);
                                            return (
                                                <>
                                                    <p className="text-sm text-gray-500 dark:text-slate-400">{clientInfo.label}</p>
                                                    <div>
                                                        <p className="font-semibold text-slate-900 dark:text-slate-100">{clientInfo.nom}</p>
                                                        <p className="text-xs text-gray-600 dark:text-slate-400">{clientInfo.adresse}</p>
                                                        {clientInfo.telephone && (
                                                            <p className="text-xs font-bold text-brand-600 dark:text-brand-400 mt-1">
                                                                Tel: {clientInfo.telephone}
                                                            </p>
                                                        )}
                                                    </div>
                                                </>
                                            );
                                        })()}
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500 dark:text-slate-400">Date de Création</p>
                                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                                            {formatDateTimeComplete(selectedOrder.date_creation || selectedOrder.createdAt)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500 dark:text-slate-400">Montant Chargé</p>
                                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                                            {montantCharge.toFixed(2)} DT
                                        </p>
                                    </div>
                                </div>

                                {/* Lignes de commande */}
                                {selectedOrder.lignesCommande && selectedOrder.lignesCommande.length > 0 && (
                                    <div>
                                        <h4 className="font-semibold text-lg mb-3">Articles commandés</h4>

                                        {/* Vue Table (Desktop) */}
                                        <div className="hidden md:block border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 shadow-sm transition-colors">
                                            <div className="max-h-[400px] overflow-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
                                                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 border-collapse">
                                                    <thead className="bg-slate-50/50 dark:bg-slate-900/50 sticky top-0 z-10 backdrop-blur-md">
                                                        <tr>
                                                            <th colSpan="2" className="px-6 py-4 text-left text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Produit</th>
                                                            <th className="px-4 py-4 text-center text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Quantité</th>
                                                            <th className="px-4 py-4 text-right text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Prix Unit.</th>
                                                            <th className="px-6 py-4 text-right text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Total (DT)</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700/50">
                                                        {selectedOrder.lignesCommande.map((ligne, idx) => {
                                                            const product = ligne.produit;
                                                            const lot = ligne.lot;
                                                            const qteReelleUnites = ligne.quantite_reellement_commandee !== undefined
                                                                ? ligne.quantite_reellement_commandee
                                                                : (ligne.quantite - (ligne.quantite_annulee || 0));

                                                            const qteEnLots = lot && lot.quantite_unitaire
                                                                ? Math.floor(qteReelleUnites / lot.quantite_unitaire)
                                                                : 0;

                                                            const totalLigne = qteReelleUnites * (ligne.prix_unitaire || 0);

                                                            return (
                                                                <tr key={idx} className="group hover:bg-slate-50/80 transition-all border-b border-slate-100 last:border-0">
                                                                    <td className="py-4 pl-6 pr-2 w-16">
                                                                        <div className="w-12 h-12 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl overflow-hidden shadow-sm group-hover:scale-105 transition-transform flex items-center justify-center p-1">
                                                                            {product?.image ? (
                                                                                <img src={getImageUrl(product.image)} alt={product.nom} className="w-full h-full object-contain" />
                                                                            ) : (
                                                                                <span className="text-slate-300 dark:text-slate-600 text-xl">📦</span>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td className="py-4 px-2">
                                                                        <div className="font-bold text-slate-900 dark:text-white text-sm leading-tight">{product?.nom || 'N/A'}</div>
                                                                        <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 uppercase tracking-tighter">
                                                                            {product?.marque?.nom || 'Sans marque'}
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-4 py-4 text-center">
                                                                        <div className="inline-flex flex-col items-center">
                                                                            <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[11px] font-black ring-1 ring-blue-100 dark:ring-blue-800 whitespace-nowrap">
                                                                                {lot ? `${qteEnLots} ${lot.nom}` : `${qteReelleUnites} unités`}
                                                                            </span>
                                                                            {lot && (
                                                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-medium">
                                                                                    ({qteReelleUnites} unités total)
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-4 py-4 text-right">
                                                                        <div className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                                                                            {(ligne.prix_unitaire || 0).toFixed(2)}
                                                                            <span className="text-[10px] ml-1 opacity-50 font-normal">DT</span>
                                                                        </div>
                                                                    </td>
                                                                    <td className="py-4 pl-2 pr-6 text-right">
                                                                        <div className="font-black text-blue-600 dark:text-blue-400 text-base">
                                                                            {totalLigne.toFixed(2)}
                                                                            <span className="text-[10px] ml-1 opacity-70">DT</span>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        {/* Vue Cartes (Mobile) */}
                                        <div className="md:hidden space-y-3">
                                            {selectedOrder.lignesCommande.map((ligne, idx) => {
                                                const product = ligne.produit;
                                                const lot = ligne.lot;
                                                const qteReelleUnites = ligne.quantite_reellement_commandee !== undefined
                                                    ? ligne.quantite_reellement_commandee
                                                    : (ligne.quantite - (ligne.quantite_annulee || 0));

                                                const qteEnLots = lot && lot.quantite_unitaire
                                                    ? Math.floor(qteReelleUnites / lot.quantite_unitaire)
                                                    : 0;

                                                const totalLigne = qteReelleUnites * (ligne.prix_unitaire || 0);

                                                return (
                                                    <div key={idx} className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col gap-4 transition-colors">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-14 h-14 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl overflow-hidden p-1 flex-shrink-0 flex items-center justify-center">
                                                                {product?.image ? (
                                                                    <img src={getImageUrl(product.image)} alt={product.nom} className="w-full h-full object-contain" />
                                                                ) : (
                                                                    <div className="w-full h-full flex items-center justify-center text-2xl">📦</div>
                                                                )}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="font-bold text-slate-900 dark:text-white text-sm truncate">{product?.nom || 'N/A'}</div>
                                                                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase tracking-tighter mt-0.5">
                                                                    {product?.marque?.nom || 'Sans marque'}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-50 dark:border-slate-700/50">
                                                            <div>
                                                                <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">Quantité</span>
                                                                <div className="flex flex-col">
                                                                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                                        {lot ? `${qteEnLots} ${lot.nom}` : `${qteReelleUnites} unités`}
                                                                    </span>
                                                                    {lot && (
                                                                        <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium italic">
                                                                            ({qteReelleUnites} unités)
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">Total Ligne</span>
                                                                <div className="text-blue-600 dark:text-blue-400 font-black text-base">
                                                                    {totalLigne.toFixed(2)}
                                                                    <span className="text-[10px] ml-1 opacity-70">DT</span>
                                                                </div>
                                                                <div className="text-[9px] text-slate-400 dark:text-slate-500 font-medium">
                                                                    à {(ligne.prix_unitaire || 0).toFixed(2)} / unit.
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Financial Summary Block */}
                                        <div className="mt-6 p-6 bg-slate-50/50 dark:bg-slate-900/50 rounded-[2rem] border border-slate-100 dark:border-slate-700 space-y-4 transition-colors">
                                            <div className="grid grid-cols-2 gap-y-3">
                                                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Sous-total</div>
                                                <div className="text-right text-sm font-black text-slate-900 dark:text-white">{(selectedOrder.sousTotal || (selectedOrder.total - (selectedOrder.fraisLivraison || 8))).toFixed(2)} <span className="text-[10px] opacity-50">DT</span></div>

                                                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Frais de Livraison</div>
                                                <div className="text-right text-sm font-black text-slate-900 dark:text-white">{(selectedOrder.fraisLivraison !== undefined ? selectedOrder.fraisLivraison : 8).toFixed(2)} <span className="text-[10px] opacity-50">DT</span></div>

                                                {selectedOrder.codePromo && (
                                                    <>
                                                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Réduction Promo ({selectedOrder.codePromo.code})</div>
                                                        <div className="text-right text-sm font-black text-emerald-600 dark:text-emerald-400">-{selectedOrder.codePromo.reduction.toFixed(2)} <span className="text-[10px] opacity-50">DT</span></div>
                                                    </>
                                                )}
                                            </div>

                                            <div className="pt-4 border-t border-slate-200/60 dark:border-slate-700/50">
                                                {(() => {
                                                    const hasDeliveryProgress = livraisonsAssociees.some(l =>
                                                        ['EN_COURS', 'LIVREE', 'PARTIELLE', 'ECHEC'].includes(l.statut)
                                                    );

                                                    return (
                                                        <div className="p-4 rounded-2xl flex justify-between items-center text-white bg-blue-600 dark:bg-blue-500 shadow-lg transition-all">
                                                            <div className="flex flex-col">
                                                                 <div className="flex items-center gap-2 mb-1">
                                                                     <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-70">
                                                                         {hasDeliveryProgress ? 'Total Livré' : 'Total Commande'}
                                                                     </span>
                                                                     <span className="bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter ring-1 ring-emerald-500/30">Vérifié ✓</span>
                                                                 </div>
                                                                 <span className="text-xs font-medium text-white/60 leading-none">
                                                                     {hasDeliveryProgress ? 'Montant validé en réception' : 'Montant final à payer'}
                                                                 </span>
                                                            </div>
                                                            <div className="text-right">
                                                                <div className="text-2xl font-black tracking-tighter">
                                                                    {hasDeliveryProgress
                                                                        ? montantLivreValide.toFixed(2)
                                                                        : livraisonsAssociees.length > 0
                                                                            ? montantCharge.toFixed(2)
                                                                            : (selectedOrder.total || prixTotalCalcule).toFixed(2)}
                                                                    <span className="text-xs ml-1.5 opacity-60 font-bold">DT</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })()}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Livraisons associées */}
                                {(() => {
                                    if (livraisonsAssociees.length === 0) {
                                        return (
                                            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-4 text-center transition-colors">
                                                <p className="text-slate-500 dark:text-slate-400 text-sm">Aucune livraison associée à cette commande</p>
                                            </div>
                                        );
                                    }

                                    return (
                                        <div>
                                            <h4 className="font-semibold text-lg mb-3 flex items-center gap-2 text-slate-900 dark:text-slate-100">
                                                Livraisons associées ({livraisonsAssociees.length})
                                            </h4>

                                            {/* Vue Table (Desktop) */}
                                            <div className="hidden md:block border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden transition-colors">
                                                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                                                    <thead className="bg-slate-50 dark:bg-slate-900/50">
                                                        <tr>
                                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">ID Livraison</th>
                                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Date</th>
                                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Statut</th>
                                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Chauffeur</th>
                                                            <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400">Montant (Valide)</th>
                                                            <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400 w-32">Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                                                        {livraisonsAssociees.map((livraison) => (
                                                            <tr key={livraison._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                                                                <td className="px-4 py-3 text-sm">
                                                                    <span className="font-mono text-blue-600">
                                                                        {formatIdBadge(livraison, 'livraison')}
                                                                    </span>
                                                                </td>
                                                                <td className="px-4 py-3 text-sm">
                                                                    {(() => {
                                                                        const d = livraison.date_creation || livraison.createdAt;
                                                                        if (!d) return 'N/A';
                                                                        const dateObj = new Date(d);
                                                                        if (isNaN(dateObj.getTime())) return 'N/A';
                                                                        const dateStr = dateObj.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
                                                                        const timeStr = dateObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                                                                        return (
                                                                            <div className="flex flex-col">
                                                                                <span className="font-semibold text-slate-900 dark:text-slate-100">{dateStr}</span>
                                                                                <span className="text-xs text-slate-500 dark:text-slate-400">{timeStr}</span>
                                                                            </div>
                                                                        );
                                                                    })()}
                                                                </td>
                                                                <td className="px-4 py-3 text-sm">
                                                                    {(() => {
                                                                        const totalProd = livraison.lignesLivraison?.length || 0;
                                                                        const echecProd = livraison.lignesLivraison?.filter(l => l.statut_produit === 'ECHEC').length || 0;
                                                                        const delivProd = totalProd - echecProd;
                                                                        const pct = totalProd > 0 ? Math.round((delivProd / totalProd) * 100) : 0;
                                                                        const showPct = totalProd > 1 && pct > 0 && pct < 100;
                                                                        return (
                                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                                <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${livraison.statut === 'LIVREE' ? 'bg-blue-600 text-white' :
                                                                                    livraison.statut === 'EN_COURS' ? 'bg-blue-100 text-blue-700' :
                                                                                        livraison.statut === 'ECHEC' ? 'bg-red-100 text-red-700' :
                                                                                            livraison.statut === 'ANNULEE' ? 'bg-gray-100 text-gray-700' :
                                                                                                'bg-yellow-100 text-yellow-700'
                                                                                    }`}>
                                                                                    {livraison.statut === 'ECHEC' ? 'ÉCHEC' : (livraison.statut || 'EN_ATTENTE')}
                                                                                </span>
                                                                                {showPct && (
                                                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                                                                        {pct}% livré
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        );
                                                                    })()}
                                                                </td>
                                                                <td className="px-4 py-3 text-sm">
                                                                    {livraison.voyage?.chauffeur?.utilisateur?.username ||
                                                                        livraison.chauffeur?.utilisateur?.username ||
                                                                        'Non assigné'}
                                                                </td>
                                                                <td className="px-4 py-3 text-sm text-right">
                                                                    {livraison.statut === 'ECHEC' ? (
                                                                        <span className="text-red-500 font-bold">0.00 DT</span>
                                                                    ) : (
                                                                        <span className="font-bold text-slate-900 dark:text-slate-100">
                                                                            {(livraison.montant_total || 0).toFixed(2)} DT
                                                                        </span>
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3 text-sm text-right w-32">
                                                                    <button
                                                                        onClick={() => {
                                                                            setSelectedLivraison(livraison);
                                                                            setShowLivraisonDetailsModal(true);
                                                                        }}
                                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-blue-300 text-blue-700 rounded-lg hover:bg-blue-50 transition-all text-xs font-medium shadow-sm"
                                                                    >
                                                                        Détails
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>

                                                {/* Vue Cartes (Mobile) */}
                                                <div className="md:hidden space-y-3">
                                                    {livraisonsAssociees.map((livraison) => (
                                                        <div key={livraison._id} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-3 transition-colors">
                                                            <div className="flex justify-between items-start">
                                                                <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400">
                                                                    {formatIdBadge(livraison, 'livraison')}
                                                                </span>
                                                                <div className="flex flex-col items-end gap-1">
                                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${livraison.statut === 'LIVREE' ? 'bg-blue-600 text-white border-blue-700' :
                                                                        livraison.statut === 'EN_COURS' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-100 dark:border-blue-800' :
                                                                            livraison.statut === 'ECHEC' ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 border-rose-100 dark:border-rose-800' :
                                                                                'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-600'
                                                                        }`}>
                                                                        {livraison.statut === 'ECHEC' ? 'ÉCHEC' : (livraison.statut || 'EN_ATTENTE')}
                                                                    </span>
                                                                    {(() => {
                                                                        const totalProd = livraison.lignesLivraison?.length || 0;
                                                                        const echecProd = livraison.lignesLivraison?.filter(l => l.statut_produit === 'ECHEC').length || 0;
                                                                        const delivProd = totalProd - echecProd;
                                                                        const pct = totalProd > 0 ? Math.round((delivProd / totalProd) * 100) : 0;
                                                                        const showPct = totalProd > 1 && pct > 0 && pct < 100;
                                                                        return showPct ? (
                                                                            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
                                                                                {pct}% livré
                                                                            </span>
                                                                        ) : null;
                                                                    })()}
                                                                </div>
                                                            </div>
                                                            <div className="grid grid-cols-2 gap-2 text-xs">
                                                                <div>
                                                                    <p className="text-slate-500 dark:text-slate-400 font-medium uppercase text-[9px] tracking-wider">Chauffeur</p>
                                                                    <p className="font-semibold text-slate-900 dark:text-slate-100">{livraison.voyage?.chauffeur?.utilisateur?.username || livraison.chauffeur?.utilisateur?.username || 'N/A'}</p>
                                                                </div>
                                                                <div>
                                                                    <p className="text-slate-500 dark:text-slate-400 font-medium uppercase text-[9px] tracking-wider">Montant</p>
                                                                    <p className="font-bold text-blue-600 dark:text-blue-400">
                                                                        {(() => {
                                                                            if (livraison.statut === 'ECHEC') return '0.00 DT';
                                                                            return `${(livraison.montant_total || 0).toFixed(2)} DT`;
                                                                        })()}
                                                                    </p>
                                                                </div>
                                                                <div className="col-span-2">
                                                                    <p className="text-slate-500 dark:text-slate-400 font-medium uppercase text-[9px] tracking-wider">Date</p>
                                                                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                                        {new Date(livraison.date_creation || livraison.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedLivraison(livraison);
                                                                    setShowLivraisonDetailsModal(true);
                                                                }}
                                                                className="w-full py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-bold border border-blue-100 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-all shadow-sm active:scale-[0.98]"
                                                            >
                                                                Voir Détails
                                                            </button>
                                                        </div>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        );
                    })()}

                </Modal>
            )}

            {/* Livraison Details Modal (Simple for Admin) */}
            {selectedLivraison && (
                <Modal
                    isOpen={showLivraisonDetailsModal}
                    onClose={() => {
                        setShowLivraisonDetailsModal(false);
                        setSelectedLivraison(null);
                    }}
                    title="Détails de la Livraison"
                    size="lg"
                >
                    <div className="space-y-6 bg-white dark:bg-slate-800 rounded-2xl p-2 transition-colors">
                        <LivraisonDetailContent livraison={selectedLivraison} />
                    </div>
                </Modal>
            )}

            {/* Voyage Details Modal */}
            {selectedVoyage && (
                <Modal
                    isOpen={showVoyageDetailsModal}
                    onClose={() => {
                        setShowVoyageDetailsModal(false);
                        setSelectedVoyage(null);
                    }}
                    title="Détails du Voyage"
                    size="xl"
                >
                    <VoyageDetailsContent 
                        voyage={selectedVoyage} 
                        onUpdate={(updatedVoyage) => {
                            setSelectedVoyage(updatedVoyage);
                            setVoyages(prev => prev.map(v => v._id === updatedVoyage._id ? updatedVoyage : v));
                        }} 
                        onSelectLivraison={(livraison) => {
                            setSelectedLivraison(livraison);
                            setShowLivraisonDetailsModal(true);
                        }}
                    />
                </Modal>
            )}

            {/* Retour Detail Modal */}
            {selectedRetour && (
                <Modal
                    isOpen={showRetourDetailsModal}
                    onClose={() => { setShowRetourDetailsModal(false); setSelectedRetour(null); }}
                    title="Détail Retour"
                    size="lg"
                >
                    <div className="space-y-4 bg-white dark:bg-slate-900 rounded-[2rem] p-1 transition-colors">
                        {/* Motif en haut */}
                        <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800/50 rounded-xl p-4 shadow-sm transition-all">
                            <h4 className="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                <div className="w-1 h-3 bg-orange-400 rounded-full" />
                                Motif du retour
                            </h4>
                            <p className="font-bold text-slate-900 dark:text-slate-100 text-lg leading-snug transition-colors">
                                {(selectedRetour.motif || 'Non spécifié').replace(/^Échec de livraison:\s*/i, '')}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800 transition-colors">
                                <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">Produit</h4>
                                <p className="font-bold text-slate-900 dark:text-slate-100 text-base">{selectedRetour.ligneCommande?.produit?.nom || 'N/A'}</p>
                                {selectedRetour.ligneCommande?.lot && (
                                    <div className="mt-2 inline-flex items-center px-2 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 text-[10px] font-bold rounded-lg border border-blue-100 dark:border-blue-800">
                                        Lot: {selectedRetour.ligneCommande.lot.nom}
                                    </div>
                                )}
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800 transition-colors">
                                <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">Quantité</h4>
                                <p className="font-black text-slate-900 dark:text-slate-100 text-xl">
                                    {selectedRetour.quantite_lots
                                        ? `${selectedRetour.quantite_lots} ${selectedRetour.ligneCommande?.lot?.nom || 'Lot'} (x${selectedRetour.ligneCommande?.lot?.quantite_unitaire || '?'})`
                                        : `${selectedRetour.quantite} unités`}
                                </p>
                                <div className="mt-2 flex items-center gap-2">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Remise en Stock:</span>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${selectedRetour.quantite_remise_stock >= selectedRetour.quantite ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'}`}>
                                        {selectedRetour.quantite_remise_stock || 0} / {selectedRetour.quantite} u
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Informations liées (Commande & Livraison) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Commande associée */}
                            {selectedRetour.ligneCommande?.commande && (
                                <div className="bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100/50 dark:border-blue-800/50 rounded-xl p-4 shadow-sm transition-all">
                                    <h4 className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                        <div className="w-1 h-3 bg-blue-400 rounded-full" />
                                        Commande Associée
                                    </h4>
                                    <div className="space-y-4">
                                        <div className="space-y-1">
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.1em]">ID Commande</p>
                                            <CodeBadge item={selectedRetour.ligneCommande.commande} type="CMD" size="sm" />
                                        </div>
                                        {(() => {
                                            const clientInfo = getClientInfo(selectedRetour.ligneCommande.commande);
                                            return (
                                                <div className="space-y-1">
                                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.1em]">{clientInfo.label}</p>
                                                    <p className="font-bold text-slate-900 dark:text-slate-100 text-sm leading-tight transition-colors">
                                                        {clientInfo.nom}
                                                    </p>
                                                </div>
                                            );
                                        })()}
                                        <div className="space-y-1">
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.1em]">Date Création</p>
                                            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400 tabular-nums transition-colors">
                                                {formatDateTimeComplete(selectedRetour.ligneCommande.commande.date_creation || selectedRetour.ligneCommande.commande.createdAt)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Livraison associée */}
                            {selectedRetour.livraison && (
                                <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-xl p-4 shadow-sm transition-all">
                                    <h4 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                        <div className="w-1 h-3 bg-slate-400 rounded-full" />
                                        Livraison Associée
                                    </h4>
                                    <div className="space-y-4">
                                        <div className="space-y-1">
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.1em]">ID Livraison</p>
                                            <CodeBadge item={selectedRetour.livraison} type="LIV" size="sm" />
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.1em]">Statut Livraison</p>
                                            {(() => {
                                                const statut = selectedRetour.livraison.statut;
                                                const configs = {
                                                    'EN_ATTENTE': { label: 'En attente', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800', icon: '⏱' },
                                                    'EN_COURS': { label: 'En cours', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800', icon: '🚚' },
                                                    'LIVREE': { label: 'Livrée', color: 'bg-blue-600 text-white border-blue-700', icon: '✓' },
                                                    'ECHEC': { label: 'Échec', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800', icon: '✕' },
                                                    'ANNULEE': { label: 'Annulée', color: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-600', icon: '⊘' }
                                                };
                                                const config = configs[statut] || configs['EN_ATTENTE'];
                                                return (
                                                    <span className={`px-2.5 py-0.5 inline-flex items-center text-[10px] leading-5 font-black uppercase tracking-wider rounded-full border shadow-sm transition-all ${config.color}`}>
                                                        {config.icon && <span className="mr-1.5 opacity-80">{config.icon}</span>}
                                                        {config.label}
                                                    </span>
                                                );
                                            })()}
                                        </div>
                                        {selectedRetour.livraison.date_livraison && (
                                            <div className="space-y-1">
                                                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.1em]">Date Livraison</p>
                                                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400 tabular-nums transition-colors">
                                                    {formatDateTimeComplete(selectedRetour.livraison.date_livraison)}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Historique des remises en stock */}
                        {selectedRetour.remises_stock && selectedRetour.remises_stock.length > 0 && (
                            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm transition-all bg-white dark:bg-slate-900/30">
                                <h4 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase px-4 py-3 bg-slate-50/50 dark:bg-slate-900/50 tracking-widest border-b border-slate-100 dark:border-slate-800">Historique Remises en Stock</h4>
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {selectedRetour.remises_stock.map((remise, idx) => (
                                        <div key={idx} className="px-4 py-3 flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-xs border border-emerald-100 dark:border-emerald-800/30">
                                                    +{remise.quantite}
                                                </div>
                                                <div>
                                                    <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">Unités remises</span>
                                                    {remise.commentaire && (
                                                        <p className="text-[10px] text-slate-500 dark:text-slate-500 font-medium">{remise.commentaire}</p>
                                                    )}
                                                </div>
                                            </div>
                                            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg">
                                                {new Date(remise.date_remise).toLocaleDateString('fr-FR')}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Date de création à la fin */}
                        <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
                            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Date de traitement</span>
                            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400">
                                {new Date(selectedRetour.date_traitement || selectedRetour.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                    </div>
                </Modal>
            )}

            {/* Modal de Confirmation de Suppression */}
            <Modal
                isOpen={showConfirmDeleteModal}
                onClose={() => {
                    setShowConfirmDeleteModal(false);
                    setItemToDelete(null);
                }}
                title="Confirmer la désactivation"
                size="sm"
            >
                <div className="space-y-4 bg-white dark:bg-slate-900 rounded-[2rem] p-2">
                    <div className="flex items-center justify-center w-14 h-14 mx-auto bg-rose-50 dark:bg-rose-900/20 rounded-2xl border border-rose-100 dark:border-rose-800 shadow-sm">
                        <ExclamationTriangleIcon className="w-7 h-7 text-rose-600 dark:text-rose-400" />
                    </div>
                    <div className="text-center space-y-2">
                        <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Êtes-vous sûr ?</h3>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 leading-relaxed px-2">
                            Cette action va désactiver le compte de <span className="text-slate-900 dark:text-slate-200">{itemToDelete?.username || "cet utilisateur"}</span>.
                            Ses données seront conservées mais l'accès sera révoqué.
                        </p>
                    </div>
                    <div className="flex flex-col gap-3 pt-4">
                        <button
                            onClick={handleConfirmDelete}
                            className="w-full py-3.5 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-rose-200 dark:shadow-none transition-all active:scale-[0.98]"
                        >
                            Désactiver le compte
                        </button>
                        <button
                            onClick={() => {
                                setShowConfirmDeleteModal(false);
                                setItemToDelete(null);
                            }}
                            className="w-full py-3 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                        >
                            Annuler
                        </button>
                    </div>
                </div>
            </Modal>
            {/* Modal Edition Client */}
            {showClientEditModal && selectedClient && (
                <Modal
                    isOpen={showClientEditModal}
                    onClose={() => setShowClientEditModal(false)}
                    title={`Modifier Profil : ${selectedClient.nom} ${selectedClient.prenom}`}
                >
                    <form onSubmit={handleUpdateClient} className="space-y-6 bg-white dark:bg-slate-900 rounded-[2rem] p-1 transition-colors">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Nom</label>
                                <input name="nom" defaultValue={selectedClient.nom} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 rounded-2xl text-sm font-bold text-slate-900 dark:text-white focus:ring-4 focus:ring-brand-500/10 outline-none transition-all" required />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Prénom</label>
                                <input name="prenom" defaultValue={selectedClient.prenom} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 rounded-2xl text-sm font-bold text-slate-900 dark:text-white focus:ring-4 focus:ring-brand-500/10 outline-none transition-all" required />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Téléphone</label>
                                <input name="telephone" defaultValue={selectedClient.telephone} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 rounded-2xl text-sm font-bold text-slate-900 dark:text-white focus:ring-4 focus:ring-brand-500/10 outline-none transition-all" />
                            </div>
                            <div className="flex items-center gap-3 pt-8">
                                <label className="relative inline-flex items-center cursor-pointer group">
                                    <input type="checkbox" name="isActive" defaultChecked={selectedClient.isActive} className="sr-only peer" />
                                    <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                                    <span className="ml-3 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest group-hover:text-slate-700 dark:group-hover:text-slate-300 transition-colors">Compte Actif</span>
                                </label>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-6 border-t border-slate-100 dark:border-slate-800">
                            <button 
                                type="button" 
                                onClick={() => setShowClientEditModal(false)} 
                                className="flex-1 py-3 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-all"
                            >
                                Annuler
                            </button>
                            <button 
                                type="submit" 
                                className="flex-[2] py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-brand-100 dark:shadow-none transition-all active:scale-[0.98]"
                            >
                                Enregistrer
                            </button>
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    );
}