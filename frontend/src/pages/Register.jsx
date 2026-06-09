import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, UserPlus, Mail, Lock, User } from 'lucide-react';

export default function Register({ onToggleAuth }) {
  const { register } = useAuth();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await register(name, email, password);
    } catch (err) {
      setError(err.message || 'Failed to register account');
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
          <h2>CREATE ACCOUNT</h2>
          <p>Get instant AI portfolio risk explanations</p>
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
              <User size={14} />
              Full Name
            </label>
            <input
              type="text"
              className="input-control"
              placeholder="Alex Johnson"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Mail size={14} />
              Email Address
            </label>
            <input
              type="email"
              className="input-control"
              placeholder="alex@example.com"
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
              placeholder="Min 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }} disabled={loading}>
            <UserPlus size={16} />
            {loading ? 'Registering...' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <span onClick={onToggleAuth} style={{ color: 'var(--color-primary)', fontWeight: '600', cursor: 'pointer' }}>
            Sign In
          </span>
        </div>
      </div>
    </div>
  );
}
