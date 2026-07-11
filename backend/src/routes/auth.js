const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

const TRIAL_DAYS = 14;

function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, organizationId: user.organizationId, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Cadastro cria a empresa (Organization = tenant) e o primeiro usuario (owner)
// de uma so vez, numa transacao. Cada empresa comeca com TRIAL_DAYS de teste.
router.post('/register', async (req, res) => {
  const { name, email, password, companyName } = req.body;
  if (!name || !email || !password || !companyName) {
    return res.status(400).json({ error: 'Nome, email, senha e nome da empresa sao obrigatorios.' });
  }

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return res.status(409).json({ error: 'Ja existe um usuario com este email.' });

  const passwordHash = bcrypt.hashSync(password, 10);
  const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);

  const user = await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: { name: companyName, subscriptionStatus: 'trialing', trialEndsAt },
    });
    return tx.user.create({
      data: { name, email, passwordHash, role: 'owner', organizationId: organization.id },
    });
  });

  const token = signToken(user);
  res.status(201).json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, organizationId: user.organizationId },
  });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !bcrypt.compareSync(password || '', user.passwordHash)) {
    return res.status(401).json({ error: 'Email ou senha invalidos.' });
  }

  const token = signToken(user);
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, organizationId: user.organizationId },
  });
});

// Usado pelo frontend para saber quem esta logado, em qual empresa,
// e o status da assinatura (para mostrar avisos de trial/cobranca).
router.get('/me', auth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ error: 'Usuario nao encontrado.' });

  const organization = await prisma.organization.findUnique({ where: { id: user.organizationId } });

  res.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    organization: {
      id: organization.id,
      name: organization.name,
      subscriptionStatus: organization.subscriptionStatus,
      trialEndsAt: organization.trialEndsAt,
    },
  });
});

module.exports = router;
