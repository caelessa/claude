const prisma = require('../db');

/**
 * Bloqueia o acesso as rotas de negocio se a assinatura da organizacao
 * nao estiver ativa nem em periodo de teste. Deve ser usado depois do
 * middleware de autenticacao (precisa de req.user.organizationId).
 */
async function requireActiveSubscription(req, res, next) {
  try {
    const org = await prisma.organization.findUnique({
      where: { id: req.user.organizationId },
      select: { subscriptionStatus: true, trialEndsAt: true },
    });

    if (!org) return res.status(404).json({ error: 'Empresa nao encontrada.' });

    const trialValid = org.subscriptionStatus === 'trialing' && (!org.trialEndsAt || org.trialEndsAt > new Date());

    if (org.subscriptionStatus === 'active' || trialValid) {
      return next();
    }

    return res.status(402).json({
      error: 'Assinatura inativa ou periodo de teste encerrado. Atualize seu plano para continuar usando o Frota+.',
      subscriptionStatus: org.subscriptionStatus,
    });
  } catch (err) {
    console.error('[requireActiveSubscription]', err);
    res.status(500).json({ error: 'Erro ao verificar assinatura.' });
  }
}

module.exports = requireActiveSubscription;
