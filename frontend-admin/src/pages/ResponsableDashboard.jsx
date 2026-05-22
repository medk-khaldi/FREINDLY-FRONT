import React, { useEffect, useState, useMemo, useRef, lazy, Suspense, useCallback } from "react";
import useDashboardSocket from "../hooks/useDashboardSocket";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { assignUserRole } from "../services/userservice";
import { getAllStocks, createStock, updateStock, deleteStock } from "../services/stockService";
import { getStocksConsolides } from "../services/stockConsolideService";
import { getAllProducts, createProduct, updateProduct, deleteProduct, bulkUpdateProductsCategory, bulkUpdateMarketplaceVisibility, bulkDeleteProducts, bulkUpdateProducts } from "../services/productService";
import { getAllOrders, prepareOrder, cancelOrder, createOrder, updateOrder } from "../services/orderService";
import { getAllDeliveries, deleteDelivery, createDeliveryWithSelection, getPreparedOrders, splitLivraison, getDeliveryById } from "../services/deliveryService";
import { getAllVoyages, createVoyage, deleteVoyage, associerLivraison, updateVoyage, getLivraisonsDisponibles, getVoyageById } from "../services/voyageService";
import { getFormattedLivraisonCode, getFormattedCommandeCode } from "../utils/codeUtils";
import { getImageUrl } from "../utils/imageUtils";
import { getClientInfo } from "../utils/clientInfoUtils";
import { getShortPlusCode } from "../utils/plusCodeUtils";
import { getAllEntrepots } from "../services/entrepotService";
import { getAllChauffeurs, updateChauffeur, createChauffeurForUser } from "../services/chauffeurService";
import { getAllCamions, createCamion, updateCamion, deleteCamion } from "../services/camionService";
import { getAllPointsDeVente, createPointDeVente, updatePointDeVente } from "../services/pointDeVenteService";
import { getAllCategories } from "../services/categorieService";
import { getAllMarques } from "../services/marqueService";
import { getAllUnites } from "../services/uniteService";
import { getAllFormats } from "../services/formatService";
import { getAllLots } from "../services/lotService";
import DashboardOverviewSkeleton from "../components/skeletons/DashboardOverviewSkeleton";
import TableSkeleton from "../components/skeletons/TableSkeleton";
import SplitLivraisonModal from "../components/dashboard/SplitLivraisonModal";
import * as clientService from '../services/clientService';
import VoyageDetailsContent from "../components/dashboard/VoyageDetailsContent";
import MarketplaceConfigTab from "../components/dashboard/MarketplaceConfigTab";

// Icons
import {
    TruckIcon,
    ClipboardDocumentListIcon,
    ArchiveBoxIcon,
    DocumentTextIcon,
    CheckBadgeIcon,
    UserCircleIcon,
    UserIcon,
    ChartPieIcon,
    PresentationChartLineIcon,
    CubeIcon,
    MapIcon,
    RectangleGroupIcon,
    BuildingStorefrontIcon,
    UserGroupIcon,
    ArrowRightOnRectangleIcon,
    ChatBubbleLeftRightIcon,
    ChatBubbleLeftEllipsisIcon,
    ArrowPathIcon,
    MapPinIcon,
    SunIcon,
    MoonIcon,
    QrCodeIcon,
    ShoppingBagIcon
} from "@heroicons/react/24/outline";

import { TagIcon } from "@heroicons/react/24/solid";
import { useLoading } from "../contexts/LoadingContext";



// Components
import InventoryMetrics from "../components/dashboard/InventoryMetrics";
import CreateOrderModal from "../components/dashboard/CreateOrderModal";
import EditOrderModal from "../components/dashboard/EditOrderModal";
import CreateLivraisonModal from "../components/dashboard/CreateLivraisonModal";
import Modal from "../components/common/Modal";
import FilterModal from "../components/common/FilterModal";
import SearchBar from "../components/common/SearchBar";
import SmartSearch from "../components/common/SmartSearch";
import CodeBadge from "../components/common/CodeBadge";
import { formatIdBadge } from "../utils/idFormatter";
import { calculateOrderFinancials } from '../utils/financeUtils';

import { formatDateTimeComplete } from "../utils/dateFormatter";
import NotificationComponent from "../components/common/Notification";
import ResponsableNotificationPanel from "../components/common/ResponsableNotificationPanel";
import LocationPicker from "../components/common/LocationPicker";
import CreateRetourModal from "../components/dashboard/CreateRetourModal";
import RetoursStats from "../components/dashboard/RetoursStats";
import LiveTrackingTab from "../components/dashboard/LiveTrackingTab";
import FacturesTab from "../components/dashboard/FacturesTab";
import RemiseStockModal from "../components/dashboard/RemiseStockModal";
import StatistiquesCurves from "../components/dashboard/StatistiquesCurves";
import DashboardAnalytics from "../components/dashboard/DashboardAnalytics";
import PDVProfileView from "../components/dashboard/PDVProfileView";
import LivraisonDetailContent from "../components/dashboard/LivraisonDetailContent";

// Lazy Tabs
const OrdersTable = lazy(() => import("../components/dashboard/OrdersTable"));
const ChauffeursTable = lazy(() => import("../components/dashboard/ChauffeursTable"));
const LivraisonsTable = lazy(() => import("../components/dashboard/LivraisonsTable"));
const VoyagesTable = lazy(() => import("../components/dashboard/VoyagesTable"));
const StockManagement = lazy(() => import("../components/dashboard/StockManagement"));
const ProductsManagement = lazy(() => import("../components/dashboard/ProductsManagement"));
const ConsolidatedStock = lazy(() => import("../components/dashboard/ConsolidatedStock"));
const MouvementsTab = lazy(() => import("../components/dashboard/MouvementsTab"));
const RetoursTable = lazy(() => import("../components/dashboard/RetoursTable"));
const ResponsableProfilTab = lazy(() => import("../components/dashboard/ResponsableProfilTab"));
const PromotionsManagement = lazy(() => import("../components/dashboard/PromotionsManagement"));
const SupportTab = lazy(() => import("../components/dashboard/SupportTab"));
const MessengerTab = lazy(() => import("../components/dashboard/MessengerTab"));
const CodePromoManagement = lazy(() => import("../components/dashboard/CodePromoManagement"));
const ClientsListTable = lazy(() => import('../components/dashboard/ClientsListTable'));
const SliderManagement = lazy(() => import("../components/dashboard/SliderManagement"));


// Constants


const TabHeader = ({ title, icon, subtitle }) => (
    <div className="relative mb-8 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden group transition-all duration-300">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 h-48 w-48 bg-brand-500/5 dark:bg-brand-400/10 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-700"></div>
        <div className="absolute bottom-0 left-0 -mb-8 -ml-8 h-40 w-40 bg-emerald-500/5 dark:bg-emerald-400/10 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-700 delay-100"></div>
        
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="flex-shrink-0">
                <div className="h-16 w-16 sm:h-20 sm:w-20 bg-brand-50 dark:bg-brand-900/30 rounded-2xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 shadow-sm shadow-brand-500/10 ring-4 ring-brand-500/5 transition-transform duration-300 group-hover:rotate-3">
                    {React.cloneElement(icon, { className: "w-8 h-8 sm:w-10 sm:h-10 drop-shadow-md" })}
                </div>
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex flex-col">
                    <span className="text-[10px] font-black text-brand-600 dark:text-brand-400 uppercase tracking-[0.3em] mb-1.5 opacity-80">
                        {subtitle || "Administration Système"}
                    </span>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-black text-slate-900 dark:text-white tracking-tight leading-none">
                        {title}
                    </h1>
                </div>
            </div>
        </div>
    </div>
);

