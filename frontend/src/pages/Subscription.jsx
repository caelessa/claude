import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';

const statusLabels = {
  trialing: { label: 'Período de teste', style: 'bg-signal/20 text-signal-dark' },
  active: { label: 'Assinatura ativa', style: 'bg-route-green/10 text-route-green' },
  past_due: { label: 'Pagamento atrasado', style: 'bg-route-red/10 text-route-red' },
  canceled: { label: 'Assinatura cancelada', style: 'bg-route-red/10 text-route-red' },
};

export default function Subscription() {
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(false);
  const [params] = useSearchParams();

  function load() {
    api.get('/auth/me').then((r) => setOrg(r.data.organization));
  }

  useEffect(load, []);

  async function goToCheckout() {
    setLoading(true);
    try {
      const { data } = await api.post('/billing/checkout-session');
      window.location.href = data.url;
    } finally {
      setLoading(false);
    }
  }

  async function openPortal() {
    setLoading(true);
    try {
      const { data } = await api.post('/billing/portal-session');
      window.location.href = data.url;
    } finally {
      setLoading(false);
    }
  }

  if (!org) return null;

  const info = statusLabels[org.subscriptionStatus] || { label: org.subscriptionStatus, style: 'bg-black/5' };
  const trialDaysLeft = org.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(org.trialEndsAt) - new Date()) / (1000 * 60 * 60 * 24)))
    : null;

  return (
    <div className="max-w-lg">
      <header className="mb-8">
        <p className="text-signal-dark text-xs font-mono font-bold tracking-wider mb-1">CONTA</p>
        <h2 className="font-display font-bold text-2xl text-asphalt-950">Assinatura</h2>
      </header>

      {params.get('status') === 'sucesso' && (
        <div className="card p-4 mb-6 bg-route-green/10 border-route-green/20 text-route-green text-sm">
          Pagamento confirmado! Pode levar alguns segundos até o status atualizar aqui.
        </div>
      )}

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-slate-450">{org.name}</p>
            <span className={`inline-block mt-1 px-2 py-1 rounded-full text-xs font-medium ${info.style}`}>
              {info.label}
            </span>
          </div>
        </div>

        {org.subscriptionStatus === 'trialing' && (
          <p className="text-sm text-slate-450 mb-4">
            {trialDaysLeft > 0
              ? `Restam ${trialDaysLeft} dia(s) de teste gratuito.`
              : 'Seu período de teste terminou.'}{' '}
            Assine para continuar usando o Frota+ sem interrupções.
          </p>
        )}

        {org.subscriptionStatus === 'active' ? (
          <button onClick={openPortal} disabled={loading} className="btn-primary">
            {loading ? 'Abrindo...' : 'Gerenciar assinatura'}
          </button>
        ) : (
          <button onClick={goToCheckout} disabled={loading} className="btn-signal">
            {loading ? 'Abrindo...' : 'Assinar agora'}
          </button>
        )}
      </div>
    </div>
  );
}
