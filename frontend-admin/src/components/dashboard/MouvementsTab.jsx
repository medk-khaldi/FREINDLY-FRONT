import React, { useState, useEffect, useCallback, useMemo } from "react";
import { getAllMouvements, getMouvementStats } from "../../services/mouvementService";
import { getAllUsers } from "../../services/userservice";
import SmartSearch from "../common/SmartSearch";
import { formatIdBadge } from "../../utils/idFormatter";
import { getImageUrl } from "../../utils/imageUtils";
import { 
    ArrowDownTrayIcon, 
    ArrowUpTrayIcon, 
    ArrowPathIcon, 
    AdjustmentsHorizontalIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    CubeIcon,
    ArchiveBoxIcon
} from "@heroicons/react/24/outline";

// Fonction pour formater les commentaires et remplacer les IDs MongoDB bruts
const formatCommentaire = (commentaire) => {
    if (!commentaire) return "-";
    
    // Remplacer les IDs MongoDB bruts (24 caractères hexadécimaux) par le format professionnel
    let formatted = commentaire;
    
    // Pattern pour détecter les IDs MongoDB

    
    // Remplacer les IDs de voyage
    formatted = formatted.replace(/voyage #([0-9a-f]{24})/gi, (match, id) => {
        return `voyage ${formatIdBadge(id, 'voyage')}`;
    });
    
    // Remplacer les IDs de commande
    formatted = formatted.replace(/commande #([0-9a-f]{24})/gi, (match, id) => {
        return `commande ${formatIdBadge(id, 'commande')}`;
    });
    
    // Remplacer les IDs de livraison au début
    formatted = formatted.replace(/^Livraison #([0-9a-f]{24})/i, (match, id) => {
        return `Livraison ${formatIdBadge(id, 'livraison')}`;
    });
    
    return formatted;
};

// Fonction pour gérer le pluriel des noms de lots
const pluralizeLot = (nomLot, nombre) => {
    if (nombre <= 1) return nomLot;
    
    // Règles de pluriel en français
    const nomLower = nomLot.toLowerCase();
    
    // Déjà au pluriel
    if (nomLower.endsWith('s') || nomLower.endsWith('x')) {
        return nomLot;
    }
    
    // Cas spéciaux
    if (nomLower.endsWith('au') || nomLower.endsWith('eu')) {
        return nomLot + 'x';
    }
    
    // Règle générale: ajouter 's'
    return nomLot + 's';
};

const TYPE_CONFIG = {
    ENTREE: { label: "Entrée", bg: "bg-emerald-100 dark:bg-emerald-900/30", text: "text-emerald-800 dark:text-emerald-300", dot: "bg-emerald-500" },
    SORTIE: { label: "Sortie", bg: "bg-red-100 dark:bg-red-900/30", text: "text-red-800 dark:text-red-300", dot: "bg-red-500" },
    RETOUR: { label: "Retour", bg: "bg-blue-100 dark:bg-blue-900/30", text: "text-blue-800 dark:text-blue-300", dot: "bg-blue-500" },
    AJUSTEMENT: { label: "Ajustement", bg: "bg-amber-100 dark:bg-amber-900/30", text: "text-amber-800 dark:text-amber-300", dot: "bg-amber-500" },   
    RESERVATION: { label: "Réservation", bg: "bg-purple-100 dark:bg-purple-900/40", text: "text-purple-800 dark:text-purple-300", dot: "bg-purple-500" },
    LIBERATION: { label: "Libération", bg: "bg-emerald-100 dark:bg-emerald-900/30", text: "text-emerald-800 dark:text-emerald-300", dot: "bg-emerald-500" },
    PAIEMENT: { label: "Paiement", bg: "bg-indigo-100 dark:bg-indigo-900/30", text: "text-indigo-800 dark:text-indigo-300", dot: "bg-indigo-500" },
};

function TypeBadge({ type }) {
    const cfg = TYPE_CONFIG[type] || { label: type, bg: "bg-slate-100", text: "text-slate-700", dot: "bg-slate-400" };
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
            {cfg.label}
        </span>
    );
}

