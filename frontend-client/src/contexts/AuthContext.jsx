import React, { createContext, useContext, useState, useEffect } from 'react';
import { getMe, logout as authLogout } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                // Vérifie la session client via le cookie HttpOnly
                const data = await getMe();
                if (data && data.user) {
                    setUser(data.user);
                }
            } catch (error) {
                console.error('Erreur de vérification session client:', error);
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
    }, []);

    const login = (userData) => {
        setUser(userData.user);
    };

    const logout = async () => {
        await authLogout();
        setUser(null);
    };

    const toggleFavori = (produitId, newFavorisFromServer = null) => {
        if (!user) return;
        
        // Si le serveur nous a renvoyé la liste mise à jour, on l'utilise directement
        if (newFavorisFromServer && Array.isArray(newFavorisFromServer)) {
            setUser({ ...user, favoris: newFavorisFromServer });
            return;
        }

        const currentFavoris = user.favoris || [];
        const isFavori = currentFavoris.some(f => {
            const fId = (typeof f === 'object' ? (f._id || f.id) : f)?.toString();
            return fId === produitId.toString();
        });

        let nextFavoris = [];
        if (!isFavori) {
            nextFavoris = [...currentFavoris, produitId];
        } else {
            nextFavoris = currentFavoris.filter(f => {
                const id = typeof f === 'object' ? f._id : f;
                return id.toString() !== produitId.toString();
            });
        }

        setUser({ ...user, favoris: nextFavoris });
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, setUser, toggleFavori }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
