import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', companyName: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const { data } = await api.post(path, form);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Não foi possível entrar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-asphalt-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="font-display font-bold text-3xl text-paper">
            Frota<span className="text-signal">+</span>
          </h1>
          <p className="text-white/50 text-sm mt-2">Gestão de locação para motoristas de app</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div className="flex rounded-lg bg-black/5 p-1 mb-2">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-colors ${mode === 'login' ? 'bg-white shadow-sm' : 'text-slate-450'}`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-colors ${mode === 'register' ? 'bg-white shadow-sm' : 'text-slate-450'}`}
            >
              Criar conta
            </button>
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="label">Nome da empresa</label>
                <input
                  required
                  className="input"
                  placeholder="Ex.: Locadora Estrada Livre"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Seu nome</label>
                <input
                  required
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            </>
          )}

          <div>
            <label className="label">Email</label>
            <input
              required
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Senha</label>
            <input
              required
              type="password"
              className="input"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          {error && <p className="text-route-red text-sm">{error}</p>}

          <button type="submit" disabled={loading} className="btn-signal w-full">
            {loading ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>
      </div>
    </div>
  );
}
