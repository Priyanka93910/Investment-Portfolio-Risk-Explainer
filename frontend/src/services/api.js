/**
 * API Service Client
 * Wraps native fetch calls to communicate with the Node/Express backend.
 * Automatically attaches JWT Bearer tokens from localStorage.
 */

const API_BASE = '/api';

// Helper to formulate request headers
function getHeaders(contentType = 'application/json') {
  const token = localStorage.getItem('ipre_token');
  const headers = {};
  
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return headers;
}

// Helper to handle response checks
async function handleResponse(response) {
  if (!response.ok) {
    let errorMsg = 'An error occurred during the API request';
    try {
      const data = await response.json();
      errorMsg = data.message || errorMsg;
    } catch (e) {
      // response might not be JSON
    }
    throw new Error(errorMsg);
  }
  
  return response.json();
}

export const authService = {
  login: async (email, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await handleResponse(res);
    if (data.token) {
      localStorage.setItem('ipre_token', data.token);
      localStorage.setItem('ipre_user', JSON.stringify(data.user));
    }
    return data;
  },

  register: async (name, email, password) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await handleResponse(res);
    if (data.token) {
      localStorage.setItem('ipre_token', data.token);
      localStorage.setItem('ipre_user', JSON.stringify(data.user));
    }
    return data;
  },

  logout: () => {
    localStorage.removeItem('ipre_token');
    localStorage.removeItem('ipre_user');
  },

  getCurrentUser: () => {
    const userStr = localStorage.getItem('ipre_user');
    return userStr ? JSON.parse(userStr) : null;
  },

  getToken: () => {
    return localStorage.getItem('ipre_token');
  }
};

export const portfolioService = {
  getPortfolios: async () => {
    const res = await fetch(`${API_BASE}/portfolio`, {
      method: 'GET',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  createPortfolio: async (name, description) => {
    const res = await fetch(`${API_BASE}/portfolio`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ portfolio_name: name, description })
    });
    return handleResponse(res);
  },

  getPortfolioById: async (id) => {
    const res = await fetch(`${API_BASE}/portfolio/${id}`, {
      method: 'GET',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  updatePortfolio: async (id, name, description) => {
    const res = await fetch(`${API_BASE}/portfolio/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ portfolio_name: name, description })
    });
    return handleResponse(res);
  },

  deletePortfolio: async (id) => {
    const res = await fetch(`${API_BASE}/portfolio/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  saveAssets: async (portfolioId, assets, llmConfig) => {
    const res = await fetch(`${API_BASE}/portfolio/assets/save`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ portfolioId, assets, llmConfig })
    });
    return handleResponse(res);
  },

  chatWithAdvisor: async (portfolioId, message, history, llmConfig) => {
    const res = await fetch(`${API_BASE}/portfolio/advisor/chat`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ portfolioId, message, history, llmConfig })
    });
    return handleResponse(res);
  },

  getLiveAnalysis: async (portfolioId) => {
    const res = await fetch(`${API_BASE}/portfolio/analyze/live`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ portfolioId })
    });
    return handleResponse(res);
  },

  // Function to download the PDF
  downloadPdf: async (portfolioId, portfolioName) => {
    const token = localStorage.getItem('ipre_token');
    const res = await fetch(`${API_BASE}/portfolio/report/pdf/${portfolioId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!res.ok) {
      throw new Error('Failed to generate report PDF');
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Risk_Report_${portfolioName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
};
