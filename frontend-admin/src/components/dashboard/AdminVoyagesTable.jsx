import { useState, useMemo } from 'react';
import { TruckIcon, MapPinIcon, CalendarIcon, ClockIcon, UserIcon, ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/outline';
import { formatDateTimeComplete } from '../../utils/dateFormatter';
import { getFormattedVoyageCode } from '../../utils/codeUtils';
import SearchBar from '../common/SearchBar';
import FilterModal from '../common/FilterModal';
import SmartSearch from '../common/SmartSearch';

const AdminVoyagesTable = ({ voyages, onViewDetails, chauffeurs = [], camions = [] }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showFilterModal, setShowFilterModal] = useState(false);
    const [sortOrder, setSortOrder] = useState('desc'); // 'desc' = plus récent en premier, 'asc' = plus ancien en premier
    
    // États temporaires pour le modal
    const [tempFilterStatus, setTempFilterStatus] = useState('all');
    const [tempFilterChauffeur, setTempFilterChauffeur] = useState('');
    const [tempFilterCamion, setTempFilterCamion] = useState('');
    const [tempFilterDateDebut, setTempFilterDateDebut] = useState('');
    const [tempFilterDateFin, setTempFilterDateFin] = useState('');
    
    // États appliqués
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterChauffeur, setFilterChauffeur] = useState('');
    const [filterCamion, setFilterCamion] = useState('');
    const [filterDateDebut, setFilterDateDebut] = useState('');
    const [filterDateFin, setFilterDateFin] = useState('');
    const [page, setPage] = useState(1);
    const itemsPerPage = 20;

    const hasActiveFilters = filterStatus !== 'all' || filterChauffeur || 
                          filterCamion || filterDateDebut || filterDateFin;

    const handleOpenFilter = () => {
        // Copier les filtres actuels dans les états temporaires
        setTempFilterStatus(filterStatus);
        setTempFilterChauffeur(filterChauffeur);
        setTempFilterCamion(filterCamion);
        setTempFilterDateDebut(filterDateDebut);
        setTempFilterDateFin(filterDateFin);
        setShowFilterModal(true);
    };

    const handleApplyFilters = () => {
        setFilterStatus(tempFilterStatus);
        setFilterChauffeur(tempFilterChauffeur);
        setFilterCamion(tempFilterCamion);
        setFilterDateDebut(tempFilterDateDebut);
        setFilterDateFin(tempFilterDateFin);
        setPage(1); // Reset to page 1
        setShowFilterModal(false);
    };

    const handleResetFilters = () => {
        setTempFilterStatus('all');
        setTempFilterChauffeur('');
        setTempFilterCamion('');
        setTempFilterDateDebut('');
        setTempFilterDateFin('');
    };

    const handleClearAllFilters = () => {
        setSearchTerm('');
        setFilterStatus('all');
        setFilterChauffeur('');
        setFilterCamion('');
        setFilterDateDebut('');
        setFilterDateFin('');
        setPage(1); // Reset to page 1
    };

    const filteredVoyages = useMemo(() => {
        const filtered = voyages.filter(voyage => {
            const matchesSearch = 
                voyage.chauffeur?.utilisateur?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                voyage.camion?.immatriculation?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                getFormattedVoyageCode(voyage).toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus = filterStatus === 'all' || voyage.statut === filterStatus;
            const matchesChauffeur = !filterChauffeur || voyage.chauffeur?._id === filterChauffeur;
            const matchesCamion = !filterCamion || voyage.camion?._id === filterCamion;
            
            // Filtre par date
            let matchesDate = true;
            if (filterDateDebut || filterDateFin) {
                if (voyage.date_depart) {
                    const voyageDate = new Date(voyage.date_depart);
                    
                    if (filterDateDebut) {
                        // "YYYY-MM-DD" -> Local Date 00:00:00
                        const [y, m, d] = filterDateDebut.split('-').map(Number);
                        const filterDateDebut_obj = new Date(y, m - 1, d, 0, 0, 0, 0);
                        if (voyageDate < filterDateDebut_obj) {
                            matchesDate = false;
                        }
                    }
                    
                    if (filterDateFin) {
                        // "YYYY-MM-DD" -> Local Date 23:59:59
                        const [y, m, d] = filterDateFin.split('-').map(Number);
                        const filterDateFin_obj = new Date(y, m - 1, d, 23, 59, 59, 999);
                        if (voyageDate > filterDateFin_obj) {
                            matchesDate = false;
                        }
                    }
                } else {
                    matchesDate = false;
                }
            }

            return matchesSearch && matchesStatus && matchesChauffeur && matchesCamion && matchesDate;
        });

        const sorted = [...filtered].sort((a, b) => {
            const numA = a.numero_voyage || 0;
            const numB = b.numero_voyage || 0;
            return sortOrder === 'desc' ? numB - numA : numA - numB;
        });

        return sorted;
    }, [voyages, searchTerm, filterStatus, filterChauffeur, filterCamion, filterDateDebut, filterDateFin, sortOrder]);

    // Pagination logic
    const totalPages = Math.ceil(filteredVoyages.length / itemsPerPage);
    const paginatedVoyages = useMemo(() => {
        const start = (page - 1) * itemsPerPage;
        return filteredVoyages.slice(start, start + itemsPerPage);
    }, [filteredVoyages, page]);

    const getStatusBadge = (statut) => {
        switch (statut) {
            case 'EN_ATTENTE':
                return <span className="px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 rounded-full border border-blue-200 dark:border-blue-800/50">En attente</span>;
            case 'EN_COURS':
                return <span className="px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/30 rounded-full border border-amber-200 dark:border-amber-800/50">En cours</span>;
            case 'TERMINE':
                return <span className="px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 rounded-full border border-emerald-200 dark:border-emerald-800/50">Terminé</span>;
            case 'ANNULE':
                return <span className="px-3 py-1 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/30 rounded-full border border-red-200 dark:border-red-800/50">Annulé</span>;
            default:
                return <span className="px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700">Inconnu</span>;
        }
    };

    const getProgressPercentage = (voyage) => {
        if (!voyage.livraisons || voyage.livraisons.length === 0) {
            return 0;
        }

        const firstLivraison = voyage.livraisons[0];
        if (typeof firstLivraison === 'string' || (firstLivraison && !firstLivraison.statut)) {
            return 0;
        }

        const livraisonsNonAnnulees = voyage.livraisons.filter(liv => liv.statut !== 'ANNULEE');

        if (livraisonsNonAnnulees.length === 0) {
            return 0;
        }

        const completedDeliveries = livraisonsNonAnnulees.filter(liv =>
            liv.statut === 'LIVREE' || liv.statut === 'CONFIRMEE'
        );

        const progress = Math.round((completedDeliveries.length / livraisonsNonAnnulees.length) * 100);

        return progress;
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                    <SearchBar
                        value={searchTerm}
                        onChange={(val) => { setSearchTerm(val); setPage(1); }}
                        placeholder="Rechercher par chauffeur, camion ou code voyage..."
                    />
                </div>
                
                <div className="flex items-center gap-2">
                    {/* Bouton de filtrage avancé */}
                    <button
                        onClick={handleOpenFilter}
                        className={`inline-flex items-center gap-2 px-4 py-2 border rounded-xl transition-all duration-200 shadow-sm ${
                            hasActiveFilters 
                            ? 'bg-brand-50 dark:bg-brand-900/30 border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300' 
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                        }`}
                    >
                        <svg className={`w-5 h-5 ${hasActiveFilters ? 'text-brand-500' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                        </svg>
                        <span className="text-sm font-semibold">Filtres</span>
                        {hasActiveFilters && (
                            <span className="flex items-center justify-center w-5 h-5 text-[10px] font-bold text-white bg-brand-500 rounded-full">
                                { [filterStatus !== 'all', !!filterChauffeur, !!filterCamion, !!filterDateDebut, !!filterDateFin].filter(Boolean).length }
                            </span>
                        )}
                    </button>

                    {/* Tri */}
                    <button
                        onClick={() => { setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc'); setPage(1); }}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all font-semibold text-sm shadow-sm"
                    >
                        {sortOrder === 'desc' ? <ArrowDownIcon className="w-4 h-4" /> : <ArrowUpIcon className="w-4 h-4" />}
                        <span className="hidden sm:inline">{sortOrder === 'desc' ? 'Plus récent' : 'Plus ancien'}</span>
                    </button>

                    {/* Réinitialiser si filtres actifs */}
                    {hasActiveFilters && (
                        <button
                            onClick={handleClearAllFilters}
                            className="p-2 text-slate-400 hover:text-rose-500 transition-colors"
                            title="Effacer tous les filtres"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    )}
                </div>
            </div>

            {/* Modal de Filtrage */}
            <FilterModal
                isOpen={showFilterModal}
                onClose={() => setShowFilterModal(false)}
                onApply={handleApplyFilters}
                onReset={handleResetFilters}
                title="Filtrer les Voyages"
            >
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">Statut</label>
                        <select 
                            value={tempFilterStatus}
                            onChange={(e) => setTempFilterStatus(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 transition-all text-slate-900 dark:text-slate-100"
                        >
                            <option value="all">Tous les statuts</option>
                            <option value="EN_ATTENTE">En attente</option>
                            <option value="EN_COURS">En cours</option>
                            <option value="TERMINE">Terminé</option>
                            <option value="ANNULE">Annulé</option>
                        </select>
                    </div>

                    <div>
                        <SmartSearch
                            label="Chauffeur"
                            value={tempFilterChauffeur}
                            onChange={(value) => setTempFilterChauffeur(value || '')}
                            options={chauffeurs?.filter(c => !c.isVirtual).map(chauffeur => ({
                                ...chauffeur,
                                nom: chauffeur.utilisateur?.username || 'N/A'
                            })) || []}
                            placeholder="Rechercher un chauffeur..."
                            allowCreate={false}
                        />
                    </div>

                    <div>
                        <SmartSearch
                            label="Camion"
                            value={tempFilterCamion}
                            onChange={(value) => setTempFilterCamion(value || '')}
                            options={camions?.map(camion => ({
                                ...camion,
                                nom: `${camion.immatriculation} - ${camion.capacite} kg (${camion.statut})`
                            })) || []}
                            placeholder="Rechercher un camion..."
                            allowCreate={false}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">Date début</label>
                            <input 
                                type="date"
                                value={tempFilterDateDebut}
                                onChange={(e) => setTempFilterDateDebut(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 transition-all text-slate-900 dark:text-slate-100"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">Date fin</label>
                            <input 
                                type="date"
                                value={tempFilterDateFin}
                                onChange={(e) => setTempFilterDateFin(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 transition-all text-slate-900 dark:text-slate-100"
                            />
                        </div>
                    </div>
                </div>
            </FilterModal>

            {/* Voyages Table */}
            <div className="bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 transition-colors">
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                        <thead className="bg-slate-50 dark:bg-slate-900/50">
                            <tr>
                                <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-32">Voyage</th>
                                <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-36">Chauffeur</th>
                                <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-36">Camion</th>
                                <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-28">Livraisons</th>
                                <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-28">Progression</th>
                                <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-24">Statut</th>
                                <th className="px-4 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-48">Dates</th>
                                <th className="px-4 py-4 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-28">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700">
                            {paginatedVoyages.length > 0 ? paginatedVoyages.map((voyage) => {
                                const progress = getProgressPercentage(voyage);
                                return (
                                    <tr key={voyage._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors duration-150 group">
                                        <td className="px-4 py-4 whitespace-nowrap w-32">
                                            <div className="inline-flex items-center px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-lg font-mono font-semibold text-sm border border-indigo-200 dark:border-indigo-800 shadow-sm">
                                                {getFormattedVoyageCode(voyage)}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap w-36">
                                            <div className="flex items-center">
                                                 <div className="h-8 w-8 rounded-full bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 dark:text-amber-400 font-bold text-sm border border-amber-100 dark:border-amber-800/50 transition-colors">
                                                     <UserIcon className="w-4 h-4" />
                                                 </div>
                                                 <div className="ml-3">
                                                     <div className="flex flex-col">
                                                         <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                                             {voyage.chauffeur?.utilisateur?.username || 'Non assigné'}
                                                         </div>
                                                         {(voyage.chauffeur?.isDeleted || voyage.chauffeur?.utilisateur?.isDeleted) && (
                                                             <span className="inline-flex mt-0.5 px-1.5 py-0.5 text-[10px] uppercase font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50 rounded w-fit">
                                                                 Archivé
                                                             </span>
                                                         )}
                                                     </div>
                                                 </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap w-36">
                                            <div className="flex items-center">
                                                <TruckIcon className="w-5 h-5 text-slate-400 mr-2" />
                                                 <div className="flex flex-col">
                                                     <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                                         {voyage.camion?.immatriculation || 'Non assigné'}
                                                     </div>
                                                     <div className="text-[10px] text-slate-500 truncate">
                                                       {voyage.camion?.id_formate && `${voyage.camion.id_formate} • `}{voyage.camion?.marque} {voyage.camion?.modele}
                                                     </div>
                                                     {voyage.camion?.isDeleted && (
                                                         <span className="inline-flex mt-0.5 px-1.5 py-0.5 text-[10px] uppercase font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50 rounded w-fit">
                                                             Archivé
                                                         </span>
                                                     )}
                                                 </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap w-28">
                                            <div className="text-sm font-medium text-slate-900 dark:text-slate-100 transition-colors">
                                                {voyage.livraisons?.length || 0} livraison(s)
                                            </div>
                                            <div className="text-xs text-slate-500">
                                                {(() => {
                                                    if (!voyage.livraisons || voyage.livraisons.length === 0) return '0 terminée(s)';

                                                    const livraisonsNonAnnulees = voyage.livraisons.filter(liv => liv.statut !== 'ANNULEE');
                                                    const livraisonsTerminees = livraisonsNonAnnulees.filter(liv => liv.statut === 'LIVREE' || liv.statut === 'CONFIRMEE');

                                                    return `${livraisonsTerminees.length}/${livraisonsNonAnnulees.length} terminée(s)`;
                                                })()}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap w-28">
                                            <div className="flex items-center">
                                                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 mr-2">
                                                    <div
                                                        className={`h-2 rounded-full transition-all duration-300 ${progress === 100 ? 'bg-emerald-500' :
                                                            progress > 50 ? 'bg-amber-500' :
                                                                progress > 0 ? 'bg-blue-500' : 'bg-slate-300 dark:bg-slate-600'
                                                            }`}
                                                        style={{ width: `${progress}%` }}
                                                    ></div>
                                                </div>
                                                <span className={`text-xs font-medium min-w-[3rem] ${progress === 0 ? 'text-slate-400' : 'text-slate-600 dark:text-slate-400'
                                                    }`}>
                                                    {progress}%
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap w-24">
                                            {getStatusBadge(voyage.statut)}
                                        </td>
                                        <td className="px-4 py-4 w-48">
                                            <div className="text-xs text-slate-500">
                                                <div className="mb-1">
                                                    Départ: {(() => {
                                                        const dateDepart = voyage.date_depart_reelle || voyage.date_depart;
                                                        if (!dateDepart) return 'Non défini';

                                                        const formatted = formatDateTimeComplete(dateDepart);
                                                        const isReal = voyage.date_depart_reelle;

                                                        return (
                                                            <span className={isReal ? 'text-emerald-600 font-medium' : ''}>
                                                                {formatted} {isReal ? '(réel)' : '(prévu)'}
                                                            </span>
                                                        );
                                                    })()}
                                                </div>
                                                <div>
                                                    Arrivée: {(() => {
                                                        const dateArrivee = voyage.date_arrivee_reelle || voyage.date_arrivee_prevue;
                                                        if (!dateArrivee) return 'Non défini';

                                                        const formatted = formatDateTimeComplete(dateArrivee);
                                                        const isReal = voyage.date_arrivee_reelle;

                                                        return (
                                                            <span className={isReal ? 'text-emerald-600 font-medium' : ''}>
                                                                {formatted} {isReal ? '(réel)' : '(prévu)'}
                                                            </span>
                                                        );
                                                    })()}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap text-right text-sm w-28">
                                            <button
                                                onClick={() => onViewDetails(voyage)}
                                                className="inline-flex items-center px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-800 hover:text-blue-800 dark:hover:text-blue-200 rounded-lg font-medium transition-colors text-sm border border-blue-200 dark:border-blue-800 shadow-sm"
                                            >
                                                Voir détails
                                            </button>
                                        </td>
                                    </tr>
                                );
                            }) : (
                                <tr>
                                    <td colSpan="8" className="px-6 py-16 text-center">
                                        <TruckIcon className="h-16 w-16 text-slate-200 dark:text-slate-700 mx-auto mb-4 transition-colors" />
                                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 transition-colors">Aucun voyage</h3>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 transition-colors">Aucun voyage ne correspond aux critères de recherche.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-4 px-4 pb-4">
                {paginatedVoyages.length > 0 ? paginatedVoyages.map((voyage) => {
                    const progress = getProgressPercentage(voyage);
                    const dateDepart = voyage.date_depart_reelle || voyage.date_depart;
                    return (
                        <div key={voyage._id} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 space-y-4">
                            <div className="flex justify-between items-start">
                                <div className="px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-lg font-mono font-bold text-xs border border-indigo-200 dark:border-indigo-800">
                                    {getFormattedVoyageCode(voyage)}
                                </div>
                                {getStatusBadge(voyage.statut)}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">Chauffeur</p>
                                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                        {voyage.chauffeur?.utilisateur?.username || 'Non assigné'}
                                    </p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">Camion</p>
                                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                        {voyage.camion?.immatriculation || 'Non assigné'}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-slate-500">Progression</span>
                                    <span className="font-bold text-slate-900 dark:text-slate-100">{progress}%</span>
                                </div>
                                <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5">
                                    <div 
                                        className={`h-1.5 rounded-full ${progress === 100 ? 'bg-emerald-500' : 'bg-brand-500'}`}
                                        style={{ width: `${progress}%` }}
                                    ></div>
                                </div>
                            </div>

                            <div className="pt-2 border-t border-slate-50 dark:border-slate-700 flex justify-between items-center">
                                <div className="flex items-center text-xs text-slate-500">
                                    <CalendarIcon className="w-4 h-4 mr-1" />
                                    {dateDepart ? formatDateTimeComplete(dateDepart) : 'Date non définie'}
                                </div>
                                <button
                                    onClick={() => onViewDetails(voyage)}
                                    className="px-4 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-800 rounded-lg text-xs font-bold border border-blue-200 dark:border-blue-800 shadow-sm transition-colors"
                                >
                                    Détails
                                </button>
                            </div>
                        </div>
                    );
                }) : (
                    <div className="py-12 text-center bg-white dark:bg-slate-800 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                        <p className="text-sm text-slate-500">Aucun voyage trouvé</p>
                    </div>
                )}
            </div>

                {/* Pagination UI */}
                {totalPages > 1 && (
                    <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 transition-colors">
                        <div className="text-sm text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">{filteredVoyages.length}</span> voyage(s) au total
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm font-medium text-slate-700 dark:text-slate-300"
                            >
                                ← Préc.
                            </button>
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 px-2 min-w-[3rem] text-center">
                                {page} / {totalPages}
                            </span>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm font-medium text-slate-700 dark:text-slate-300"
                            >
                                Suiv. →
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminVoyagesTable;