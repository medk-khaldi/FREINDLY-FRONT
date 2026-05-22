import React, { useState, useMemo } from 'react';
import { UserIcon, EnvelopeIcon, PhoneIcon, TrophyIcon, ShieldCheckIcon, ShieldExclamationIcon, PencilSquareIcon, TrashIcon, CalendarDaysIcon } from '@heroicons/react/24/outline';
import SearchBar from '../common/SearchBar';

const ClientsListTable = ({ clients, onToggleStatus, onEditClient }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterLevel, setFilterLevel] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [page, setPage] = useState(1);
    const itemsPerPage = 10;

    const filteredClients = useMemo(() => {
        return clients.filter(client => {
            const fullName = `${client.nom} ${client.prenom}`.toLowerCase();
            const matchesSearch = !searchTerm || 
                fullName.includes(searchTerm.toLowerCase()) ||
                client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                client.telephone?.includes(searchTerm);
            
            const matchesLevel = filterLevel === 'all' || client.niveau === filterLevel;
            const matchesStatus = filterStatus === 'all' || 
                (filterStatus === 'active' ? client.isActive : !client.isActive);
            
            return matchesSearch && matchesLevel && matchesStatus;
        });
    }, [clients, searchTerm, filterLevel, filterStatus]);

    const totalPages = Math.ceil(filteredClients.length / itemsPerPage);
    const paginatedClients = filteredClients.slice((page - 1) * itemsPerPage, page * itemsPerPage);

    const getLevelBadge = (level) => {
        switch(level) {
            case 'GOLD': return <span className="text-amber-600 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-400 px-2.5 py-0.5 rounded-full text-[10px] font-black border border-amber-200 dark:border-amber-800/50 uppercase tracking-wider">GOLD</span>;
            case 'SILVER': return <span className="text-slate-600 bg-slate-50 dark:bg-slate-700/50 dark:text-slate-400 px-2.5 py-0.5 rounded-full text-[10px] font-black border border-slate-200 dark:border-slate-600 uppercase tracking-wider">SILVER</span>;
            case 'BRONZE': return <span className="text-orange-600 bg-orange-50 dark:bg-orange-900/30 dark:text-orange-400 px-2.5 py-0.5 rounded-full text-[10px] font-black border border-orange-200 dark:border-orange-800/50 uppercase tracking-wider">BRONZE</span>;
            default: return <span className="text-slate-500 bg-slate-50 dark:bg-slate-800 dark:text-slate-400 px-2.5 py-0.5 rounded-full text-[10px] font-black border border-slate-200 dark:border-slate-700 uppercase tracking-wider">{level || 'NC'}</span>;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white dark:bg-slate-800 p-4 rounded-3xl shadow-soft dark:shadow-2xl border border-slate-100 dark:border-slate-700 transition-all">
                <div className="max-w-md w-full">
                    <SearchBar 
                        value={searchTerm} 
                        onChange={setSearchTerm} 
                        placeholder="Rechercher un client (Nom, Email, Tel)..." 
                    />
                </div>
                
                <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                    <select 
                        value={filterLevel}
                        onChange={(e) => setFilterLevel(e.target.value)}
                        className="flex-1 lg:flex-none px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-300 focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all outline-none"
                    >
                        <option value="all">Tous les Niveaux</option>
                        <option value="GOLD">Gold</option>
                        <option value="SILVER">Silver</option>
                        <option value="BRONZE">Bronze</option>
                    </select>

                    <select 
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="flex-1 lg:flex-none px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-300 focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all outline-none"
                    >
                        <option value="all">Tous les Statuts</option>
                        <option value="active">Actifs</option>
                        <option value="inactive">Inactifs</option>
                    </select>

                    <div className="hidden sm:flex px-4 py-2.5 rounded-2xl bg-brand-50 dark:bg-brand-900/20 border border-brand-100 dark:border-brand-800/50 text-xs font-black text-brand-700 dark:text-brand-400 uppercase tracking-widest items-center gap-2 shadow-sm">
                        <span className="w-2 h-2 bg-brand-500 rounded-full animate-pulse"></span>
                        {filteredClients.length} Clients
                    </div>
                </div>
            </div>

            {/* Vue Table (Desktop) */}
            <div className="hidden md:block bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-premium dark:shadow-2xl border border-slate-100 dark:border-slate-700 overflow-hidden transition-all">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700 text-left">
                        <thead className="bg-slate-50/50 dark:bg-slate-900/50 uppercase tracking-[0.2em] text-[10px] font-black text-slate-400">
                            <tr>
                                <th className="px-8 py-5">Client Particulier</th>
                                <th className="px-6 py-5">Fidélité</th>
                                <th className="px-6 py-5">Commandes</th>
                                <th className="px-6 py-5">Date d'inscription</th>
                                <th className="px-6 py-5">Statut</th>
                                <th className="px-8 py-5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {paginatedClients.map((client) => (
                                <tr key={client._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/50 transition-colors group">
                                    <td className="px-8 py-5">
                                        <div className="flex items-center">
                                            <div className="h-12 w-12 bg-white dark:bg-slate-700 rounded-2xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-slate-100 dark:border-slate-600 mr-4 shadow-sm group-hover:scale-110 transition-transform duration-300">
                                                <UserIcon className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <div className="text-sm font-black text-slate-900 dark:text-white group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">{client.nom} {client.prenom}</div>
                                                <div className="flex flex-col gap-0.5">
                                                    <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold flex items-center gap-1">
                                                        <EnvelopeIcon className="w-3 h-3" />
                                                        {client.email}
                                                    </div>
                                                    {client.telephone && (
                                                        <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold flex items-center gap-1">
                                                            <PhoneIcon className="w-3 h-3" />
                                                            {client.telephone}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5">
                                        <div className="flex flex-col gap-1.5 items-start">
                                            {getLevelBadge(client.niveau)}
                                            <div className="flex items-center gap-1 text-xs font-black text-slate-700 dark:text-slate-300">
                                                <TrophyIcon className="w-3.5 h-3.5 text-amber-500" />
                                                {client.pointsFidelite || 0} <span className="text-[10px] text-slate-400 uppercase">pts</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5">
                                        <div className="space-y-1">
                                            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Total Commandes</span>
                                            <span className="text-sm font-black text-slate-900 dark:text-white">{client.nombreCommandes || 0} cmd(s)</span>
                                            <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500">{(client.totalDepense || 0).toLocaleString()} DT</div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5">
                                        <div className="flex items-center text-xs font-bold text-slate-600 dark:text-slate-400">
                                            <CalendarDaysIcon className="w-4 h-4 text-slate-400 dark:text-slate-500 mr-2" />
                                            {new Date(client.createdAt).toLocaleDateString()}
                                        </div>
                                    </td>
                                    <td className="px-6 py-5">
                                        {client.isActive ? (
                                            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-500 text-[10px] font-black uppercase tracking-wider bg-emerald-50 dark:bg-emerald-900/30 px-2.5 py-1 rounded-lg border border-emerald-100 dark:border-emerald-800/50">
                                                <ShieldCheckIcon className="w-3.5 h-3.5" />
                                                Actif
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-500 text-[10px] font-black uppercase tracking-wider bg-rose-50 dark:bg-rose-900/30 px-2.5 py-1 rounded-lg border border-rose-100 dark:border-rose-800/50">
                                                <ShieldExclamationIcon className="w-3.5 h-3.5" />
                                                Inactif
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-8 py-5 text-right">
                                        <div className="flex items-center justify-end space-x-2">
                                            <button 
                                                onClick={() => onToggleStatus(client)}
                                                className={`p-2.5 rounded-2xl transition-all shadow-sm border active:scale-95 ${client.isActive ? 'text-rose-600 bg-rose-50 border-rose-100 hover:bg-rose-100 dark:bg-rose-900/20 dark:border-rose-800/50 dark:hover:bg-rose-900/40' : 'text-emerald-600 bg-emerald-50 border-emerald-100 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800/50 dark:hover:bg-emerald-900/40'}`}
                                                title={client.isActive ? "Désactiver le compte" : "Activer le compte"}
                                            >
                                                {client.isActive ? <ShieldExclamationIcon className="w-5 h-5" /> : <ShieldCheckIcon className="w-5 h-5" />}
                                            </button>
                                            <button 
                                                onClick={() => onEditClient(client)}
                                                className="p-2.5 text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 rounded-2xl transition-all shadow-sm border border-slate-200 dark:border-slate-700 active:scale-95"
                                                title="Modifier le Profil"
                                            >
                                                <PencilSquareIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Vue Cartes (Mobile) */}
            <div className="md:hidden space-y-4">
                {paginatedClients.map((client) => (
                    <div key={client._id} className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-premium dark:shadow-2xl overflow-hidden group">
                        <div className="p-6 space-y-5">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-4">
                                    <div className="h-14 w-14 bg-brand-50 dark:bg-brand-900/30 rounded-[1.25rem] flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800/50 shadow-inner">
                                        <UserIcon className="w-7 h-7" />
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-900 dark:text-white text-lg leading-tight group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">{client.nom} {client.prenom}</h3>
                                        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">Client Particulier</p>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-1.5">
                                    {getLevelBadge(client.niveau)}
                                    {client.isActive ? (
                                        <span className="text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">Actif</span>
                                    ) : (
                                        <span className="text-rose-600 bg-rose-50 dark:bg-rose-900/30 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">Inactif</span>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 transition-colors">
                                    <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Fidélité</p>
                                    <p className="text-lg font-black text-amber-500">
                                        {client.pointsFidelite || 0} <span className="text-xs text-slate-400 dark:text-slate-500">pts</span>
                                    </p>
                                </div>
                                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 transition-colors">
                                    <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Commandes</p>
                                    <p className="text-lg font-black text-slate-900 dark:text-white">
                                        {client.nombreCommandes || 0}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center gap-3 text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-900/50 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 transition-colors">
                                    <EnvelopeIcon className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                    <span className="truncate">{client.email}</span>
                                </div>
                                {client.telephone && (
                                    <div className="flex items-center gap-3 text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-900/50 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 transition-colors">
                                        <PhoneIcon className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                        <span>{client.telephone}</span>
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <button 
                                    onClick={() => onToggleStatus(client)}
                                    className={`flex items-center justify-center gap-2 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-all ${client.isActive ? 'bg-rose-600 text-white shadow-rose-200' : 'bg-emerald-600 text-white shadow-emerald-200'}`}
                                >
                                    {client.isActive ? <ShieldExclamationIcon className="w-4 h-4" /> : <ShieldCheckIcon className="w-4 h-4" />}
                                    {client.isActive ? 'Désactiver' : 'Activer'}
                                </button>
                                <button 
                                    onClick={() => onEditClient(client)}
                                    className="flex items-center justify-center gap-2 py-3 bg-slate-50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 rounded-2xl font-black text-xs uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-900 active:scale-95 transition-all"
                                >
                                    <PencilSquareIcon className="w-4 h-4" />
                                    Profil
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {filteredClients.length === 0 && (
                <div className="bg-white dark:bg-slate-800 rounded-[3rem] py-24 text-center border-2 border-dashed border-slate-100 dark:border-slate-700 shadow-soft">
                    <div className="flex flex-col items-center gap-4">
                        <div className="h-20 w-20 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-200 dark:text-slate-700 rounded-full">
                            <UserIcon className="w-10 h-10" />
                        </div>
                        <div className="space-y-1">
                            <p className="font-black text-slate-900 dark:text-white text-xl tracking-tight">Aucun client trouvé</p>
                            <p className="text-slate-400 dark:text-slate-500 font-bold text-sm">Essayez de modifier vos filtres ou votre recherche</p>
                        </div>
                    </div>
                </div>
            )}
            
            {/* Pagination UI */}
            {totalPages > 1 && (
                <div className="bg-white dark:bg-slate-800 px-8 py-5 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-soft dark:shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4 transition-all">
                    <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                        Page {page} <span className="text-slate-200 dark:text-slate-700 mx-2">/</span> {totalPages} <span className="text-brand-600 dark:text-brand-400 ml-4">({filteredClients.length} résultats)</span>
                    </span>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                        <button 
                            onClick={() => {
                                setPage(p => Math.max(1, p - 1));
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            disabled={page === 1}
                            className="flex-1 sm:flex-none px-6 py-2.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-600 transition-all shadow-sm active:scale-95"
                        >
                            Précédent
                        </button>
                        <button 
                            onClick={() => {
                                setPage(p => Math.min(totalPages, p + 1));
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            disabled={page === totalPages}
                            className="flex-1 sm:flex-none px-6 py-2.5 bg-slate-900 dark:bg-brand-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 dark:hover:bg-brand-700 disabled:opacity-30 transition-all shadow-lg shadow-slate-200 dark:shadow-brand-500/20 active:scale-95"
                        >
                            Suivant
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ClientsListTable;
