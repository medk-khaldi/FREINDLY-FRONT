import React, { useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import { getImageUrl } from '../../utils/imageUtils';

const Sidebar = ({ activeTab, setActiveTab, onLogout }) => {
    const { user, setUser } = useAuth();
    const fileInputRef = useRef(null);

    const menuItems = [
        { id: "overview", label: "Vue d'ensemble", icon: "📊" },
        { id: "stock", label: "Analytique & Gains", icon: "📦" },
        { id: "products", label: "Produits", icon: "🏷️" },
        { id: "orders", label: "Commandes", icon: "📋" },
        { id: "deliveries", label: "Livraisons", icon: "🚚" },
        { id: "users", label: "Chauffeurs", icon: "👥" },
    ];

    const handleImageClick = () => {
        fileInputRef.current.click();
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('image', file);

        try {
            const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
            const response = await axios.put(`${apiUrl}/users/profile/image`, formData, {
                withCredentials: true,
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            if (response.data && response.data.user) {
                setUser(response.data.user);
            }
        } catch (error) {
            console.error("Erreur upload avatar:", error);
            alert("Erreur lors de l'envoi de l'image");
        }
    };

    return (
        <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 h-screen sticky top-0 shadow-soft z-10">
            <div className="flex items-center justify-center h-20 border-b border-slate-100">
                <div className="text-3xl mr-3">🏭</div>
                <span className="text-2xl font-display font-bold text-slate-900 tracking-tight">Entrepôt</span>
            </div>

            <nav className="flex-1 overflow-y-auto py-6">
                <ul className="space-y-1.5 px-3">
                    {menuItems.map((item) => {
                        const isActive = activeTab === item.id;
                        return (
                            <li key={item.id}>
                                <button
                                    onClick={() => setActiveTab(item.id)}
                                    className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 group ${isActive
                                        ? "bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100"
                                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                        }`}
                                >
                                    <span className={`mr-3 text-xl transition-transform duration-200 group-hover:scale-110 ${isActive ? 'opacity-100' : 'opacity-70'}`}>
                                        {item.icon}
                                    </span>
                                    {item.label}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            <div className="p-4 border-t border-slate-100 space-y-4">
                {/* User Profile Section */}
                <div className="flex flex-col items-center p-3 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="relative group cursor-pointer mb-2" onClick={handleImageClick}>
                        <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white shadow-sm bg-brand-100 flex items-center justify-center">
                            {user?.profileImage ? (
                                <img 
                                    src={getImageUrl(user.profileImage)} 
                                    alt="Profile" 
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <span className="text-2xl">👤</span>
                            )}
                        </div>
                        <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                            Changer
                        </div>
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept="image/*" 
                            onChange={handleFileChange} 
                        />
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-bold text-slate-800 truncate max-w-[150px]">
                            {user?.username || 'Utilisateur'}
                        </p>
                        <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                            {user?.role || 'Rôle'}
                        </p>
                    </div>
                </div>

                <button
                    onClick={onLogout}
                    className="w-full flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors"
                >
                    <span className="mr-2">🚪</span>
                    Déconnexion
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
