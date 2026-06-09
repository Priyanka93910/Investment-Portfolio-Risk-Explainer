import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, Key, Mail, Lock } from 'lucide-react';

export default function Login({ onToggleAuth }) {
  const { login } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-background-glow"></div>
      
      <div className="panel panel-glass auth-card">
        <div className="auth-header">
          <div style={{ display: 'inline-flex', padding: '12px', borderRadius: '12px', backgroundColor: 'var(--color-primary-glow)', marginBottom: '12px' }}>
            <ShieldAlert size={36} color="#6366f1" />
          </div>
          <h2>PORTFOLIO RISK EXPLAINER</h2>
          <p>Login to analyze and optimize your allocations</p>
        </div>

        {error && (
          <div className="warning-box" style={{ margin: '0 0 20px 0' }}>
            <div className="warning-box-text" style={{ color: 'var(--color-high)' }}>
              {error}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Mail size={14} />
              Email Address
            </label>
            <input
              type="email"
              className="input-control"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Lock size={14} />
              Password
            </label>
            <input
              type="password"
              className="input-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }} disabled={loading}>
            <Key size={16} />
            {loading ? 'Authenticating...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Don't have an account?{' '}
          <span onClick={onToggleAuth} style={{ color: 'var(--color-primary)', fontWeight: '600', cursor: 'pointer' }}>
            Register Now
          </span>
        </div>
      </div>
    </div>
  );
}
