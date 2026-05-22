import React, { useState } from 'react';
import Sidebar from './Sidebar';

const DashboardLayout = ({ children, activeTab, setActiveTab, onLogout }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const menuItems = [
        { id: "overview", label: "Vue d'ensemble", icon: "📊" },
        { id: "stock", label: "Analytique & Gains", icon: "📦" },
        { id: "products", label: "Produits", icon: "🏷️" },
        { id: "orders", label: "Commandes", icon: "📋" },
        { id: "deliveries", label: "Livraisons", icon: "🚚" },
        { id: "users", label: "Chauffeurs", icon: "👥" },
    ];

    return (
        <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900 font-medium">
            {/* Desktop Sidebar */}
            <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onLogout={onLogout} />

            {/* Mobile Sidebar Overlay */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 z-[10000] md:hidden animate-fade-in">
                    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={() => setIsMobileMenuOpen(false)}></div>
                    <div className="fixed inset-y-0 left-0 flex flex-col w-72 bg-white shadow-xl z-[10001] animate-slide-in">
                        <div className="flex items-center justify-between h-20 px-6 border-b border-slate-100">
                            <span className="text-2xl font-display font-bold text-slate-900 tracking-tight">Entrepôt</span>
                            <button onClick={() => setIsMobileMenuOpen(false)} className="text-slate-400 hover:text-slate-600 bg-slate-50 p-2 rounded-full transition-colors">
                                ✕
                            </button>
                        </div>
                        <nav className="flex-1 overflow-y-auto py-6">
                            <ul className="space-y-1.5 px-4">
                                {menuItems.map((item) => {
                                    const isActive = activeTab === item.id;
                                    return (
                                        <li key={item.id}>
                                            <button
                                                onClick={() => {
                                                    setActiveTab(item.id);
                                                    setIsMobileMenuOpen(false);
                                                }}
                                                className={`w-full flex items-center px-4 py-3.5 text-sm font-medium rounded-xl transition-all duration-200 ${isActive
                                                    ? "bg-brand-50 text-brand-700 ring-1 ring-brand-100"
                                                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                                    }`}
                                            >
                                                <span className={`mr-3 text-xl transition-transform duration-200 ${isActive ? 'scale-110 opacity-100' : 'opacity-70'}`}>
                                                    {item.icon}
                                                </span>
                                                {item.label}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </nav>
                        <div className="p-6 border-t border-slate-100">
                            <button
                                onClick={onLogout}
                                className="w-full flex items-center justify-center px-4 py-3 text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors"
                            >
                                <span className="mr-2">🚪</span>
                                Déconnexion
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Mobile Header */}
                <div className="md:hidden flex items-center justify-between bg-white border-b border-slate-200 px-6 h-16 shadow-sm z-[500]">
                    <button
                        onClick={() => setIsMobileMenuOpen(true)}
                        className="text-slate-500 hover:text-brand-600 focus:outline-none transition-colors"
                    >
                        <span className="text-2xl">☰</span>
                    </button>
                    <span className="font-display font-semibold text-slate-800 tracking-tight">Dashboard</span>
                    <div className="w-6"></div> {/* Spacer */}
                </div>

                <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;
