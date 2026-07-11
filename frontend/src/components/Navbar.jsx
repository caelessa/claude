import { NavLink, useNavigate } from 'react-router-dom';

const links = [
  { to: '/', label: 'Painel', icon: '01' },
  { to: '/veiculos', label: 'Veículos', icon: '02' },
  { to: '/motoristas', label: 'Motoristas', icon: '03' },
  { to: '/contratos', label: 'Contratos', icon: '04' },
  { to: '/pagamentos', label: 'Pagamentos', icon: '05' },
  { to: '/assinatura', label: 'Assinatura', icon: '06' },
];

export default function Navbar() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  }

  return (
    <aside className="w-60 shrink-0 bg-asphalt-900 text-paper min-h-screen flex flex-col">
      <div className="px-5 py-6 border-b border-white/10">
        <h1 className="font-display font-bold text-xl tracking-tight">
          Frota<span className="text-signal">+</span>
        </h1>
        <p className="text-[11px] text-white/50 mt-1">Locação para motoristas de app</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-signal text-asphalt-950' : 'text-white/70 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <span className="font-mono text-[10px] opacity-60">{l.icon}</span>
            {l.label}
          </NavLink>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-white/10">
        {user && <p className="text-xs text-white/60 truncate mb-2">{user.name}</p>}
        <button onClick={logout} className="text-xs text-white/50 hover:text-signal transition-colors">
          Sair
        </button>
      </div>
    </aside>
  );
}
