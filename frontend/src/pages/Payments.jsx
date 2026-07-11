import { useEffect, useState } from 'react';
import api from '../api';

const statusStyles = {
  pago: 'bg-route-green/10 text-route-green',
  pendente: 'bg-signal/20 text-signal-dark',
};

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [form, setForm] = useState({ contract_id: '', due_date: '', amount: '' });
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');

  function load() {
    api.get(`/payments${filter ? `?status=${filter}` : ''}`).then((r) => setPayments(r.data));
  }

  useEffect(load, [filter]);
  useEffect(() => {
    api.get('/contracts').then((r) => setContracts(r.data.filter((c) => c.status === 'ativo')));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/payments', form);
      setForm({ contract_id: '', due_date: '', amount: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao lançar cobrança.');
    }
  }

  async function togglePaid(p) {
    await api.patch(`/payments/${p.id}/pagamento`, { paid: p.status !== 'pago' });
    load();
  }

  return (
    <div>
      <header className="flex items-center justify-between mb-8">
        <div>
          <p className="text-signal-dark text-xs font-mono font-bold tracking-wider mb-1">05 · FINANCEIRO</p>
          <h2 className="font-display font-bold text-2xl text-asphalt-950">Pagamentos</h2>
        </div>
        <select className="input w-40" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Todas</option>
          <option value="pendente">Pendentes</option>
          <option value="pago">Pagas</option>
        </select>
      </header>

      <div className="card p-6 mb-6">
        <h3 className="font-display font-semibold text-asphalt-950 mb-4">Lançar cobrança</h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="md:col-span-2">
            <label className="label">Contrato</label>
            <select required className="input" value={form.contract_id} onChange={(e) => setForm({ ...form, contract_id: e.target.value })}>
              <option value="">Selecione</option>
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>{c.vehicle_plate} — {c.driver_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Vencimento</label>
            <input required type="date" className="input" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </div>
          <div>
            <label className="label">Valor (R$)</label>
            <input required type="number" step="0.01" className="input font-mono" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </div>
          <div className="md:col-span-4">
            <button type="submit" className="btn-signal">Lançar</button>
            {error && <span className="text-route-red text-sm ml-3">{error}</span>}
          </div>
        </form>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-asphalt-900 text-white/70 text-left text-xs uppercase tracking-wide">
              <th className="px-4 py-3 font-medium">Veículo</th>
              <th className="px-4 py-3 font-medium">Motorista</th>
              <th className="px-4 py-3 font-medium">Vencimento</th>
              <th className="px-4 py-3 font-medium">Valor</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-t border-black/5 hover:bg-black/[0.02]">
                <td className="px-4 py-3 font-mono text-slate-450">{p.vehicle_plate}</td>
                <td className="px-4 py-3 text-asphalt-950">{p.driver_name}</td>
                <td className="px-4 py-3 font-mono text-slate-450">{p.due_date}</td>
                <td className="px-4 py-3 font-mono text-slate-450">R$ {Number(p.amount).toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusStyles[p.status]}`}>{p.status}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => togglePaid(p)} className="text-xs text-asphalt-900 font-medium hover:underline">
                    {p.status === 'pago' ? 'Marcar pendente' : 'Marcar como paga'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {payments.length === 0 && (
          <div className="p-10 text-center text-slate-450 text-sm">Nenhuma cobrança encontrada.</div>
        )}
      </div>
    </div>
  );
}
