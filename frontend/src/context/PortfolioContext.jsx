import React, { createContext, useState, useEffect, useContext } from 'react';
import { portfolioService } from '../services/api';
import { useAuth } from './AuthContext';

const PortfolioContext = createContext(null);

export const PortfolioProvider = ({ children }) => {
  const { user } = useAuth();
  const [portfolios, setPortfolios] = useState([]);
  const [activePortfolioDetails, setActivePortfolioDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Global LLM configuration state
  const [llmConfig, setLlmConfig] = useState(() => {
    const saved = localStorage.getItem('ipre_llm_config');
    return saved ? JSON.parse(saved) : {
      provider: 'fallback',
      apiKey: '',
      model: 'llama3',
      baseUrl: 'http://localhost:11434'
    };
  });

  // Save config changes
  useEffect(() => {
    localStorage.setItem('ipre_llm_config', JSON.stringify(llmConfig));
  }, [llmConfig]);

  // Load portfolios on auth changes
  useEffect(() => {
    if (user) {
      fetchPortfolios();
    } else {
      setPortfolios([]);
      setActivePortfolioDetails(null);
    }
  }, [user]);

  const updateLlmConfig = (newConfig) => {
    setLlmConfig(prev => ({ ...prev, ...newConfig }));
  };

  const fetchPortfolios = async () => {
    setLoading(true);
    try {
      const data = await portfolioService.getPortfolios();
      setPortfolios(data);
    } catch (err) {
      console.error('Error fetching portfolios:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const createPortfolio = async (name, description) => {
    setActionLoading(true);
    try {
      const newPortfolio = await portfolioService.createPortfolio(name, description);
      await fetchPortfolios();
      return newPortfolio;
    } finally {
      setActionLoading(false);
    }
  };

  const fetchPortfolioDetails = async (id) => {
    setLoading(true);
    try {
      const data = await portfolioService.getPortfolioById(id);
      setActivePortfolioDetails(data);
      return data;
    } catch (err) {
      console.error('Error fetching portfolio details:', err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updatePortfolio = async (id, name, description) => {
    setActionLoading(true);
    try {
      await portfolioService.updatePortfolio(id, name, description);
      await fetchPortfolios();
      if (activePortfolioDetails && activePortfolioDetails.portfolio.id === parseInt(id)) {
        setActivePortfolioDetails(prev => ({
          ...prev,
          portfolio: { ...prev.portfolio, portfolio_name: name, description }
        }));
      }
    } finally {
      setActionLoading(false);
    }
  };

  const deletePortfolio = async (id) => {
    setActionLoading(true);
    try {
      await portfolioService.deletePortfolio(id);
      await fetchPortfolios();
      if (activePortfolioDetails && activePortfolioDetails.portfolio.id === parseInt(id)) {
        setActivePortfolioDetails(null);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const saveAllocations = async (portfolioId, assets) => {
    setActionLoading(true);
    try {
      const result = await portfolioService.saveAssets(portfolioId, assets, llmConfig);
      // Reload details to sync everything in the UI
      await fetchPortfolioDetails(portfolioId);
      await fetchPortfolios();
      return result;
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <PortfolioContext.Provider value={{
      portfolios,
      activePortfolioDetails,
      loading,
      actionLoading,
      llmConfig,
      updateLlmConfig,
      fetchPortfolios,
      createPortfolio,
      fetchPortfolioDetails,
      updatePortfolio,
      deletePortfolio,
      saveAllocations
    }}>
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
};
