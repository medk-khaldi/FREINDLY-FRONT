import React, { createContext, useContext, useState, useCallback } from 'react';

const LoadingContext = createContext();

export const LoadingProvider = ({ children }) => {
  const [loading, setLoading] = useState({
    isLoading: false,
    message: ''
  });

  const startLoading = useCallback((message = 'Chargement en cours...') => {
    setLoading({ isLoading: true, message });
  }, []);

  const stopLoading = useCallback(() => {
    setLoading({ isLoading: false, message: '' });
  }, []);

  return (
    <LoadingContext.Provider value={{ ...loading, startLoading, stopLoading }}>
      {children}
    </LoadingContext.Provider>
  );
};

export const useLoading = () => {
  const context = useContext(LoadingContext);
  if (!context) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }
  return context;
};