export default function MouvementsTab({ hideHeader = false }) {
    const [mouvements, setMouvements] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

    // Filters
    const [filterType, setFilterType] = useState("");
    const [filterDateDebut, setFilterDateDebut] = useState("");
    const [filterDateFin, setFilterDateFin] = useState("");
    const [filterReference, setFilterReference] = useState("");
    const [filterUtilisateur, setFilterUtilisateur] = useState(""); // Nouveau filtre utilisateur (nom/username)
    const [page, setPage] = useState(1);
    const [isTableView, setIsTableView] = useState(true);
    const [users, setUsers] = useState([]); // Liste pour l'auto-complétion
    const [expandedBatches, setExpandedBatches] = useState(new Set()); // IDs des batches développés

    // Regrouper les mouvements par batch_id
    const displayMouvements = useMemo(() => {
        const grouped = [];
        const batches = new Map();

        mouvements.forEach(mv => {
            if (mv.batch_id) {
                if (!batches.has(mv.batch_id)) {
                    const batchEntry = {
                        ...mv,
                        _id: `batch-${mv.batch_id}`, // ID stable pour le rendu
                        isBatch: true,
                        items: [mv]
                    };
                    batches.set(mv.batch_id, batchEntry);
                    grouped.push(batchEntry);
                } else {
                    batches.get(mv.batch_id).items.push(mv);
                }
            } else {
                grouped.push(mv);
            }
        });
        return grouped;
    }, [mouvements]);

    const toggleBatch = (batchId) => {
        const newExpanded = new Set(expandedBatches);
        if (newExpanded.has(batchId)) {
            newExpanded.delete(batchId);
        } else {
            newExpanded.add(batchId);
        }
        setExpandedBatches(newExpanded);
    };

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const today = new Date();
            const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            
            const statsDateDebut = filterDateDebut || (!filterDateDebut && !filterDateFin ? todayStr : undefined);
            const statsDateFin = filterDateFin || (!filterDateDebut && !filterDateFin ? todayStr : undefined);

            const [data, statsData] = await Promise.all([
                getAllMouvements({
                    type: filterType || undefined,
                    dateDebut: filterDateDebut || undefined,
                    dateFin: filterDateFin || undefined,
                    reference: filterReference || undefined,
                    utilisateur: filterUtilisateur || undefined,
                    page,
                    limit: 20,
                }),
                getMouvementStats({
                    dateDebut: statsDateDebut,
                    dateFin: statsDateFin,
                    utilisateur: filterUtilisateur || undefined,
                }),
            ]);
            setMouvements(data.data || []);
            setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
            setStats(statsData);
        } catch (err) {
            setError("Erreur de chargement: " + (err.response?.data?.message || err.message));
        } finally {
            setLoading(false);
        }
    }, [filterType, filterDateDebut, filterDateFin, filterReference, filterUtilisateur, page]);

    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const usersList = await getAllUsers();
                setUsers(usersList.filter(u => !u.isDeleted && u.username !== 'superviseur')); 
            } catch (err) {
                console.error("Erreur chargement utilisateurs:", err);
            }
        };
        loadInitialData();
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleFilterReset = () => {
        setFilterType("");
        setFilterDateDebut("");
        setFilterDateFin("");
        setFilterReference("");
        setFilterUtilisateur("");
        setPage(1);
    };

    const statCards = [
        { 
            label: "Entrées", 
            type: "ENTREE", 
            color: "from-emerald-500 to-emerald-600", 
            icon: ArrowDownTrayIcon,
            iconBg: "bg-emerald-100",
            iconColor: "text-emerald-600"
        },
        { 
            label: "Sorties", 
            type: "SORTIE", 
            color: "from-red-500 to-red-600", 
            icon: ArrowUpTrayIcon,
            iconBg: "bg-red-100",
            iconColor: "text-red-600"
        },
        { 
            label: "Retours", 
            type: "RETOUR", 
            color: "from-blue-500 to-blue-600", 
            icon: ArrowPathIcon,
            iconBg: "bg-blue-100",
            iconColor: "text-blue-600"
        },
        { 
            label: "Ajust.", 
            type: "AJUSTEMENT", 
            color: "from-amber-500 to-amber-600", 
            icon: AdjustmentsHorizontalIcon,
            iconBg: "bg-amber-100",
            iconColor: "text-amber-600"
        },
    ];

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header Section - Premium Design */}
            {!hideHeader && (
                <div className="relative mb-6 sm:mb-10 p-4 sm:p-7 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
                    {/* Decorative subtle background accents */}
                    <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-brand-500/5 dark:bg-brand-400/10 rounded-full blur-3xl"></div>
                    <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-emerald-500/5 dark:bg-emerald-400/10 rounded-full blur-2xl"></div>
                    
                    <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="flex items-center gap-5">
                            <div className="h-14 w-14 bg-brand-50 dark:bg-brand-900/30 rounded-2xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800/50 shadow-sm ring-8 ring-brand-500/5 transition-transform hover:scale-105">
                                <ArrowPathIcon className="w-7 h-7 sm:w-8 sm:h-8" />
                            </div>
                            <div>
                                <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight transition-colors">
                                    Historique des Mouvements
                                </h1>
                                <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.2em] mt-1 transition-colors">
                                    Administration Logistique
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Stats Cards */}
            {stats && (
                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        Métriques {filterUtilisateur ? "de l'utilisateur" : "Globales"} : {(!filterDateDebut && !filterDateFin) ? <span className="text-brand-600 bg-brand-50 px-2 py-0.5 rounded-md">Aujourd'hui</span> : <span>Période sélectionnée</span>}
                        {filterUtilisateur && (
                            <span className="ml-1 text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-md">
                                {users.find(u => u.username === filterUtilisateur) 
                                    ? `${users.find(u => u.username === filterUtilisateur).nom || ''} ${users.find(u => u.username === filterUtilisateur).prenom || ''}`.trim() || filterUtilisateur
                                    : filterUtilisateur}
                            </span>
                        )}
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {statCards.map(({ label, type, color, icon: Icon, iconBg, iconColor }) => {
                        const s = stats[type] || { count: 0, totalQuantite: 0 };
                        return (
                            <div key={type} className={`bg-gradient-to-br ${color} rounded-2xl p-5 text-white shadow-md`}>
                                <div className="flex items-center justify-between mb-3">
                                    <div className={`${iconBg} rounded-xl p-2.5`}>
                                        <Icon className={`w-6 h-6 ${iconColor}`} />
                                    </div>
                                    <span className="text-xs font-semibold bg-white/20 px-2 py-0.5 rounded-full">{s.count} opér.</span>
                                </div>
                                <p className="text-3xl font-bold">{(s.totalQuantite || 0).toLocaleString("fr-FR")}</p>
                                <p className="text-sm mt-1 text-white/80 font-medium">{label} (unités)</p>
                            </div>
                        );
                    })}
                </div>
                </div>
            )}

            {/* Filters */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-soft p-5 transition-colors">
                <div className="flex flex-wrap gap-4 items-end">
                    <div className="flex-1 min-w-[160px]">
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider transition-colors">Type</label>
                        <select
                            value={filterType}
                            onChange={e => { setFilterType(e.target.value); setPage(1); }}
                            className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 focus:border-transparent transition bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                        >
                            <option value="">Tous les types</option>
                            {Object.entries(TYPE_CONFIG).map(([k, v]) => (
                                <option key={k} value={k}>{v.label}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1 min-w-[180px]">
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider transition-colors">
                            Recherche par ID
                            <span className="ml-1 text-[10px] font-normal text-slate-400 normal-case"></span>
                        </label>
                        <input
                            type="text"
                            value={filterReference}
                            onChange={e => { setFilterReference(e.target.value); setPage(1); }}
                            placeholder="Ex: CMD-0001, LIV-0001-01..."
                            className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 focus:border-transparent transition bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                        />
                    </div>
                    <div className="flex-1 min-w-[200px]">
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider transition-colors">Utilisateur</label>
                        <SmartSearch
                            value={filterUtilisateur}
                            onChange={(val) => { setFilterUtilisateur(val); setPage(1); }}
                            options={users.map(u => ({
                                ...u,
                                fullName: `${u.nom || ''} ${u.prenom || ''}`.trim() || u.username,
                                displayName: u.username + (u.nom || u.prenom ? ` (${u.nom || ''} ${u.prenom || ''})` : '')
                            }))}
                            placeholder="Rechercher un utilisateur..."
                            displayField="displayName"
                            valueField="username"
                            allowCreate={false}
                            className="text-sm"
                        />
                    </div>
                    <div className="flex-1 min-w-[160px]">
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider transition-colors">Date début</label>
                        <input
                            type="date"
                            value={filterDateDebut}
                            onChange={e => { 
                                setFilterDateDebut(e.target.value); 
                                // Si date fin existe et est inférieure à la nouvelle date début, la réinitialiser
                                if (filterDateFin && e.target.value && e.target.value > filterDateFin) {
                                    setFilterDateFin('');
                                }
                                setPage(1); 
                            }}
                            max={filterDateFin || undefined}
                            className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 focus:border-transparent transition bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                        />
                    </div>
                    <div className="flex-1 min-w-[160px]">
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider transition-colors">Date fin</label>
                        <input
                            type="date"
                            value={filterDateFin}
                            onChange={e => { setFilterDateFin(e.target.value); setPage(1); }}
                            min={filterDateDebut || undefined}
                            className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 focus:border-transparent transition bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                        />
                    </div>
                    <button
                        onClick={handleFilterReset}
                        className="px-4 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-sm font-medium rounded-xl transition-colors"
                    >
                        Réinitialiser
                    </button>

                    {/* View Toggle - Hidden on Mobile */}
                    <div className="hidden md:flex bg-gray-100 dark:bg-slate-700 rounded-xl p-1 border border-slate-200 dark:border-slate-600">
                        <button
                            onClick={() => setIsTableView(false)}
                            className={`p-1.5 rounded-lg transition-all ${!isTableView ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                            title="Vue Cartes"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                            </svg>
                        </button>
                        <button
                            onClick={() => setIsTableView(true)}
                            className={`p-1.5 rounded-lg transition-all ${isTableView ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
                            title="Vue Tableau"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-soft overflow-hidden transition-colors">
                {error && (
                    <div className="p-4 bg-red-50 border-b border-red-100 text-red-700 text-sm font-medium">{error}</div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center h-48">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-4 border-brand-600" />
                    </div>
                ) : mouvements.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-slate-400">
                        <svg className="w-12 h-12 mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <p className="font-medium">Aucun mouvement trouvé</p>
                        <p className="text-xs mt-1">Les mouvements apparaîtront ici après création de commandes, livraisons ou retours.</p>
                    </div>
                ) : (
                    <>
                        {/* Unified View for Mobile and Desktop */}
                        <div className={`${isTableView ? 'md:hidden' : ''} p-4 bg-slate-50/50 dark:bg-slate-900/10`}>
                            {/* Card View */}
                            <div className={`grid grid-cols-1 ${!isTableView ? 'md:grid-cols-2 xl:grid-cols-3' : ''} gap-4`}>
                                {displayMouvements.map((mv) => {
                                    const isPositive = ["ENTREE", "RETOUR", "LIBERATION"].includes(mv.type);
                                    const dateObj = mv.date_mouvement ? new Date(mv.date_mouvement) : null;
                                    const dateStr = dateObj ? dateObj.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) : '-';
                                    const timeStr = dateObj ? dateObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '-';

                                    const isRetour = mv.type === "RETOUR";
                                    const colorClass = isRetour ? "text-blue-600" : isPositive ? "text-emerald-600" : mv.type === "AJUSTEMENT" ? "text-amber-600" : "text-red-600";
                                    const borderClass = mv.isBatch ? "border-l-blue-500 bg-blue-50/10 dark:bg-blue-900/10" : "border-l-brand-500";

                                    if (mv.isBatch) {
                                        const isExpanded = expandedBatches.has(mv.batch_id);
                                        return (
                                            <div key={`card-batch-${mv._id}`} className={`dashboard-card p-5 space-y-4 hover:shadow-xl transition-all duration-300 border-l-4 ${borderClass}`}>
                                                <div className="flex items-start justify-between">
                                                    <div className="flex flex-col">
                                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{dateStr} à {timeStr}</span>
                                                        <TypeBadge type={mv.type} />
                                                    </div>
                                                    <div className="text-right">
                                                        <button 
                                                            onClick={() => toggleBatch(mv.batch_id)}
                                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-600 dark:text-blue-400 rounded-lg border border-blue-100 dark:border-blue-800 font-semibold text-xs transition-colors shadow-sm"
                                                        >
                                                            <CubeIcon className="w-4 h-4" />
                                                            <span>{mv.items.length} produits</span>
                                                            {isExpanded ? <ChevronUpIcon className="w-3 h-3" /> : <ChevronDownIcon className="w-3 h-3" />}
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="py-3 border-y border-slate-100 dark:border-slate-700/50">
                                                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                                        <ArchiveBoxIcon className="w-4 h-4 text-slate-400" />
                                                        Opération en masse
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{mv.items.length} éléments modifiés en lot</p>
                                                </div>

                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-500">
                                                            {mv.utilisateur?.username?.charAt(0).toUpperCase() || 'S'}
                                                        </div>
                                                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{mv.utilisateur?.username || 'Système'}</span>
                                                    </div>
                                                </div>

                                                {isExpanded && (
                                                    <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-700/50 space-y-3">
                                                        {mv.items.map((item) => {
                                                            const prod = item.stock?.produit;
                                                            const stockId = item.stock ? (
                                                                item.stock.id_formate || 
                                                                (item.stock.numero_stock ? `STK-${item.stock.numero_stock.toString().padStart(4, '0')}` : null) ||
                                                                formatIdBadge(item.stock._id, 'stock')
                                                            ) : null;
                                                            
                                                            return (
                                                                <div key={`mobile-item-${item._id}`} className="flex flex-col gap-2 p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <div className="flex items-center gap-2 min-w-0">
                                                                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-900 flex-shrink-0 border border-slate-100 dark:border-slate-700">
                                                                                {prod?.image ? (
                                                                                    <img src={getImageUrl(prod.image)} alt="" className="w-full h-full object-cover" />
                                                                                ) : (
                                                                                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                                                        <CubeIcon className="w-4 h-4" />
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                            <div className="min-w-0">
                                                                                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{prod?.nom}</p>
                                                                                <p className="text-[10px] text-slate-500 truncate">{prod?.marque?.nom || 'Sans marque'}</p>
                                                                            </div>
                                                                        </div>
                                                                        {stockId && (
                                                                            <span className="text-[9px] font-mono font-semibold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30 px-1.5 py-0.5 rounded border border-brand-100 dark:border-brand-800/50 flex-shrink-0">
                                                                                {stockId.startsWith('#') ? stockId : `#${stockId}`}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <div className="flex items-center gap-1.5 mt-1">
                                                                        <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 px-1.5 py-0.5 rounded border border-emerald-100 dark:border-emerald-800/50">
                                                                            +{item.quantite}u
                                                                        </span>
                                                                        {item.lot_info?.nom_lot && (
                                                                            <span className="text-[10px] font-medium text-slate-400 bg-slate-50 dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-100 dark:border-slate-800">
                                                                                {item.lot_info.nom_lot}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    }

                                    // Carte normale pour un seul mouvement
                                    const produit = mv.stock?.produit;
                                    return (
                                        <div key={`card-${mv._id}`} className={`dashboard-card p-5 space-y-4 hover:shadow-xl transition-all duration-300 border-l-4 ${borderClass}`}>
                                            <div className="flex items-start justify-between">
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{dateStr} à {timeStr}</span>
                                                    <TypeBadge type={mv.type} />
                                                </div>
                                                <div className="text-right">
                                                    <span className={`text-xl font-black ${colorClass}`}>
                                                        {mv.type !== "RETOUR" ? (isPositive ? "+" : "-") : ""}{mv.quantite}
                                                    </span>
                                                    <p className="text-[10px] font-bold text-slate-400 uppercase">unités</p>
                                                </div>
                                            </div>

                                            <div className="py-3 border-y border-slate-100 dark:border-slate-700/50">
                                                <p className="text-sm font-bold text-slate-800 dark:text-slate-100 line-clamp-1">
                                                    {produit?.nom || (mv.type === 'RESERVATION' || mv.type === 'LIBERATION' ? "Commande groupée" : mv.type === 'PAIEMENT' ? "Règlement facture" : "-")}
                                                </p>
                                                {produit?.marque?.nom && (
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">{produit.marque.nom}</p>
                                                )}
                                            </div>

                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-500">
                                                        {mv.utilisateur?.username?.charAt(0).toUpperCase() || 'S'}
                                                    </div>
                                                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{mv.utilisateur?.username || 'Système'}</span>
                                                </div>
                                                <div className="text-[10px]">
                                                    {(() => {
                                                        const getBadgeColors = (type) => {
                                                            switch(type) {
                                                                case "ENTREE":
                                                                case "LIBERATION":
                                                                    return "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800";
                                                                case "AJUSTEMENT":
                                                                    return "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800";
                                                                case "SORTIE":
                                                                    return "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800";
                                                                case "RETOUR":
                                                                    return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800";
                                                                case "RESERVATION":
                                                                    return "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-800";
                                                                case "TRANSFERT":
                                                                    return "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800";
                                                                case "PAIEMENT":
                                                                    const isModif = mv.commentaire?.toLowerCase().includes('modification');
                                                                    const isRemb = mv.commentaire?.toLowerCase().includes('remboursement');
                                                                    if (isRemb) return "bg-rose-100 text-rose-700 border-rose-300 font-black shadow-sm dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800";
                                                                    return isModif 
                                                                        ? "bg-yellow-400/20 text-yellow-700 border-yellow-400 font-bold dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800" 
                                                                        : "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800";
                                                                default:
                                                                    return "bg-slate-100 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700";
                                                            }
                                                        };
                                                        const badgeColors = getBadgeColors(mv.type);
                                                        
                                                        if (mv.reference_formatee) {
                                                            return (
                                                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded font-mono border ${badgeColors}`}>
                                                                    {mv.reference_formatee}
                                                                </span>
                                                            );
                                                        }
                                                        if ((mv.type === "ENTREE" || mv.type === "AJUSTEMENT") && mv.stock) {
                                                            const stockId = mv.stock.id_formate || 
                                                                           (mv.stock.numero_stock ? `STK-${mv.stock.numero_stock.toString().padStart(4, '0')}` : null) ||
                                                                           formatIdBadge(mv.stock._id, 'stock');
                                                            return (
                                                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded font-mono border ${badgeColors}`}>
                                                                    {stockId}
                                                                </span>
                                                            );
                                                        }
                                                        if (mv.reference_type && mv.reference) {
                                                            const refType = mv.reference_type === "Livraison" ? "livraison" :
                                                                mv.reference_type === "Commande" ? "commande" :
                                                                    mv.reference_type === "Voyage" ? "voyage" :
                                                                        mv.reference_type === "Retour" ? "retour" :
                                                                            mv.reference_type.toLowerCase();
                                                            return (
                                                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded font-mono border ${badgeColors}`}>
                                                                    {formatIdBadge(String(mv.reference), refType)}
                                                                </span>
                                                            );
                                                        }
                                                        return <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded text-slate-600 dark:text-slate-300">-</span>;
                                                    })()}
                                                </div>
                                            </div>

                                            {mv.commentaire && (
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 italic line-clamp-2 bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                                                    {formatCommentaire(mv.commentaire)}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Desktop Table View */}
                        <div className={`hidden ${isTableView ? 'md:block' : ''} overflow-x-auto border-t border-slate-100 dark:border-slate-700`}>
                            <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700 transition-colors">
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-slate-900/50 transition-colors">
                                        <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize transition-colors">Date</th>
                                        <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize transition-colors">Type</th>
                                        <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize transition-colors">Produit</th>
                                        <th className="px-5 py-3 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize transition-colors">Quantité</th>
                                        <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize transition-colors">Utilisateur</th>
                                        <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize transition-colors">Référence</th>
                                        <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize transition-colors">Commentaire</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50 dark:divide-slate-700 transition-colors">
                                    {displayMouvements.map((mv, idx) => {
                                        const produit = mv.stock?.produit;
                                        const isPositive = ["ENTREE", "RETOUR", "LIBERATION"].includes(mv.type);
                                        const showSign = mv.type !== "RETOUR"; // Ne pas afficher de signe pour les retours
                                        const isExpanded = expandedBatches.has(mv.batch_id);
                                        
                                        return (
                                            <React.Fragment key={mv._id}>
                                                <tr className={`transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-700/30 ${idx % 2 === 0 ? "" : "bg-slate-50/30 dark:bg-slate-800/50"} ${mv.isBatch ? 'cursor-pointer' : ''}`} onClick={() => mv.isBatch && toggleBatch(mv.batch_id)}>
                                                    <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300 transition-colors duration-150 whitespace-nowrap">
                                                        {mv.date_mouvement
                                                            ? new Date(mv.date_mouvement).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })
                                                            : "-"}
                                                    </td>
                                                    <td className="px-5 py-3.5">
                                                        <TypeBadge type={mv.type} />
                                                    </td>
                                                    <td className="px-5 py-3.5">
                                                        {mv.isBatch ? (
                                                            <div className="flex items-center gap-2">
                                                                <button 
                                                                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-600 dark:text-blue-400 rounded-lg border border-blue-100 dark:border-blue-800 transition-all font-semibold text-xs group whitespace-nowrap shadow-sm"
                                                                >
                                                                    <CubeIcon className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                                                    <span>{mv.items.length} produits</span>
                                                                    {isExpanded ? <ChevronUpIcon className="w-3 h-3" /> : <ChevronDownIcon className="w-3 h-3" />}
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div>
                                                                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 transition-colors truncate max-w-[250px]" title={produit?.nom || ""}>
                                                                    {produit?.nom || 
                                                                    (mv.type === 'RESERVATION' || mv.type === 'LIBERATION' ? "Plusieurs produits (Commande)" : 
                                                                    mv.type === 'PAIEMENT' ? "Règlement de facture" : "-")}
                                                                </p>
                                                                {produit?.marque?.nom && (
                                                                    <p className="text-xs text-slate-400 dark:text-slate-400 transition-colors truncate max-w-[200px]" title={produit.marque.nom}>{produit.marque.nom}</p>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <div className="flex flex-col items-end">
                                                        {(() => {
                                                            if (mv.lot_info && (mv.lot_info.nombre_lots > 0 || mv.lot_info.reste_unites > 0)) {
                                                                const { nombre_lots, nom_lot, quantite_unitaire, reste_unites } = mv.lot_info;
                                                                const nomPluriel = pluralizeLot(nom_lot, nombre_lots);
                                                                
                                                                if (nombre_lots > 0 && reste_unites > 0) {
                                                                    return (
                                                                        <span className={`text-sm font-bold ${mv.type === "RETOUR" ? "text-blue-600" : isPositive ? "text-emerald-600" : mv.type === "AJUSTEMENT" ? "text-amber-600" : "text-red-600"}`}>
                                                                            {showSign ? (mv.type === "AJUSTEMENT" ? "→" : isPositive ? "+" : "-") : ""}
                                                                            {nombre_lots} {nomPluriel}(X{quantite_unitaire}) + {reste_unites}u
                                                                        </span>
                                                                    );
                                                                }
                                                                else if (nombre_lots > 0) {
                                                                    return (
                                                                        <span className={`text-sm font-bold ${mv.type === "RETOUR" ? "text-blue-600" : isPositive ? "text-emerald-600" : mv.type === "AJUSTEMENT" ? "text-amber-600" : "text-red-600"}`}>
                                                                            {showSign ? (mv.type === "AJUSTEMENT" ? "→" : isPositive ? "+" : "-") : ""}
                                                                            {nombre_lots} {nomPluriel}(X{quantite_unitaire})
                                                                        </span>
                                                                    );
                                                                }
                                                                else if (reste_unites > 0) {
                                                                    return (
                                                                        <>
                                                                            <span className={`text-sm font-bold ${mv.type === "RETOUR" ? "text-blue-600" : isPositive ? "text-emerald-600" : mv.type === "AJUSTEMENT" ? "text-amber-600" : "text-red-600"}`}>
                                                                                {showSign ? (mv.type === "AJUSTEMENT" ? "→" : isPositive ? "+" : "-") : ""}
                                                                                {reste_unites}
                                                                            </span>
                                                                            <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-tighter">unités</span>
                                                                        </>
                                                                    );
                                                                }
                                                            }
                                                            
                                                            // Priorité 2: Fallback sur le commentaire (anciens mouvements)
                                                            const lotMatch = mv.commentaire?.match(/\[(.*?)\]/);
                                                            if (lotMatch) {
                                                                return (
                                                                    <span className={`text-sm font-bold ${mv.type === "RETOUR" ? "text-blue-600" : isPositive ? "text-emerald-600" : mv.type === "AJUSTEMENT" ? "text-amber-600" : "text-red-600"}`}>
                                                                        {showSign ? (mv.type === "AJUSTEMENT" ? "→" : isPositive ? "+" : "-") : ""}{lotMatch[1]}
                                                                    </span>
                                                                );
                                                            }
                                                            
                                                            // Priorité 3: Affichage simple en unités
                                                            return (
                                                                <>
                                                                    <span className={`text-sm font-bold ${mv.type === "RETOUR" ? "text-blue-600" : isPositive ? "text-emerald-600" : mv.type === "AJUSTEMENT" ? "text-amber-600" : "text-red-600"}`}>
                                                                        {showSign ? (mv.type === "AJUSTEMENT" ? "→" : isPositive ? "+" : "-") : ""}{mv.quantite?.toLocaleString("fr-FR")}
                                                                    </span>
                                                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-tighter">unités</span>
                                                                </>
                                                            );
                                                        })()}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 text-sm text-slate-600 dark:text-slate-300 transition-colors duration-150">
                                                    {mv.utilisateur?.username || <span className="text-slate-300 dark:text-slate-600 italic">Système</span>}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs">
                                                    {(() => {
                                                        // Déterminer les couleurs selon le type de mouvement
                                                        const getBadgeColors = (type) => {
                                                            switch(type) {
                                                                case "ENTREE":
                                                                case "LIBERATION":
                                                                    return "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800";
                                                                case "AJUSTEMENT":
                                                                    return "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800";
                                                                case "SORTIE":
                                                                    return "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800";
                                                                case "RETOUR":
                                                                    return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800";
                                                                case "RESERVATION":
                                                                    return "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-800";
                                                                case "TRANSFERT":
                                                                    return "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800";
                                                                case "PAIEMENT":
                                                                    const isModif = mv.commentaire?.toLowerCase().includes('modification');
                                                                    const isRemb = mv.commentaire?.toLowerCase().includes('remboursement');
                                                                    if (isRemb) return "bg-rose-100 text-rose-700 border-rose-300 font-black shadow-sm dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800";
                                                                    return isModif 
                                                                        ? "bg-yellow-400/20 text-yellow-700 border-yellow-400 font-bold dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800" 
                                                                        : "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800";
                                                                default:
                                                                    return "bg-slate-100 text-slate-600 dark:text-slate-300 transition-colors duration-150 border-slate-200 dark:border-slate-700";
                                                            }
                                                        };
                                                        
                                                        const badgeColors = getBadgeColors(mv.type);
                                                        
                                                        // Priorité 1: Utiliser reference_formatee du backend (nouveau système)
                                                        if (mv.reference_formatee) {
                                                            return (
                                                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded font-mono border ${badgeColors}`}>
                                                                    {mv.reference_formatee}
                                                                </span>
                                                            );
                                                        }
                                                        
                                                        // Priorité 2: Pour ENTREE et AJUSTEMENT, afficher l'ID du stock (nouveau système)
                                                        if ((mv.type === "ENTREE" || mv.type === "AJUSTEMENT") && mv.stock) {
                                                            // Utiliser id_formate du stock si disponible (nouveau système)
                                                            const stockId = mv.stock.id_formate || 
                                                                           (mv.stock.numero_stock ? `STK-${mv.stock.numero_stock.toString().padStart(4, '0')}` : null) ||
                                                                           formatIdBadge(mv.stock._id, 'stock'); // Fallback ancien système
                                                            
                                                            return (
                                                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded font-mono border ${badgeColors}`}>
                                                                    {stockId}
                                                                </span>
                                                            );
                                                        }
                                                        
                                                        // Priorité 3: Fallback sur l'ancien système (pour compatibilité)
                                                        if (mv.reference_type && mv.reference) {
                                                            const refType = mv.reference_type === "Livraison" ? "livraison" :
                                                                mv.reference_type === "Commande" ? "commande" :
                                                                    mv.reference_type === "Voyage" ? "voyage" :
                                                                        mv.reference_type === "Retour" ? "retour" :
                                                                            mv.reference_type.toLowerCase();
                                                            return (
                                                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded font-mono border ${badgeColors}`}>
                                                                    {formatIdBadge(String(mv.reference), refType)}
                                                                </span>
                                                            );
                                                        }
                                                        return "-";
                                                    })()}
                                                </td>
                                                <td className="px-5 py-3.5 text-sm text-slate-500 dark:text-slate-400 max-w-[250px] whitespace-normal leading-relaxed">
                                                        {formatCommentaire(mv.commentaire)}
                                                    </td>
                                                </tr>
                                                
                                                {/* Expanded Batch Detail View (Desktop) */}
                                                {mv.isBatch && isExpanded && (
                                                    <tr className="bg-slate-50/50 dark:bg-slate-900/30 border-b border-slate-100 dark:border-slate-800">
                                                        <td colSpan={7} className="px-8 py-6">
                                                            <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                                                <div className="flex items-center gap-3">
                                                                    <ArchiveBoxIcon className="w-5 h-5 text-slate-400" />
                                                                    <h5 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Détails de l'opération en masse</h5>
                                                                    <div className="h-px flex-1 bg-slate-100 dark:bg-slate-800"></div>
                                                                    <span className="text-xs font-medium text-slate-400 bg-white dark:bg-slate-800 px-2 py-1 rounded border border-slate-100 dark:border-slate-700 shadow-sm">
                                                                        {mv.items.length} produits concernés
                                                                    </span>
                                                                </div>
                                                                
                                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                                                    {mv.items.map((item) => {
                                                                        const prod = item.stock?.produit;
                                                                        const stockId = item.stock ? (
                                                                            item.stock.id_formate || 
                                                                            (item.stock.numero_stock ? `STK-${item.stock.numero_stock.toString().padStart(4, '0')}` : null) ||
                                                                            formatIdBadge(item.stock._id, 'stock')
                                                                        ) : null;
                                                                        
                                                                        return (
                                                                            <div key={item._id} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md hover:border-blue-100 dark:hover:border-blue-900/50 transition-all group">
                                                                                <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-900 flex-shrink-0 border border-slate-100 dark:border-slate-700 group-hover:scale-105 transition-transform">
                                                                                    {prod?.image ? (
                                                                                        <img src={getImageUrl(prod.image)} alt="" className="w-full h-full object-cover" />
                                                                                    ) : (
                                                                                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                                                            <CubeIcon className="w-6 h-6" />
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                                <div className="flex-1 min-w-0">
                                                                                    <div className="flex items-center justify-between gap-1.5 mb-0.5">
                                                                                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate leading-tight">{prod?.nom}</p>
                                                                                        {stockId && (
                                                                                            <span className="text-[10px] font-mono font-semibold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30 px-1.5 py-0.5 rounded border border-brand-100 dark:border-brand-800/50 flex-shrink-0">
                                                                                                {stockId.startsWith('#') ? stockId : `#${stockId}`}
                                                                                            </span>
                                                                                        )}
                                                                                    </div>
                                                                                    <p className="text-[11px] text-slate-500 truncate mb-1">{prod?.marque?.nom || 'Sans marque'}</p>
                                                                                    <div className="flex items-center gap-1.5">
                                                                                        <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 px-1.5 py-0.5 rounded border border-emerald-100 dark:border-emerald-800/50">
                                                                                            +{item.quantite}u
                                                                                        </span>
                                                                                        {item.lot_info?.nom_lot && (
                                                                                            <span className="text-[10px] font-medium text-slate-400 bg-slate-50 dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-100 dark:border-slate-800">
                                                                                                {item.lot_info.nom_lot}
                                                                                            </span>
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {pagination.totalPages > 1 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-0 px-5 py-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 transition-colors">
                                <p className="text-sm text-slate-500 dark:text-slate-400 text-center sm:text-left">
                                    <span className="font-semibold text-slate-700 dark:text-slate-300">{pagination.total}</span> mouvement(s) au total
                                </p>
                                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                                    <button
                                        onClick={() => setPage(p => Math.max(1, p - 1))}
                                        disabled={page <= 1}
                                        className="flex-1 sm:flex-none px-4 py-2 sm:py-1.5 text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl sm:rounded-lg disabled:opacity-40 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm text-center"
                                    >
                                        ← Préc.
                                    </button>
                                    <div className="flex items-center justify-center px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm whitespace-nowrap">
                                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                            {page}
                                        </span>
                                        <span className="text-sm font-medium text-slate-400 mx-1">
                                            /
                                        </span>
                                        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                            {pagination.totalPages}
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                                        disabled={page >= pagination.totalPages}
                                        className="flex-1 sm:flex-none px-4 py-2 sm:py-1.5 text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl sm:rounded-lg disabled:opacity-40 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm text-center"
                                    >
                                        Suiv. →
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
