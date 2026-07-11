import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const statusStyles = {
  ativo: 'bg-route-green/10 text-route-green',
  inativo: 'bg-black/5 text-slate-450',
  bloqueado: 'bg-route-red/10 text-route-red',
};

export default function Drivers() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    api.get('/drivers').then((r) => setDrivers(r.data)).finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function remove(id) {
    if (!confirm('Remover este motorista? Esta ação não pode ser desfeita.')) return;
    await api.delete(`/drivers/${id}`);
    load();
  }

  return (
    <div>
      <header className="flex items-center justify-between mb-8">
        <div>
          <p className="text-signal-dark text-xs font-mono font-bold tracking-wider mb-1">03 · EQUIPE</p>
          <h2 className="font-display font-bold text-2xl text-asphalt-950">Motoristas</h2>
        </div>
        <Link to="/motoristas/novo" className="btn-signal">+ Cadastrar motorista</Link>
      </header>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-asphalt-900 text-white/70 text-left text-xs uppercase tracking-wide">
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">CPF</th>
              <th className="px-4 py-3 font-medium">CNH</th>
              <th className="px-4 py-3 font-medium">Categoria</th>
              <th className="px-4 py-3 font-medium">Validade</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((d) => (
              <tr key={d.id} className="border-t border-black/5 hover:bg-black/[0.02]">
                <td className="px-4 py-3 text-asphalt-950 font-medium">{d.name}</td>
                <td className="px-4 py-3 font-mono text-slate-450">{d.cpf || '—'}</td>
                <td className="px-4 py-3 font-mono text-slate-450">{d.cnh_number || '—'}</td>
                <td className="px-4 py-3 font-mono text-slate-450">{d.cnh_category || '—'}</td>
                <td className="px-4 py-3 font-mono text-slate-450">{d.cnh_expiration || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusStyles[d.status] || 'bg-black/5'}`}>
                    {d.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => remove(d.id)} className="text-xs text-route-red hover:underline">
                    Remover
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && drivers.length === 0 && (
          <div className="p-10 text-center text-slate-450 text-sm">
            Nenhum motorista cadastrado. Envie a foto da CNH para começar.
          </div>
        )}
      </div>
    </div>
  );
}
