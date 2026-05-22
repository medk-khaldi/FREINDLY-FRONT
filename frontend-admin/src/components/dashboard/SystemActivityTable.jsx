import { useState, useEffect, useMemo } from 'react';
import { ClockIcon, UserIcon } from '@heroicons/react/24/outline';
import { getActivityLogs, getActivityStats } from '../../services/systemActivityService';
import { formatDateTimeComplete } from '../../utils/dateFormatter';
import SearchBar from '../common/SearchBar';

const SystemActivityTable = () => {
    const [logs, setLogs] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDate, setSelectedDate] = useState(() => {
        const today = new Date();
        return today.toISOString().split('T')[0];
    });
    const [uniqueUsersCount, setUniqueUsersCount] = useState(0);
    const [totalLoginsCount, setTotalLoginsCount] = useState(0);
    const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });

    useEffect(() => {
        loadData();
    }, [selectedDate, pagination.page]);

    const loadData = async () => {
        setLoading(true);
        try {
            const params = {
                page: pagination.page,
                limit: pagination.limit
            };

            // Date filter - force today if none selected
            const effectiveDate = selectedDate || new Date().toISOString().split('T')[0];
            const selectedDateObj = new Date(effectiveDate);
            const startOfDay = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth(), selectedDateObj.getDate());
            const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
            
            params.startDate = startOfDay.toISOString();
            params.endDate = endOfDay.toISOString();

            const logsData = await getActivityLogs(params);

            setLogs(logsData.logs);
            setPagination(logsData.pagination);
            setUniqueUsersCount(logsData.uniqueUsersCount || 0);
            setTotalLoginsCount(logsData.totalLoginsCount || 0);
        } catch (error) {
            console.error('Error loading activity data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearchChange = (val) => {
        setSearchTerm(val);
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const handleDateChange = (val) => {
        const newVal = val || new Date().toISOString().split('T')[0];
        setSelectedDate(newVal);
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const filteredLogs = useMemo(() => {
        return logs.filter(log => {
            const matchesSearch = 
                log.user?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                log.details?.toLowerCase().includes(searchTerm.toLowerCase());

            return matchesSearch;
        });
    }, [logs, searchTerm]);
    const getActionBadge = (action) => {
        const baseClasses = "px-3 py-1 text-xs font-semibold rounded-full border";

        switch (action) {
            case 'LOGIN':
                return <span className={`${baseClasses} text-emerald-700 bg-emerald-50 border-emerald-200`}>Connexion</span>;
            case 'LOGOUT':
                return <span className={`${baseClasses} text-slate-700 bg-slate-50 border-slate-200`}>Déconnexion</span>;
            case 'CREATE':
                return <span className={`${baseClasses} text-blue-700 bg-blue-50 border-blue-200`}>Création</span>;
            case 'UPDATE':
                return <span className={`${baseClasses} text-amber-700 bg-amber-50 border-amber-200`}>Modification</span>;
            case 'DELETE':
                return <span className={`${baseClasses} text-red-700 bg-red-50 border-red-200`}>Suppression</span>;
            case 'VIEW':
                return <span className={`${baseClasses} text-indigo-700 bg-indigo-50 border-indigo-200`}>Consultation</span>;
            case 'EXPORT':
                return <span className={`${baseClasses} text-purple-700 bg-purple-50 border-purple-200`}>Export</span>;
            case 'IMPORT':
                return <span className={`${baseClasses} text-teal-700 bg-teal-50 border-teal-200`}>Import</span>;
            default:
                return <span className={`${baseClasses} text-slate-700 bg-slate-50 border-slate-200`}>{action}</span>;
        }
    };

    return (
        <div className="space-y-6">
            {/* Stats Cards for the selected period */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-6 rounded-2xl shadow-soft border border-emerald-100/50 relative overflow-hidden group hover:shadow-md transition-all">
                    <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform">
                        <ClockIcon className="w-24 h-24 text-emerald-600" />
                    </div>
                    <div className="relative z-10">
                        <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-1">Total Connexions</p>
                        <p className="text-3xl font-display font-bold text-slate-900 mb-1">
                            {totalLoginsCount || 0}
                        </p>
                        <p className="text-xs text-slate-400 font-medium italic">
                            {new Date(selectedDate || new Date()).toLocaleDateString('fr-FR')}
                        </p>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-soft border border-brand-100/50 relative overflow-hidden group hover:shadow-md transition-all text-right">
                    <div className="absolute -left-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform">
                        <UserIcon className="w-24 h-24 text-brand-600" />
                    </div>
                    <div className="relative z-10">
                        <p className="text-xs font-bold text-brand-600 uppercase tracking-widest mb-1">Utilisateurs Actifs</p>
                        <p className="text-3xl font-display font-bold text-slate-900 mb-1">
                            {uniqueUsersCount || 0}
                        </p>
                        <p className="text-xs text-slate-400 font-medium italic">
                            Nombre d'utilisateurs uniques
                        </p>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SearchBar
                    value={searchTerm}
                    onChange={handleSearchChange}
                    placeholder="Rechercher par utilisateur..."
                />
                <div className="flex items-center space-x-2">
                    <label htmlFor="date-filter" className="text-sm font-medium text-slate-600 whitespace-nowrap">
                        Filtrer par date :
                    </label>
                    <input
                        id="date-filter"
                        type="date"
                        value={selectedDate}
                        onChange={(e) => handleDateChange(e.target.value)}
                        className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 text-sm"
                    />
                    {selectedDate !== new Date().toISOString().split('T')[0] && (
                        <button
                            onClick={() => handleDateChange('')}
                            className="px-3 py-2 text-sm text-brand-600 hover:text-brand-800 border border-brand-200 rounded-lg hover:bg-brand-50 transition-colors font-semibold"
                            title="Revenir à aujourd'hui"
                        >
                            Aujourd'hui
                        </button>
                    )}
                </div>
            </div>

            {/* Activity Table */}
            <div className="bg-white shadow-soft rounded-2xl overflow-hidden border border-slate-100">
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
                    </div>
                ) : (
                    <>
                        <table className="min-w-full divide-y divide-slate-100">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Utilisateur</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Action</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date/Heure</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700">
                                {filteredLogs.length > 0 ? filteredLogs.map((log) => (
                                    <tr key={log._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors duration-150">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="h-8 w-8 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 font-bold text-sm border border-brand-100">
                                                    {log.user?.username?.charAt(0)?.toUpperCase() || '?'}
                                                </div>
                                                <div className="ml-3">
                                                    <div className="text-sm font-medium text-slate-900">
                                                        {log.user?.username || 'Utilisateur inconnu'}
                                                    </div>
                                                    <div className="text-xs text-slate-500">
                                                        {log.user?.role || 'N/A'}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {getActionBadge(log.action)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-slate-900">
                                                {formatDateTimeComplete(log.timestamp)}
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="3" className="px-6 py-16 text-center">
                                            <ClockIcon className="h-16 w-16 text-slate-200 mx-auto mb-4" />
                                            <h3 className="text-sm font-semibold text-slate-900">Aucune activité</h3>
                                            <p className="text-sm text-slate-500 mt-1">Aucune activité ne correspond aux critères de recherche.</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>

                        {/* Pagination UI */}
                        {pagination.pages > 1 && (
                            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div className="text-sm text-slate-500">
                                    <span className="font-semibold text-slate-700">{pagination.total}</span> entrée(s) au total
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                                        disabled={pagination.page === 1}
                                        className="px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm font-medium text-slate-700 dark:text-slate-300"
                                    >
                                        ← Préc.
                                    </button>
                                    <span className="text-sm font-semibold text-slate-700 px-2 min-w-[3rem] text-center">
                                        {pagination.page} / {pagination.pages}
                                    </span>
                                    <button
                                        onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.pages, prev.page + 1) }))}
                                        disabled={pagination.page === pagination.pages}
                                        className="px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm font-medium text-slate-700 dark:text-slate-300"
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
};

export default SystemActivityTable;