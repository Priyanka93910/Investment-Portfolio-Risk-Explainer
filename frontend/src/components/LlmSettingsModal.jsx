import React, { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { X, Save, Sliders } from 'lucide-react';

export default function LlmSettingsModal({ isOpen, onClose }) {
  const { llmConfig, updateLlmConfig } = usePortfolio();

  const [provider, setProvider] = useState(llmConfig.provider);
  const [apiKey, setApiKey] = useState(llmConfig.apiKey);
  const [model, setModel] = useState(llmConfig.model);
  const [baseUrl, setBaseUrl] = useState(llmConfig.baseUrl);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    updateLlmConfig({
      provider,
      apiKey,
      model,
      baseUrl
    });
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="panel panel-glass modal-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={20} color="#6366f1" />
            AI LLM CONFIGURATION
          </h3>
          <button className="btn btn-secondary btn-sm" onClick={onClose} style={{ padding: '6px' }}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label>AI LLM Provider</label>
            <select 
              className="input-control" 
              value={provider} 
              onChange={(e) => setProvider(e.target.value)}
            >
              <option value="fallback">Local Financial Expert (No API Key Required)</option>
              <option value="gemini">Google Gemini API</option>
              <option value="grok">xAI Grok API</option>
              <option value="ollama">Local Ollama service (Offline)</option>
            </select>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Select the intelligence engine to analyze allocations. The default Local Expert parses metrics offline and is highly accurate.
            </p>
          </div>

          {provider === 'gemini' && (
            <div className="form-group">
              <label>Gemini API Key</label>
              <input 
                type="password" 
                className="input-control" 
                placeholder="Enter Gemini API key (AIzaSy...)" 
                value={apiKey} 
                onChange={(e) => setApiKey(e.target.value)}
                required
              />
            </div>
          )}

          {provider === 'grok' && (
            <div className="form-group">
              <label>Grok API Key</label>
              <input 
                type="password" 
                className="input-control" 
                placeholder="Enter Grok API key (xai-...)" 
                value={apiKey} 
                onChange={(e) => setApiKey(e.target.value)}
                required
              />
            </div>
          )}

          {provider === 'ollama' && (
            <>
              <div className="form-group">
                <label>Ollama Base URL</label>
                <input 
                  type="text" 
                  className="input-control" 
                  placeholder="e.g. http://localhost:11434" 
                  value={baseUrl} 
                  onChange={(e) => setBaseUrl(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Ollama Model Name</label>
                <input 
                  type="text" 
                  className="input-control" 
                  placeholder="e.g. llama3, mistral, gemma" 
                  value={model} 
                  onChange={(e) => setModel(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Save size={16} />
              Save Configuration
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
