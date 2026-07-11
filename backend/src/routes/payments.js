const express = require('express');
const prisma = require('../db');
const auth = require('../middleware/auth');
const requireActiveSubscription = require('../middleware/subscription');

const router = express.Router();
router.use(auth, requireActiveSubscription);

const include = { contract: { include: { vehicle: true, driver: true } } };

router.get('/', async (req, res) => {
  const { status, contract_id } = req.query;
  const where = {
    contract: { organizationId: req.user.organizationId },
    ...(status ? { status } : {}),
    ...(contract_id ? { contractId: contract_id } : {}),
  };

  const rows = await prisma.payment.findMany({ where, include, orderBy: { dueDate: 'asc' } });
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { contract_id, due_date, amount, payment_method } = req.body;
  if (!contract_id || !due_date || !amount) {
    return res.status(400).json({ error: 'contract_id, due_date e amount sao obrigatorios.' });
  }

  const contract = await prisma.contract.findFirst({ where: { id: contract_id, organizationId: req.user.organizationId } });
  if (!contract) return res.status(404).json({ error: 'Contrato nao encontrado.' });

  const row = await prisma.payment.create({
    data: { contractId: contract_id, dueDate: due_date, amount: Number(amount), paymentMethod: payment_method || null },
    include,
  });
  res.status(201).json(row);
});

// Marca uma cobranca como paga (ou reabre) e registra a data/forma de pagamento
router.patch('/:id/pagamento', async (req, res) => {
  const existing = await prisma.payment.findFirst({
    where: { id: req.params.id, contract: { organizationId: req.user.organizationId } },
  });
  if (!existing) return res.status(404).json({ error: 'Pagamento nao encontrado.' });

  const { paid, paid_date, payment_method } = req.body;
  const row = await prisma.payment.update({
    where: { id: existing.id },
    data: {
      status: paid ? 'pago' : 'pendente',
      paidDate: paid ? paid_date || new Date().toISOString().slice(0, 10) : null,
      paymentMethod: payment_method || existing.paymentMethod,
    },
    include,
  });
  res.json(row);
});

router.delete('/:id', async (req, res) => {
  const result = await prisma.payment.deleteMany({
    where: { id: req.params.id, contract: { organizationId: req.user.organizationId } },
  });
  if (result.count === 0) return res.status(404).json({ error: 'Pagamento nao encontrado.' });
  res.status(204).send();
});

module.exports = router;
