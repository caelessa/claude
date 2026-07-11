import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import PlateBadge from '../components/PlateBadge';

export default function Dashboard() {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/vehicles'),
      api.get('/drivers'),
      api.get('/contracts'),
      api.get('/payments?status=pendente'),
    ]).then(([v, d, c, p]) => {
      setVehicles(v.data);
      setDrivers(d.data);
      setContracts(c.data);
      setPayments(p.data);
    });
  }, []);

  const disponiveis = vehicles.filter((v) => v.status === 'disponivel').length;
  const alugados = vehicles.filter((v) => v.status === 'alugado').length;
  const ativos = contracts.filter((c) => c.status === 'ativo').length;

  const stats = [
    { label: 'Veículos na frota', value: vehicles.length, eyebrow: '01' },
    { label: 'Disponíveis', value: disponiveis, eyebrow: '02' },
    { label: 'Alugados', value: alugados, eyebrow: '03' },
    { label: 'Motoristas cadastrados', value: drivers.length, eyebrow: '04' },
    { label: 'Contratos ativos', value: ativos, eyebrow: '05' },
    { label: 'Cobranças pendentes', value: payments.length, eyebrow: '06' },
  ];

  return (
    <div>
      <header className="mb-8">
        <p className="text-signal-dark text-xs font-mono font-bold tracking-wider mb-1">PAINEL GERAL</p>
        <h2 className="font-display font-bold text-2xl text-asphalt-950">Visão da frota</h2>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <span className="font-mono text-[11px] text-slate-450">{s.eyebrow}</span>
            <p className="font-display font-bold text-3xl text-asphalt-950 mt-1">{s.value}</p>
            <p className="text-sm text-slate-450 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-asphalt-950">Últimos veículos</h3>
            <Link to="/veiculos" className="text-xs text-signal-dark font-medium">Ver todos</Link>
          </div>
          <div className="space-y-3">
            {vehicles.slice(0, 5).map((v) => (
              <div key={v.id} className="flex items-center justify-between text-sm">
                <PlateBadge plate={v.plate} />
                <span className="text-slate-450">{v.brand} {v.model}</span>
              </div>
            ))}
            {vehicles.length === 0 && <p className="text-sm text-slate-450">Nenhum veículo cadastrado ainda.</p>}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-asphalt-950">Cobranças pendentes</h3>
            <Link to="/pagamentos" className="text-xs text-signal-dark font-medium">Ver todas</Link>
          </div>
          <div className="space-y-3">
            {payments.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span className="text-asphalt-950 font-medium">{p.driver_name}</span>
                <span className="text-slate-450 font-mono">R$ {Number(p.amount).toFixed(2)} · {p.due_date}</span>
              </div>
            ))}
            {payments.length === 0 && <p className="text-sm text-slate-450">Nenhuma cobrança pendente.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
