const express = require('express');
const multer = require('multer');
const prisma = require('../db');
const auth = require('../middleware/auth');
const requireActiveSubscription = require('../middleware/subscription');
const { runOcr, parseCnh } = require('../utils/ocr');
const { uploadBufferToCloudinary } = require('../utils/cloudinaryUpload');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Envie uma foto (jpg, png, etc.) da CNH. Arquivos PDF não são suportados pelo OCR.'));
    }
    cb(null, true);
  },
});

function handleUpload(req, res, next) {
  upload.single('document')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
}

router.use(auth, requireActiveSubscription);

router.post('/ocr', handleUpload, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Envie o arquivo da CNH no campo "document".' });

  try {
    const rawText = await runOcr(req.file.buffer);
    const parsed = parseCnh(rawText);
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, `locadora/${req.user.organizationId}/cnh`);
    res.json({ document_url: uploaded.secure_url, ...parsed });
  } catch (err) {
    console.error('[Rota /drivers/ocr]', err);
    res.status(500).json({ error: 'Falha ao processar a CNH.', details: err.message });
  }
});

router.get('/', async (req, res) => {
  const rows = await prisma.driver.findMany({
    where: { organizationId: req.user.organizationId },
    orderBy: { createdAt: 'desc' },
  });
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const row = await prisma.driver.findFirst({ where: { id: req.params.id, organizationId: req.user.organizationId } });
  if (!row) return res.status(404).json({ error: 'Motorista nao encontrado.' });
  res.json(row);
});

router.post('/', async (req, res) => {
  const { name, cpf, cnh_number, cnh_category, cnh_expiration, phone, email, document_url, raw_text } = req.body;
  if (!name) return res.status(400).json({ error: 'Nome e obrigatorio.' });

  try {
    const row = await prisma.driver.create({
      data: {
        organizationId: req.user.organizationId,
        name, cpf,
        cnhNumber: cnh_number,
        cnhCategory: cnh_category,
        cnhExpiration: cnh_expiration,
        phone, email,
        cnhDocumentUrl: document_url,
        cnhRawText: raw_text,
      },
    });
    res.status(201).json(row);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Ja existe um motorista cadastrado com este CPF.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro ao cadastrar motorista.' });
  }
});

router.put('/:id', async (req, res) => {
  const existing = await prisma.driver.findFirst({ where: { id: req.params.id, organizationId: req.user.organizationId } });
  if (!existing) return res.status(404).json({ error: 'Motorista nao encontrado.' });

  const { name, cpf, cnh_number, cnh_category, cnh_expiration, phone, email, status } = req.body;

  const row = await prisma.driver.update({
    where: { id: existing.id },
    data: {
      name: name || existing.name,
      cpf, phone, email, status,
      cnhNumber: cnh_number,
      cnhCategory: cnh_category,
      cnhExpiration: cnh_expiration,
    },
  });
  res.json(row);
});

router.delete('/:id', async (req, res) => {
  const result = await prisma.driver.deleteMany({ where: { id: req.params.id, organizationId: req.user.organizationId } });
  if (result.count === 0) return res.status(404).json({ error: 'Motorista nao encontrado.' });
  res.status(204).send();
});

module.exports = router;