export default function ResponsableDashboard() {
    const navigate = useNavigate();
    const { user: currentUser, logout, setUser: setAuthUser } = useAuth();
    const { theme, isDark, changeTheme } = useTheme();
    const { startLoading, stopLoading } = useLoading();

    // Récupérer l'onglet actuel depuis localStorage ou utiliser "overview" par défaut
    const [activeTab, setActiveTab] = useState(() => {
        return localStorage.getItem('responsableDashboard_activeTab') || "overview";
    });
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("info");

    // Data states
    const [stocks, setStocks] = useState([]);
    const [stocksConsolides, setStocksConsolides] = useState([]);
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [deliveries, setDeliveries] = useState([]);
    const [entrepots, setEntrepots] = useState([]);
    const [chauffeurs, setChauffeurs] = useState([]);
    const [camions, setCamions] = useState([]);
    const [voyages, setVoyages] = useState([]);
    const [pointsDeVente, setPointsDeVente] = useState([]);
    const [pendingPointsDeVente, setPendingPointsDeVente] = useState([]);
    const [categories, setCategories] = useState([]);
    const [marques, setMarques] = useState([]);
    const [unites, setUnites] = useState([]);
    const [formats, setFormats] = useState([]);
    const [lots, setLots] = useState([]);
    const [clients, setClients] = useState([]);
    const [selectedClient, setSelectedClient] = useState(null);
    const [showClientEditModal, setShowClientEditModal] = useState(false);
    const [preparedOrders, setPreparedOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    // Cache des onglets déjà chargés pour éviter les rechargements inutiles
    // useRef pour persister le cache sans déclencher de re-render
    const loadedTabsRef = useRef(new Set());

    // 🔔 Notification state
    const [notificationOpen, setNotificationOpen] = useState(false);
    const [unreadNotifCount, setUnreadNotifCount] = useState(0);

    // Modal states
    const [showStockModal, setShowStockModal] = useState(false);
    const [showOrderDetailsModal, setShowOrderDetailsModal] = useState(false);
    const [showCreateOrderModal, setShowCreateOrderModal] = useState(false);
    const [showEditOrderModal, setShowEditOrderModal] = useState(false);
    const [editingOrder, setEditingOrder] = useState(null);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [showChauffeurModal, setShowChauffeurModal] = useState(false);
    const [showAssignCamionModal, setShowAssignCamionModal] = useState(false);
    const [showVoyageModal, setShowVoyageModal] = useState(false);
    const [camionsDispoStatus, setCamionsDispoStatus] = useState({}); // { camionId: { disponible: bool, prochaine_dispo: Date } }
    const [showAssignVoyageModal, setShowAssignVoyageModal] = useState(false);
    const [showLivraisonDetailsModal, setShowLivraisonDetailsModal] = useState(false);
    const [showVoyageDetailsModal, setShowVoyageDetailsModal] = useState(false);
    const [showCamionModal, setShowCamionModal] = useState(false);
    const [showSplitModal, setShowSplitModal] = useState(false);
    const [livraisonToSplit, setLivraisonToSplit] = useState(null);

    // PDV Stats states
    const [isViewingPDVStats, setIsViewingPDVStats] = useState(false);
    const [currentPDVStatsId, setCurrentPDVStatsId] = useState(null);

    // Messaging navigation state
    const [targetConversationId, setTargetConversationId] = useState(null);

    // View modes (Table vs Cards) for responsive design
    const [camionsViewMode, setCamionsViewMode] = useState(() => {
        return localStorage.getItem('responsableDashboard_camionsViewMode') || "table";
    });
    const [pdvViewMode, setPdvViewMode] = useState(() => {
        return localStorage.getItem('responsableDashboard_pdvViewMode') || "table";
    });

    useEffect(() => {
        localStorage.setItem('responsableDashboard_camionsViewMode', camionsViewMode);
    }, [camionsViewMode]);

    useEffect(() => {
        localStorage.setItem('responsableDashboard_pdvViewMode', pdvViewMode);
    }, [pdvViewMode]);

    const [showPointDeVenteModal, setShowPointDeVenteModal] = useState(false);
    const [showAddLivraisonModal, setShowAddLivraisonModal] = useState(false);
    const [selectedChauffeur, setSelectedChauffeur] = useState(null);
    const [selectedLivraison, setSelectedLivraison] = useState(null);
    const [selectedVoyage, setSelectedVoyage] = useState(null);
    const [editingChauffeur, setEditingChauffeur] = useState(null);
    const [editingVoyage, setEditingVoyage] = useState(null);
    const [editingCamion, setEditingCamion] = useState(null);
    const [editingPointDeVente, setEditingPointDeVente] = useState(null);

    // États pour les retours
    const [showCreateRetourModal, setShowCreateRetourModal] = useState(false);
    const [retoursRefreshKey, setRetoursRefreshKey] = useState(0);
    const [showRetourDetailModal, setShowRetourDetailModal] = useState(false);
    const [selectedRetour, setSelectedRetour] = useState(null);
    const [showRemiseStockModal, setShowRemiseStockModal] = useState(false);
    const [remiseRetour, setRemiseRetour] = useState(null);
    const [retoursDateFilter, setRetoursDateFilter] = useState({
        dateDebut: '',
        dateFin: '',
        period: 'all'
    });

    // États pour le filtrage des points de vente
    const [pdvSearchTerm, setPdvSearchTerm] = useState('');

    // États pour le filtrage des camions
    const [showCamionFilterModal, setShowCamionFilterModal] = useState(false);
    const [camionSearchTerm, setCamionSearchTerm] = useState('');
    const [tempCamionStatusFilter, setTempCamionStatusFilter] = useState('all');
    const [tempCamionMarqueFilter, setTempCamionMarqueFilter] = useState('');
    const [camionStatusFilter, setCamionStatusFilter] = useState('all');
    const [camionMarqueFilter, setCamionMarqueFilter] = useState('');

    // Filtrage des camions avec useMemo
    const filteredCamions = useMemo(() => {
        return camions.filter(camion => {
            const matchesSearch =
                camion.immatriculation?.toLowerCase().includes(camionSearchTerm.toLowerCase()) ||
                camion.marque?.toLowerCase().includes(camionSearchTerm.toLowerCase()) ||
                camion.modele?.toLowerCase().includes(camionSearchTerm.toLowerCase());

            const matchesStatus = camionStatusFilter === 'all' || camion.statut === camionStatusFilter;
            const matchesMarque = !camionMarqueFilter || camion.marque?.toLowerCase() === camionMarqueFilter.toLowerCase();

            return matchesSearch && matchesStatus && matchesMarque;
        });
    }, [camions, camionSearchTerm, camionStatusFilter, camionMarqueFilter]);

    // Filtrage des points de vente avec useMemo
    const filteredPointsDeVente = useMemo(() => {
        return pointsDeVente.filter(pdv => {
            const matchesSearch =
                pdv.nom?.toLowerCase().includes(pdvSearchTerm.toLowerCase()) ||
                pdv.adresse?.toLowerCase().includes(pdvSearchTerm.toLowerCase());

            return matchesSearch;
        });
    }, [pointsDeVente, pdvSearchTerm]);

    const [newStock, setNewStock] = useState({
        produit: "",
        entrepot: "",
        quantite: 0,
        prix_unitaire: 0
    });

    const [newChauffeur, setNewChauffeur] = useState({
        camion_assigne: ""
    });

    const [newVoyage, setNewVoyage] = useState({
        chauffeur: "",
        camion: "",
        date_depart: "",
        date_arrivee_prevue: "",
        livraisons: []
    });
    const [voyageErrorMessage, setVoyageErrorMessage] = useState('');

    const [livraisonsDisponibles, setLivraisonsDisponibles] = useState([]);
    const [livraisonSearchTerm, setLivraisonSearchTerm] = useState('');

    const voyageWeight = useMemo(() => {
        if (!newVoyage.livraisons || newVoyage.livraisons.length === 0) return 0;

        return newVoyage.livraisons.reduce((total, livId) => {
            const livraison = deliveries.find(d => d._id.toString() === livId.toString()) ||
                livraisonsDisponibles.find(d => d._id.toString() === livId.toString());

            if (!livraison) return total;

            // ⚖️ NOUVEAU: Utiliser le poids persisté en base de données si disponible
            if (livraison.poids_total !== undefined && livraison.poids_total !== null && livraison.poids_total > 0) {
                return total + parseFloat(livraison.poids_total);
            }

            // Fallback: calcul manuel si le poids n'est pas persisté (anciennes livraisons)
            const livWeight = livraison.lignesLivraison?.reduce((sum, ligne) => {
                const produitId = (ligne.produit?._id || ligne.produit)?.toString();
                const produit = products.find(p => p._id.toString() === produitId);
                const pU = parseFloat(produit?.poids_unitaire || 0);
                return sum + (parseFloat(ligne.quantite || 0) * pU);
            }, 0) || 0;

            return total + livWeight;
        }, 0);
    }, [newVoyage.livraisons, deliveries, livraisonsDisponibles, products]);

    const selectedCamionCapacity = useMemo(() => {
        if (!newVoyage.camion) return 0;
        const camion = camions.find(c => c._id.toString() === newVoyage.camion.toString());
        return camion?.capacite || 0;
    }, [newVoyage.camion, camions]);

    // Date minimum pour les champs de date - se met à jour à chaque ouverture du modal
    const [minDateTime, setMinDateTime] = useState(() => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    });

    const [newCamion, setNewCamion] = useState({
        immatriculation: "",
        marque: "",
        modele: "",
        capacite: 0,
        statut: "DISPONIBLE"
    });

    const [newPointDeVente, setNewPointDeVente] = useState({
        nom: "",
        adresse: "",
        telephone: "",
        email: "",
        responsable_nom: "",
        latitude: "",
        longitude: ""
    });

    const handleToggleClientStatus = async (client) => {
        try {
            await clientService.toggleClientStatus(client._id);
            setClients(clients.map(c => 
                c._id === client._id ? { ...c, isActive: !c.isActive } : c
            ));
            showMessage(`✅ Statut du client ${client.isActive ? 'désactivé' : 'activé'} avec succès`);
        } catch (err) {
            showMessage("❌ Erreur lors du changement de statut");
        }
    };

    const handleEditClient = (client) => {
        setSelectedClient(client);
        setShowClientEditModal(true);
    };

    const handleUpdateClient = async (e) => {
        e.preventDefault();
        try {
            await clientService.updateClient(selectedClient._id, selectedClient);
            setClients(clients.map(c => 
                c._id === selectedClient._id ? selectedClient : c
            ));
            setShowClientEditModal(false);
            showMessage("✅ Profil client mis à jour avec succès");
        } catch (err) {
            showMessage("❌ Erreur lors de la mise à jour");
        }
    };

    const handleApprovePDV = async (pdvId) => {
        try {
            const { approvePDV } = await import('../services/pointDeVenteService');
            await approvePDV(pdvId);
            setPendingPointsDeVente(pendingPointsDeVente.filter(p => p._id !== pdvId));
            loadedTabsRef.current.delete('pointsdevente'); // Recharger PDV approuvés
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

    const handleLogout = async () => {
        await logout();
        navigate("/");
    };

    // Fonction helper pour obtenir la date/heure locale au format datetime-local
    const getLocalDateTime = (date = new Date()) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    // Fonction helper pour mettre à jour la date minimum
    const updateMinDateTime = () => {
        setMinDateTime(getLocalDateTime());
    };

    // Fonction helper pour trier par date de création (dernier créé en premier)
    const sortByCreatedDate = (array) => {
        if (!Array.isArray(array)) return [];
        return [...array].sort((a, b) => {
            const dateA = new Date(a.createdAt || a.date_creation || a.date_commande || 0);
            const dateB = new Date(b.createdAt || b.date_creation || b.date_commande || 0);
            return dateB - dateA; // Ordre décroissant (plus récent en premier)
        });
    };

    const showMessage = (msg, duration = 3000) => {
        // Détecter automatiquement le type de message basé sur le contenu
        let type = "info";
        let cleanMsg = msg;

        if (msg.startsWith("✅") || msg.includes("succès") || msg.includes("ajouté") || msg.includes("modifié") || msg.includes("supprimé") || msg.includes("créé")) {
            type = "success";
            cleanMsg = msg.replace(/^✅\s*/, "");
        } else if (msg.startsWith("❌") || msg.includes("Erreur") || msg.includes("erreur")) {
            type = "error";
            cleanMsg = msg.replace(/^❌\s*/, "");
        } else if (msg.startsWith("⚠️") || msg.includes("Attention") || msg.includes("attention")) {
            type = "warning";
            cleanMsg = msg.replace(/^⚠️\s*/, "");
        } else if (msg.startsWith("📊") || msg.startsWith("ℹ️")) {
            type = "info";
            cleanMsg = msg.replace(/^(📊|ℹ️)\s*/, "");
        }

        setMessage(cleanMsg);
        setMessageType(type);
        setTimeout(() => {
            setMessage("");
            setMessageType("info");
        }, duration);
    };

    const handleImageClick = () => {
        const input = document.getElementById('avatar-input-responsable');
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

    // ─── Lazy loading par onglet ────────────────────────────────────────────────
    // Chaque onglet ne charge QUE les données dont il a besoin.
    // `loadedTabs` sert de cache pour ne pas recharger au retour sur un onglet.

    const markTabLoaded = (tab) => {
        loadedTabsRef.current.add(tab);
    };

    const loadTabData = async (tab, silent = false) => {
        if (loadedTabsRef.current.has(tab) && !silent) return; // déjà en cache
        if (!silent) setLoading(true);
        try {
            switch (tab) {
                case 'overview': {
                    const [s, sc, p, o, d, v, ch, pdv, l] = await Promise.all([
                        getAllStocks(), getStocksConsolides(), getAllProducts(), getAllOrders(), getAllDeliveries(),
                        getAllVoyages(), getAllChauffeurs(), getAllPointsDeVente(), getAllLots()
                    ]);
                    setStocks(sortByCreatedDate(Array.isArray(s) ? s : []));
                    setStocksConsolides(Array.isArray(sc) ? sc : []);
                    setProducts(sortByCreatedDate(Array.isArray(p) ? p : []));
                    setOrders(Array.isArray(o) ? o : []);
                    setDeliveries(Array.isArray(d) ? d : []);
                    setVoyages(Array.isArray(v) ? v : []);
                    setChauffeurs(Array.isArray(ch) ? ch : []);
                    setPointsDeVente(sortByCreatedDate(Array.isArray(pdv) ? pdv : []));
                    setLots(Array.isArray(l) ? l : []);
                    break;
                }
                case 'consolidated':
                case 'stock': {
                    const [s, sc, p, e, c, m, u, f, l] = await Promise.all([
                        getAllStocks(), getStocksConsolides(), getAllProducts(), getAllEntrepots(),
                        getAllCategories(), getAllMarques(), getAllUnites(), getAllFormats(), getAllLots()
                    ]);
                    setStocks(sortByCreatedDate(Array.isArray(s) ? s : []));
                    setStocksConsolides(Array.isArray(sc) ? sc : []);
                    setProducts(sortByCreatedDate(Array.isArray(p) ? p : []));
                    setEntrepots(Array.isArray(e) ? e : []);
                    setCategories(Array.isArray(c) ? c : []);
                    setMarques(Array.isArray(m) ? m : []);
                    setUnites(Array.isArray(u) ? u : []);
                    setFormats(Array.isArray(f) ? f : []);
                    setLots(Array.isArray(l) ? l : []);
                    // Partager le cache entre les deux onglets stock
                    markTabLoaded('consolidated');
                    markTabLoaded('stock');
                    return;
                }
                case 'products': {
                    const [p, c, m, u, f, l] = await Promise.all([
                        getAllProducts(), getAllCategories(), getAllMarques(), getAllUnites(), getAllFormats(), getAllLots()
                    ]);
                    setProducts(sortByCreatedDate(Array.isArray(p) ? p : []));
                    setCategories(Array.isArray(c) ? c : []);
                    setMarques(Array.isArray(m) ? m : []);
                    setUnites(Array.isArray(u) ? u : []);
                    setFormats(Array.isArray(f) ? f : []);
                    setLots(Array.isArray(l) ? l : []);
                    break;
                }
                case 'orders': {
                    const [o, s, sc, p, pdv, l, d, ch] = await Promise.all([
                        getAllOrders(), getAllStocks(), getStocksConsolides(), getAllProducts(), getAllPointsDeVente(), getAllLots(), getAllDeliveries(), getAllChauffeurs()
                    ]);
                    setOrders(Array.isArray(o) ? o : []);
                    setStocks(sortByCreatedDate(Array.isArray(s) ? s : []));
                    setStocksConsolides(Array.isArray(sc) ? sc : []);
                    setProducts(sortByCreatedDate(Array.isArray(p) ? p : []));
                    setPointsDeVente(sortByCreatedDate(Array.isArray(pdv) ? pdv : []));
                    setLots(Array.isArray(l) ? l : []);
                    setDeliveries(Array.isArray(d) ? d : []);
                    setChauffeurs(sortByCreatedDate(Array.isArray(ch) ? ch : []));
                    break;
                }
                case 'deliveries': {
                    const [d, o, c, ch] = await Promise.all([
                        getAllDeliveries(),
                        getAllOrders(),
                        getAllCamions(),
                        getAllChauffeurs()
                    ]);
                    setDeliveries(Array.isArray(d) ? d : []);
                    setOrders(Array.isArray(o) ? o : []);
                    setCamions(sortByCreatedDate(Array.isArray(c) ? c : []));
                    setChauffeurs(sortByCreatedDate(Array.isArray(ch) ? ch : []));
                    break;
                }
                case 'voyages': {
                    // ⚡ Onglet Voyages : on charge aussi produits et livraisons pour les calculs de poids
                    const [v, ch, cam, p, d] = await Promise.all([
                        getAllVoyages(), getAllChauffeurs(), getAllCamions(),
                        getAllProducts(), getAllDeliveries()
                    ]);
                    setVoyages(Array.isArray(v) ? v : []);
                    setChauffeurs(sortByCreatedDate(Array.isArray(ch) ? ch : []));
                    setCamions(sortByCreatedDate(Array.isArray(cam) ? cam : []));
                    setProducts(sortByCreatedDate(Array.isArray(p) ? p : []));
                    setDeliveries(Array.isArray(d) ? d : []);
                    break;
                }
                case 'inscriptions_pdv': {
                    const { getPendingPDVs } = await import('../services/pointDeVenteService');
                    const pdvs = await getPendingPDVs();
                    setPendingPointsDeVente(sortByCreatedDate(Array.isArray(pdvs) ? pdvs : []));
                    break;
                }
                case 'camions': {
                    const cam = await getAllCamions();
                    setCamions(sortByCreatedDate(Array.isArray(cam) ? cam : []));
                    break;
                }
                case 'pointsdevente': {
                    const pdv = await getAllPointsDeVente();
                    setPointsDeVente(sortByCreatedDate(Array.isArray(pdv) ? pdv : []));
                    break;
                }
                case 'users': {
                    const [ch, cam] = await Promise.all([getAllChauffeurs(), getAllCamions()]);
                    setChauffeurs(sortByCreatedDate(Array.isArray(ch) ? ch : []));
                    setCamions(sortByCreatedDate(Array.isArray(cam) ? cam : []));
                    break;
                }
                case 'mouvements': {
                    // Les mouvements se chargent eux-mêmes (composant autonome)
                    markTabLoaded('mouvements');
                    return;
                }
                case 'factures': {
                    const pdv = await getAllPointsDeVente();
                    setPointsDeVente(sortByCreatedDate(Array.isArray(pdv) ? pdv : []));
                    break;
                }
                case 'promotions': {
                    const p = await getAllProducts();
                    setProducts(sortByCreatedDate(Array.isArray(p) ? p : []));
                    break;
                }
                case 'codepromo': {
                    // CodePromoManagement handles its own data fetching
                    markTabLoaded('codepromo');
                    break;
                }
                case 'clients': {
                    const c = await clientService.getAllClients();
                    setClients(sortByCreatedDate(Array.isArray(c) ? c : []));
                    break;
                }
                case 'slider': {
                    // SliderManagement gère ses propres données
                    markTabLoaded('slider');
                    return;
                }
                default:
                    break;
            }
            markTabLoaded(tab);
        } catch (err) {
            showMessage("❌ Erreur lors du chargement: " + err.message);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    // Chargement au montage (onglet overview) + rechargement à chaque changement d'onglet
    useEffect(() => {
        loadTabData(activeTab);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab]);

    const triggerTabRefresh = useCallback((tabsToRefresh) => {
        tabsToRefresh.forEach(tab => {
            loadedTabsRef.current.delete(tab);
        });
        if (tabsToRefresh.includes(activeTab)) {
            loadTabData(activeTab, true);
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
            triggerTabRefresh(['overview', 'orders', 'deliveries', 'voyages']);
        },
        delivery_status_changed: () => {
            triggerTabRefresh(['overview', 'orders', 'deliveries', 'voyages']);
        },
        voyage_created: () => {
            triggerTabRefresh(['overview', 'voyages', 'deliveries']);
        },
        voyage_started: () => {
            triggerTabRefresh(['overview', 'voyages', 'deliveries']);
        },
        voyage_finished: () => {
            triggerTabRefresh(['overview', 'voyages', 'deliveries']);
        },
        voyage_cancelled: () => {
            triggerTabRefresh(['overview', 'voyages', 'deliveries']);
        },
        voyage_updated: () => {
            triggerTabRefresh(['overview', 'voyages', 'deliveries']);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [activeTab, triggerTabRefresh]));

    // Sauvegarder l'onglet actuel dans localStorage
    useEffect(() => {
        localStorage.setItem('responsableDashboard_activeTab', activeTab);
    }, [activeTab]);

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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentUser]);

    // Stock management
    const handleAddStock = async (stockData) => {
        startLoading("Ajout du stock en cours...");
        try {
            await createStock(stockData);
            loadedTabsRef.current.clear(); // Clear all cache since stock affects many tabs
            await loadTabData(activeTab);
            showMessage("✅ Stock ajouté avec succès");
        } catch (err) {
            showMessage("❌ Erreur ajout stock: " + (err.response?.data?.message || err.message));
        } finally {
            stopLoading();
        }
    };

    const handleEditStock = async (id, stockData) => {
        startLoading("Modification du stock...");
        try {
            // Nettoyer les données pour le backend (on ne doit pas envoyer _id)
            const { _id, ...cleanData } = stockData;
            await updateStock(id, cleanData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Stock modifié avec succès");
        } catch (err) {
            showMessage("❌ Erreur modification stock: " + (err.response?.data?.message || err.message));
        } finally {
            stopLoading();
        }
    };

    const handleDeleteStock = async (id) => {
        if (!window.confirm("Supprimer ce stock ?")) return;
        startLoading("Suppression du stock...");
        try {
            await deleteStock(id);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Stock supprimé");
        } catch (err) {
            showMessage("❌ Erreur suppression");
        } finally {
            stopLoading();
        }
    };

    // Product management
    const handleAddProduct = async (productData) => {
        startLoading("Ajout du produit...");
        try {
            await createProduct(productData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Produit ajouté avec succès");
        } catch (err) {
            showMessage("❌ Erreur ajout produit: " + (err.response?.data?.message || err.message));
        } finally {
            stopLoading();
        }
    };

    const handleEditProduct = async (id, productData) => {
        startLoading("Modification du produit...");
        try {
            await updateProduct(id, productData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Produit modifié avec succès");
        } catch (err) {
            showMessage("❌ Erreur modification produit: " + (err.response?.data?.message || err.message));
        } finally {
            stopLoading();
        }
    };

    const handleDeleteProduct = async (id) => {
        if (!window.confirm("Supprimer ce produit ?")) return;
        startLoading("Suppression du produit...");
        try {
            await deleteProduct(id);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Produit supprimé");
        } catch (err) {
            showMessage("❌ Erreur suppression: " + (err.response?.data?.message || err.message));
        } finally {
            stopLoading();
        }
    };

    const handleBulkUpdateCategory = async (productIds, categoryId) => {
        try {
            await bulkUpdateProductsCategory(productIds, categoryId);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Catégories mises à jour avec succès");
        } catch (err) {
            showMessage("❌ Erreur mise à jour: " + (err.response?.data?.message || err.message));
        }
    };

    const handleBulkMarketplaceVisibility = async (productIds, visible) => {
        try {
            await bulkUpdateMarketplaceVisibility(productIds, visible);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage(visible ? "✅ Produits rendus visibles sur le Marketplace" : "✅ Produits masqués du Marketplace");
        } catch (err) {
            showMessage("❌ Erreur mise à jour visibilité: " + (err.response?.data?.message || err.message));
        }
    };

    const handleBulkDeleteProducts = async (productIds) => {
        try {
            await bulkDeleteProducts(productIds);
            loadedTabsRef.current.clear();
            await loadTabData('products', true);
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
            await loadTabData('products', true);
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

            // On exécute en parallèle avec Promise.allSettled pour ne pas bloquer si un produit échoue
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
            await loadTabData('products', true);
            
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

    const handleAddCategorie = async (categorieData) => {
        try {
            const { createCategorie } = await import('../services/categorieService');
            const result = await createCategorie(categorieData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab, true);
            showMessage("✅ Catégorie ajoutée avec succès");
            return result;
        } catch (err) {
            showMessage("❌ Erreur ajout catégorie: " + (err.response?.data?.message || err.message));
            return null;
        }
    };

    const handleAddMarque = async (marqueData) => {
        try {
            const { createMarque } = await import('../services/marqueService');
            const result = await createMarque(marqueData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab, true);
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
            await loadTabData(activeTab, true);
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
            await loadTabData(activeTab, true);
            showMessage("✅ Format ajouté avec succès");
            return result;
        } catch (err) {
            showMessage("❌ Erreur ajout format: " + (err.response?.data?.message || err.message));
            return null;
        }
    };

    const handleAddLot = async (lotData) => {
        try {
            console.log('🔵 Tentative de création de lot:', lotData);
            const { createLot } = await import('../services/lotService');
            const result = await createLot(lotData);
            console.log('✅ Lot créé:', result);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab, true);
            showMessage("✅ Lot ajouté avec succès");
            return result;
        } catch (err) {
            console.error('❌ Erreur création lot:', err);
            console.error('❌ Détails:', err.response?.data);
            showMessage("❌ Erreur ajout lot: " + (err.response?.data?.message || err.message));
            return null;
        }
    };

    // Order management
    const handleCreateOrder = async (orderData) => {
        startLoading("Création de la commande...");
        try {
            // ✅ Fermer le modal IMMÉDIATEMENT avant l'appel API
            setShowCreateOrderModal(false);

            await createOrder(orderData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);

            // 🔔 Rafraîchir les notifications immédiatement pour voir l'alerte de seuil si elle existe
            setTimeout(fetchUnread, 1000);

            showMessage("✅ Commande créée avec succès");
        } catch (err) {
            // ❌ En cas d'erreur, rouvrir le modal
            setShowCreateOrderModal(true);
            showMessage("❌ Erreur création commande: " + (err.response?.data?.message || err.message));
        } finally {
            stopLoading();
        }
    };

    const handleUpdateOrder = async (commandeId, orderData) => {
        startLoading("Mise à jour de la commande...");
        try {
            console.log('🔄 Modification commande:', commandeId, orderData);
            await updateOrder(commandeId, orderData);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);

            // 🔔 Rafraîchir les notifications immédiatement
            setTimeout(fetchUnread, 1000);

            // ✅ Fermer le modal après succès
            setShowEditOrderModal(false);
            setEditingOrder(null);
            showMessage("✅ Commande modifiée avec succès");
            // Retourner succès pour que le modal sache qu'il peut se fermer
            return Promise.resolve();
        } catch (err) {
            console.error('❌ Erreur modification:', err);
            // ❌ Rejeter la promesse pour que le modal reste ouvert
            showMessage("❌ Erreur modification commande: " + (err.response?.data?.message || err.message));
            return Promise.reject(err);
        } finally {
            stopLoading();
        }
    };

    const handleEditOrder = (order) => {
        setEditingOrder(order);
        setShowEditOrderModal(true);
    };

    const handleViewOrderDetails = (order) => {
        setSelectedOrder(order);
        setShowOrderDetailsModal(true);
    };

    const handlePrepareOrder = async (commandeId) => {
        startLoading("Préparation de la commande...");
        try {
            await prepareOrder(commandeId);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Commande préparée");
        } catch (err) {
            showMessage("❌ " + (err.response?.data?.message || "Erreur"));
        } finally {
            stopLoading();
        }
    };

    const handleCreateDeliveryFromOrder = async (order) => {
        try {
            setLoading(true);
            await ensureDataLoaded(['products', 'camions']);
            setSelectedOrder(order);
            setShowAddLivraisonModal(true);
        } catch (error) {
            console.error('Erreur chargement produits:', error);
            showMessage("❌ Erreur chargement des produits");
        } finally {
            setLoading(false);
        }
    };

    const handleCancelOrder = async (commandeId) => {
        if (!window.confirm("Annuler cette commande ?")) return;
        try {
            await cancelOrder(commandeId);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Commande annulée et stock libéré");
        } catch (err) {
            showMessage("❌ Erreur annulation");
        }
    };



    // Chauffeur management
    const handleEditChauffeur = (chauffeur) => {
        // Si c'est un chauffeur virtuel, on ne peut pas le modifier directement
        if (chauffeur.isVirtual) {
            showMessage("⚠️ Veuillez d'abord assigner un camion à ce chauffeur");
            return;
        }

        setEditingChauffeur(chauffeur);
        setNewChauffeur({
            camion_assigne: chauffeur.camion_assigne?._id || ""
        });
        setShowChauffeurModal(true);
    };

    const handleUpdateChauffeur = async (e) => {
        e.preventDefault();
        try {
            // Mettre à jour seulement le camion assigné
            const chauffeurUpdateData = {
                camion_assigne: newChauffeur.camion_assigne || null
            };

            await updateChauffeur(editingChauffeur._id, chauffeurUpdateData);

            // Recharger la liste
            const updatedChauffeurs = await getAllChauffeurs();
            setChauffeurs(sortByCreatedDate(updatedChauffeurs));
            setShowChauffeurModal(false);
            setEditingChauffeur(null);
            setNewChauffeur({ camion_assigne: "" });
            showMessage("✅ Camion assigné avec succès");
        } catch (err) {
            console.error("Erreur assignation:", err);
            showMessage("❌ Erreur assignation: " + (err.response?.data?.message || err.message || err.toString()));
        }
    };

    const handleToggleChauffeurStatus = async (chauffeur) => {
        const user = chauffeur.utilisateur;
        const action = user?.role === 'chauffeur' ? 'désactiver' : 'activer';

        if (!window.confirm(`Voulez-vous ${action} ce chauffeur ?`)) return;

        try {
            if (user?.role === 'chauffeur') {
                // Désactiver: retirer le rôle (mettre à null)
                await assignUserRole(user._id, null);
                showMessage("✅ Chauffeur désactivé");
            } else {
                // Activer: assigner le rôle chauffeur
                await assignUserRole(user._id, 'chauffeur');
                showMessage("✅ Chauffeur activé");
            }

            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
        }
    };

    const handleAssignCamion = (chauffeur) => {
        setSelectedChauffeur(chauffeur);
        setShowAssignCamionModal(true);
    };

    const handleConfirmAssignCamion = async (camionId) => {
        try {
            // Si c'est un chauffeur virtuel, créer d'abord l'entrée chauffeur
            if (selectedChauffeur.isVirtual) {
                await createChauffeurForUser(selectedChauffeur.utilisateur._id, camionId);
            } else {
                await updateChauffeur(selectedChauffeur._id, { camion_assigne: camionId });
            }

            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            setShowAssignCamionModal(false);
            setSelectedChauffeur(null);
            showMessage("✅ Camion assigné avec succès");
        } catch (err) {
            showMessage("❌ Erreur assignation: " + (err.response?.data?.message || err.message));
        }
    };

    // Quick actions handler
    // Livraison management
    const handleDeleteLivraison = async (id) => {
        if (!window.confirm("Annuler cette livraison ?")) return;
        try {
            await deleteDelivery(id);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            showMessage("✅ Livraison annulée");
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
        }
    };

    const handleCreateLivraisonFromOrder = async (commandeId, lignesLivraison, camion_assigne) => {
        try {
            await createDeliveryWithSelection(commandeId, lignesLivraison, camion_assigne);
            loadedTabsRef.current.clear();
            await loadTabData(activeTab);
            // Ne PAS fermer le modal — l'utilisateur peut créer d'autres livraisons
            showMessage("✅ Livraison créée avec succès");
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
            throw err; // Relancer l'erreur pour que le modal reste ouvert
        }
    };

    // Fonction utilitaire pour s'assurer que les données nécessaires sont chargées
    const ensureDataLoaded = async (dataTypes = []) => {
        const promises = [];

        if (dataTypes.includes('products') && products.length === 0) {
            console.log('🔄 Chargement des produits...');
            promises.push(getAllProducts().then(p => {
                const sortedProducts = sortByCreatedDate(Array.isArray(p) ? p : []);
                console.log(`✅ ${sortedProducts.length} produits chargés`);
                setProducts(sortedProducts);
            }));
        }

        if (dataTypes.includes('preparedOrders')) {
            console.log('🔄 Chargement des commandes préparées...');
            promises.push(loadPreparedOrders());
        }

        if (dataTypes.includes('camions') && camions.length === 0) {
            console.log('🔄 Chargement des camions...');
            promises.push(getAllCamions().then(c => {
                const sortedCamions = sortByCreatedDate(Array.isArray(c) ? c : []);
                setCamions(sortedCamions);
            }));
        }

        if (promises.length > 0) {
            await Promise.all(promises);
            console.log('✅ Toutes les données nécessaires sont chargées');
        } else {
            console.log('ℹ️ Données déjà en cache');
        }
    };

    const loadPreparedOrders = async () => {
        try {
            console.log('🔍 Chargement des commandes préparées...');
            const commandesPreparees = await getPreparedOrders();
            console.log('📋 Commandes préparées reçues:', commandesPreparees);
            setPreparedOrders(commandesPreparees);

            if (commandesPreparees.length === 0) {
                console.log('⚠️ Aucune commande préparée trouvée');
            }
        } catch (err) {
            console.error('❌ Erreur chargement commandes préparées:', err);
            showMessage("❌ Erreur chargement commandes: " + (err.response?.data?.message || err.message));
            setPreparedOrders([]);
        }
    };

    const handleViewLivraisonDetails = (livraison) => {
        setSelectedLivraison(livraison);
        setShowLivraisonDetailsModal(true);
    };



    const handleAssignVoyageToLivraison = (livraison) => {
        setSelectedLivraison(livraison);
        setShowAssignVoyageModal(true);
    };

    const handleConfirmAssignVoyage = async (voyageId) => {
        try {
            await associerLivraison(voyageId, selectedLivraison._id);
            const updatedDeliveries = await getAllDeliveries();
            const updatedVoyages = await getAllVoyages();
            setDeliveries(updatedDeliveries);
            setVoyages(updatedVoyages);
            setShowAssignVoyageModal(false);
            setSelectedLivraison(null);
            showMessage("✅ Livraison assignée au voyage");
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
        }
    };

    // Recharger les livraisons disponibles quand le modal s'ouvre
    useEffect(() => {
        if (showVoyageModal) {
            if (editingVoyage) {
                loadLivraisonsDisponibles(editingVoyage._id);
            } else {
                loadLivraisonsDisponibles();
            }
        }
    }, [showVoyageModal, editingVoyage]);

    // 🚚 Charger la disponibilité des camions quand les dates changent
    useEffect(() => {
        const fetchCamionDispo = async () => {
            if (showVoyageModal && newVoyage.date_depart && newVoyage.date_arrivee_prevue) {
                try {
                    const { getCamionsDisponibilite } = await import('../services/voyageService');
                    const dispoData = await getCamionsDisponibilite(newVoyage.date_depart, newVoyage.date_arrivee_prevue);
                    const dispoMap = {};
                    dispoData.forEach(c => {
                        dispoMap[c._id] = {
                            disponible: c.disponible,
                            prochaine_dispo: c.prochaine_dispo,
                            raison: c.raison
                        };
                    });
                    setCamionsDispoStatus(dispoMap);
                } catch (err) {
                    console.error("Erreur chargement dispo camions:", err);
                }
            } else {
                setCamionsDispoStatus({});
            }
        };
        fetchCamionDispo();
    }, [showVoyageModal, newVoyage.date_depart, newVoyage.date_arrivee_prevue]);

    // Fonction pour obtenir toutes les livraisons à afficher dans le modal
    const getLivraisonsForModal = useMemo(() => {
        let livraisons;
        if (!editingVoyage) {
            // Mode création : seulement les livraisons disponibles
            livraisons = livraisonsDisponibles;
        } else {
            // Mode modification : les livraisons disponibles incluent déjà celles assignées à ce voyage
            // grâce à notre logique backend, donc on peut utiliser directement livraisonsDisponibles
            livraisons = livraisonsDisponibles;
        }

        // Filtrer selon le terme de recherche
        if (livraisonSearchTerm) {
            return livraisons.filter(livraison => {
                const livraisonCode = getFormattedLivraisonCode(livraison);
                const commandeCode = getFormattedCommandeCode(livraison.commande);
                const clientInfo = getClientInfo(livraison.commande);
                const pointDeVente = clientInfo.nom;

                return livraisonCode.toLowerCase().includes(livraisonSearchTerm.toLowerCase()) ||
                    commandeCode.toLowerCase().includes(livraisonSearchTerm.toLowerCase()) ||
                    pointDeVente.toLowerCase().includes(livraisonSearchTerm.toLowerCase());
            });
        }

        // Trier pour mettre les livraisons pré-assignées au camion sélectionné en haut
        if (newVoyage.camion) {
            livraisons = [...livraisons].sort((a, b) => {
                const aAssigned = (a.camion_assigne?._id || a.camion_assigne) === newVoyage.camion;
                const bAssigned = (b.camion_assigne?._id || b.camion_assigne) === newVoyage.camion;
                if (aAssigned && !bAssigned) return -1;
                if (!aAssigned && bAssigned) return 1;
                return 0;
            });
        }

        return livraisons;
    }, [livraisonsDisponibles, editingVoyage, livraisonSearchTerm, newVoyage.camion]);

    // 🆕 Calculer les temps dynamiques du voyage
    const voyageTimes = useMemo(() => {
        if (!newVoyage.livraisons || newVoyage.livraisons.length === 0) {
            return { buffer_chargement: 10, temps_escales: 0, poids_total: 0 };
        }

        const selectedLivs = (editingVoyage ? deliveries : livraisonsDisponibles).filter(l =>
            newVoyage.livraisons.includes(l._id.toString())
        );

        let totalPoids = 0;
        let totalEscales = 0;

        selectedLivs.forEach(liv => {
            // Utiliser le poids total déjà calculé sur la livraison si disponible
            const poidsLiv = liv.poids_total || 0;
            totalPoids += poidsLiv;
            // Règle métier : 3.5 minutes pour chaque tranche de 250 kg de marchandise
            totalEscales += Math.ceil(8 + (poidsLiv * 3.5 / 250));
        });

        return {
            // Règle métier : 3.5 minutes pour chaque tranche de 250 kg de marchandise
            buffer_chargement: Math.ceil(10 + (totalPoids * 3.5 / 250)),
            temps_escales: totalEscales,
            poids_total: totalPoids
        };
    }, [newVoyage.livraisons, livraisonsDisponibles, deliveries, editingVoyage]);

    // ⏰ Calculer automatiquement l'ETA d'arrivée prévisible en mode création via OpenRouteService en temps réel !
    useEffect(() => {
        const calculateRealPreviewETA = async () => {
            if (showVoyageModal && !editingVoyage && newVoyage.date_depart && newVoyage.livraisons && newVoyage.livraisons.length > 0) {
                try {
                    const { getPreviewETA } = await import('../services/voyageService');
                    const res = await getPreviewETA(newVoyage.date_depart, newVoyage.livraisons);
                    
                    if (res && res.date_arrivee_prevue) {
                        const calculatedArrivee = new Date(res.date_arrivee_prevue);
                        
                        // Format YYYY-MM-DDTHH:mm local timezone
                        const tzOffset = calculatedArrivee.getTimezoneOffset() * 60000;
                        const formatted = new Date(calculatedArrivee - tzOffset).toISOString().slice(0, 16);
                        
                        setNewVoyage(prev => ({
                            ...prev,
                            date_arrivee_prevue: formatted
                        }));
                    }
                } catch (err) {
                    console.error("Erreur lors de la prévisualisation de l'ETA réelle:", err);
                    // Fallback sur l'estimation statique en cas d'erreur réseau / API
                    const transitTimeMins = (newVoyage.livraisons.length * 20) + 15;
                    const totalDurationMins = (voyageTimes.temps_escales || 0) + transitTimeMins;
                    const departDate = new Date(newVoyage.date_depart);
                    const calculatedArrivee = new Date(departDate.getTime() + (totalDurationMins * 60000));
                    const tzOffset = calculatedArrivee.getTimezoneOffset() * 60000;
                    const formatted = new Date(calculatedArrivee - tzOffset).toISOString().slice(0, 16);
                    setNewVoyage(prev => ({ ...prev, date_arrivee_prevue: formatted }));
                }
            }
        };

        // Debounce simple pour éviter d'appeler l'API de cartographie en rafale pendant qu'on coche les livraisons
        const delayDebounceFn = setTimeout(() => {
            calculateRealPreviewETA();
        }, 600);

        return () => clearTimeout(delayDebounceFn);
    }, [showVoyageModal, editingVoyage, newVoyage.date_depart, newVoyage.livraisons, voyageTimes]);

    // Voyage management
    const loadLivraisonsDisponibles = async (voyageId = null) => {
        try {
            const livraisons = await getLivraisonsDisponibles(voyageId);
            setLivraisonsDisponibles(livraisons);
        } catch (err) {
            console.error("Erreur chargement livraisons disponibles:", err);
        }
    };

    const handleAddVoyage = async (e) => {
        e.preventDefault();

        // Réinitialiser le message d'erreur
        setVoyageErrorMessage('');

        try {
            if (!newVoyage.chauffeur || !newVoyage.camion) {
                setVoyageErrorMessage("Veuillez sélectionner un chauffeur et un camion");
                return;
            }

            // Validation du statut du camion
            const selectedCamion = camions.find(c => c._id === newVoyage.camion);
            if (selectedCamion && selectedCamion.statut === 'EN_MAINTENANCE') {
                setVoyageErrorMessage("Impossible de créer un voyage avec un camion en maintenance");
                return;
            }

            // Validation des dates
            if (newVoyage.date_depart && newVoyage.date_arrivee_prevue) {
                const now = new Date();
                const depart = new Date(newVoyage.date_depart);
                const arrivee = new Date(newVoyage.date_arrivee_prevue);

                // Vérifier que la date de départ n'est pas dans le passé
                // Tolérance de 2 minutes pour permettre la minute actuelle
                const toleranceMs = 2 * 60 * 1000; // 2 minutes en millisecondes
                if (depart.getTime() < (now.getTime() - toleranceMs)) {
                    setVoyageErrorMessage("La date de départ ne peut pas être dans le passé");
                    return;
                }

                // Vérifier que l'arrivée est après le départ
                if (arrivee <= depart) {
                    setVoyageErrorMessage("La date d'arrivée prévue doit être après la date de départ");
                    return;
                }
            }

            if (editingVoyage) {
                // Modification d'un voyage existant
                await updateVoyage(editingVoyage._id, newVoyage);
                showMessage("✅ Voyage modifié avec succès");
            } else {
                // Création d'un nouveau voyage
                await createVoyage(newVoyage);
                showMessage("✅ Voyage créé avec succès");
            }

            // Recharger les voyages ET les livraisons en parallèle pour mettre à jour l'interface
            const [updatedVoyages, updatedDeliveries] = await Promise.all([
                getAllVoyages(),
                getAllDeliveries()
            ]);
            setVoyages(updatedVoyages);
            setDeliveries(updatedDeliveries);

            setShowVoyageModal(false);
            setEditingVoyage(null);
            setNewVoyage({ chauffeur: "", camion: "", date_depart: "", date_arrivee_prevue: "", livraisons: [] });
            setVoyageErrorMessage('');
            setLivraisonSearchTerm('');
        } catch (err) {
            setVoyageErrorMessage(err.response?.data?.message || err.message || "Erreur lors de l'opération");
        }
    };

    const handleDeleteVoyage = async (id) => {
        if (!window.confirm("Annuler ce voyage ?")) return;
        try {
            await deleteVoyage(id);
            const updatedVoyages = await getAllVoyages();
            setVoyages(updatedVoyages);
            showMessage("✅ Voyage annulé");
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
        }
    };

    const handleViewVoyageDetails = async (voyage) => {
        try {
            // Charger les détails complets du voyage avec toutes les données populées
            const voyageComplet = await getVoyageById(voyage._id);
            setSelectedVoyage(voyageComplet);
            setShowVoyageDetailsModal(true);
        } catch (error) {
            console.error("Erreur lors du chargement des détails du voyage:", error);
            showMessage("❌ Erreur lors du chargement des détails", "error");
        }
    };

    const handleEditVoyage = async (voyage) => {
        // Mettre à jour la date minimum
        updateMinDateTime();

        setEditingVoyage(voyage);
        setNewVoyage({
            chauffeur: voyage.chauffeur?._id || "",
            camion: voyage.camion?._id || "",
            date_depart: voyage.date_depart ? new Date(voyage.date_depart).toISOString().slice(0, 16) : "",
            date_arrivee_prevue: voyage.date_arrivee_prevue ? new Date(voyage.date_arrivee_prevue).toISOString().slice(0, 16) : "",
            livraisons: voyage.livraisons?.map(l => (l._id || l).toString()) || []
        });
        setShowVoyageModal(true);
    };

    const handleSplitLivraison = async (livraisonId) => {
        // Si on est dans un voyage, on utilise la capacité du camion sélectionné, sinon une capacité par défaut
        const capacity = selectedCamionCapacity || 1000; 

        try {
            setLoading(true);
            // Récupérer la livraison complète via le service pour être sûr d'avoir les poids produits
            const liv = await getDeliveryById(livraisonId);

            if (liv) {
                // Calculer le poids des AUTRES livraisons déjà sélectionnées dans le voyage (seulement si on est en train de créer un voyage)
                const otherLivsWeight = showVoyageModal ? newVoyage.livraisons
                    .filter(id => id.toString() !== livraisonId.toString())
                    .reduce((total, id) => {
                        const l = deliveries.find(d => d._id.toString() === id.toString());
                        return total + (l?.poids_total || 0);
                    }, 0) : 0;

                const availableSpace = Math.max(0, (capacity * 0.9) - otherLivsWeight);

                setLivraisonToSplit({
                    ...liv,
                    availableSpace,
                    otherLivsWeight
                });
                setShowSplitModal(true);
            } else {
                showMessage("❌ Livraison introuvable");
            }
        } catch (err) {
            console.error("Erreur chargement livraison pour split:", err);
            showMessage("❌ Erreur lors du chargement de la livraison");
        } finally {
            setLoading(false);
        }
    };

    const executeSplit = async (livraisonId, targetWeight, manualLignes = null) => {
        try {
            setLoading(true);
            const result = await splitLivraison(livraisonId, targetWeight, manualLignes);

            // Rafraîchir les données globales
            const updatedDeliveries = await getAllDeliveries();
            setDeliveries(updatedDeliveries);

            showMessage(`✅ Livraison divisée avec succès. Un reliquat de ${result.nouvelle.poids_total.toFixed(1)} kg a été créé.`);

            // S'assurer que la livraison est sélectionnée dans le voyage (seulement si on est en train de créer un voyage)
            if (showVoyageModal && !newVoyage.livraisons.includes(livraisonId.toString())) {
                setNewVoyage(prev => ({
                    ...prev,
                    livraisons: [...prev.livraisons, livraisonId.toString()]
                }));
            }

            // Rafraîchir les livraisons disponibles pour voir les nouveaux poids et le reliquat
            if (showVoyageModal) {
                await loadLivraisonsDisponibles(editingVoyage?._id);
            }
        } catch (err) {
            console.error(err);
            showMessage("❌ Erreur lors de la division: " + (err.response?.data?.message || err.message), "error");
            throw err;
        } finally {
            setLoading(false);
        }
    };

    // Camion management
    const handleAddCamion = async (e) => {
        e.preventDefault();
        try {
            await createCamion(newCamion);
            const updatedCamions = await getAllCamions();
            setCamions(sortByCreatedDate(updatedCamions));
            setShowCamionModal(false);
            setNewCamion({ immatriculation: "", marque: "", modele: "", capacite: 0, statut: "DISPONIBLE" });
            showMessage("✅ Camion créé avec succès");
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
        }
    };

    const handleEditCamion = (camion) => {
        setEditingCamion(camion);
        setNewCamion({
            immatriculation: camion.immatriculation || "",
            marque: camion.marque || "",
            modele: camion.modele || "",
            capacite: camion.capacite || 0,
            statut: camion.statut || "DISPONIBLE"
        });
        setShowCamionModal(true);
    };

    const handleUpdateCamion = async (e) => {
        e.preventDefault();
        try {
            await updateCamion(editingCamion._id, newCamion);
            const updatedCamions = await getAllCamions();
            setCamions(sortByCreatedDate(updatedCamions));
            setShowCamionModal(false);
            setEditingCamion(null);
            setNewCamion({ immatriculation: "", marque: "", modele: "", capacite: 0, statut: "DISPONIBLE" });
            showMessage("✅ Camion modifié avec succès");
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
        }
    };

    const handleDeleteCamion = async (id) => {
        if (!window.confirm("Supprimer ce camion ?")) return;
        try {
            await deleteCamion(id);
            const updatedCamions = await getAllCamions();
            setCamions(sortByCreatedDate(updatedCamions));
            showMessage("✅ Camion supprimé");
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
        }
    };

    // Fonctions de filtrage des camions
    const handleOpenCamionFilter = () => {
        setTempCamionStatusFilter(camionStatusFilter);
        setTempCamionMarqueFilter(camionMarqueFilter);
        setShowCamionFilterModal(true);
    };

    const handleApplyCamionFilters = () => {
        setCamionStatusFilter(tempCamionStatusFilter);
        setCamionMarqueFilter(tempCamionMarqueFilter);
        setShowCamionFilterModal(false);
    };

    const handleResetCamionFilters = () => {
        setTempCamionStatusFilter('all');
        setTempCamionMarqueFilter('');
    };

    const handleClearAllCamionFilters = () => {
        setCamionSearchTerm('');
        setCamionStatusFilter('all');
        setCamionMarqueFilter('');
    };

    // Fonctions de filtrage des points de vente
    const handleClearAllPdvFilters = () => {
        setPdvSearchTerm('');
    };

    // Points de Vente Handlers
    const handleCreatePointDeVente = async (e) => {
        e.preventDefault();
        try {
            // Construire les données du point de vente
            const pointDeVenteData = {
                nom: newPointDeVente.nom,
                adresse: newPointDeVente.adresse,
                telephone: newPointDeVente.telephone,
                email: newPointDeVente.email,
                responsable_nom: newPointDeVente.responsable_nom,
                latitude: newPointDeVente.latitude ? parseFloat(newPointDeVente.latitude) : undefined,
                longitude: newPointDeVente.longitude ? parseFloat(newPointDeVente.longitude) : undefined
            };

            // Construire localisation_gps pour compatibilité
            if (newPointDeVente.latitude && newPointDeVente.longitude) {
                pointDeVenteData.localisation_gps = `${newPointDeVente.latitude},${newPointDeVente.longitude}`;
            }

            await createPointDeVente(pointDeVenteData);
            const updatedPointsDeVente = await getAllPointsDeVente();
            setPointsDeVente(sortByCreatedDate(updatedPointsDeVente));
            setShowPointDeVenteModal(false);
            setNewPointDeVente({ nom: "", adresse: "", telephone: "", email: "", responsable_nom: "", latitude: "", longitude: "" });
            showMessage("✅ Point de vente créé");
        } catch (err) {
            showMessage("❌ Erreur: " + (err.response?.data?.message || err.message));
        }
    };

    const handleEditPointDeVente = (pointDeVente) => {
        setEditingPointDeVente(pointDeVente);

        // Extraire latitude et longitude depuis les champs dédiés ou depuis localisation_gps
        let latitude = pointDeVente.latitude || "";
        let longitude = pointDeVente.longitude || "";

        // Fallback: si pas de latitude/longitude mais localisation_gps existe
        if (!latitude && !longitude && pointDeVente.localisation_gps) {
            const coords = pointDeVente.localisation_gps.split(',');
            if (coords.length === 2) {
                latitude = coords[0].trim();
                longitude = coords[1].trim();
            }
        }

        setNewPointDeVente({
            nom: pointDeVente.nom,
            adresse: pointDeVente.adresse,
            telephone: pointDeVente.telephone || "",
            email: pointDeVente.email || "",
            responsable_nom: pointDeVente.responsable_nom || "",
            latitude: latitude,
            longitude: longitude
        });
        setShowPointDeVenteModal(true);
    };

    const handleUpdatePointDeVente = async (e) => {
        e.preventDefault();
        try {
            // Construire les données du point de vente
            const pointDeVenteData = {
                nom: newPointDeVente.nom,
                adresse: newPointDeVente.adresse,
                telephone: newPointDeVente.telephone,
                email: newPointDeVente.email,
                responsable_nom: newPointDeVente.responsable_nom,
                latitude: newPointDeVente.latitude ? parseFloat(newPointDeVente.latitude) : undefined,
                longitude: newPointDeVente.longitude ? parseFloat(newPointDeVente.longitude) : undefined
            };

            // Construire localisation_gps pour compatibilité
            if (newPointDeVente.latitude && newPointDeVente.longitude) {
                pointDeVenteData.localisation_gps = `${newPointDeVente.latitude},${newPointDeVente.longitude}`;
            }

            await updatePointDeVente(editingPointDeVente._id, pointDeVenteData);
            const updatedPointsDeVente = await getAllPointsDeVente();
            setPointsDeVente(sortByCreatedDate(updatedPointsDeVente));
            setShowPointDeVenteModal(false);
            setEditingPointDeVente(null);
            setNewPointDeVente({ nom: "", adresse: "", telephone: "", email: "", responsable_nom: "", latitude: "", longitude: "" });
            showMessage("✅ Point de vente modifié");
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
                // We'll determine the tab based on the notification data if possible, 
                // but default to 'support' for escalations which are the primary interest here.
                setActiveTab('support');
            }
            return;
        }

        if (type === 'VOYAGE_STARTED' || type === 'VOYAGE_FINISHED' || type === 'LIVRAISON_LIVREE' || type === 'LIVRAISON_CREEE') {
            setActiveTab('voyages');
        } else if (type === 'LIVRAISON_ECHEC' || type === 'PRODUIT_ECHEC' || type === 'RETOUR_CREE') {
            setActiveTab('mouvements');
        } else if (type === 'STOCK_DEPASSE_SEUIL') {
            setActiveTab('consolidated');
        }
    };

    const tabs = [
        { id: "overview", label: "Vue d'ensemble", icon: <ChartPieIcon className="w-6 h-6 text-emerald-500 drop-shadow-sm" />, category: "SUPERVISION" },
        { id: "profil", label: "Mon Profil", icon: <UserCircleIcon className="w-6 h-6 text-blue-500 drop-shadow-sm" />, category: "BOTTOM" },
        
        { id: "products", label: "Produits", icon: <CubeIcon className="w-6 h-6 text-indigo-500 drop-shadow-sm" />, category: "INVENTAIRE" },
        { id: "consolidated", label: "Stock Consolidé", icon: <PresentationChartLineIcon className="w-6 h-6 text-indigo-400 drop-shadow-sm" />, category: "INVENTAIRE" },
        { id: "stock", label: "Gestion Stock", icon: <CubeIcon className="w-6 h-6 text-amber-600 drop-shadow-sm" />, category: "INVENTAIRE" },
        { id: "mouvements", label: "Mouvements Stock", icon: <DocumentTextIcon className="w-6 h-6 text-teal-500 drop-shadow-sm" />, category: "INVENTAIRE" },
        
        { id: "voyages", label: "Voyages", icon: <TruckIcon className="w-6 h-6 text-blue-500 drop-shadow-sm" />, category: "LOGISTIQUE" },
        { id: "deliveries", label: "Livraisons", icon: <TruckIcon className="w-6 h-6 text-emerald-600 drop-shadow-sm" />, category: "LOGISTIQUE" },
        { id: "tracking", label: "Suivi Live Flotte", icon: <MapIcon className="w-6 h-6 text-blue-600 drop-shadow-sm" />, category: "LOGISTIQUE" },
        { id: "retours", label: "Retours", icon: <ArrowPathIcon className="w-6 h-6 text-orange-500 drop-shadow-sm" />, category: "LOGISTIQUE" },
        { id: "camions", label: "Camions", icon: <RectangleGroupIcon className="w-6 h-6 text-blue-400 drop-shadow-sm" />, category: "LOGISTIQUE" },
        { id: "users", label: "Chauffeurs", icon: <UserGroupIcon className="w-6 h-6 text-brand-600 drop-shadow-sm" />, category: "LOGISTIQUE" },
        
        { id: "orders", label: "Commandes", icon: <ClipboardDocumentListIcon className="w-6 h-6 text-slate-400 drop-shadow-sm" />, category: "COMMERCIAL" },
        { id: "factures", label: "Factures", icon: <DocumentTextIcon className="w-6 h-6 text-rose-500 drop-shadow-sm" />, category: "COMMERCIAL" },
        { id: "promotions", label: "Promotions Produits", icon: <TagIcon className="w-6 h-6 text-amber-500 drop-shadow-sm" />, category: "COMMERCIAL" },
        { id: "codepromo", label: "Codes Promo", icon: <TagIcon className="w-6 h-6 text-blue-500 drop-shadow-sm" />, category: "COMMERCIAL" },
        { id: "pointsdevente", label: "Points de Vente", icon: <MapPinIcon className="w-6 h-6 text-emerald-500 drop-shadow-sm" />, category: "COMMERCIAL" },
        { id: "inscriptions_pdv", label: "Inscriptions PDV", icon: <CheckBadgeIcon className="w-6 h-6 text-amber-500 drop-shadow-sm" />, category: "COMMERCIAL" },
        { id: "clients", label: "Clients Particuliers", icon: <UserGroupIcon className="w-6 h-6 text-indigo-600 drop-shadow-sm" />, category: "COMMERCIAL" },
        { id: "slider", label: "Slider Particuliers", icon: <RectangleGroupIcon className="w-6 h-6 text-brand-600 drop-shadow-sm" />, category: "COMMERCIAL" },
        
        { id: "messenger", label: "Messagerie Interne", icon: <ChatBubbleLeftEllipsisIcon className="w-6 h-6 text-brand-500 drop-shadow-sm" />, category: "COMMUNICATION" },
        { id: "support", label: "Support Client", icon: <ChatBubbleLeftRightIcon className="w-6 h-6 text-blue-500 drop-shadow-sm" />, category: "COMMUNICATION" },
        { id: "marketplace_config", label: "Config Marketplace", icon: <ShoppingBagIcon className="w-6 h-6 text-brand-600 drop-shadow-sm" />, category: "COMMERCIAL" },
    ];

    return (
        <div className="h-screen overflow-hidden bg-slate-50 dark:bg-slate-900 flex font-sans text-slate-900 dark:text-slate-100 font-medium transition-colors duration-200">
            {/* Desktop Sidebar */}
            <aside className={`hidden md:flex flex-col bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 h-screen sticky top-0 transition-all duration-300 shadow-soft dark:shadow-soft-dark z-10 ${sidebarCollapsed ? 'w-20' : 'w-64'
                }`}>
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
                                <span className="text-base font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">Admin</span>
                                <span className="text-xs text-slate-500 dark:text-slate-400 truncate font-medium">{currentUser?.username || "Admin"}</span>
                            </div>
                        </div>
                    )}
                    {sidebarCollapsed && (
                        <div className="h-10 w-10 bg-white dark:bg-slate-700 rounded-xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-slate-200 dark:border-slate-600 mx-auto transition-all duration-300 hover:scale-105 overflow-hidden shadow-sm shadow-brand-500/10 group">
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
                    <input
                        type="file"
                        id="avatar-input-responsable"
                        className="hidden"
                        accept="image/*"
                        onChange={handleFileChange}
                    />
                </div>

                <nav className="flex-1 overflow-y-auto py-6 custom-scrollbar">
                    {["SUPERVISION", "INVENTAIRE", "LOGISTIQUE", "COMMERCIAL", "COMMUNICATION"].map((category) => {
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
                                                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
                                                        }`}
                                                    title={sidebarCollapsed ? tab.label : ''}
                                                >
                                                    <span className={`transition-transform duration-200 group-hover:scale-110 ${isActive ? 'opacity-100' : 'opacity-60'} ${!sidebarCollapsed ? 'mr-3' : ''} relative`}>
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
                
                <div className="px-3 py-4 border-t border-slate-100 dark:border-slate-700">
                    {tabs.filter(t => t.category === "BOTTOM").map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : ''} px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-200 group ${isActive
                                    ? "bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 ring-1 ring-brand-100 dark:ring-brand-800 shadow-sm"
                                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
                                    }`}
                                title={sidebarCollapsed ? tab.label : ''}
                            >
                                <span className={`transition-transform duration-200 group-hover:scale-110 ${isActive ? 'opacity-100' : 'opacity-60'} ${!sidebarCollapsed ? 'mr-3' : ''}`}>
                                    {tab.icon}
                                </span>
                                {!sidebarCollapsed && <span className="truncate">{tab.label}</span>}
                            </button>
                        );
                    })}
                </div>

                <div className="p-4 border-t border-slate-100 dark:border-slate-700 space-y-4">
                    {/* Theme Toggle Button */}
                    <button
                        onClick={() => changeTheme(isDark ? 'light' : 'dark')}
                        className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-center'} px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-xl transition-colors mb-2`}
                        title={sidebarCollapsed ? (isDark ? "Mode Clair" : "Mode Sombre") : ''}
                    >
                        {isDark ? (
                            <SunIcon className={`w-5 h-5 ${!sidebarCollapsed ? 'mr-2' : ''} text-amber-500`} />
                        ) : (
                            <MoonIcon className={`w-5 h-5 ${!sidebarCollapsed ? 'mr-2' : ''} text-indigo-600`} />
                        )}
                        {!sidebarCollapsed && (isDark ? 'Mode Clair' : 'Mode Sombre')}
                    </button>

                    {/* Bell notification button */}
                    <button
                        onClick={() => setNotificationOpen(true)}
                        className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-center'} px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-xl transition-colors relative`}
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
                onClose={() => setNotificationOpen(false)}
                onNavigateAction={handleNotificationNavigate}
                onCountUpdate={setUnreadNotifCount}
            />

            {/* Mobile Sidebar Overlay */}
            {mobileMenuOpen && (
                <div className="fixed inset-0 z-[10000] md:hidden animate-fade-in">
                    <div className="fixed inset-0 bg-slate-900/40 dark:bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={() => setMobileMenuOpen(false)}></div>
                    <div className="fixed inset-y-0 left-0 flex flex-col w-72 bg-white dark:bg-slate-800 shadow-xl z-[10001] animate-slide-in">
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
                                    <span className="text-base font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">Admin</span>
                                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate font-medium">{currentUser?.username || "Admin"}</span>
                                </div>
                            </div>
                            <button onClick={() => setMobileMenuOpen(false)} className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 bg-slate-50 dark:bg-slate-700 p-2 rounded-full transition-colors">
                                ✕
                            </button>
                        </div>
                        <nav className="flex-1 overflow-y-auto py-6">
                            {["SUPERVISION", "INVENTAIRE", "LOGISTIQUE", "COMMERCIAL", "COMMUNICATION"].map((category) => {
                                const categoryTabs = tabs.filter(t => t.category === category);
                                if (categoryTabs.length === 0) return null;

                                return (
                                    <div key={category} className="mb-6">
                                        <h2 className="px-6 mb-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">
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
                                                            className={`w-full flex items-center px-4 py-3.5 text-sm font-semibold rounded-xl transition-all duration-200 ${isActive
                                                                ? "bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 ring-1 ring-brand-100 dark:ring-brand-800 shadow-sm"
                                                                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
                                                                }`}
                                                        >
                                                            <span className={`mr-3 transition-transform ${isActive ? 'opacity-100' : 'opacity-60'} relative`}>
                                                                {tab.icon}
                                                                {tab.id === 'inscriptions_pdv' && pendingPointsDeVente.length > 0 && (
                                                                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white ring-2 ring-white dark:ring-slate-800 animate-pulse">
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

                        <div className="px-4 py-4 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800">
                            {tabs.filter(t => t.category === "BOTTOM").map((tab) => {
                                const isActive = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        onClick={() => {
                                            setActiveTab(tab.id);
                                            setMobileMenuOpen(false);
                                        }}
                                        className={`w-full flex items-center px-4 py-3.5 text-sm font-semibold rounded-xl transition-all duration-200 ${isActive
                                            ? "bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 ring-1 ring-brand-100 dark:ring-brand-800 shadow-sm"
                                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
                                            }`}
                                    >
                                        <span className={`mr-3 transition-transform ${isActive ? 'opacity-100' : 'opacity-60'}`}>
                                            {tab.icon}
                                        </span>
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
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
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Mobile Header */}
                <header className="md:hidden bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-700 px-4 py-3 sticky top-0 z-[500] shadow-sm flex items-center justify-between">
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
                                {tabs.find(t => t.id === activeTab)?.icon && React.cloneElement(tabs.find(t => t.id === activeTab).icon, { className: "w-5 h-5" })}
                            </div>
                            <div className="ml-2">
                                <h1 className="text-lg font-display font-bold text-slate-900 dark:text-slate-100">Admin</h1>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={() => setNotificationOpen(true)}
                        className="h-10 w-10 bg-brand-50 dark:bg-brand-900 rounded-xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 relative shadow-sm active:scale-95 transition-transform"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                        </svg>
                        {unreadNotifCount > 0 && (
                            <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-white dark:border-slate-800 animate-pulse">
                                {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                            </span>
                        )}
                    </button>
                </header>

                {/* Alert Messages */}
                {message && (
                    <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4">
                        <NotificationComponent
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
                <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-10">
                    {loading ? (
                        activeTab === "overview" ? <DashboardOverviewSkeleton /> : <TableSkeleton />
                    ) : (
                        <Suspense fallback={
                            <div className="flex flex-col justify-center items-center h-96">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-brand-500 mb-4"></div>
                                <p className="text-slate-500 font-medium animate-pulse">Chargement du module...</p>
                            </div>
                        }>
                            {/* Overview Tab */}
                            {activeTab === "overview" && (
                                <div className="space-y-8 animate-fade-in transition-colors">
                                    <TabHeader 
                                        title="Vue d'ensemble Holistique" 
                                        icon={<PresentationChartLineIcon />} 
                                        subtitle="Supervision du Système Responsable"
                                    />

                                    {/* Métriques principales */}
                                    <InventoryMetrics
                                        stocksConsolides={stocksConsolides}
                                        products={products}
                                        orders={orders}
                                        deliveries={deliveries}
                                    />

                                    {/* Courbes de statistiques (Donut Charts) */}
                                    <StatistiquesCurves
                                        orders={orders}
                                        voyages={voyages}
                                    />

                                    {/* Business Analytics (Best Sellers, Customers, Revenue) */}
                                    <DashboardAnalytics />

                                    {/* Actions rapides */}
                                    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-soft dark:shadow-soft-dark border border-slate-100 dark:border-slate-700 p-8 transition-colors">
                                        <h3 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100 mb-6">Actions rapides</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            <button
                                                onClick={() => setShowCreateOrderModal(true)}
                                                className="flex flex-col items-center p-6 bg-brand-50 dark:bg-brand-900/20 hover:bg-brand-100 dark:hover:bg-brand-900/40 rounded-xl transition-all duration-200 border border-brand-200 dark:border-brand-800 group hover:-translate-y-1 hover:shadow-md"
                                            >
                                                <ClipboardDocumentListIcon className="h-8 w-8 text-brand-600 dark:text-brand-400 mb-3 transition-transform group-hover:scale-110" />
                                                <span className="text-sm font-semibold text-brand-900 dark:text-brand-100">Nouvelle commande</span>
                                            </button>

                                            <button
                                                onClick={() => setActiveTab("voyages")}
                                                className="flex flex-col items-center p-6 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 rounded-xl transition-all duration-200 border border-emerald-200 dark:border-emerald-800 group hover:-translate-y-1 hover:shadow-md"
                                            >
                                                <TruckIcon className="h-8 w-8 text-emerald-600 dark:text-emerald-400 mb-3 transition-transform group-hover:scale-110" />
                                                <span className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">Voyages</span>
                                            </button>

                                            <button
                                                onClick={() => setActiveTab("stock")}
                                                className="flex flex-col items-center p-6 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-xl transition-all duration-200 border border-blue-200 dark:border-blue-800 group hover:-translate-y-1 hover:shadow-md"
                                            >
                                                <ArchiveBoxIcon className="h-8 w-8 text-blue-600 dark:text-blue-400 mb-3 transition-transform group-hover:scale-110" />
                                                <span className="text-sm font-semibold text-blue-900 dark:text-blue-100">Gérer stock</span>
                                            </button>

                                            <button
                                                onClick={() => setActiveTab("deliveries")}
                                                className="flex flex-col items-center p-6 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-xl transition-all duration-200 border border-amber-200 dark:border-amber-800 group hover:-translate-y-1 hover:shadow-md"
                                            >
                                                <DocumentTextIcon className="h-8 w-8 text-amber-600 dark:text-amber-400 mb-3 transition-transform group-hover:scale-110" />
                                                <span className="text-sm font-semibold text-amber-900 dark:text-amber-100">Livraisons</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Statistiques Voyages et Chauffeurs - Minimisées */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                                        {/* Voyages en cours */}
                                        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-soft dark:shadow-soft-dark border border-slate-100 dark:border-slate-700 p-5 transition-transform hover:-translate-y-1 duration-200">
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="h-10 w-10 bg-brand-50 dark:bg-brand-900/30 rounded-xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800">
                                                    <TruckIcon className="h-6 w-6" />
                                                </div>
                                                <button
                                                    onClick={() => setActiveTab("voyages")}
                                                    className="px-3 py-1.5 text-xs font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-900/50 hover:bg-brand-100 dark:hover:bg-brand-900 rounded-lg transition-colors border border-brand-100 dark:border-brand-800"
                                                >
                                                    Voir
                                                </button>
                                            </div>
                                            <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Voyages en cours</h3>
                                            <div className="flex items-baseline mt-1 space-x-2">
                                                <p className="text-2xl font-display font-bold text-slate-900 dark:text-slate-100">
                                                    {voyages.filter(v => v.statut === 'EN_COURS').length}
                                                </p>
                                                <p className="text-xs font-medium text-slate-400 dark:text-slate-500">
                                                    / {voyages.length} total
                                                </p>
                                            </div>
                                        </div>

                                        {/* Chauffeurs en cours */}
                                        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-soft dark:shadow-soft-dark border border-slate-100 dark:border-slate-700 p-5 transition-transform hover:-translate-y-1 duration-200">
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="h-10 w-10 bg-amber-50 dark:bg-amber-900/30 rounded-xl flex items-center justify-center text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-800">
                                                    <UserIcon className="h-6 w-6" />
                                                </div>
                                                <button
                                                    onClick={() => setActiveTab("users")}
                                                    className="px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/50 hover:bg-amber-100 dark:hover:bg-amber-900 rounded-lg transition-colors border border-amber-100 dark:border-amber-800"
                                                >
                                                    Gérer
                                                </button>
                                            </div>
                                            <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Chauffeurs en cours</h3>
                                            <div className="flex items-baseline mt-1 space-x-2">
                                                <p className="text-2xl font-display font-bold text-slate-900 dark:text-slate-100">
                                                    {chauffeurs.filter(c => c.statut === 'en service').length}
                                                </p>
                                                <p className="text-xs font-medium text-emerald-500 dark:text-emerald-400 font-bold">
                                                    Actifs en mission
                                                </p>
                                            </div>
                                        </div>

                                        {/* Chauffeurs libres */}
                                        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-soft dark:shadow-soft-dark border border-slate-100 dark:border-slate-700 p-5 transition-transform hover:-translate-y-1 duration-200">
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="h-10 w-10 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800">
                                                    <CheckBadgeIcon className="h-6 w-6" />
                                                </div>
                                                <button
                                                    onClick={() => setActiveTab("users")}
                                                    className="px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/50 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded-lg transition-colors border border-emerald-100 dark:border-emerald-800"
                                                >
                                                    Voir
                                                </button>
                                            </div>
                                            <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Chauffeurs libres</h3>
                                            <div className="flex items-baseline mt-1 space-x-2">
                                                <p className="text-2xl font-display font-bold text-slate-900 dark:text-slate-100">
                                                    {chauffeurs.filter(c => c.statut === 'hors service').length}
                                                </p>
                                                <p className="text-xs font-medium text-slate-400 dark:text-slate-500">
                                                    Disponibles
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Consolidated Stock Tab */}
                            {activeTab === "consolidated" && (
                                <ConsolidatedStock
                                    products={products}
                                    categories={categories}
                                    marques={marques}
                                    unites={unites}
                                    lots={lots}
                                    stocks={stocks}
                                    onAdd={handleAddStock}
                                    onEdit={handleEditStock}
                                />
                            )}

                            {/* Stock Tab */}
                            {activeTab === "stock" && (
                                <StockManagement
                                    stocks={stocks}
                                    products={products}
                                    entrepots={entrepots}
                                    categories={categories}
                                    marques={marques}
                                    unites={unites}
                                    lots={lots}
                                    onAdd={handleAddStock}
                                    onEdit={handleEditStock}
                                    onDelete={handleDeleteStock}
                                />
                            )}

                            {/* Orders Tab */}
                            {activeTab === "orders" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    {/* Header Section - Premium Design */}
                                    <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                        {/* Decorative subtle background accents */}
                                        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-blue-500/5 dark:bg-blue-400/10 rounded-full blur-3xl"></div>
                                        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-indigo-500/5 dark:bg-indigo-400/10 rounded-full blur-2xl"></div>
                                        
                                        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                            <div className="space-y-1">
                                                <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
                                                    Gestion des Commandes
                                                </h2>
                                                <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                                                    Workflow complet: Créer → Préparer → Assigner Voyages. Gérez l'ensemble du cycle de vie des commandes.
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => setShowCreateOrderModal(true)}
                                                className="w-full md:w-auto px-6 py-3 bg-brand-600 text-white font-bold rounded-xl hover:bg-brand-700 transition-all shadow-lg shadow-brand-200 dark:shadow-none active:scale-95 flex items-center justify-center gap-2"
                                            >
                                                <span className="text-xl">+</span>
                                                <span>Créer Commande</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Orders List with Classic Table */}
                                    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm dark:shadow-soft-dark border border-gray-200 dark:border-slate-700 overflow-hidden transition-colors">
                                        <OrdersTable
                                            orders={orders}
                                            pointsDeVente={pointsDeVente}
                                            onViewDetails={handleViewOrderDetails}
                                            onPrepare={handlePrepareOrder}
                                            onCancel={handleCancelOrder}
                                            onEdit={handleEditOrder}
                                            onCreateDelivery={handleCreateDeliveryFromOrder}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Products Tab */}
                            {activeTab === "products" && (
                                <ProductsManagement
                                    products={products}
                                    categories={categories}
                                    marques={marques}
                                    unites={unites}
                                    formats={formats}
                                    lots={lots}
                                    onAdd={handleAddProduct}
                                    onEdit={handleEditProduct}
                                    onDelete={handleDeleteProduct}
                                    onAddCategorie={handleAddCategorie}
                                    onAddMarque={handleAddMarque}
                                    onAddUnite={handleAddUnite}
                                    onAddFormat={handleAddFormat}
                                    onAddLot={handleAddLot}
                                    onRefreshCategories={() => loadTabData('products', true)}
                                    onBulkUpdateCategory={handleBulkUpdateCategory}
                                    onBulkUpdateMarketplaceVisibility={handleBulkMarketplaceVisibility}
                                    onBulkDelete={handleBulkDeleteProducts}
                                    onBulkUpdate={handleBulkUpdateProducts}
                                    onBulkAddStock={handleBulkAddStock}
                                />

                            )}

                            {/* Deliveries Tab */}
                            {activeTab === "deliveries" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-emerald-500/5 dark:bg-emerald-400/10 rounded-full blur-3xl"></div>
                                        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-rose-500/5 dark:bg-rose-400/10 rounded-full blur-2xl"></div>
                                        
                                        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                            <div className="space-y-1">
                                                <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
                                                    Gestion des Livraisons
                                                </h2>
                                                <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                                                    Suivez et gérez les livraisons en temps réel. Assurez une distribution efficace des produits vers vos clients.
                                                </p>
                                            </div>
                                            {/* Le bouton Ajouter Livraison a été supprimé car les livraisons sont automatiques */}
                                        </div>
                                    </div>

                                    <LivraisonsTable
                                        livraisons={deliveries}
                                        onDelete={handleDeleteLivraison}
                                        onViewDetails={handleViewLivraisonDetails}
                                        onAssignVoyage={handleAssignVoyageToLivraison}
                                        onSplit={handleSplitLivraison}
                                    />
                                </div>
                            )}

                            {/* Voyages Tab */}
                            {activeTab === "voyages" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-emerald-500/5 dark:bg-emerald-400/10 rounded-full blur-3xl"></div>
                                        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-blue-500/5 dark:bg-blue-400/10 rounded-full blur-2xl"></div>
                                        
                                        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                            <div className="w-full md:w-auto">
                                                <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight mb-1">
                                                    Gestion des Voyages
                                                </h2>
                                                <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                                                    Planifiez et suivez les voyages de livraison. Optimisez vos tournées et assurez un suivi rigoureux de la flotte.
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    updateMinDateTime();
                                                    setEditingVoyage(null);
                                                    setNewVoyage({ chauffeur: "", camion: "", date_depart: "", date_arrivee_prevue: "", livraisons: [] });
                                                    setShowVoyageModal(true);
                                                }}
                                                className="w-full md:w-auto px-6 py-3 bg-brand-600 text-white font-bold rounded-xl hover:bg-brand-700 transition-all shadow-md hover:shadow-lg active:scale-95 flex items-center justify-center gap-2"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                </svg>
                                                Créer Voyage
                                            </button>
                                        </div>
                                    </div>

                                    <VoyagesTable
                                        voyages={voyages}
                                        chauffeurs={chauffeurs}
                                        camions={camions}
                                        onEdit={handleEditVoyage}
                                        onDelete={handleDeleteVoyage}
                                        onViewDetails={handleViewVoyageDetails}
                                    />
                                </div>
                            )}

                            {/* Live Tracking Tab */}
                            {activeTab === "tracking" && (
                                <LiveTrackingTab />
                            )}

                            {activeTab === "marketplace_config" && (
                                <div className="space-y-6 animate-fade-in">
                                    <TabHeader 
                                        title="Paramètres de la Marketplace" 
                                        icon={<ShoppingBagIcon />} 
                                        subtitle="Configuration des Limites d'Achat"
                                    />
                                    <MarketplaceConfigTab showMessage={showMessage} />
                                </div>
                            )}

                            {/* Factures Tab */}
                            {activeTab === "factures" && (
                                <FacturesTab pointsDeVente={pointsDeVente} />
                            )}

                                    {/* Clients Particuliers Tab */}
                            {activeTab === "clients" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    <TabHeader 
                                        title="Clients Marketplace B2C" 
                                        icon={<UserGroupIcon />} 
                                        subtitle="Gestion des consommateurs finaux"
                                    />
                                    <ClientsListTable 
                                        clients={clients} 
                                        onToggleStatus={handleToggleClientStatus}
                                        onEdit={handleEditClient}
                                    />
                                </div>
                            )}

                            {/* Slider Management Tab */}
                            {activeTab === "slider" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    <SliderManagement showMessage={showMessage} />
                                </div>
                            )}

                            {/* Camions Tab */}
                            {activeTab === "camions" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    {/* Header Section - Premium Design */}
                                    <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                        {/* Decorative subtle background accents */}
                                        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-blue-500/5 dark:bg-blue-400/10 rounded-full blur-3xl"></div>
                                        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-slate-500/5 dark:bg-slate-400/10 rounded-full blur-2xl"></div>
                                        
                                        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                            <div className="space-y-1">
                                                <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
                                                    Gestion des Camions
                                                </h2>
                                                <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                                                    Gérez et suivez votre flotte de véhicules. Optimisez la maintenance et la disponibilité pour vos livraisons.
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    setEditingCamion(null);
                                                    setNewCamion({ immatriculation: "", marque: "", modele: "", capacite: 0, statut: "DISPONIBLE" });
                                                    setShowCamionModal(true);
                                                }}
                                                className="w-full md:w-auto px-6 py-2.5 bg-brand-600 text-white font-semibold rounded-xl hover:bg-brand-700 transition-all shadow-sm hover:shadow-md active:scale-95"
                                            >
                                                + Ajouter Camion
                                            </button>
                                        </div>
                                    </div>

                                    {/* Filtrage unifié */}
                                    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 p-4 transition-colors">
                                        <div className="flex flex-col sm:flex-row gap-3">
                                            <div className="flex-1">
                                                <input
                                                    type="text"
                                                    value={camionSearchTerm}
                                                    onChange={(e) => setCamionSearchTerm(e.target.value)}
                                                    placeholder="Rechercher par immatriculation, marque ou modèle..."
                                                    className="w-full px-4 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-slate-100"
                                                />
                                            </div>
                                            <button
                                                onClick={handleOpenCamionFilter}
                                                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${(camionStatusFilter !== 'all' || camionMarqueFilter)
                                                    ? 'bg-blue-500 text-white hover:bg-blue-600'
                                                    : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600 border border-transparent dark:border-slate-600'
                                                    }`}
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                                                </svg>
                                                Filtres
                                                {(camionStatusFilter !== 'all' || camionMarqueFilter) && (
                                                    <span className="ml-1 px-2 py-0.5 text-xs bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 rounded-full font-semibold shadow-sm">
                                                        {[camionStatusFilter !== 'all', camionMarqueFilter].filter(Boolean).length}
                                                    </span>
                                                )}
                                            </button>
                                            {(camionStatusFilter !== 'all' || camionMarqueFilter || camionSearchTerm) && (
                                                <button
                                                    onClick={handleClearAllCamionFilters}
                                                    className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-slate-400 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg transition-colors border border-transparent dark:border-slate-700"
                                                >
                                                    Réinitialiser
                                                </button>
                                            )}

                                            {/* View Toggle - Hidden on Mobile, controlled by user */}
                                            <div className="hidden md:flex bg-gray-100 dark:bg-slate-700 rounded-lg p-1 border border-transparent dark:border-slate-600 ml-auto transition-colors">
                                                <button
                                                    onClick={() => setCamionsViewMode('cards')}
                                                    className={`p-1.5 rounded-md transition-all ${camionsViewMode === 'cards' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                                                    title="Vue Cartes"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                                                    </svg>
                                                </button>
                                                <button
                                                    onClick={() => setCamionsViewMode('table')}
                                                    className={`p-1.5 rounded-md transition-all ${camionsViewMode === 'table' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                                                    title="Vue Tableau"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Modal de filtrage */}
                                    <FilterModal
                                        isOpen={showCamionFilterModal}
                                        onClose={() => setShowCamionFilterModal(false)}
                                        onApply={handleApplyCamionFilters}
                                        onReset={handleResetCamionFilters}
                                        title="Filtrer les camions"
                                    >
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Statut</label>
                                                <select
                                                    value={tempCamionStatusFilter}
                                                    onChange={(e) => setTempCamionStatusFilter(e.target.value)}
                                                    className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-white transition-colors"
                                                >
                                                    <option value="all">Tous les statuts</option>
                                                    <option value="DISPONIBLE">Disponible</option>
                                                    <option value="EN_COURS">En cours</option>
                                                    <option value="EN_MAINTENANCE">En maintenance</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Marque</label>
                                                <select
                                                    value={tempCamionMarqueFilter}
                                                    onChange={(e) => setTempCamionMarqueFilter(e.target.value)}
                                                    className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-white transition-colors"
                                                >
                                                    <option value="">Toutes les marques</option>
                                                    {[...new Set(camions.map(c => c.marque).filter(Boolean))].sort().map(marque => (
                                                        <option key={marque} value={marque}>
                                                            {marque}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </FilterModal>

                                    {/* Camions Content (Table or Cards) */}
                                    {camionsViewMode === 'table' ? (
                                        <div className="bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 transition-colors hidden md:block">
                                            <div className="overflow-x-auto">
                                                <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                                                    <thead className="bg-slate-50 dark:bg-slate-900/50">
                                                        <tr>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                                Camion
                                                            </th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                                Spécifications
                                                            </th>
                                                            <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                                Statut
                                                            </th>
                                                            <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                                Actions
                                                            </th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700">
                                                        {filteredCamions.length > 0 ? filteredCamions.map((camion) => {
                                                            const getStatusConfig = (statut) => {
                                                                const configs = {
                                                                    'DISPONIBLE': { label: 'Disponible', color: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50', icon: '✓' },
                                                                    'EN_COURS': { label: 'En cours', color: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50', icon: '•' },
                                                                    'EN_MAINTENANCE': { label: 'Maintenance', color: 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800/50', icon: '🔧' },
                                                                    'HORS_SERVICE': { label: 'Hors service', color: 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/50', icon: '✕' }
                                                                };
                                                                return configs[statut] || configs['DISPONIBLE'];
                                                            };

                                                            const statusConfig = getStatusConfig(camion.statut);

                                                            return (
                                                                <tr key={camion._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors duration-150 group">
                                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                                        <div className="flex items-center">
                                                                            <div className="h-10 w-10 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-lg border border-blue-100 dark:border-blue-800 transition-transform group-hover:scale-105">
                                                                                <span className="text-blue-600 dark:text-blue-400 font-bold text-sm">
                                                                                    {camion.marque ? camion.marque.charAt(0).toUpperCase() : '?'}
                                                                                </span>
                                                                            </div>
                                                                            <div className="ml-4">
                                                                                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono">
                                                                                    {camion.immatriculation}
                                                                                </div>
                                                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                                                    {camion.marque} {camion.modele}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                                        <div className="space-y-1">
                                                                            <div className="text-sm text-slate-600 dark:text-slate-300">
                                                                                <span className="font-medium">
                                                                                    {camion.capacite ? `${camion.capacite} kg` : 'Capacité non définie'}
                                                                                </span>
                                                                            </div>
                                                                            <div className="text-sm text-slate-500 dark:text-slate-400">
                                                                                <span>
                                                                                    {camion.marque || 'Marque inconnue'}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                                        <span className={`px-3 py-1 inline-flex items-center text-xs font-semibold rounded-full ${statusConfig.color}`}>
                                                                            <span className="mr-1">{statusConfig.icon}</span>
                                                                            {statusConfig.label}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                                        <div className="flex justify-end gap-2">
                                                                            <button
                                                                                onClick={() => handleEditCamion(camion)}
                                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 border border-amber-300 dark:border-amber-600 text-amber-700 dark:text-amber-400 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/30 hover:border-amber-400 dark:hover:border-amber-500 transition-all duration-200 text-sm font-medium shadow-sm"
                                                                                title="Modifier le camion"
                                                                            >
                                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                                </svg>
                                                                                Modifier
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleDeleteCamion(camion._id)}
                                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 border border-red-300 dark:border-red-600 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 hover:border-red-400 dark:hover:border-red-500 transition-all duration-200 text-sm font-medium shadow-sm"
                                                                                title="Supprimer le camion"
                                                                            >
                                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                                </svg>
                                                                                Supprimer
                                                                            </button>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        }) : (
                                                            <tr>
                                                                <td colSpan="4" className="px-6 py-16 text-center">
                                                                    <div className="flex flex-col items-center">
                                                                        <svg className="h-16 w-16 text-slate-200 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM21 17a2 2 0 11-4 0 2 2 0 014 0z" />
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l2.414 2.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0M17 17a2 2 0 104 0" />
                                                                        </svg>
                                                                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Aucun camion</h3>
                                                                        <p className="text-sm text-slate-500 mt-1 font-medium">
                                                                            {camionStatusFilter !== 'all' ? 'Aucun camion trouvé avec ce statut' : 'Aucun camion enregistré pour le moment.'}
                                                                        </p>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    ) : null}

                                    {/* Mobile Cards View or forced Cards View */}
                                    {(camionsViewMode === 'cards' || true) && (
                                        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${camionsViewMode === 'table' ? 'md:hidden' : ''}`}>
                                            {filteredCamions.length > 0 ? filteredCamions.map((camion) => {
                                                const getStatusConfig = (statut) => {
                                                    const configs = {
                                                        'DISPONIBLE': { label: 'Disponible', color: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50', icon: '✓' },
                                                        'EN_COURS': { label: 'En cours', color: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50', icon: '•' },
                                                        'EN_MAINTENANCE': { label: 'Maintenance', color: 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800/50', icon: '🔧' },
                                                        'HORS_SERVICE': { label: 'Hors service', color: 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/50', icon: '✕' }
                                                    };
                                                    return configs[statut] || configs['DISPONIBLE'];
                                                };
                                                const statusConfig = getStatusConfig(camion.statut);

                                                return (
                                                    <div key={camion._id} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-soft border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all group">
                                                        <div className="flex justify-between items-start mb-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="h-12 w-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-xl border border-blue-100 dark:border-blue-800 transition-transform group-hover:scale-105">
                                                                    {camion.marque ? camion.marque.charAt(0).toUpperCase() : '?'}
                                                                </div>
                                                                <div>
                                                                    <h3 className="text-base font-black text-slate-900 dark:text-slate-100 font-mono tracking-tight">{camion.immatriculation}</h3>
                                                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase">{camion.marque} {camion.modele}</p>
                                                                </div>
                                                            </div>
                                                            <span className={`px-3 py-1 flex items-center text-[10px] font-black rounded-full uppercase tracking-wider ${statusConfig.color}`}>
                                                                {statusConfig.label}
                                                            </span>
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-4 mb-5 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-700">
                                                            <div className="space-y-0.5">
                                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest">Capacité</p>
                                                                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{camion.capacite ? `${camion.capacite} kg` : 'N/A'}</p>
                                                            </div>
                                                            <div className="space-y-0.5">
                                                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest">Marque</p>
                                                                <p className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate">{camion.marque || 'N/A'}</p>
                                                            </div>
                                                        </div>

                                                        <div className="flex gap-2">
                                                            <button
                                                                onClick={() => handleEditCamion(camion)}
                                                                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-all border border-amber-100 dark:border-amber-800"
                                                            >
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                </svg>
                                                                Modifier
                                                            </button>
                                                            <button
                                                                onClick={() => handleDeleteCamion(camion._id)}
                                                                className="px-4 py-2.5 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-all border border-rose-100 dark:border-rose-800"
                                                            >
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            }) : (
                                                <div className="col-span-full py-16 text-center bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                                                    <div className="flex flex-col items-center">
                                                        <svg className="h-16 w-16 text-slate-200 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM21 17a2 2 0 11-4 0 2 2 0 014 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l2.414 2.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0M17 17a2 2 0 104 0" />
                                                        </svg>
                                                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Aucun camion</h3>
                                                        <p className="text-sm text-slate-500 mt-1 font-medium">
                                                            {camionStatusFilter !== 'all' ? 'Aucun camion trouvé avec ce statut' : 'Aucun camion enregistré pour le moment.'}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Points de Vente Tab */}
                            {activeTab === "pointsdevente" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    {isViewingPDVStats ? (
                                        <PDVProfileView
                                            pdvId={currentPDVStatsId}
                                            onBack={() => setIsViewingPDVStats(false)}
                                        />
                                    ) : (
                                        <>
                                            {/* Header Section - Premium Design */}
                                            <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                                {/* Decorative subtle background accents */}
                                                <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-pink-500/5 dark:bg-pink-400/10 rounded-full blur-3xl"></div>
                                                <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-indigo-500/5 dark:bg-indigo-400/10 rounded-full blur-2xl"></div>
                                                
                                                <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                                    <div className="space-y-1">
                                                        <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
                                                            Gestion des Points de Vente
                                                        </h2>
                                                        <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                                                            Gérez et suivez vos points de distribution. Analysez les performances et maintenez les informations de contact.
                                                        </p>
                                                    </div>
                                                    <button
                                                        onClick={() => {
                                                            setEditingPointDeVente(null);
                                                            setNewPointDeVente({ nom: "", adresse: "", telephone: "", email: "", latitude: "", longitude: "" });
                                                            setShowPointDeVenteModal(true);
                                                        }}
                                                        className="w-full md:w-auto px-6 py-2.5 bg-brand-600 text-white font-semibold rounded-xl hover:bg-brand-700 transition-all shadow-sm hover:shadow-md active:scale-95"
                                                    >
                                                        + Ajouter Point de Vente
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Barre de recherche */}
                                            <div className="bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl border border-slate-100 dark:border-slate-700 p-6 transition-colors">
                                                <div className="flex flex-col sm:flex-row gap-3">
                                                    <div className="flex-1">
                                                        <SearchBar
                                                            value={pdvSearchTerm}
                                                            onChange={setPdvSearchTerm}
                                                            placeholder="Rechercher par nom ou adresse..."
                                                        />
                                                    </div>
                                                    {pdvSearchTerm && (
                                                        <button
                                                            onClick={handleClearAllPdvFilters}
                                                            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors border border-slate-200 dark:border-slate-700"
                                                        >
                                                            Réinitialiser
                                                        </button>
                                                    )}

                                                    {/* View Toggle - Hidden on Mobile, controlled by user */}
                                                    <div className="hidden md:flex bg-gray-100 dark:bg-slate-700 rounded-lg p-1 border border-transparent dark:border-slate-600 ml-auto transition-colors">
                                                        <button
                                                            onClick={() => setPdvViewMode('cards')}
                                                            className={`p-1.5 rounded-md transition-all ${pdvViewMode === 'cards' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                                                            title="Vue Cartes"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            onClick={() => setPdvViewMode('table')}
                                                            className={`p-1.5 rounded-md transition-all ${pdvViewMode === 'table' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                                                            title="Vue Tableau"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                            {pdvViewMode === 'table' ? (
                                                <div className="bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 transition-colors hidden md:block">
                                                    <div className="overflow-x-auto">
                                                        <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                                                            <thead className="bg-slate-50 dark:bg-slate-900/50">
                                                                <tr>
                                                                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                                        Point de Vente
                                                                    </th>
                                                                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                                        Contact
                                                                    </th>
                                                                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                                        Localisation
                                                                    </th>
                                                                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                                        Responsable
                                                                    </th>
                                                                    <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                                        Actions
                                                                    </th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700">
                                                                {filteredPointsDeVente.length > 0 ? filteredPointsDeVente.map((pdv) => {
                                                                    let latitude = pdv.latitude;
                                                                    let longitude = pdv.longitude;
                                                                    if ((!latitude || !longitude) && pdv.localisation_gps) {
                                                                        const coords = pdv.localisation_gps.split(',');
                                                                        if (coords.length === 2) {
                                                                            latitude = parseFloat(coords[0].trim());
                                                                            longitude = parseFloat(coords[1].trim());
                                                                        }
                                                                    }
                                                                    const hasLocation = latitude && longitude && !isNaN(latitude) && !isNaN(longitude);

                                                                    return (
                                                                        <tr key={pdv._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors duration-150 group">
                                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                                <div className="flex items-center">
                                                                                    <div className="h-10 w-10 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-lg border border-emerald-100 dark:border-emerald-800 transition-transform group-hover:scale-105">
                                                                                        <span className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                                                                                            {pdv.nom ? pdv.nom.charAt(0).toUpperCase() : '?'}
                                                                                        </span>
                                                                                    </div>
                                                                                    <div className="ml-4">
                                                                                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                                                                            {pdv.nom}
                                                                                        </div>
                                                                                        <div className="text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">
                                                                                            {pdv.adresse ? pdv.adresse.split('(')[0].trim() : ''}
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                                <div className="space-y-1">
                                                                                    {pdv.telephone && (
                                                                                        <div className="flex items-center text-sm text-slate-600 dark:text-slate-300">
                                                                                            <svg className="w-4 h-4 mr-2 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                                                                            </svg>
                                                                                            {pdv.telephone}
                                                                                        </div>
                                                                                    )}
                                                                                    {pdv.email && (
                                                                                        <div className="flex items-center text-sm text-slate-600 dark:text-slate-300">
                                                                                            <svg className="w-4 h-4 mr-2 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                                                            </svg>
                                                                                            <span className="truncate max-w-xs">{pdv.email}</span>
                                                                                        </div>
                                                                                    )}
                                                                                    {!pdv.telephone && !pdv.email && (
                                                                                        <span className="text-sm text-slate-400 dark:text-slate-500 italic">Aucun contact</span>
                                                                                    )}
                                                                                </div>
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                                {hasLocation ? (
                                                                                    <a
                                                                                        href={`https://www.google.com/maps?q=${latitude},${longitude}+(${encodeURIComponent(pdv.nom)})`}
                                                                                        target="_blank"
                                                                                        rel="noopener noreferrer"
                                                                                        className="inline-flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 hover:border-blue-300 dark:hover:border-blue-700 transition-all duration-200 text-sm font-medium shadow-sm group"
                                                                                        title={`Voir sur Google Maps (${latitude}, ${longitude})`}
                                                                                    >
                                                                                        <svg className="w-4 h-4 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                                        </svg>
                                                                                        <span>Voir sur Maps</span>
                                                                                        <svg className="w-3 h-3 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                                                        </svg>
                                                                                    </a>
                                                                                ) : (
                                                                                    <div className="flex items-center text-sm text-slate-400 dark:text-slate-500">
                                                                                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                                        </svg>
                                                                                        <span className="italic">Non définie</span>
                                                                                    </div>
                                                                                )}
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                                <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                                                    {pdv.responsable_nom || <span className="text-slate-400 italic">Non défini</span>}
                                                                                </div>
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                                                <div className="flex justify-end gap-2">
                                                                                    <button
                                                                                        onClick={() => handleEditPointDeVente(pdv)}
                                                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 border border-amber-300 dark:border-amber-600 text-amber-700 dark:text-amber-400 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/30 hover:border-amber-400 dark:hover:border-amber-500 transition-all duration-200 text-sm font-medium shadow-sm"
                                                                                        title="Modifier le point de vente"
                                                                                    >
                                                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                                        </svg>
                                                                                        Modifier
                                                                                    </button>
                                                                                    <button
                                                                                        onClick={() => {
                                                                                            setCurrentPDVStatsId(pdv._id);
                                                                                            setIsViewingPDVStats(true);
                                                                                        }}
                                                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-all duration-200 text-sm font-medium border border-blue-200 dark:border-blue-800"
                                                                                        title="Voir les statistiques"
                                                                                    >
                                                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                                                                        </svg>
                                                                                        Stats
                                                                                    </button>
                                                                                </div>
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                }) : (
                                                                    <tr>
                                                                        <td colSpan="4" className="px-6 py-16 text-center">
                                                                            <div className="flex flex-col items-center">
                                                                                <svg className="h-16 w-16 text-slate-200 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                                                                </svg>
                                                                                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Aucun point de vente</h3>
                                                                                <p className="text-sm text-slate-500 mt-1 font-medium">
                                                                                    {pdvSearchTerm ? 'Aucun résultat trouvé' : 'Aucun point de vente enregistré pour le moment.'}
                                                                                </p>
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            ) : null}

                                            {/* Mobile Cards View or forced Cards View */}
                                            {(pdvViewMode === 'cards' || true) && (
                                                <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${pdvViewMode === 'table' ? 'md:hidden' : ''}`}>
                                                    {filteredPointsDeVente.length > 0 ? filteredPointsDeVente.map((pdv) => {
                                                        let latitude = pdv.latitude;
                                                        let longitude = pdv.longitude;
                                                        if ((!latitude || !longitude) && pdv.localisation_gps) {
                                                            const coords = pdv.localisation_gps.split(',');
                                                            if (coords.length === 2) {
                                                                latitude = parseFloat(coords[0].trim());
                                                                longitude = parseFloat(coords[1].trim());
                                                            }
                                                        }
                                                        const hasLocation = latitude && longitude && !isNaN(latitude) && !isNaN(longitude);

                                                        return (
                                                            <div key={pdv._id} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-soft border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all group">
                                                                <div className="flex justify-between items-start mb-4">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="h-12 w-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-xl border border-emerald-100 dark:border-emerald-800 transition-transform group-hover:scale-105">
                                                                            {pdv.nom ? pdv.nom.charAt(0).toUpperCase() : '?'}
                                                                        </div>
                                                                        <div>
                                                                            <h3 className="text-base font-black text-slate-900 dark:text-slate-100 tracking-tight">{pdv.nom}</h3>
                                                                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase truncate max-w-[150px]">{pdv.adresse ? pdv.adresse.split('(')[0].trim() : ''}</p>
                                                                        </div>
                                                                    </div>
                                                                    {hasLocation && (
                                                                        <a 
                                                                            href={`https://www.google.com/maps?q=${latitude},${longitude}`}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="p-3.5 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-xl border border-blue-200 dark:border-blue-800 hover:bg-blue-200 dark:hover:bg-blue-900/60 transition-all shadow-sm active:scale-95"
                                                                            title="Ouvrir dans Google Maps"
                                                                        >
                                                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                            </svg>
                                                                        </a>
                                                                    )}
                                                                </div>

                                                                <div className="space-y-3 mb-5">
                                                                    <div className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-700">
                                                                        <div className="p-1.5 bg-white dark:bg-slate-800 rounded-lg shadow-sm">
                                                                            <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                                                                        </div>
                                                                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{pdv.telephone || 'Non renseigné'}</p>
                                                                    </div>
                                                                    <div className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-700">
                                                                        <div className="p-1.5 bg-white dark:bg-slate-800 rounded-lg shadow-sm">
                                                                            <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                                                                        </div>
                                                                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{pdv.email || 'Non renseigné'}</p>
                                                                    </div>
                                                                    <div className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-700">
                                                                        <div className="p-1.5 bg-white dark:bg-slate-800 rounded-lg shadow-sm">
                                                                            <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                                                        </div>
                                                                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{pdv.responsable_nom || 'Responsable inconnu'}</p>
                                                                    </div>
                                                                </div>

                                                                <div className="flex gap-2">
                                                                    <button
                                                                        onClick={() => handleEditPointDeVente(pdv)}
                                                                        className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-all border border-amber-100 dark:border-amber-800"
                                                                    >
                                                                        Modifier
                                                                    </button>
                                                                    <button
                                                                        onClick={() => {
                                                                            setCurrentPDVStatsId(pdv._id);
                                                                            setIsViewingPDVStats(true);
                                                                        }}
                                                                        className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-blue-700 transition-all shadow-sm shadow-blue-200"
                                                                    >
                                                                        Performance
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        );
                                                    }) : (
                                                        <div className="col-span-full py-16 text-center bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                                                            <div className="flex flex-col items-center">
                                                                <svg className="h-16 w-16 text-slate-200 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                                                                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Aucun point de vente</h3>
                                                                <p className="text-sm text-slate-500 mt-1 font-medium">
                                                                    {pdvSearchTerm ? 'Aucun résultat trouvé' : 'Aucun point de vente enregistré pour le moment.'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {filteredPointsDeVente.length > 0 && (
                                                <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-700">
                                                    <p className="text-sm text-slate-600 dark:text-slate-400">
                                                        Affichage de {filteredPointsDeVente.length} point{filteredPointsDeVente.length > 1 ? 's' : ''} de vente sur {pointsDeVente.length}
                                                    </p>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}

                            {/* Pending PDV Registrations Tab */}
                            {activeTab === "inscriptions_pdv" && (
                                <div className="space-y-6 animate-fade-in">
                                    <TabHeader 
                                        title="Inscriptions Points de Vente" 
                                        icon={<BuildingStorefrontIcon />} 
                                        subtitle="Validation des nouveaux partenaires"
                                    />

                                    {pendingPointsDeVente.length > 0 ? (
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                            {pendingPointsDeVente.map((pdv) => (
                                                <div key={pdv._id} className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-soft border border-slate-100 dark:border-slate-700 transition-all hover:shadow-lg group">
                                                    <div className="flex justify-between items-start mb-6">
                                                        <div className="flex items-center gap-4">
                                                            <div className="h-14 w-14 rounded-2xl bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400 font-black text-2xl border border-brand-100 dark:border-brand-800">
                                                                {pdv.nom ? pdv.nom.charAt(0).toUpperCase() : '?'}
                                                            </div>
                                                            <div>
                                                                <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">{pdv.nom}</h3>
                                                                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{pdv.responsable_nom || 'Responsable inconnu'}</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex flex-col items-end gap-2">
                                                            <span className="px-3 py-1 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 text-[10px] font-black rounded-full uppercase tracking-widest border border-amber-100 dark:border-amber-800">
                                                                En attente
                                                            </span>
                                                            <p className="text-[9px] font-bold text-slate-400">
                                                                Inscrit le {new Date(pdv.createdAt).toLocaleDateString()}
                                                            </p>
                                                         </div>
                                                    </div>

                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                                                        <div className="space-y-1">
                                                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Email</p>
                                                            <p className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate">{pdv.email}</p>
                                                        </div>
                                                        <div className="space-y-1">
                                                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Téléphone</p>
                                                            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{pdv.telephone}</p>
                                                        </div>
                                                        <div className="space-y-1 sm:col-span-2">
                                                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Adresse</p>
                                                            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{pdv.adresse ? pdv.adresse.split('(')[0].trim() : ''}</p>
                                                        </div>
                                                         <div className="space-y-1 sm:col-span-2">
                                                             <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Matricule Fiscale</p>
                                                             <p className="text-sm font-mono font-bold text-slate-700 dark:text-slate-300">{pdv.matricule_fiscale || 'Non spécifié'}</p>
                                                         </div>
                                                         <div className="space-y-1">
                                                                 <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Localisation</p>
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
                                                     <div className="mb-8 p-4 bg-slate-50 dark:bg-slate-900/20 rounded-2xl border border-slate-100 dark:border-slate-800">
                                                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-3">Document d'approbation</p>
                                                            {pdv.document_approbation ? (
                                                                <div className="flex items-center justify-between">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="w-10 h-10 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center text-blue-500 shadow-sm">
                                                                            {pdv.document_approbation.filename?.toLowerCase().endsWith('.pdf') ? (
                                                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                                                                            ) : (
                                                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                                                            )}
                                                                        </div>
                                                                        <div>
                                                                            <p className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase">
                                                                                {pdv.document_approbation.type_document?.replace('_', ' ')}
                                                                            </p>
                                                                            <p className="text-[10px] font-bold text-slate-400">Fichier vérifiable</p>
                                                                        </div>
                                                                    </div>
                                                                    <a 
                                                                        href={`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/uploads/${pdv.document_approbation.path}`}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="px-4 py-2 bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 rounded-lg text-[10px] font-black uppercase tracking-widest border border-blue-100 dark:border-blue-800 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                                                    >
                                                                        Visualiser
                                                                    </a>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 italic">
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
                                                            className="flex-1 py-3 bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl font-black text-sm uppercase tracking-wider transition-all"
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
                                                <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900/50 rounded-full flex items-center justify-center mb-4">
                                                    <BuildingStorefrontIcon className="h-10 w-10 text-slate-300" />
                                                </div>
                                                <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">Aucune inscription en attente</h3>
                                                <p className="text-slate-500 font-medium mt-1">Tous les Points de Vente ont été traités.</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Users Tab */}
                            {activeTab === "users" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    {/* Header Section - Premium Design */}
                                    <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                        {/* Decorative subtle background accents */}
                                        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-amber-500/5 dark:bg-amber-400/10 rounded-full blur-3xl"></div>
                                        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-emerald-500/5 dark:bg-emerald-400/10 rounded-full blur-2xl"></div>
                                        
                                        <div className="relative">
                                            <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight mb-1">
                                                Gestion des Chauffeurs
                                            </h2>
                                            <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                                                Gérez vos chauffeurs, leurs statuts et l'assignation de la flotte. Assurez-vous que chaque conducteur est prêt pour sa mission.
                                            </p>
                                        </div>
                                    </div>

                                    <ChauffeursTable
                                        chauffeurs={chauffeurs}
                                        onEdit={handleEditChauffeur}
                                        onToggleStatus={handleToggleChauffeurStatus}
                                        onAssignCamion={handleAssignCamion}
                                    />
                                </div>
                            )}

                            {/* Mouvements Tab */}
                            {activeTab === "mouvements" && (
                                <MouvementsTab />
                            )}

                            {/* Retours Tab */}
                            {activeTab === "retours" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    {/* Header Section - Premium Design */}
                                    <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                        {/* Decorative subtle background accents */}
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
                                         onCreateRetour={() => setShowCreateRetourModal(true)} 
                                         dateFilter={retoursDateFilter}
                                         onFilterChange={setRetoursDateFilter}
                                     />
                                     <RetoursTable
                                         key={`${retoursRefreshKey}-${JSON.stringify(retoursDateFilter)}`}
                                         dateFilter={retoursDateFilter}
                                         onFilterChange={setRetoursDateFilter}
                                         onCreateRetour={() => setShowCreateRetourModal(true)}
                                        onViewDetails={(retour) => {
                                            setSelectedRetour(retour);
                                            setShowRetourDetailModal(true);
                                        }}
                                        onRemettreEnStock={(retour) => {
                                            setRemiseRetour(retour);
                                            setShowRemiseStockModal(true);
                                        }}
                                    />
                                </div>
                            )}

                            {/* Promotions Tab */}
                            {activeTab === "promotions" && (
                                <PromotionsManagement
                                    products={products}
                                    onRefresh={() => loadTabData('promotions')}
                                />
                            )}

                            {/* Codes Promo Tab */}
                            {activeTab === "codepromo" && (
                                <CodePromoManagement showMessage={showMessage} />
                            )}

                            {/* Support Tab */}
                            {activeTab === "support" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    {/* Header Section - Premium Design */}
                                    <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                        {/* Decorative subtle background accents */}
                                        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-sky-500/5 dark:bg-sky-400/10 rounded-full blur-3xl"></div>
                                        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-indigo-500/5 dark:bg-indigo-400/10 rounded-full blur-2xl"></div>
                                        
                                        <div className="relative">
                                            <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight mb-1">
                                                Support Client
                                            </h2>
                                            <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                                                Gérez les demandes d'assistance, répondez aux tickets des clients particuliers et assurez un service après-vente de qualité.
                                            </p>
                                        </div>
                                    </div>
                                    <SupportTab initialConversationId={targetConversationId} />
                                </div>
                            )}

                            {/* Messenger Tab */}
                            {activeTab === "messenger" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    {/* Header Section - Premium Design */}
                                    <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                        {/* Decorative subtle background accents */}
                                        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-blue-500/5 dark:bg-blue-400/10 rounded-full blur-3xl"></div>
                                        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-indigo-500/5 dark:bg-indigo-400/10 rounded-full blur-2xl"></div>
                                        
                                        <div className="relative">
                                            <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight mb-1">
                                                Messagerie Interne
                                            </h2>
                                            <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                                                Communiquez en temps réel avec vos collaborateurs, chauffeurs et équipes logistiques.
                                            </p>
                                        </div>
                                    </div>
                                    <MessengerTab initialConversationId={targetConversationId} />
                                </div>
                            )}

                            {/* Profil Tab */}
                            {activeTab === "profil" && (
                                <div className="space-y-6 animate-fade-in transition-colors">
                                    {/* Header Section - Premium Design */}
                                    <div className="relative mb-4 sm:mb-8 p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                                        {/* Decorative subtle background accents */}
                                        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-violet-500/5 dark:bg-violet-400/10 rounded-full blur-3xl"></div>
                                        <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-brand-500/5 dark:bg-brand-400/10 rounded-full blur-2xl"></div>
                                        
                                        <div className="relative">
                                            <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight mb-1">
                                                Mon Profil
                                            </h2>
                                            <p className="text-[10px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium transition-colors max-w-2xl leading-relaxed">
                                                Gérez vos informations personnelles, votre sécurité et suivez vos indicateurs de performance individuels.
                                            </p>
                                        </div>
                                    </div>
                                    <ResponsableProfilTab
                                        user={currentUser}
                                        onImageClick={handleImageClick}
                                    />
                                </div>
                            )}
                        </Suspense>
                    )}
                </main>

                {/* Add Stock Modal */}
                <Modal
                    isOpen={showStockModal}
                    onClose={() => setShowStockModal(false)}
                    title="Ajouter du Stock"
                    size="md"
                >
                    <form onSubmit={handleAddStock} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                Produit <span className="text-red-500">*</span>
                            </label>
                            <select
                                className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                value={newStock.produit}
                                onChange={(e) => setNewStock({ ...newStock, produit: e.target.value })}
                                required
                            >
                                <option value="">Sélectionner un produit</option>
                                {products.map(p => (
                                    <option key={p._id} value={p._id}>
                                        {p.nom} - {p.prix_reference || p.prix} DT
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                Localisation <span className="text-red-500">*</span>
                            </label>
                            <select
                                className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                value={newStock.entrepot}
                                onChange={(e) => setNewStock({ ...newStock, entrepot: e.target.value })}
                                required
                            >
                                <option value="">Sélectionner une localisation</option>
                                {entrepots.map(e => (
                                    <option key={e._id} value={e._id}>{e.nom}</option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                    Quantité <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                    value={newStock.quantite || ""}
                                    onChange={(e) => {
                                        const val = parseInt(e.target.value);
                                        if (val >= 0 || e.target.value === "") {
                                            setNewStock({ ...newStock, quantite: val || 0 });
                                        }
                                    }}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                    Prix Unitaire (DT) <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                    value={newStock.prix_unitaire || ""}
                                    onChange={(e) => {
                                        const val = parseFloat(e.target.value);
                                        if (val >= 0 || e.target.value === "") {
                                            setNewStock({ ...newStock, prix_unitaire: val || 0 });
                                        }
                                    }}
                                    required
                                />
                            </div>
                        </div>

                        <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
                            <button
                                type="button"
                                onClick={() => setShowStockModal(false)}
                                className="btn-secondary bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-xl px-5 py-2.5 font-medium shadow-sm transition-all focus:ring-2 focus:ring-brand-500/20"
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                className="btn-primary bg-brand-600 hover:bg-brand-700 text-white shadow-soft rounded-xl px-5 py-2.5 font-medium transition-all active:scale-95"
                            >
                                Enregistrer
                            </button>
                        </div>
                    </form>
                </Modal>



                {/* Edit Chauffeur Modal */}
                <Modal
                    isOpen={showChauffeurModal}
                    onClose={() => {
                        setShowChauffeurModal(false);
                        setEditingChauffeur(null);
                        setNewChauffeur({ camion_assigne: "" });
                    }}
                    title="Assigner un Camion au Chauffeur"
                    size="md"
                >
                    <form onSubmit={handleUpdateChauffeur} className="space-y-4">
                        {/* Affichage des informations du chauffeur en lecture seule */}
                        <div className="bg-gray-50 dark:bg-slate-900/50 rounded-xl p-4 mb-4 border border-gray-100 dark:border-slate-700 transition-colors">
                            <h4 className="font-semibold text-gray-900 dark:text-slate-100 mb-2 text-sm uppercase tracking-wider">Informations du chauffeur</h4>
                            <div className="space-y-1.5 text-sm text-gray-600 dark:text-slate-400">
                                <p><span className="font-medium text-gray-500 dark:text-slate-500">Nom d'utilisateur:</span> <span className="font-semibold dark:text-slate-200">{editingChauffeur?.utilisateur?.username || 'N/A'}</span></p>
                                <p><span className="font-medium text-gray-500 dark:text-slate-500">Email:</span> <span className="font-semibold dark:text-slate-200">{editingChauffeur?.utilisateur?.email || 'N/A'}</span></p>
                            </div>
                        </div>

                        <div>
                            <SmartSearch
                                label="Camion Assigné"
                                value={newChauffeur.camion_assigne}
                                onChange={(value) => setNewChauffeur({ ...newChauffeur, camion_assigne: value || '' })}
                                options={camions.map(camion => ({
                                    ...camion,
                                    nom: `${camion.immatriculation} - ${camion.capacite} kg (${camion.statut})`
                                }))}
                                placeholder="Rechercher un camion ou laisser vide pour aucun..."
                                allowCreate={false}
                            />
                        </div>

                        <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowChauffeurModal(false);
                                    setEditingChauffeur(null);
                                    setNewChauffeur({ camion_assigne: "" });
                                }}
                                className="btn-secondary bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-xl px-5 py-2.5 font-medium shadow-sm transition-all focus:ring-2 focus:ring-brand-500/20"
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                className="btn-primary bg-brand-600 hover:bg-brand-700 text-white shadow-soft rounded-xl px-5 py-2.5 font-medium transition-all active:scale-95"
                            >
                                Assigner le Camion
                            </button>
                        </div>
                    </form>
                </Modal>

                {/* Assign Camion Modal */}
                <Modal
                    isOpen={showAssignCamionModal}
                    onClose={() => {
                        setShowAssignCamionModal(false);
                        setSelectedChauffeur(null);
                    }}
                    title="Assigner un Camion"
                    size="md"
                >
                    <div className="space-y-4">
                        <p className="text-gray-600 dark:text-slate-400 text-sm font-medium transition-colors">
                            Sélectionnez un camion pour le chauffeur <span className="font-bold text-slate-900 dark:text-slate-100">{selectedChauffeur?.utilisateur?.username}</span>
                        </p>

                        <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                            {camions.length > 0 ? camions.map(camion => (
                                <button
                                    key={camion._id}
                                    onClick={() => handleConfirmAssignCamion(camion._id)}
                                    className="w-full p-4 bg-white dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-800 transition-all text-left group shadow-sm hover:shadow-md"
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{camion.immatriculation}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                                Capacité: <span className="font-semibold text-slate-700 dark:text-slate-300">{camion.capacite} kg</span>
                                            </p>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${camion.statut === 'disponible' || camion.statut === 'DISPONIBLE' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50' :
                                                camion.statut === 'en_service' || camion.statut === 'EN_COURS' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50' :
                                                    'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                                            }`}>
                                            {camion.statut}
                                        </span>
                                    </div>
                                </button>
                            )) : (
                                <div className="text-center py-12 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 transition-colors">
                                    <p className="text-slate-500 dark:text-slate-500 font-medium italic">Aucun camion disponible</p>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
                            <button
                                onClick={() => {
                                    setShowAssignCamionModal(false);
                                    setSelectedChauffeur(null);
                                }}
                                className="btn-secondary bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-xl px-5 py-2.5 font-medium shadow-sm transition-all focus:ring-2 focus:ring-brand-500/20"
                            >
                                Annuler
                            </button>
                        </div>
                    </div>
                </Modal>

                {/* Create Order Modal */}
                <CreateOrderModal
                    isOpen={showCreateOrderModal}
                    onClose={() => setShowCreateOrderModal(false)}
                    onSubmit={handleCreateOrder}
                    pointsDeVente={pointsDeVente}
                    products={products}
                    stocks={stocksConsolides}
                    lots={lots}
                />

                {/* Edit Order Modal */}
                <EditOrderModal
                    isOpen={showEditOrderModal}
                    onClose={() => {
                        setShowEditOrderModal(false);
                        setEditingOrder(null);
                    }}
                    onSubmit={handleUpdateOrder}
                    order={editingOrder}
                    products={products}
                    stocks={stocksConsolides}
                    lots={lots}
                />

                {/* Order Details Modal */}
                <Modal
                    isOpen={showOrderDetailsModal}
                    onClose={() => {
                        setShowOrderDetailsModal(false);
                        setSelectedOrder(null);
                    }}
                    title="Détails de la Commande"
                    size="xl"
                >
                    <>
                        {selectedOrder && (() => {
                        // Filtrer les livraisons associées à cette commande pour les calculs globaux
                        const livraisonsAssociees = deliveries.filter(liv =>
                            liv.commande?._id === selectedOrder._id ||
                            liv.commande === selectedOrder._id
                        );

                        const isCardPayment = selectedOrder.mode_paiement === 'CARTE';

                        // Calculer le montant livré VALIDE (excluant les échecs)
                        const montantLivreValide = isCardPayment 
                            ? (selectedOrder.total || 0)
                            : livraisonsAssociees.reduce((acc, liv) => {
                                if (liv.statut === 'ECHEC') return acc;
                                // On utilise le montant calculé par le backend pour plus de fiabilité
                                return acc + (liv.montant_total || 0);
                            }, 0);

                        // Calculer le montant CHARGÉ (somme de TOUTES les livraisons lors de leur création, excluant les annulées)
                        const montantCharge = isCardPayment 
                            ? (selectedOrder.total || 0)
                            : livraisonsAssociees.reduce((acc, liv) => {
                                if (liv.statut === 'ANNULEE') return acc;
                                return acc + (liv.montant_total || 0);
                            }, 0);

                        // Calculer le montant RÉCUPÉRÉ (somme des paiements de toutes les livraisons)
                        const totalMontantRecupere = isCardPayment 
                            ? (selectedOrder.total || 0)
                            : livraisonsAssociees.reduce((acc, liv) => acc + (liv.montant_paye || 0), 0);

                        // Extraire les méthodes de paiement uniques (uniquement celles avec un montant > 0 ou existantes)
                        const modalPaymentMethods = isCardPayment 
                            ? ['CARTE']
                            : [...new Set(livraisonsAssociees.flatMap(liv =>
                                (liv.paiements || []).map(p => p.methode)
                            ))].filter(Boolean);

                        const globalPayStatut = isCardPayment 
                            ? 'PAYEE'
                            : (totalMontantRecupere >= (montantLivreValide || 0) && (montantLivreValide || 0) > 0 ? 'PAYEE' :
                                totalMontantRecupere > 0 ? 'PARTIEL' : 'NON PAYEE');

                        const recal = calculateOrderFinancials(selectedOrder);
                        const subtotalHorsRemise = recal.subtotalHorsRemise;
                        const recalculatedSubtotal = recal.subtotal;
                        const promoDiscount = recal.promo;
                        const fidelityDiscount = recal.fidelite;
                        const deliveryFee = recal.frais;
                        const calculatedFinalTotal = recal.total;
                        const economiesTotales = recal.economies;

                        return (
                            <>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                                {/* Carte 1 : Généralités */}
                                <div className="p-5 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700/50 flex flex-col gap-6 transition-colors shadow-sm">
                                    <div>
                                        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-3">Statut de la commande</p>
                                        {(() => {
                                            // Utiliser la même logique que dans OrdersTable
                                            const pourcentageLivraison = selectedOrder.pourcentage_livraison;
                                            const statutAffiche = selectedOrder.statut_calcule || selectedOrder.statut;
 
                                            // Fonction pour obtenir la configuration du statut (copiée de OrdersTable)
                                            const getStatusConfig = (status, pourcentage = null) => {
                                                const statusLower = status?.toLowerCase();
                                                const configs = {
                                                    'en_attente': { label: 'En attente', color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50' },
                                                    'en_cours': { label: 'En cours', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/50' },
                                                    'preparee': { label: 'Préparée', color: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800/50' },
                                                    'en_livraison': { label: 'En livraison', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/50' },
                                                    'livree': { label: 'Livrée', color: 'bg-blue-600 dark:bg-blue-500 text-white border-blue-700 dark:border-blue-400' },
                                                    'confirmee': { label: 'Confirmée', color: 'bg-emerald-600 dark:bg-emerald-500 text-white border-emerald-700 dark:border-emerald-400' },
                                                    'annulee': { label: 'Annulée', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/50' },
                                                    'echec': { label: 'Échec', color: 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/50' }
                                                };


                                                const config = configs[statusLower] || configs['en_attente'];

                                                // Ajouter le pourcentage au label si disponible et > 0
                                                if (pourcentage && pourcentage > 0 && pourcentage < 100) {
                                                    config.label = `${config.label} (${pourcentage}%)`;
                                                }

                                                return config;
                                            };

                                            const statusConfig = getStatusConfig(statutAffiche, pourcentageLivraison);

                                            return (
                                                <div className="flex flex-col gap-2">
                                                    <span className={`inline-flex items-center w-fit px-3 py-1.5 rounded-full text-xs font-semibold border shadow-sm ${statusConfig.color}`}>
                                                        {statusConfig.label}
                                                    </span>

                                                    {/* Barre de progression si pourcentage disponible */}
                                                    {pourcentageLivraison && pourcentageLivraison > 0 && pourcentageLivraison < 100 && (
                                                        <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2 mt-1.5 overflow-hidden">
                                                            <div
                                                                className={`h-2 rounded-full transition-all duration-300 ${statutAffiche?.toLowerCase() === 'livree' ? 'bg-blue-700 dark:bg-blue-500' :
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
                                        {selectedOrder.planification ? (
                                            <div>
                                                <p className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                                                    <span className="text-lg">📅</span> Date de Livraison Prévue
                                                </p>
                                                <p className="font-bold text-brand-700 dark:text-brand-300 text-sm bg-brand-50 dark:bg-brand-900/20 px-3 py-2 rounded-xl border border-brand-100 dark:border-brand-800/50 inline-block shadow-sm">
                                                    {new Date(selectedOrder.planification.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })} – {selectedOrder.planification.creneau}
                                                </p>
                                            </div>
                                        ) : null}
                                    </div>

                                    {/* Carte 2 : Client & Livraison */}
                                <div className="p-5 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700/50 flex flex-col transition-colors shadow-sm">
                                    <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-3">
                                        {selectedOrder.pointDeVente ? 'Point de Vente' : 'Client & Livraison'}
                                    </p>
                                    <div className="flex-1 flex flex-col justify-start">
                                        {selectedOrder.pointDeVente ? (() => {
                                            const clientInfo = getClientInfo(selectedOrder);
                                            const lat = clientInfo.latitude;
                                            const lng = clientInfo.longitude;
                                            
                                            const cleanAddress = (clientInfo.adresse || '').split('(')[0].trim();
                                            const hasCoords = lat && lng && !isNaN(lat) && !isNaN(lng);

                                            return (
                                                <>
                                                    <p className="font-bold text-slate-900 dark:text-white text-base mb-1">{clientInfo.nom}</p>
                                                    <div className="text-sm text-gray-600 dark:text-slate-400 bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm mt-2">
                                                        {hasCoords ? (
                                                            <a 
                                                                href={`https://www.google.com/maps?q=loc:${lat},${lng}`} 
                                                                target="_blank" 
                                                                rel="noopener noreferrer"
                                                                className="text-blue-600 dark:text-blue-400 hover:underline font-bold flex items-center gap-1"
                                                            >
                                                                📍 {cleanAddress || 'Ouvrir sur Maps'} (Ouvrir sur Maps)
                                                            </a>
                                                        ) : (
                                                            cleanAddress || ''
                                                        )}
                                                    </div>
                                                    {clientInfo.telephone && (
                                                        <div className="mt-4">
                                                            <p className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30 text-xs font-bold text-blue-700 dark:text-blue-400 shadow-sm">
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                                                                {clientInfo.telephone}
                                                            </p>
                                                        </div>
                                                    )}
                                                </>
                                            );
                                        })() : (
                                            <>
                                                <p className="font-bold text-slate-900 dark:text-white text-base mb-1">
                                                    {selectedOrder.adresse_livraison?.prenom} {selectedOrder.adresse_livraison?.nom}
                                                    {selectedOrder.client && <span className="ml-2 text-xs text-brand-600 dark:text-brand-400 font-bold bg-brand-50 dark:bg-brand-900/20 px-2 py-0.5 rounded-md border border-brand-100 dark:border-brand-800">@{selectedOrder.client.username}</span>}
                                                </p>
                                                <div className="text-sm text-gray-600 dark:text-slate-400 leading-relaxed bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm mt-3">
                                                    {selectedOrder.adresse_livraison?.latitude && selectedOrder.adresse_livraison?.longitude ? (
                                                        <a 
                                                            href={`https://www.google.com/maps?q=loc:${selectedOrder.adresse_livraison.latitude},${selectedOrder.adresse_livraison.longitude}`} 
                                                            target="_blank" 
                                                            rel="noopener noreferrer"
                                                            className="text-blue-600 dark:text-blue-400 hover:underline font-bold flex items-center gap-1"
                                                        >
                                                            📍 {selectedOrder.adresse_livraison.rue && selectedOrder.adresse_livraison.rue.includes('+') 
                                                                ? selectedOrder.adresse_livraison.rue 
                                                                : `${getShortPlusCode(Number(selectedOrder.adresse_livraison.latitude), Number(selectedOrder.adresse_livraison.longitude))} ${selectedOrder.adresse_livraison.gouvernorat !== 'Sélectionné sur la carte' ? selectedOrder.adresse_livraison.gouvernorat : ''}`
                                                            } (Ouvrir sur Maps)
                                                        </a>
                                                    ) : (
                                                        <>
                                                            <p>{selectedOrder.adresse_livraison?.rue}</p>
                                                            <p className="font-medium text-slate-500">{selectedOrder.adresse_livraison?.localite}, {selectedOrder.adresse_livraison?.gouvernorat}</p>
                                                        </>
                                                    )}
                                                </div>
                                                <div className="mt-4">
                                                    <p className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30 text-xs font-bold text-blue-700 dark:text-blue-400 shadow-sm">
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                                                        {selectedOrder.adresse_livraison?.telephone}
                                                    </p>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Carte 3 : Finances & Recouvrement */}
                                <div className="p-5 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700/50 flex flex-col gap-6 transition-colors shadow-sm">
                                    <div>
                                        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Montant Chargé</p>
                                        <div className="bg-white dark:bg-slate-800 px-4 py-2.5 rounded-xl border border-slate-100 dark:border-slate-700 inline-block shadow-sm">
                                            <p className="text-lg font-black text-slate-900 dark:text-white">
                                                {montantCharge.toFixed(2)} <span className="text-xs font-bold opacity-60">DT</span>
                                            </p>
                                        </div>
                                    </div>
                                    
                                    <div className="flex flex-col gap-2">
                                        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1">État du Recouvrement</p>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`px-2.5 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border shadow-sm ${globalPayStatut === 'PAYEE' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50' :
                                                    globalPayStatut === 'PARTIEL' ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50' :
                                                        'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 opacity-60'
                                                }`}>
                                                {globalPayStatut}
                                            </span>

                                            {modalPaymentMethods.length > 0 && modalPaymentMethods.map(method => (
                                                <span key={method} className="px-2.5 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-sm uppercase tracking-tight">
                                                    {method === 'ESPECES' ? '💶' : method === 'CHEQUE' ? '✍️' : method === 'VIREMENT' ? '🏦' : method === 'CARTE' ? '💳' : '💰'} {method}
                                                </span>
                                            ))}
                                        </div>
                                        <div className="mt-2 bg-white dark:bg-slate-800 px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-700 shadow-inner">
                                            <p className="text-[13px] font-black text-slate-800 dark:text-slate-200">
                                                {totalMontantRecupere.toFixed(2)} <span className="font-medium opacity-50">/ {montantLivreValide.toFixed(2)} DT</span>
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {selectedOrder.note_client && (
                                    <div className="md:col-span-3 p-5 bg-amber-50 border border-amber-200 rounded-2xl shadow-sm">
                                        <div className="flex items-center gap-2 mb-2">
                                            <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                            <p className="text-xs font-black text-amber-700 uppercase tracking-widest">Note du Client</p>
                                        </div>
                                        <p className="text-sm text-amber-900 font-bold leading-relaxed italic ml-7">
                                            "{selectedOrder.note_client}"
                                        </p>
                                    </div>
                                )}
                            </div>

                                {/* Lignes de commande */}
                                {selectedOrder.lignesCommande && selectedOrder.lignesCommande.length > 0 && (
                                    <div>
                                        <h4 className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                            <span className="w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
                                            Articles commandés
                                        </h4>

                                        {/* Vue Table (Desktop) */}
                                        <div className="hidden md:block border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 shadow-sm transition-colors">
                                            <div className="max-h-[400px] overflow-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
                                                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 border-collapse">
                                                    <thead className="bg-slate-50/50 dark:bg-slate-900/50 sticky top-0 z-10 backdrop-blur-md">
                                                        <tr>
                                                            <th colSpan="2" className="px-6 py-4 text-left text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Produit</th>
                                                            <th className="px-4 py-4 text-center text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest w-24">Quantité</th>
                                                            <th className="px-4 py-4 text-right text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest w-28">Prix Unit.</th>
                                                            <th className="px-6 py-4 text-right text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest w-32">Total (DT)</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700/50">
                                                        {selectedOrder.lignesCommande.map((ligne, idx) => {
                                                            const product = ligne.produit;
                                                            const lot = ligne.lot;
                                                            const qteReelleUnites = ligne.quantite_reellement_commandee !== undefined 
                                                                ? ligne.quantite_reellement_commandee 
                                                                : (ligne.quantite - (ligne.quantite_annulee || 0) * (lot?.quantite_unitaire || 1));
                                                            
                                                            const qteEnLots = lot && lot.quantite_unitaire 
                                                                ? Math.floor(qteReelleUnites / lot.quantite_unitaire) 
                                                                : qteReelleUnites;
                                                            
                                                            const totalLigne = qteReelleUnites * (ligne.prix_unitaire || 0);

                                                            return (
                                                                <tr key={idx} className="group hover:bg-slate-50/80 dark:hover:bg-slate-700/50 transition-all border-b border-slate-100 dark:border-slate-700/50 last:border-0">
                                                                    <td className="py-4 pl-6 pr-2 w-16">
                                                                        <div className="w-12 h-12 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl overflow-hidden shadow-sm group-hover:scale-105 transition-transform flex items-center justify-center p-1">
                                                                            {product?.image ? (
                                                                                <img src={getImageUrl(product.image)} alt={product.nom} className="w-full h-full object-contain" />
                                                                            ) : (
                                                                                <div className="w-full h-full flex items-center justify-center bg-gray-50 dark:bg-slate-800 text-gray-300 dark:text-slate-600">
                                                                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                                                    </svg>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td className="py-4 px-2">
                                                                        <div className="font-bold text-slate-900 dark:text-white text-sm leading-tight">{product?.nom || 'N/A'}</div>
                                                                        {product?.marque && (
                                                                            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 uppercase tracking-tighter">
                                                                                {product.marque.nom}
                                                                            </div>
                                                                        )}
                                                                    </td>
                                                                    <td className="px-4 py-4 text-center">
                                                                        <div className="inline-flex flex-col items-center">
                                                                            <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[11px] font-black ring-1 ring-blue-100 dark:ring-blue-800 whitespace-nowrap">
                                                                                {lot ? `${qteEnLots} ${lot.nom}` : `${qteReelleUnites} unités`}
                                                                            </span>
                                                                            {lot && (
                                                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-medium">
                                                                                    ({qteReelleUnites} unités)
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-4 py-4 text-right">
                                                                        <div className="flex flex-col items-end">
                                                                            {(() => {
                                                                                const pu = ligne.prix_unitaire || 0;
                                                                                const puOriginal = ligne.prix_unitaire_original || (product?.prix_reference && product.prix_reference > pu ? product.prix_reference : null);
                                                                                
                                                                                if (puOriginal && puOriginal > pu) {
                                                                                    return (
                                                                                        <span className="text-[10px] text-slate-400 dark:text-slate-500 line-through font-bold mb-0.5">
                                                                                            {puOriginal.toFixed(2)} DT
                                                                                        </span>
                                                                                    );
                                                                                }
                                                                                return null;
                                                                            })()}
                                                                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                                                {(ligne.prix_unitaire || 0).toFixed(2)}
                                                                                <span className="text-[10px] ml-1 opacity-50 font-normal">DT</span>
                                                                            </div>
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
                                                    : (ligne.quantite - (ligne.quantite_annulee || 0) * (lot?.quantite_unitaire || 1));
                                                
                                                const qteEnLots = lot && lot.quantite_unitaire 
                                                    ? Math.floor(qteReelleUnites / lot.quantite_unitaire) 
                                                    : qteReelleUnites;
                                                
                                                const totalLigne = qteReelleUnites * (ligne.prix_unitaire || 0);

                                                return (
                                                    <div key={idx} className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col gap-4 transition-colors">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-14 h-14 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl overflow-hidden p-1 flex-shrink-0 flex items-center justify-center shadow-sm">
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
                                                                <div className="flex flex-col items-end">
                                                                    {(() => {
                                                                        const pu = ligne.prix_unitaire || 0;
                                                                        const puOriginal = ligne.prix_unitaire_original || (product?.prix_reference && product.prix_reference > pu ? product.prix_reference : null);
                                                                        
                                                                        if (puOriginal && puOriginal > pu) {
                                                                            return (
                                                                                <span className="text-[9px] text-slate-400 line-through">
                                                                                    à {puOriginal.toFixed(2)} DT
                                                                                </span>
                                                                            );
                                                                        }
                                                                        return null;
                                                                    })()}
                                                                    <div className="text-[9px] text-slate-400 dark:text-slate-500 font-medium">
                                                                        à {(ligne.prix_unitaire || 0).toFixed(2)} DT
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Financial Summary Block - Detailed Recalculation */}
                                        <div className="mt-6 p-6 bg-slate-50/50 dark:bg-slate-100/5 rounded-[2rem] border border-slate-100 dark:border-slate-800 space-y-4 transition-colors">
                                            <div className="grid grid-cols-2 gap-y-3">
                                                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Sous-total (Hors remise)</div>
                                                <div className="text-right text-sm font-black text-slate-900 dark:text-white">{subtotalHorsRemise.toFixed(2)} <span className="text-[10px] opacity-50">DT</span></div>
                                                
                                                {economiesTotales > 0 && (
                                                    <>
                                                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">ÉCONOMIES RÉALISÉES</div>
                                                        <div className="text-right text-sm font-black text-emerald-600 dark:text-emerald-400">-{economiesTotales.toFixed(2)} <span className="text-[10px] opacity-50">DT</span></div>
                                                    </>
                                                )}

                                                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Frais de Livraison</div>
                                                <div className="text-right text-sm font-black text-slate-900 dark:text-white">
                                                    {deliveryFee === 0 ? <span className="text-emerald-500 uppercase">Offerts</span> : `${deliveryFee.toFixed(2)} DT`}
                                                </div>
                                                
                                                {promoDiscount > 0 && (
                                                    <>
                                                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Réduction Promo</div>
                                                        <div className="text-right text-sm font-black text-emerald-600 dark:text-emerald-400">-{promoDiscount.toFixed(2)} <span className="text-[10px] opacity-50">DT</span></div>
                                                    </>
                                                )}
                                                
                                                {fidelityDiscount > 0 && (
                                                    <>
                                                        <div className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest">Réduction Fidélité</div>
                                                        <div className="text-right text-sm font-black text-amber-600 dark:text-amber-400">-{fidelityDiscount.toFixed(2)} <span className="text-[10px] opacity-50">DT</span></div>
                                                    </>
                                                )}
                                            </div>

                                            <div className="pt-4 border-t border-slate-200/60 dark:border-slate-700/50">
                                                {(() => {
                                                    const hasDeliveryProgress = livraisonsAssociees.some(l =>
                                                        ['EN_COURS', 'LIVREE', 'PARTIELLE', 'ECHEC'].includes(l.statut)
                                                    );

                                                    const isTotalValid = Math.abs(calculatedFinalTotal - (selectedOrder.total || 0)) < 0.1;

                                                    return (
                                                        <div className={`p-4 rounded-2xl flex justify-between items-center text-white shadow-lg transition-all ${isTotalValid ? 'bg-blue-600 dark:bg-blue-500' : 'bg-rose-600 animate-pulse'}`}>
                                                            <div className="flex flex-col">
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-70">
                                                                        {hasDeliveryProgress ? 'Total Livré' : 'Total Commande'}
                                                                    </span>
                                                                    {isTotalValid ? (
                                                                        <span className="bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter ring-1 ring-emerald-500/30">Vérifié ✓</span>
                                                                    ) : (
                                                                        <span className="bg-white/20 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter">Écart Détecté ⚠️</span>
                                                                    )}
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
                                                                            : (selectedOrder.total || calculatedFinalTotal).toFixed(2)}
                                                                    <span className="text-xs ml-1.5 opacity-60 font-bold">DT</span>
                                                                </div>
                                                                {!isTotalValid && (
                                                                    <p className="text-[9px] opacity-70 font-bold mt-1">Calculé: {calculatedFinalTotal.toFixed(2)} DT</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                );
                                            })()}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Livraisons associées */}
                                {selectedOrder && (() => {
                                    // Filtrer les livraisons associées à cette commande
                                    const livraisonsAssociees = deliveries.filter(liv =>
                                        liv.commande?._id === selectedOrder._id ||
                                        liv.commande === selectedOrder._id
                                    );

                                    if (livraisonsAssociees.length === 0) {
                                        return (
                                            <div className="bg-gray-50 rounded-lg p-4 text-center">
                                                <p className="text-gray-500 text-sm">Aucune livraison associée à cette commande</p>
                                            </div>
                                        );
                                    }

                                    return (
                                        <div>
                                            <h4 className="font-semibold text-lg mb-3 flex items-center gap-2">
                                                Livraisons associées ({livraisonsAssociees.length})
                                            </h4>
                                            {/* Vue Table (Desktop) */}
                                            <div className="hidden md:block border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden transition-colors">
                                                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                                                    <thead className="bg-slate-50/50 dark:bg-slate-900/50">
                                                        <tr>
                                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">ID Livraison</th>
                                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Date</th>
                                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Statut</th>
                                                            <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 dark:text-slate-400">Chauffeur</th>
                                                            <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400">Montant (Valide)</th>
                                                            <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 dark:text-slate-400 w-32">Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700/50">
                                                        {livraisonsAssociees.map((livraison) => (
                                                            <tr key={livraison._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/50 transition-colors">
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
                                                                                <span className="font-semibold text-slate-900 dark:text-white">{dateStr}</span>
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
                                                                                <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${
                                                                                    livraison.statut === 'LIVREE' ? 'bg-blue-600 text-white' :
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
                                                                <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">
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
                                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 border border-blue-300 dark:border-blue-600 text-blue-700 dark:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-400 dark:hover:border-blue-500 transition-all duration-200 text-xs font-medium shadow-sm"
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
                                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                                    livraison.statut === 'LIVREE' ? 'bg-blue-600 text-white' :
                                                                    livraison.statut === 'EN_COURS' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
                                                                    livraison.statut === 'ECHEC' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' :
                                                                    'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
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
                                                                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                                                            {pct}% livré
                                                                        </span>
                                                                    ) : null;
                                                                })()}
                                                            </div>
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2 text-xs">
                                                            <div>
                                                                <p className="text-slate-500 dark:text-slate-400 font-medium uppercase text-[9px] tracking-tighter">Chauffeur</p>
                                                                <p className="font-semibold text-slate-900 dark:text-white">{livraison.voyage?.chauffeur?.utilisateur?.username || livraison.chauffeur?.utilisateur?.username || 'N/A'}</p>
                                                            </div>
                                                            <div>
                                                                <p className="text-slate-500 dark:text-slate-400 font-medium uppercase text-[9px] tracking-tighter">Montant</p>
                                                                <p className="font-bold text-blue-600 dark:text-blue-400">
                                                                    {(() => {
                                                                        if (livraison.statut === 'ECHEC') return '0.00 DT';
                                                                        const montantLiv = livraison.lignesLivraison?.reduce((sum, ligne) => {
                                                                            if (ligne.statut_produit === 'ECHEC') return sum;
                                                                            const lc = selectedOrder.lignesCommande?.find(lcmd => (lcmd.produit?._id || lcmd.produit) === (ligne.produit?._id || ligne.produit));
                                                                            const pu = lc?.prix_unitaire || ligne.produit?.prix_unitaire || 0;
                                                                            const qte = lc?.lot ? (ligne.quantite / (lc.lot.quantite_unitaire || 1)) : ligne.quantite;
                                                                            return sum + (qte * pu);
                                                                        }, 0) || 0;
                                                                        return `${montantLiv.toFixed(2)} DT`;
                                                                    })()}
                                                                </p>
                                                            </div>
                                                            <div className="col-span-2 pt-1">
                                                                <p className="text-slate-500 dark:text-slate-400 font-medium uppercase text-[9px] tracking-tighter">Date</p>
                                                                <p className="font-semibold text-slate-700 dark:text-slate-300">
                                                                    {new Date(livraison.date_creation || livraison.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            onClick={() => {
                                                                setSelectedLivraison(livraison);
                                                                setShowLivraisonDetailsModal(true);
                                                            }}
                                                            className="w-full py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-lg text-xs font-bold border border-blue-100 dark:border-blue-800/50 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors shadow-sm"
                                                        >
                                                            Voir Détails
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </>
                        );
                    })()}
                    </>
                </Modal>

                {/* Add/Edit Voyage Modal */}
                <Modal
                    isOpen={showVoyageModal}
                    onClose={() => {
                        setShowVoyageModal(false);
                        setEditingVoyage(null);
                        setNewVoyage({ chauffeur: "", camion: "", date_depart: "", date_arrivee_prevue: "", livraisons: [] });
                        setVoyageErrorMessage('');
                    }}
                    title={editingVoyage ? "Modifier le Voyage" : "Créer un Voyage"}
                    size="lg"
                    errorMessage={voyageErrorMessage}
                    onClearError={() => setVoyageErrorMessage('')}
                >
                    <form onSubmit={handleAddVoyage} className="space-y-4">
                        <div>
                            <SmartSearch
                                label="Chauffeur"
                                value={newVoyage.chauffeur}
                                onChange={(chauffeurId) => {
                                    const chauffeur = chauffeurs.find(c => c._id === chauffeurId);
                                    // Auto-sélectionner le camion assigné au chauffeur
                                    setNewVoyage({
                                        ...newVoyage,
                                        chauffeur: chauffeurId || '',
                                        camion: chauffeur?.camion_assigne?._id || chauffeur?.camion_assigne || newVoyage.camion
                                    });
                                }}
                                options={chauffeurs.filter(c => !c.isVirtual).map(chauffeur => {
                                    const isAssignedToSelectedCamion = newVoyage.camion && (chauffeur.camion_assigne?._id || chauffeur.camion_assigne)?.toString() === newVoyage.camion.toString();
                                    const isAvailable = chauffeur.statut === 'hors service';
                                    return {
                                        ...chauffeur,
                                        nom: `${chauffeur.utilisateur?.username || 'N/A'}${isAssignedToSelectedCamion ? ' ⭐' : ''}${isAvailable ? ' ✅ (Disponible)' : ' 🚚 (En voyage)'}`,
                                        isAssignedToSelectedCamion,
                                        isAvailable
                                    };
                                }).sort((a, b) => {
                                    // 1. Priorité aux chauffeurs assignés ET disponibles
                                    const aPrio = a.isAssignedToSelectedCamion && a.isAvailable;
                                    const bPrio = b.isAssignedToSelectedCamion && b.isAvailable;
                                    if (aPrio && !bPrio) return -1;
                                    if (!aPrio && bPrio) return 1;

                                    // 2. Ensuite les chauffeurs assignés (même occupés)
                                    if (a.isAssignedToSelectedCamion && !b.isAssignedToSelectedCamion) return -1;
                                    if (!a.isAssignedToSelectedCamion && b.isAssignedToSelectedCamion) return 1;

                                    return 0;
                                })}
                                placeholder="Rechercher un chauffeur..."
                                allowCreate={false}
                                required={true}
                            />

                            {/* 💡 NOUVEAU: Liste rapide des chauffeurs assignés au camion sélectionné */}
                            {newVoyage.camion && (() => {
                                const assignedDrivers = chauffeurs.filter(ch =>
                                    (ch.camion_assigne?._id || ch.camion_assigne)?.toString() === newVoyage.camion.toString()
                                );

                                if (assignedDrivers.length > 0) {
                                    return (
                                        <div className="mt-2 p-2 bg-slate-50 dark:bg-slate-900/20 rounded-xl border border-slate-200 dark:border-slate-800/50">
                                            <p className="text-[9px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-tighter mb-1.5 flex items-center gap-1">
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                Suggérés pour ce camion :
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {assignedDrivers.map(ch => {
                                                    const isSelected = newVoyage.chauffeur === ch._id.toString();
                                                    const isAvailable = ch.statut === 'hors service';
                                                    return (
                                                        <button
                                                            key={ch._id}
                                                            type="button"
                                                            onClick={() => setNewVoyage({ ...newVoyage, chauffeur: ch._id.toString() })}
                                                            className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all active:scale-95 ${isSelected
                                                                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20'
                                                                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-500 hover:bg-slate-50 dark:hover:bg-slate-700'
                                                                }`}
                                                        >
                                                            <span className={isAvailable ? 'text-emerald-500' : 'text-orange-500'}>●</span>
                                                            {ch.utilisateur?.username || 'N/A'}
                                                            {!isAvailable && <span className="opacity-50 text-[8px]">🚚</span>}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                }
                                return null;
                            })()}
                        </div>

                        <div>
                            <SmartSearch
                                label="Camion"
                                value={newVoyage.camion}
                                onChange={(camionId) => setNewVoyage({ ...newVoyage, camion: camionId || '' })}
                                options={camions.map(camion => {
                                    const chauffeur = chauffeurs.find(c => c._id === newVoyage.chauffeur);
                                    const isAssigned = (chauffeur?.camion_assigne?._id || chauffeur?.camion_assigne) === camion._id;
                                    const isInMaintenance = camion.statut === 'EN_MAINTENANCE';

                                    const dispoInfo = camionsDispoStatus[camion._id];
                                    const isOccupied = dispoInfo && !dispoInfo.disponible;

                                    let label = `${camion.immatriculation} - ${camion.capacite} kg`;
                                    if (isAssigned) label += ' ⭐ Assigné';
                                    if (isInMaintenance) label += ' 🔧 EN MAINTENANCE';
                                    if (isOccupied) {
                                        const dateDispo = dispoInfo.prochaine_dispo ? new Date(dispoInfo.prochaine_dispo).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                                        label += ` ⏳ Occupé (Dispo à ${dateDispo})`;
                                    } else if (dispoInfo?.disponible) {
                                        label += ' ✅ Disponible';
                                    }

                                    return {
                                        ...camion,
                                        nom: label,
                                        disabled: isInMaintenance || isOccupied
                                    };
                                })}
                                placeholder="Rechercher un camion..."
                                allowCreate={false}
                                required={true}
                            />
                            {newVoyage.chauffeur && (() => {
                                const chauffeur = chauffeurs.find(c => c._id === newVoyage.chauffeur);
                                const camionAssigne = camions.find(c => c._id === (chauffeur?.camion_assigne?._id || chauffeur?.camion_assigne));
                                return camionAssigne && (
                                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-1 font-medium transition-colors">
                                        💡 Camion assigné au chauffeur: <span className="font-bold">{camionAssigne.immatriculation}</span>
                                    </p>
                                );
                            })()}
                            {(() => {
                                const camionsEnMaintenance = camions.filter(c => c.statut === 'EN_MAINTENANCE');
                                return camionsEnMaintenance.length > 0 && (
                                    <p className="text-xs text-orange-600 dark:text-orange-400 mt-1 font-medium transition-colors">
                                        ⚠️ Attention : {camionsEnMaintenance.length} camion(s) en maintenance : {camionsEnMaintenance.map(c => c.immatriculation).join(', ')}
                                    </p>
                                );
                            })()}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                    Date et Heure de Départ <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="datetime-local"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                    value={newVoyage.date_depart}
                                    min={minDateTime}
                                    onChange={(e) => {
                                        const selectedDate = new Date(e.target.value);
                                        const now = new Date();
                                        if (selectedDate >= now) {
                                            setNewVoyage({ ...newVoyage, date_depart: e.target.value });
                                        }
                                    }}
                                />
                                {newVoyage.date_depart && (
                                    <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        ⌛ Début chargement prévu : <span className="font-bold text-brand-600">
                                            {new Date(new Date(newVoyage.date_depart).getTime() - voyageTimes.buffer_chargement * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                        <span className="opacity-50">(-{Math.round(voyageTimes.buffer_chargement)} min buffer)</span>
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                    Date d'Arrivée Prévue <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="datetime-local"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg p-3 cursor-not-allowed transition-colors font-medium"
                                    value={newVoyage.date_arrivee_prevue}
                                    disabled
                                />
                                <p className="text-[10px] text-brand-600 dark:text-brand-400 mt-1 flex items-center gap-1 font-semibold">
                                    ⚡ Calculé automatiquement en temps réel par satellite.
                                </p>
                                
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 transition-colors">
                                Livraisons à assigner
                            </label>
                            {editingVoyage && (
                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-500 uppercase tracking-widest bg-slate-50 dark:bg-slate-900/40 p-2 rounded-lg border border-slate-100 dark:border-slate-700 transition-colors">
                                    💡 Les livraisons déjà assignées peuvent être retirées en les décochant
                                </p>
                            )}

                            <div className="relative">
                                <SearchBar
                                    value={livraisonSearchTerm || ''}
                                    onChange={(value) => setLivraisonSearchTerm(value)}
                                    placeholder="Rechercher par code ou point de vente..."
                                />
                            </div>

                            <div className="border border-gray-200 dark:border-slate-700 rounded-xl p-2 max-h-60 overflow-y-auto bg-gray-50 dark:bg-slate-900/20 transition-colors">
                                {getLivraisonsForModal.length === 0 ? (
                                    <p className="text-gray-500 text-sm text-center py-4">
                                        Aucune livraison disponible (EN_ATTENTE et non assignée)
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {getLivraisonsForModal.map(livraison => {
                                            // Logique de détection des différents états
                                            const isFromCurrentVoyage = editingVoyage && livraison.voyage === editingVoyage._id;
                                            const isAssignedToOtherVoyage = livraison.voyage && livraison.voyage !== editingVoyage?._id;

                                            // Vérification de la sélection avec conversion en string
                                            const livraisonId = livraison._id.toString();
                                            const isSelected = newVoyage.livraisons.some(id => id.toString() === livraisonId);

                                            return (
                                                <label
                                                    key={livraison._id}
                                                    className={`flex items-start space-x-3 p-3 rounded-xl transition-all border ${isFromCurrentVoyage
                                                        ? 'bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800/50 cursor-pointer shadow-sm shadow-blue-500/10'
                                                        : isAssignedToOtherVoyage
                                                            ? 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800/50 opacity-60 cursor-not-allowed'
                                                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer'
                                                        }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        disabled={isAssignedToOtherVoyage}
                                                        onChange={(e) => {
                                                            const livraisonId = livraison._id.toString();
                                                            if (e.target.checked) {
                                                                const updateData = {
                                                                    ...newVoyage,
                                                                    livraisons: [...newVoyage.livraisons, livraisonId]
                                                                };

                                                                // 🚚 Auto-sélection / Mise à jour du camion et du chauffeur
                                                                if (livraison.camion_assigne) {
                                                                    const camId = (livraison.camion_assigne?._id || livraison.camion_assigne).toString();

                                                                    // Si le camion est différent de celui actuellement sélectionné (ou si aucun n'est sélectionné)
                                                                    if (newVoyage.camion !== camId) {
                                                                        updateData.camion = camId;

                                                                        // 👤 Mettre à jour automatiquement le chauffeur (Priorité à ceux DISPONIBLES : "hors service")
                                                                        const possibleChauffeurs = chauffeurs.filter(ch =>
                                                                            (ch.camion_assigne?._id || ch.camion_assigne)?.toString() === camId
                                                                        );

                                                                        if (possibleChauffeurs.length > 0) {
                                                                            // On cherche d'abord un chauffeur "hors service" (donc disponible pour un nouveau voyage)
                                                                            const availableChauffeur = possibleChauffeurs.find(ch => ch.statut === 'hors service') || possibleChauffeurs[0];
                                                                            updateData.chauffeur = availableChauffeur._id.toString();
                                                                        }
                                                                    }
                                                                }

                                                                setNewVoyage(updateData);
                                                            } else {
                                                                const newLivs = newVoyage.livraisons.filter(id => id.toString() !== livraisonId);
                                                                const updateData = {
                                                                    ...newVoyage,
                                                                    livraisons: newLivs
                                                                };

                                                                // 🚚 NOUVEAU: Si on décoche et que le camion du voyage était celui de cette livraison
                                                                const currentLivCamionId = (livraison.camion_assigne?._id || livraison.camion_assigne)?.toString();
                                                                if (newVoyage.camion && currentLivCamionId === newVoyage.camion) {
                                                                    // Vérifier si une AUTRE livraison sélectionnée utilise encore ce camion
                                                                    const otherUsingTruck = getLivraisonsForModal.some(l =>
                                                                        newLivs.includes(l._id.toString()) &&
                                                                        (l.camion_assigne?._id || l.camion_assigne)?.toString() === newVoyage.camion
                                                                    );
                                                                    if (!otherUsingTruck) {
                                                                        updateData.camion = "";
                                                                        updateData.chauffeur = "";
                                                                    }
                                                                }
                                                                setNewVoyage(updateData);
                                                            }
                                                        }}
                                                        className="mt-1 h-4 w-4 text-brand-600 focus:ring-brand-500 border-gray-300 dark:border-slate-600 rounded transition-colors"
                                                    />
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <div className="flex items-center space-x-2">
                                                                <span className="font-mono font-bold text-brand-600 dark:text-brand-400 text-sm">
                                                                    {getFormattedLivraisonCode(livraison)}
                                                                </span>
                                                                {isFromCurrentVoyage && (
                                                                    <div className="flex items-center gap-1.5">
                                                                        <span className="text-[9px] font-black bg-blue-600 text-white px-1.5 py-0.5 rounded uppercase tracking-tighter">
                                                                            SÉLECTIONNÉ
                                                                        </span>
                                                                        {voyageWeight > selectedCamionCapacity && (
                                                                            <button
                                                                                type="button"
                                                                                onClick={(e) => {
                                                                                    e.preventDefault();
                                                                                    e.stopPropagation();
                                                                                    handleSplitLivraison(livraisonId);
                                                                                }}
                                                                                className="p-1 bg-amber-100 text-amber-700 hover:bg-amber-200 rounded transition-colors flex items-center gap-1 group/split"
                                                                                title="Diviser pour remplir à 90% de la capacité"
                                                                            >
                                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 11-4.243 4.243 3 3 0 014.243-4.243zm0-5.758a3 3 0 11-4.243-4.243 3 3 0 014.243 4.243z" />
                                                                                </svg>
                                                                                <span className="text-[8px] font-bold">DIVISER</span>
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                )}
                                                                {livraison.camion_assigne && (
                                                                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-tighter ${(livraison.camion_assigne?._id || livraison.camion_assigne) === newVoyage.camion
                                                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                                            : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                                                                        }`}>
                                                                        🚚 {(livraison.camion_assigne?.immatriculation || 'Prévu')}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                                                                {(() => {
                                                                    const d = livraison.date_creation || livraison.createdAt;
                                                                    if (!d) return 'N/A';
                                                                    const dateObj = new Date(d);
                                                                    if (isNaN(dateObj.getTime())) return 'N/A';
                                                                    return dateObj.toLocaleDateString('fr-FR');
                                                                })()}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                                                {getClientInfo(livraison.commande).nom}
                                                            </span>
                                                            <span className="text-[10px] text-slate-400 dark:text-slate-500 px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded-md font-medium">
                                                                {livraison.lignesLivraison?.length || 0} produits
                                                            </span>
                                                        </div>
                                                    </div>
                                                </label>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                            {newVoyage.livraisons.length > 0 && (
                                <div className="space-y-2 mt-4">
                                    <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-800">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 bg-brand-100 dark:bg-brand-900/30 rounded-lg flex items-center justify-center">
                                                <svg className="w-5 h-5 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                                                </svg>
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Poids Total Estimé</p>
                                                <p className={`text-lg font-black ${voyageWeight > selectedCamionCapacity ? 'text-rose-600' : 'text-emerald-600'}`}>
                                                    {voyageWeight.toFixed(2)} kg
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Capacité Camion</p>
                                            <p className="text-lg font-black text-slate-700 dark:text-slate-200">
                                                {selectedCamionCapacity} kg
                                            </p>
                                        </div>
                                    </div>

                                    {voyageWeight > selectedCamionCapacity && (
                                        <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800/50 rounded-xl flex items-start gap-3 animate-pulse">
                                            <svg className="w-5 h-5 text-rose-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                            </svg>
                                            <div className="flex-1">
                                                <p className="text-xs font-bold text-rose-700 dark:text-rose-400">Surcharge détectée !</p>
                                                <p className="text-[10px] text-rose-600 dark:text-rose-500">Le poids total dépasse la capacité du camion de {(voyageWeight - selectedCamionCapacity).toFixed(2)} kg.</p>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const lastLivId = newVoyage.livraisons[newVoyage.livraisons.length - 1];
                                                        if (lastLivId) handleSplitLivraison(lastLivId.toString());
                                                    }}
                                                    className="mt-2 px-3 py-1.5 bg-amber-600 text-white text-[10px] font-black rounded-lg hover:bg-amber-700 transition-colors shadow-sm flex items-center gap-2 group"
                                                >
                                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 11-4.243 4.243 3 3 0 014.243-4.243zm0-5.758a3 3 0 11-4.243-4.243 3 3 0 014.243 4.243z" />
                                                    </svg>
                                                    DIVISER & OPTIMISER (90%)
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded inline-block">
                                        ✓ {newVoyage.livraisons.length} livraison(s) sélectionnée(s)
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowVoyageModal(false);
                                    setEditingVoyage(null);
                                    setNewVoyage({ chauffeur: "", camion: "", date_depart: "", date_arrivee_prevue: "", livraisons: [] });
                                    setLivraisonSearchTerm('');
                                }}
                                className="btn-secondary bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-xl px-5 py-2.5 font-medium shadow-sm transition-all focus:ring-2 focus:ring-brand-500/20"
                            >
                                Annuler
                            </button>
                            {voyageWeight > selectedCamionCapacity ? (
                                <button
                                    type="button"
                                    onClick={async () => {
                                        const lastLivId = newVoyage.livraisons[newVoyage.livraisons.length - 1];
                                        if (lastLivId) {
                                            await handleSplitLivraison(lastLivId.toString());
                                            // Le split met à jour 'deliveries', ce qui déclenche le recalcul de voyageWeight
                                        }
                                    }}
                                    className="btn-primary bg-amber-600 hover:bg-amber-700 text-white shadow-soft rounded-xl px-5 py-2.5 font-bold transition-all active:scale-95 flex items-center gap-2 animate-pulse"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 11-4.243 4.243 3 3 0 014.243-4.243zm0-5.758a3 3 0 11-4.243-4.243 3 3 0 014.243 4.243z" />
                                    </svg>
                                    DIVISER & OPTIMISER (90%)
                                </button>
                            ) : (
                                <button
                                    type="submit"
                                    className="btn-primary bg-brand-600 hover:bg-brand-700 text-white shadow-soft rounded-xl px-8 py-2.5 font-bold transition-all active:scale-95 focus:ring-4 focus:ring-brand-500/20"
                                >
                                    {editingVoyage ? "Mettre à jour" : "Créer le Voyage"}
                                </button>
                            )}
                        </div>
                    </form>
                </Modal>

                {/* Détails du Voyage Modal */}
                <Modal
                    isOpen={showVoyageDetailsModal}
                    onClose={() => setShowVoyageDetailsModal(false)}
                    title="Détails du Voyage"
                    size="xl"
                >
                    {selectedVoyage && (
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
                    )}
                </Modal>

                {/* Add/Edit Camion Modal */}
                <Modal
                    isOpen={showCamionModal}
                    onClose={() => {
                        setShowCamionModal(false);
                        setEditingCamion(null);
                        setNewCamion({ immatriculation: "", marque: "", modele: "", capacite: 0, statut: "DISPONIBLE" });
                    }}
                    title={editingCamion ? "Modifier le Camion" : "Ajouter un Camion"}
                    size="md"
                >
                    <form onSubmit={editingCamion ? handleUpdateCamion : handleAddCamion} className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                Immatriculation <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors uppercase font-mono tracking-wider"
                                placeholder="Ex: 123 TU 4567"
                                value={newCamion.immatriculation}
                                onChange={(e) => setNewCamion({ ...newCamion, immatriculation: e.target.value.toUpperCase() })}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                    Marque <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                    placeholder="Ex: Mercedes"
                                    value={newCamion.marque}
                                    onChange={(e) => setNewCamion({ ...newCamion, marque: e.target.value })}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                    Modèle <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                    placeholder="Ex: Actros"
                                    value={newCamion.modele}
                                    onChange={(e) => setNewCamion({ ...newCamion, modele: e.target.value })}
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                Capacité (kg) <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                min="0"
                                className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors font-semibold"
                                placeholder="Ex: 5000"
                                value={newCamion.capacite || ""}
                                onChange={(e) => {
                                    const val = parseInt(e.target.value);
                                    if (val >= 0 || e.target.value === "") {
                                        setNewCamion({ ...newCamion, capacite: val || 0 });
                                    }
                                }}
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                Statut <span className="text-red-500">*</span>
                            </label>
                            <select
                                className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                value={newCamion.statut}
                                onChange={(e) => setNewCamion({ ...newCamion, statut: e.target.value })}
                                disabled={editingCamion && editingCamion.statut === 'EN_COURS'}
                                required
                            >
                                <option value="DISPONIBLE">Disponible</option>
                                <option value="EN_COURS">En cours</option>
                                <option value="EN_MAINTENANCE">En maintenance</option>
                            </select>
                            {editingCamion && editingCamion.statut === 'EN_COURS' && (
                                <p className="mt-3 text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest bg-amber-50 dark:bg-amber-900/20 p-2 rounded-lg border border-amber-100 dark:border-amber-800/50 flex items-center gap-2">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                    Statut verrouillé : Voyage en cours
                                </p>
                            )}
                        </div>

                        <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowCamionModal(false);
                                    setEditingCamion(null);
                                    setNewCamion({ immatriculation: "", marque: "", modele: "", capacite: 0, statut: "DISPONIBLE" });
                                }}
                                className="btn-secondary bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-xl px-5 py-2.5 font-medium shadow-sm transition-all focus:ring-2 focus:ring-brand-500/20"
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                className="btn-primary bg-brand-600 hover:bg-brand-700 text-white shadow-soft rounded-xl px-5 py-2.5 font-medium transition-all active:scale-95"
                            >
                                {editingCamion ? "Mettre à jour" : "Créer"}
                            </button>
                        </div>
                    </form>
                </Modal>

                {/* Assign Voyage to Livraison Modal */}
                <Modal
                    isOpen={showAssignVoyageModal}
                    onClose={() => {
                        setShowAssignVoyageModal(false);
                        setSelectedLivraison(null);
                    }}
                    title="Assigner un Voyage"
                    size="md"
                >
                    <div className="space-y-4">
                        <p className="text-gray-600 dark:text-slate-400 transition-colors">
                            Sélectionnez un voyage pour la livraison <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{getFormattedLivraisonCode(selectedLivraison)}</span>
                        </p>

                        <div className="space-y-2 max-h-96 overflow-y-auto">
                            {voyages.filter(v => v.statut === 'EN_ATTENTE' || v.statut === 'EN_COURS').length > 0 ?
                                voyages.filter(v => v.statut === 'EN_ATTENTE' || v.statut === 'EN_COURS').map(voyage => (
                                    <button
                                        key={voyage._id}
                                        onClick={() => handleConfirmAssignVoyage(voyage._id)}
                                        className="w-full p-4 border border-gray-200 dark:border-slate-700 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:border-indigo-300 dark:hover:border-indigo-800 transition-all text-left bg-white dark:bg-slate-800/40 group shadow-sm hover:shadow-md"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="font-mono font-black text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{formatIdBadge(voyage, 'voyage')}</p>
                                                <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                                                    Chauffeur: <span className="font-semibold text-slate-700 dark:text-slate-300">{voyage.chauffeur?.utilisateur?.username || 'N/A'}</span>
                                                </p>
                                                <p className="text-sm text-gray-600 dark:text-slate-400">
                                                    Camion: <span className="font-semibold text-slate-700 dark:text-slate-300">{voyage.camion?.immatriculation || 'N/A'}</span>
                                                </p>
                                            </div>
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shadow-sm ${voyage.statut === 'EN_ATTENTE' ? 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800/50' :
                                                'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/50'
                                                }`}>
                                                {voyage.statut === 'EN_ATTENTE' ? 'En attente' : 'En cours'}
                                            </span>
                                        </div>
                                    </button>
                                )) : (
                                    <p className="text-center text-slate-400 dark:text-slate-500 py-10 font-medium italic">Aucun voyage disponible</p>
                                )
                            }
                        </div>

                        <div className="flex justify-end pt-5 border-t border-gray-200 dark:border-slate-700 transition-colors">
                            <button
                                onClick={() => {
                                    setShowAssignVoyageModal(false);
                                    setSelectedLivraison(null);
                                }}
                                className="btn-secondary bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-xl px-5 py-2.5 font-medium shadow-sm transition-all active:scale-95"
                            >
                                Annuler
                            </button>
                        </div>
                    </div>
                </Modal>

                {/* Add/Edit Point de Vente Modal */}
                <Modal
                    isOpen={showPointDeVenteModal}
                    onClose={() => {
                        setShowPointDeVenteModal(false);
                        setEditingPointDeVente(null);
                        setNewPointDeVente({ nom: "", adresse: "", telephone: "", email: "", responsable_nom: "", latitude: "", longitude: "" });
                    }}
                    title={editingPointDeVente ? "Modifier le Point de Vente" : "Ajouter un Point de Vente"}
                    size="md"
                >
                    <form onSubmit={editingPointDeVente ? handleUpdatePointDeVente : handleCreatePointDeVente} className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                Nom du Point de Vente <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                placeholder="Ex: Magasin Centre-Ville"
                                value={newPointDeVente.nom}
                                onChange={(e) => setNewPointDeVente({ ...newPointDeVente, nom: e.target.value })}
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                Adresse Complète <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                placeholder="Ex: 123 Avenue Habib Bourguiba, Tunis"
                                rows="3"
                                value={newPointDeVente.adresse}
                                onChange={(e) => setNewPointDeVente({ ...newPointDeVente, adresse: e.target.value })}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                    Téléphone
                                </label>
                                <input
                                    type="tel"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                    placeholder="Ex: +216 12 345 678"
                                    value={newPointDeVente.telephone}
                                    onChange={(e) => setNewPointDeVente({ ...newPointDeVente, telephone: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                    Email de Contact
                                </label>
                                <input
                                    type="email"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                    placeholder="Ex: contact@magasin.tn"
                                    value={newPointDeVente.email}
                                    onChange={(e) => setNewPointDeVente({ ...newPointDeVente, email: e.target.value })}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                Nom du Responsable
                            </label>
                            <input
                                type="text"
                                className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 transition-colors"
                                placeholder="Ex: Mohamed Ben Ali"
                                value={newPointDeVente.responsable_nom}
                                onChange={(e) => setNewPointDeVente({ ...newPointDeVente, responsable_nom: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 transition-colors">
                                Localisation sur la Carte <span className="text-red-500">*</span>
                            </label>
                            <LocationPicker
                                initialPosition={newPointDeVente.latitude && newPointDeVente.longitude ? {
                                    latitude: parseFloat(newPointDeVente.latitude),
                                    longitude: parseFloat(newPointDeVente.longitude)
                                } : null}
                                onChange={(coords) => setNewPointDeVente({
                                    ...newPointDeVente,
                                    latitude: coords.latitude.toString(),
                                    longitude: coords.longitude.toString()
                                })}
                            />
                        </div>

                        <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200 dark:border-slate-700 transition-colors">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowPointDeVenteModal(false);
                                    setEditingPointDeVente(null);
                                    setNewPointDeVente({ nom: "", adresse: "", telephone: "", email: "", responsable_nom: "", latitude: "", longitude: "" });
                                }}
                                className="btn-secondary bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-xl px-5 py-2.5 font-medium shadow-sm transition-all focus:ring-2 focus:ring-brand-500/20"
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                className="btn-primary bg-brand-600 hover:bg-brand-700 text-white shadow-soft rounded-xl px-5 py-2.5 font-medium transition-all active:scale-95"
                            >
                                {editingPointDeVente ? "Mettre à jour" : "Créer le Point de Vente"}
                            </button>
                        </div>
                    </form>
                </Modal>

                {/* Livraison Details Modal */}
                <Modal
                    isOpen={showLivraisonDetailsModal}
                    onClose={() => setShowLivraisonDetailsModal(false)}
                    title="Détails de la Livraison"
                    size="lg"
                >
                    <LivraisonDetailContent livraison={selectedLivraison} />

                </Modal>

                {/* Create Livraison Modal */}
                <CreateLivraisonModal
                    isOpen={showAddLivraisonModal}
                    onClose={() => {
                        setShowAddLivraisonModal(false);
                        setSelectedOrder(null);
                    }}
                    onSubmit={handleCreateLivraisonFromOrder}
                    preparedOrders={preparedOrders}
                    products={products}
                    preselectedOrder={selectedOrder}
                    camions={camions}
                    deliveries={deliveries}
                    chauffeurs={chauffeurs}
                />

                {/* Create Retour Modal */}
                <CreateRetourModal
                    isOpen={showCreateRetourModal}
                    onClose={() => setShowCreateRetourModal(false)}
                    onSuccess={() => {
                        setRetoursRefreshKey(prev => prev + 1);
                        setMessage("Retour créé avec succès");
                        setMessageType("success");
                    }}
                />

                {/* Retour Detail Modal */}
                <Modal
                    isOpen={showRetourDetailModal}
                    onClose={() => { setShowRetourDetailModal(false); setSelectedRetour(null); }}
                    title={`Détail Retour - ${selectedRetour?.id_formate || ''}`}
                    size="lg"
                >
                    {selectedRetour && (
                        <div className="space-y-4">
                            {/* Motif en haut */}
                            <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800/50 rounded-lg p-4 transition-colors">
                                <h4 className="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-2">Motif</h4>
                                <p className="font-bold text-gray-900 dark:text-slate-100">{(selectedRetour.motif || 'Non spécifié').replace(/^Échec de livraison:\s*/i, '')}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-gray-50 dark:bg-slate-700/50 border border-transparent dark:border-slate-600 rounded-lg p-4 transition-colors">
                                    <h4 className="text-[10px] font-bold text-gray-500 dark:text-slate-500 uppercase tracking-widest mb-2">Produit</h4>
                                    <p className="font-bold text-gray-900 dark:text-slate-100">{selectedRetour.ligneCommande?.produit?.nom || 'N/A'}</p>
                                    {selectedRetour.ligneCommande?.lot && (
                                        <p className="text-[10px] text-gray-500 dark:text-slate-400 mt-1 font-medium">Lot: {selectedRetour.ligneCommande.lot.nom}</p>
                                    )}
                                </div>
                                <div className="bg-gray-50 dark:bg-slate-700/50 border border-transparent dark:border-slate-600 rounded-lg p-4 transition-colors">
                                    <h4 className="text-[10px] font-bold text-gray-500 dark:text-slate-500 uppercase tracking-widest mb-2">Quantité</h4>
                                    <p className="font-bold text-gray-900 dark:text-slate-100">
                                        {selectedRetour.quantite_lots
                                            ? `${selectedRetour.quantite_lots} ${selectedRetour.ligneCommande?.lot?.nom || 'Lot'} (x${selectedRetour.ligneCommande?.lot?.quantite_unitaire || '?'})`
                                            : `${selectedRetour.quantite} unités`}
                                    </p>
                                </div>



                                <div className="bg-gray-50 dark:bg-slate-700/50 border border-transparent dark:border-slate-600 rounded-lg p-4 transition-colors">
                                    <h4 className="text-[10px] font-bold text-gray-500 dark:text-slate-500 uppercase tracking-widest mb-2">Remise en Stock</h4>
                                    <p className="font-bold text-gray-900 dark:text-slate-100">
                                        {selectedRetour.quantite_remise_stock || 0} / {selectedRetour.quantite} unités
                                    </p>
                                </div>
                            </div>

                            {/* Informations liées (Commande & Livraison) - Méthode Séquentielle */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Commande associée */}
                                {selectedRetour.ligneCommande?.commande && (
                                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/50 rounded-lg p-4 shadow-sm transition-colors">
                                        <h4 className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                            <div className="w-1 h-3 bg-blue-400 dark:bg-blue-500 rounded-full" />
                                            Commande Associée
                                        </h4>
                                        <div className="space-y-3">
                                            <div>
                                                <p className="text-[10px] text-gray-400 dark:text-slate-500 font-bold uppercase mb-1 transition-colors">ID Commande</p>
                                                <CodeBadge item={selectedRetour.ligneCommande.commande} type="CMD" size="sm" />
                                            </div>
                                            {(() => {
                                                const clientInfo = getClientInfo(selectedRetour.ligneCommande.commande);
                                                return (
                                                    <div>
                                                        <p className="text-[10px] text-gray-400 dark:text-slate-500 font-bold uppercase mb-0.5 transition-colors">{clientInfo.label}</p>
                                                        <p className="font-bold text-gray-900 dark:text-slate-100 text-sm transition-colors">
                                                            {clientInfo.nom}
                                                        </p>
                                                    </div>
                                                );
                                            })()}
                                            <div>
                                                <p className="text-[10px] text-gray-400 dark:text-slate-500 font-bold uppercase mb-0.5 transition-colors">Date</p>
                                                <p className="text-xs font-bold text-gray-600 dark:text-slate-400 transition-colors">
                                                    {formatDateTimeComplete(selectedRetour.ligneCommande.commande.date_creation || selectedRetour.ligneCommande.commande.createdAt)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Livraison associée */}
                                {selectedRetour.livraison && (
                                    <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800/50 rounded-lg p-4 shadow-sm transition-colors">
                                        <h4 className="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                            <div className="w-1 h-3 bg-orange-400 dark:bg-orange-500 rounded-full" />
                                            Livraison Associée
                                        </h4>
                                        <div className="space-y-3">
                                            <div>
                                                <p className="text-[10px] text-gray-400 dark:text-slate-500 font-bold uppercase mb-1 transition-colors">ID Livraison</p>
                                                <CodeBadge item={selectedRetour.livraison} type="LIV" size="sm" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-gray-400 dark:text-slate-500 font-bold uppercase mb-1.5 transition-colors">Statut Livraison</p>
                                                {(() => {
                                                    const statut = selectedRetour.livraison.statut;
                                                    const configs = {
                                                        'EN_ATTENTE': { label: 'En attente', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400', icon: '⏱' },
                                                        'EN_COURS': { label: 'En cours', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400', icon: '🚚' },
                                                        'LIVREE': { label: 'Livrée', color: 'bg-blue-600 dark:bg-blue-500 text-white', icon: '✓' },
                                                        'ECHEC': { label: 'Échec', color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400', icon: '✕' },
                                                        'ANNULEE': { label: 'Annulée', color: 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300', icon: '⊘' }
                                                    };
                                                    const config = configs[statut] || configs['EN_ATTENTE'];
                                                    return (
                                                        <span className={`px-3 py-0.5 inline-flex items-center text-[10px] leading-5 font-bold rounded-full transition-colors ${config.color}`}>
                                                            {config.icon && <span className="mr-1.5">{config.icon}</span>}
                                                            {config.label}
                                                        </span>
                                                    );
                                                })()}
                                            </div>
                                            {selectedRetour.livraison.date_livraison && (
                                                <div>
                                                    <p className="text-[10px] text-gray-400 dark:text-slate-500 font-bold uppercase mb-0.5 transition-colors">Date Livraison</p>
                                                    <p className="text-xs font-bold text-gray-600 dark:text-slate-400 transition-colors">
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
                                <div className="border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden transition-colors">
                                    <h4 className="text-xs font-bold text-gray-500 dark:text-slate-400 uppercase px-4 py-3 bg-gray-50 dark:bg-slate-900/50 transition-colors">Historique Remises en Stock</h4>
                                    <div className="divide-y divide-gray-100 dark:divide-slate-800 transition-colors">
                                        {selectedRetour.remises_stock.map((remise, idx) => (
                                            <div key={idx} className="px-4 py-3 flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                <div>
                                                    <span className="font-bold text-slate-900 dark:text-slate-100">{remise.quantite} unités</span>
                                                    {remise.commentaire && (
                                                        <span className="text-sm text-gray-500 dark:text-slate-500 ml-2">- {remise.commentaire}</span>
                                                    )}
                                                </div>
                                                <span className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest">
                                                    {new Date(remise.date_remise).toLocaleDateString('fr-FR')}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Date */}
                            <div className="text-xs text-gray-400 text-right">
                                Créé le: {new Date(selectedRetour.date_traitement || selectedRetour.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </div>
                        </div>
                    )}
                </Modal>

                {/* Remise en Stock Modal */}
                <RemiseStockModal
                    isOpen={showRemiseStockModal}
                    onClose={() => { setShowRemiseStockModal(false); setRemiseRetour(null); }}
                    retour={remiseRetour}
                    onSuccess={() => {
                        setRetoursRefreshKey(prev => prev + 1);
                        showMessage("✅ Remise en stock effectuée avec succès");
                    }}
                />

                {/* Modal de Division de Livraison */}
                <SplitLivraisonModal
                    isOpen={showSplitModal}
                    onClose={() => setShowSplitModal(false)}
                    livraison={livraisonToSplit}
                    truckCapacity={selectedCamionCapacity || 300}
                    onSplit={executeSplit}
                />

                {/* Modal Edition Client Particulier */}
                <Modal
                    isOpen={showClientEditModal}
                    onClose={() => setShowClientEditModal(false)}
                    title="Modifier Profil Client"
                    size="md"
                >
                    {selectedClient && (
                        <form onSubmit={handleUpdateClient} className="space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Nom complet</label>
                                <input
                                    type="text"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3"
                                    value={selectedClient.fullname || ''}
                                    onChange={(e) => setSelectedClient({...selectedClient, fullname: e.target.value})}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Email</label>
                                <input
                                    type="email"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3"
                                    value={selectedClient.email || ''}
                                    onChange={(e) => setSelectedClient({...selectedClient, email: e.target.value})}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Téléphone</label>
                                <input
                                    type="text"
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3"
                                    value={selectedClient.phone || ''}
                                    onChange={(e) => setSelectedClient({...selectedClient, phone: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Loyalty Level</label>
                                <select
                                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3"
                                    value={selectedClient.loyaltyLevel || 'Bronze'}
                                    onChange={(e) => setSelectedClient({...selectedClient, loyaltyLevel: e.target.value})}
                                >
                                    <option value="Bronze">Bronze</option>
                                    <option value="Silver">Silver</option>
                                    <option value="Gold">Gold</option>
                                    <option value="Platinum">Platinum</option>
                                </select>
                            </div>
                            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={() => setShowClientEditModal(false)}
                                    className="px-4 py-2 text-gray-700 dark:text-slate-200"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-brand-600 text-white rounded-lg font-bold"
                                >
                                    Enregistrer
                                </button>
                            </div>
                        </form>
                    )}
                </Modal>
            </div>
        </div>
    );
}
