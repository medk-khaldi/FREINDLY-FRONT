import React from 'react';
import { 
    UserCircleIcon,
    CalendarIcon,
    ShieldCheckIcon,
    ClockIcon,
    DocumentCheckIcon,
    ExclamationTriangleIcon,
    CameraIcon,
    EnvelopeIcon,
    CubeIcon,
    ClipboardDocumentListIcon,
    TruckIcon
} from "@heroicons/react/24/outline";
import { CheckBadgeIcon as CheckBadgeIconSolid } from "@heroicons/react/24/solid";

import { getImageUrl } from '../../utils/imageUtils';

export default function ResponsableProfilTab({ user, onImageClick }) {
    return (
        <div className="space-y-8 animate-fade-in pb-20">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-3 transition-colors">
                        <UserCircleIcon className="w-8 h-8 text-brand-600" />
                        Mon Profil
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 font-medium mt-1 transition-colors">Gérez vos informations personnelles et suivez votre tableau de bord</p>
                </div>
            </div>

            {/* Premium Hero Profile Card */}
            <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors">
                {/* Visual Header Decoration */}
                <div className="h-20 bg-gradient-to-r from-brand-600 via-indigo-600 to-violet-600 relative overflow-hidden">
                    <div className="absolute inset-0 opacity-10">
                        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                            <path d="M0 0 L100 0 L100 100 Z" fill="white" />
                        </svg>
                    </div>
                </div>

                <div className="px-8 pb-8">
                    <div className="relative flex flex-col md:flex-row justify-between items-center md:items-end -mt-10 mb-8 gap-6 text-center md:text-left">
                        {/* Avatar Wrapper */}
                        <div className="flex flex-col md:flex-row gap-6 items-center md:items-end">
                            <div 
                                className="h-32 w-32 rounded-full bg-white dark:bg-slate-800 p-2 shadow-xl ring-4 ring-slate-50 dark:ring-slate-700 group cursor-pointer relative transition-transform hover:scale-105 duration-300"
                                onClick={onImageClick}
                                title="Changer la photo de profil"
                            >
                                <div className="h-full w-full rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 font-bold text-4xl overflow-hidden relative">
                                    {user?.profileImage ? (
                                        <img 
                                            src={getImageUrl(user.profileImage)} 
                                            alt="Profile" 
                                            className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500"
                                        />
                                    ) : (
                                        user?.username?.charAt(0).toUpperCase() || "R"
                                    )}
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                        <CameraIcon className="w-8 h-8 text-white" />
                                    </div>
                                </div>
                                <div className="absolute bottom-1 right-1 h-8 w-8 bg-brand-600 rounded-full border-4 border-white dark:border-slate-800 flex items-center justify-center z-10 shadow-lg transition-colors">
                                    <CheckBadgeIconSolid className="text-white w-4 h-4" />
                                </div>
                            </div>
                            
                            <div className="pb-2">
                                <div className="flex items-center justify-center md:justify-start gap-2 mb-1">
                                    <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight transition-colors">{user?.username || "Responsable"}</h1>
                                    <ShieldCheckIcon className="w-6 h-6 text-brand-500" />
                                </div>
                                <div className="flex items-center justify-center md:justify-start gap-3 text-slate-500 font-medium">
                                    <span className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-md text-xs transition-colors">
                                        <ShieldCheckIcon className="w-4 h-4 text-slate-400" />
                                        Responsable
                                    </span>
                                    <span className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-2.5 py-1 rounded-md text-xs border border-emerald-100 dark:border-emerald-800/50 transition-colors">
                                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                        Connecté
                                    </span>
                                </div>
                            </div>
                        </div>


                    </div>

                    {/* Contact Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-700 pt-8 transition-colors">
                        <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-700 hover:border-brand-200 dark:hover:border-brand-800 transition-all group">
                            <div className="h-12 w-12 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm text-slate-400 dark:text-slate-500 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                                <EnvelopeIcon className="w-6 h-6" />
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider transition-colors">Adresse e-mail professionnel</p>
                                <p className="text-slate-900 dark:text-slate-100 transition-colors font-bold">{user?.email || "Non renseignée"}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-700 hover:border-violet-200 dark:hover:border-violet-800 transition-all group">
                            <div className="h-12 w-12 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm text-slate-400 dark:text-slate-500 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                                <CalendarIcon className="w-6 h-6" />
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider transition-colors">Date d'intégration</p>
                                <p className="text-slate-900 dark:text-slate-100 transition-colors font-bold">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : "Non renseignée"}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>


        </div>
    );
}
