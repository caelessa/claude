import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import PlateBadge from '../components/PlateBadge';

const statusStyles = {
  ativo: 'bg-route-green/10 text-route-green',
  encerrado: 'bg-black/5 text-slate-450',
};

export default function Contracts() {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    api.get('/contracts').then((r) => setContracts(r.data)).finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function encerrar(id) {
    if (!confirm('Encerrar este contrato? O veículo voltará a ficar disponível.')) return;
    await api.put(`/contracts/${id}`, { status: 'encerrado' });
    load();
  }

  return (
    <div>
      <header className="flex items-center justify-between mb-8">
        <div>
          <p className="text-signal-dark text-xs font-mono font-bold tracking-wider mb-1">04 · LOCAÇÃO</p>
          <h2 className="font-display font-bold text-2xl text-asphalt-950">Contratos</h2>
        </div>
        <Link to="/contratos/novo" className="btn-signal">+ Novo contrato</Link>
      </header>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-asphalt-900 text-white/70 text-left text-xs uppercase tracking-wide">
              <th className="px-4 py-3 font-medium">Veículo</th>
              <th className="px-4 py-3 font-medium">Motorista</th>
              <th className="px-4 py-3 font-medium">Início</th>
              <th className="px-4 py-3 font-medium">Valor</th>
              <th className="px-4 py-3 font-medium">Ciclo</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {contracts.map((c) => (
              <tr key={c.id} className="border-t border-black/5 hover:bg-black/[0.02]">
                <td className="px-4 py-3"><PlateBadge plate={c.vehicle_plate} /></td>
                <td className="px-4 py-3 text-asphalt-950">{c.driver_name}</td>
                <td className="px-4 py-3 font-mono text-slate-450">{c.start_date}</td>
                <td className="px-4 py-3 font-mono text-slate-450">R$ {Number(c.weekly_rent_value).toFixed(2)}</td>
                <td className="px-4 py-3 text-slate-450">{c.billing_cycle}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusStyles[c.status] || 'bg-black/5'}`}>
                    {c.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {c.status === 'ativo' && (
                    <button onClick={() => encerrar(c.id)} className="text-xs text-route-red hover:underline">
                      Encerrar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && contracts.length === 0 && (
          <div className="p-10 text-center text-slate-450 text-sm">Nenhum contrato cadastrado ainda.</div>
        )}
      </div>
    </div>
  );
}
