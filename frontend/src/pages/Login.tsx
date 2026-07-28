import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login } from '../api/auth';
import { useAuthStore } from '../store/authStore';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await login({ email, password });
      setAuth({ email: data.email, fullName: data.fullName, role: data.role }, data.token);
      navigate('/events');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-deep px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="font-display text-5xl text-coral coral-glow">EVENTTICKET</h1>
          <p className="text-muted text-sm mt-1 tracking-wide uppercase">Now Showing Everywhere</p>
        </div>

        <div className="ticket-stub p-8">
          <h2 className="font-display text-2xl text-cream mb-6 text-center tracking-wide">Welcome Back</h2>

          {error && (
            <div className="bg-coral/10 border border-coral text-coral p-3 rounded mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3 py-2.5 bg-surface-light border border-surface-light rounded-md text-cream focus:outline-none focus:ring-2 focus:ring-coral"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3 py-2.5 bg-surface-light border border-surface-light rounded-md text-cream focus:outline-none focus:ring-2 focus:ring-coral"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-coral text-bg-deep font-bold py-2.5 rounded-md hover:brightness-110 disabled:opacity-50 transition-all tracking-wide"
            >
              {loading ? 'LOGGING IN...' : 'LOGIN'}
            </button>
          </form>

          <p className="text-center text-sm text-muted mt-5">
            New here? <Link to="/register" className="text-coral hover:underline">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}