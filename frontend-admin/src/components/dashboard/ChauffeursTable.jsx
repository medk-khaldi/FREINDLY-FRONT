import { useState } from 'react';
import SearchBar from '../common/SearchBar';
import FilterModal from '../common/FilterModal';
import { getImageUrl } from '../../utils/imageUtils';

const ChauffeursTable = ({ chauffeurs, onEdit, onAssignCamion }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [isTableView, setIsTableView] = useState(true);
  
  // États temporaires
  const [tempFilterStatus, setTempFilterStatus] = useState('all');
  
  // États appliqués
  const [filterStatus, setFilterStatus] = useState('all');

  const hasActiveFilters = filterStatus !== 'all';

  const handleOpenFilter = () => {
    setTempFilterStatus(filterStatus);
    setShowFilterModal(true);
  };

  const handleApplyFilters = () => {
    setFilterStatus(tempFilterStatus);
    setShowFilterModal(false);
  };

  const handleResetFilters = () => {
    setTempFilterStatus('all');
  };

  const handleClearAllFilters = () => {
    setSearchTerm('');
    setFilterStatus('all');
  };

  const filteredChauffeurs = chauffeurs.filter(chauffeur => {
    const user = chauffeur.utilisateur;
    
    // Si l'utilisateur n'existe pas, ne pas afficher ce chauffeur
    if (!user) return false;
    
    const matchesSearch = 
      user?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      chauffeur.camion_assigne?.immatriculation?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = 
      filterStatus === 'all' || 
      (filterStatus === 'en service' && chauffeur.statut === 'en service') ||
      (filterStatus === 'hors service' && chauffeur.statut === 'hors service');
    
    return matchesSearch && matchesStatus;
  }).sort((a, b) => {
    // Tri par date de création (dernier créé en premier)
    const dateA = new Date(a.createdAt || a.date_creation || 0);
    const dateB = new Date(b.createdAt || b.date_creation || 0);
    return dateB - dateA;
  });

  const getStatusConfig = (statut) => {
    return statut === 'en service'
      ? { label: 'En service', color: 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50', icon: '✓' }
      : { label: 'Hors service', color: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400 border border-slate-200 dark:border-slate-700', icon: '○' };
  };

  return (
    <div className="bg-white dark:bg-slate-800 shadow-soft dark:shadow-soft-dark rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 transition-colors">
      <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Rechercher par nom, email ou immatriculation..."
            />
          </div>
          <button
            onClick={handleOpenFilter}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              hasActiveFilters
                ? 'bg-blue-500 text-white hover:bg-blue-600'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filtres
            {hasActiveFilters && (
              <span className="ml-1 px-2 py-0.5 text-xs bg-white text-blue-600 rounded-full font-semibold">
                1
              </span>
            )}
          </button>
          {(hasActiveFilters || searchTerm) && (
            <button
              onClick={handleClearAllFilters}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors border border-slate-200 dark:border-slate-700"
            >
              Réinitialiser
            </button>
          )}

          {/* View Toggle - Hidden on Mobile */}
          <div className="hidden md:flex bg-gray-100 dark:bg-slate-700 rounded-lg p-1 border border-slate-200 dark:border-slate-600 ml-2">
            <button
              onClick={() => setIsTableView(false)}
              className={`p-1.5 rounded-md transition-all ${!isTableView ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              title="Vue Cartes"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              onClick={() => setIsTableView(true)}
              className={`p-1.5 rounded-md transition-all ${isTableView ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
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
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        title="Filtrer les chauffeurs"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Statut</label>
            <select
              value={tempFilterStatus}
              onChange={(e) => setTempFilterStatus(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 dark:text-slate-100"
            >
              <option value="all">Tous les statuts</option>
              <option value="en service">En service</option>
              <option value="hors service">Hors service</option>
            </select>
          </div>
        </div>
      </FilterModal>

      {/* Unified View for Mobile and Desktop */}
      <div className={`${isTableView ? 'md:hidden' : ''} p-4`}>
        {/* Card View - Used for mobile always, and optionally for desktop */}
        <div className={`grid grid-cols-1 ${!isTableView ? 'md:grid-cols-2 lg:grid-cols-3' : ''} gap-4`}>
          {filteredChauffeurs.length > 0 ? filteredChauffeurs.map((chauffeur) => {
            const user = chauffeur.utilisateur;
            const statusConfig = getStatusConfig(chauffeur.statut);

            return (
              <div key={`card-${chauffeur._id}`} className="bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-6 space-y-5 hover:shadow-xl transition-all duration-300 border border-slate-100 dark:border-slate-700 relative overflow-hidden group">
                {/* Status Badge - Absolute Top Right */}
                <div className="absolute top-4 right-4">
                  <span className={`px-2.5 py-1 flex items-center gap-1.5 text-[9px] font-black rounded-full border shadow-sm ${statusConfig.color} uppercase tracking-wider`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
                    {statusConfig.label}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/40 dark:to-amber-900/20 flex items-center justify-center text-amber-600 dark:text-amber-400 font-bold text-lg border border-amber-200/50 dark:border-amber-800/50 overflow-hidden shadow-inner transition-transform group-hover:scale-105">
                    {user?.profileImage ? (
                      <img src={getImageUrl(user.profileImage)} alt="Avatar" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xl">{user?.username?.charAt(0).toUpperCase() || '?'}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 pr-16">
                    <div className="text-lg font-black text-slate-900 dark:text-white leading-tight truncate">
                      {user?.username || 'N/A'}
                    </div>
                    <div className="text-xs text-slate-500 font-bold truncate mt-0.5">
                      {user?.email || 'N/A'}
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800/50 transition-colors">
                   <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-3">Camion Assigné</p>
                   {chauffeur.camion_assigne ? (
                     <div className="flex items-center justify-between">
                       <div className="flex items-center gap-3">
                         <div className="p-2 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1-1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
                           </svg>
                         </div>
                         <span className="text-base font-black text-slate-800 dark:text-slate-100 font-mono tracking-tight">{chauffeur.camion_assigne.immatriculation}</span>
                       </div>
                       <span className="text-xs font-black text-slate-400 dark:text-slate-500 tabular-nums">{chauffeur.camion_assigne.capacite} kg</span>
                     </div>
                   ) : (
                     <button 
                       onClick={() => onAssignCamion(chauffeur)} 
                       className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-md shadow-blue-200 active:scale-95"
                     >
                       + Assigner un camion
                     </button>
                   )}
                </div>

                <button
                  onClick={() => onEdit(chauffeur)}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-2xl font-black text-xs uppercase tracking-widest border border-slate-200 dark:border-slate-700 transition-all hover:bg-slate-50 dark:hover:bg-slate-700 hover:shadow-md active:scale-95"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Modifier
                </button>
              </div>
            );
          }) : (
            <div className="col-span-full py-16 text-center">
              <span className="text-4xl mb-4 block">🚛</span>
              <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Aucun chauffeur trouvé</p>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Table View */}
      <div className={`hidden ${isTableView ? 'md:block' : ''} overflow-x-auto border-t border-slate-100 dark:border-slate-700`}>
        <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
          <thead className="bg-slate-50 dark:bg-slate-900/50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Chauffeur
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Email
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Camion Assigné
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
            {filteredChauffeurs.length > 0 ? filteredChauffeurs.map((chauffeur) => {
              const user = chauffeur.utilisateur;
              const statusConfig = getStatusConfig(chauffeur.statut);
              
              return (
                <tr key={chauffeur._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors duration-150 group">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 rounded-full bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 dark:text-amber-400 font-bold text-lg border border-amber-100 dark:border-amber-800 transition-transform group-hover:scale-105 overflow-hidden">
                        {user?.profileImage ? (
                          <img 
                            src={getImageUrl(user.profileImage)} 
                            alt="Avatar" 
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400 font-bold text-sm">
                            {user?.username ? user.username.charAt(0).toUpperCase() : '?'}
                          </span>
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {user?.username || 'Utilisateur supprimé'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-slate-500 dark:text-slate-400">{user?.email || 'Email non disponible'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {chauffeur.camion_assigne ? (
                      <div>
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {chauffeur.camion_assigne.immatriculation}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {chauffeur.camion_assigne.capacite} kg
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => onAssignCamion(chauffeur)}
                        className="text-sm text-blue-600 hover:text-blue-800 font-medium hover:underline"
                      >
                        + Assigner un camion
                      </button>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 inline-flex items-center text-xs font-semibold rounded-full ${statusConfig.color}`}>
                      <span className="mr-1">{statusConfig.icon}</span>
                      {statusConfig.label}
                    </span>
                    {chauffeur.isVirtual && (
                      <div className="mt-1">
                        <span className="px-2 py-0.5 text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded">
                          Non configuré
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {user ? (
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => onEdit(chauffeur)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-400 dark:hover:border-amber-700 transition-all duration-200 text-sm font-medium shadow-sm"
                          title="Modifier le chauffeur"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Modifier
                        </button>
                      </div>
                    ) : (
                      <span className="text-sm text-slate-500 dark:text-slate-400">Utilisateur supprimé</span>
                    )}
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan="5" className="px-6 py-16 text-center bg-white dark:bg-slate-800 transition-colors">
                  <div className="flex flex-col items-center">
                    <svg className="h-16 w-16 text-slate-200 dark:text-slate-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Aucun chauffeur</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
                      {searchTerm || filterStatus !== 'all' ? 'Aucun résultat trouvé' : 'Aucun chauffeur enregistré pour le moment.'}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredChauffeurs.length > 0 && (
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-700 transition-colors">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Affichage de {filteredChauffeurs.length} chauffeur{filteredChauffeurs.length > 1 ? 's' : ''} sur {chauffeurs.length}
          </p>
        </div>
      )}
    </div>
  );
};

export default ChauffeursTable;
