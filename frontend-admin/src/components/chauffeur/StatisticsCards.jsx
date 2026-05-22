import { TruckIcon, CheckCircleIcon, ArchiveBoxIcon, CheckBadgeIcon } from "@heroicons/react/24/outline";

export default function StatisticsCards({ stats }) {
    return (
        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-soft border border-slate-100 dark:border-slate-700 p-3 sm:p-5 transition-transform hover:-translate-y-1 hover:shadow-md duration-200">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-[10px] sm:text-xs md:text-sm text-slate-500 mb-1 font-medium">Voyages en cours</p>
                        <p className="text-lg sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white">{stats.voyagesEnCours}</p>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-brand-50 flex items-center justify-center text-brand-600">
                        <TruckIcon className="h-7 w-7" />
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-soft border border-slate-100 dark:border-slate-700 p-3 sm:p-5 transition-transform hover:-translate-y-1 hover:shadow-md duration-200">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-[10px] sm:text-xs md:text-sm text-slate-500 mb-1 font-medium">Voyages terminés</p>
                        <p className="text-lg sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white">{stats.voyagesTermines}</p>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                        <CheckCircleIcon className="h-7 w-7" />
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-soft border border-slate-100 dark:border-slate-700 p-3 sm:p-5 transition-transform hover:-translate-y-1 hover:shadow-md duration-200">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-[10px] sm:text-xs md:text-sm text-slate-500 mb-1 font-medium">Livraisons en cours</p>
                        <p className="text-lg sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white">{stats.livraisonsEnCours}</p>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                        <ArchiveBoxIcon className="h-7 w-7" />
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-soft border border-slate-100 dark:border-slate-700 p-3 sm:p-5 transition-transform hover:-translate-y-1 hover:shadow-md duration-200">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-[10px] sm:text-xs md:text-sm text-slate-500 mb-1 font-medium">Livraisons livrées</p>
                        <p className="text-lg sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white">{stats.livraisonsLivrees}</p>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                        <CheckBadgeIcon className="h-7 w-7" />
                    </div>
                </div>
            </div>
        </div>
    );
}
