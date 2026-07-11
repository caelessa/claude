const express = require('express');
const prisma = require('../db');
const auth = require('../middleware/auth');
const requireActiveSubscription = require('../middleware/subscription');

const router = express.Router();
router.use(auth, requireActiveSubscription);

const include = { vehicle: true, driver: true };

router.get('/', async (req, res) => {
  const rows = await prisma.contract.findMany({
    where: { organizationId: req.user.organizationId },
    include,
    orderBy: { createdAt: 'desc' },
  });
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const row = await prisma.contract.findFirst({
    where: { id: req.params.id, organizationId: req.user.organizationId },
    include,
  });
  if (!row) return res.status(404).json({ error: 'Contrato nao encontrado.' });
  res.json(row);
});

router.post('/', async (req, res) => {
  const { vehicle_id, driver_id, start_date, end_date, weekly_rent_value, billing_cycle, notes } = req.body;
  if (!vehicle_id || !driver_id || !start_date || !weekly_rent_value) {
    return res.status(400).json({ error: 'vehicle_id, driver_id, start_date e weekly_rent_value sao obrigatorios.' });
  }

  const organizationId = req.user.organizationId;
  const vehicle = await prisma.vehicle.findFirst({ where: { id: vehicle_id, organizationId } });
  const driver = await prisma.driver.findFirst({ where: { id: driver_id, organizationId } });
  if (!vehicle) return res.status(404).json({ error: 'Veiculo nao encontrado.' });
  if (!driver) return res.status(404).json({ error: 'Motorista nao encontrado.' });

  const [contract] = await prisma.$transaction([
    prisma.contract.create({
      data: {
        organizationId,
        vehicleId: vehicle_id,
        driverId: driver_id,
        startDate: start_date,
        endDate: end_date || null,
        weeklyRentValue: Number(weekly_rent_value),
        billingCycle: billing_cycle || 'semanal',
        notes: notes || null,
      },
      include,
    }),
    prisma.vehicle.update({ where: { id: vehicle_id }, data: { status: 'alugado' } }),
  ]);

  res.status(201).json(contract);
});

router.put('/:id', async (req, res) => {
  const existing = await prisma.contract.findFirst({ where: { id: req.params.id, organizationId: req.user.organizationId } });
  if (!existing) return res.status(404).json({ error: 'Contrato nao encontrado.' });

  const { start_date, end_date, weekly_rent_value, billing_cycle, status, notes } = req.body;

  const operations = [
    prisma.contract.update({
      where: { id: existing.id },
      data: {
        startDate: start_date ?? existing.startDate,
        endDate: end_date,
        weeklyRentValue: weekly_rent_value ? Number(weekly_rent_value) : existing.weeklyRentValue,
        billingCycle: billing_cycle ?? existing.billingCycle,
        status: status ?? existing.status,
        notes,
      },
      include,
    }),
  ];

  if (status === 'encerrado') {
    operations.push(prisma.vehicle.update({ where: { id: existing.vehicleId }, data: { status: 'disponivel' } }));
  }

  const [contract] = await prisma.$transaction(operations);
  res.json(contract);
});

router.delete('/:id', async (req, res) => {
  const result = await prisma.contract.deleteMany({ where: { id: req.params.id, organizationId: req.user.organizationId } });
  if (result.count === 0) return res.status(404).json({ error: 'Contrato nao encontrado.' });
  res.status(204).send();
});

module.exports = router;
