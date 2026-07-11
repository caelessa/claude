const express = require('express');
const stripe = require('../config/stripe');
const prisma = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// Cria uma sessao de Checkout do Stripe para a organizacao assinar o plano.
// O frontend redireciona o usuario para a URL retornada.
router.post('/checkout-session', auth, async (req, res) => {
  try {
    const org = await prisma.organization.findUnique({ where: { id: req.user.organizationId } });
    if (!org) return res.status(404).json({ error: 'Empresa nao encontrada.' });

    let customerId = org.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: req.user.email,
        name: org.name,
        metadata: { organizationId: org.id },
      });
      customerId = customer.id;
      await prisma.organization.update({ where: { id: org.id }, data: { stripeCustomerId: customerId } });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
      success_url: `${process.env.FRONTEND_URL}/assinatura?status=sucesso`,
      cancel_url: `${process.env.FRONTEND_URL}/assinatura?status=cancelado`,
      metadata: { organizationId: org.id },
      subscription_data: { metadata: { organizationId: org.id } },
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error('[billing/checkout-session]', err);
    res.status(500).json({ error: 'Nao foi possivel iniciar o checkout de pagamento.' });
  }
});

// Cria uma sessao do Customer Portal do Stripe, onde o cliente gerencia
// (ou cancela) a propria assinatura sem precisar de telas extras nossas.
router.post('/portal-session', auth, async (req, res) => {
  try {
    const org = await prisma.organization.findUnique({ where: { id: req.user.organizationId } });
    if (!org?.stripeCustomerId) {
      return res.status(400).json({ error: 'Esta empresa ainda nao possui uma assinatura no Stripe.' });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: org.stripeCustomerId,
      return_url: `${process.env.FRONTEND_URL}/assinatura`,
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error('[billing/portal-session]', err);
    res.status(500).json({ error: 'Nao foi possivel abrir o portal de cobranca.' });
  }
});

// Webhook do Stripe: mantem o status de assinatura da organizacao em dia.
// IMPORTANTE: esta rota precisa do corpo "raw" (nao JSON parseado) para a
// verificacao de assinatura funcionar — ver a montagem em server.js.
router.post('/webhook', async (req, res) => {
  const signature = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('[billing/webhook] Assinatura invalida:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const organizationId = session.metadata?.organizationId;
        if (organizationId) {
          await prisma.organization.update({
            where: { id: organizationId },
            data: { stripeSubscriptionId: session.subscription, subscriptionStatus: 'active' },
          });
        }
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        const organizationId = subscription.metadata?.organizationId;
        const status = subscription.status === 'active' || subscription.status === 'trialing' ? 'active' : subscription.status;
        if (organizationId) {
          await prisma.organization.update({
            where: { id: organizationId },
            data: { subscriptionStatus: event.type === 'customer.subscription.deleted' ? 'canceled' : status },
          });
        }
        break;
      }
      default:
        break;
    }
    res.json({ received: true });
  } catch (err) {
    console.error('[billing/webhook] Erro ao processar evento:', err);
    res.status(500).json({ error: 'Erro ao processar webhook.' });
  }
});

module.exports = router;
