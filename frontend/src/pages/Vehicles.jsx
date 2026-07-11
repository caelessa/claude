import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import PlateBadge from '../components/PlateBadge';

const statusStyles = {
  disponivel: 'bg-route-green/10 text-route-green',
  alugado: 'bg-signal/20 text-signal-dark',
  manutencao: 'bg-route-red/10 text-route-red',
};

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    api.get('/vehicles').then((r) => setVehicles(r.data)).finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function remove(id) {
    if (!confirm('Remover este veículo? Esta ação não pode ser desfeita.')) return;
    await api.delete(`/vehicles/${id}`);
    load();
  }

  return (
    <div>
      <header className="flex items-center justify-between mb-8">
        <div>
          <p className="text-signal-dark text-xs font-mono font-bold tracking-wider mb-1">02 · FROTA</p>
          <h2 className="font-display font-bold text-2xl text-asphalt-950">Veículos</h2>
        </div>
        <Link to="/veiculos/novo" className="btn-signal">+ Cadastrar veículo</Link>
      </header>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-asphalt-900 text-white/70 text-left text-xs uppercase tracking-wide">
              <th className="px-4 py-3 font-medium">Placa</th>
              <th className="px-4 py-3 font-medium">Marca / Modelo</th>
              <th className="px-4 py-3 font-medium">Ano</th>
              <th className="px-4 py-3 font-medium">RENAVAM</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id} className="border-t border-black/5 hover:bg-black/[0.02]">
                <td className="px-4 py-3"><PlateBadge plate={v.plate} /></td>
                <td className="px-4 py-3 text-asphalt-950">{v.brand} {v.model}</td>
                <td className="px-4 py-3 font-mono text-slate-450">{v.manufacture_year}/{v.model_year}</td>
                <td className="px-4 py-3 font-mono text-slate-450">{v.renavam || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusStyles[v.status] || 'bg-black/5'}`}>
                    {v.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => remove(v.id)} className="text-xs text-route-red hover:underline">
                    Remover
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && vehicles.length === 0 && (
          <div className="p-10 text-center text-slate-450 text-sm">
            Nenhum veículo cadastrado. Envie a foto do CRLV para começar.
          </div>
        )}
      </div>
    </div>
  );
}
