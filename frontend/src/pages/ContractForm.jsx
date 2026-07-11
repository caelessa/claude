import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function ContractForm() {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [form, setForm] = useState({
    vehicle_id: '', driver_id: '', start_date: '', end_date: '',
    weekly_rent_value: '', billing_cycle: 'semanal', notes: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/vehicles').then((r) => setVehicles(r.data.filter((v) => v.status === 'disponivel')));
    api.get('/drivers').then((r) => setDrivers(r.data.filter((d) => d.status === 'ativo')));
  }, []);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/contracts', form);
      navigate('/contratos');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao criar contrato.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl">
      <header className="mb-8">
        <p className="text-signal-dark text-xs font-mono font-bold tracking-wider mb-1">04 · LOCAÇÃO</p>
        <h2 className="font-display font-bold text-2xl text-asphalt-950">Novo contrato</h2>
      </header>

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div>
          <label className="label">Veículo *</label>
          <select required className="input" value={form.vehicle_id} onChange={(e) => update('vehicle_id', e.target.value)}>
            <option value="">Selecione um veículo disponível</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>{v.plate} — {v.brand} {v.model}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Motorista *</label>
          <select required className="input" value={form.driver_id} onChange={(e) => update('driver_id', e.target.value)}>
            <option value="">Selecione um motorista ativo</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>{d.name} — {d.cpf}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Início *</label>
            <input required type="date" className="input" value={form.start_date} onChange={(e) => update('start_date', e.target.value)} />
          </div>
          <div>
            <label className="label">Fim previsto</label>
            <input type="date" className="input" value={form.end_date} onChange={(e) => update('end_date', e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Valor do aluguel (R$) *</label>
            <input required type="number" step="0.01" className="input font-mono" value={form.weekly_rent_value} onChange={(e) => update('weekly_rent_value', e.target.value)} />
          </div>
          <div>
            <label className="label">Ciclo de cobrança</label>
            <select className="input" value={form.billing_cycle} onChange={(e) => update('billing_cycle', e.target.value)}>
              <option value="semanal">Semanal</option>
              <option value="quinzenal">Quinzenal</option>
              <option value="mensal">Mensal</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label">Observações</label>
          <textarea className="input" rows={3} value={form.notes} onChange={(e) => update('notes', e.target.value)} />
        </div>

        {error && <p className="text-route-red text-sm">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-signal">
            {saving ? 'Salvando...' : 'Criar contrato'}
          </button>
          <button type="button" onClick={() => navigate('/contratos')} className="btn-ghost">Cancelar</button>
        </div>
      </form>
    </div>
  );
}
