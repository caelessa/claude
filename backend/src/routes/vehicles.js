const express = require('express');
const multer = require('multer');
const prisma = require('../db');
const auth = require('../middleware/auth');
const requireActiveSubscription = require('../middleware/subscription');
const { runOcr, parseCrlv } = require('../utils/ocr');
const { uploadBufferToCloudinary } = require('../utils/cloudinaryUpload');

const router = express.Router();

// Sem escrita em disco: o buffer vai direto para o OCR e depois para o
// Cloudinary. Isso funciona em qualquer instancia do Render sem depender
// de disco persistente.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Envie uma foto (jpg, png, etc.) do CRLV. Arquivos PDF não são suportados pelo OCR.'));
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
  if (!req.file) return res.status(400).json({ error: 'Envie o arquivo do CRLV no campo "document".' });

  try {
    const rawText = await runOcr(req.file.buffer);
    const parsed = parseCrlv(rawText);
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, `locadora/${req.user.organizationId}/crlv`);
    res.json({ document_url: uploaded.secure_url, ...parsed });
  } catch (err) {
    console.error('[Rota /vehicles/ocr]', err);
    res.status(500).json({ error: 'Falha ao processar o CRLV.', details: err.message });
  }
});

router.get('/', async (req, res) => {
  const rows = await prisma.vehicle.findMany({
    where: { organizationId: req.user.organizationId },
    orderBy: { createdAt: 'desc' },
  });
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const row = await prisma.vehicle.findFirst({ where: { id: req.params.id, organizationId: req.user.organizationId } });
  if (!row) return res.status(404).json({ error: 'Veiculo nao encontrado.' });
  res.json(row);
});

router.post('/', async (req, res) => {
  const {
    plate, renavam, chassi, brand, model, manufacture_year, model_year,
    color, category, owner_name, document_url, raw_text,
  } = req.body;

  if (!plate) return res.status(400).json({ error: 'Placa e obrigatoria.' });

  try {
    const row = await prisma.vehicle.create({
      data: {
        organizationId: req.user.organizationId,
        plate: plate.toUpperCase(),
        renavam, chassi, brand, model,
        manufactureYear: manufacture_year,
        modelYear: model_year,
        color, category,
        ownerName: owner_name,
        crlvDocumentUrl: document_url,
        crlvRawText: raw_text,
      },
    });
    res.status(201).json(row);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Ja existe um veiculo cadastrado com esta placa.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro ao cadastrar veiculo.' });
  }
});

router.put('/:id', async (req, res) => {
  const existing = await prisma.vehicle.findFirst({ where: { id: req.params.id, organizationId: req.user.organizationId } });
  if (!existing) return res.status(404).json({ error: 'Veiculo nao encontrado.' });

  const {
    plate, renavam, chassi, brand, model, manufacture_year, model_year,
    color, category, owner_name, status,
  } = req.body;

  const row = await prisma.vehicle.update({
    where: { id: existing.id },
    data: {
      plate: plate ? plate.toUpperCase() : existing.plate,
      renavam, chassi, brand, model,
      manufactureYear: manufacture_year,
      modelYear: model_year,
      color, category,
      ownerName: owner_name,
      status,
    },
  });
  res.json(row);
});

router.delete('/:id', async (req, res) => {
  const result = await prisma.vehicle.deleteMany({ where: { id: req.params.id, organizationId: req.user.organizationId } });
  if (result.count === 0) return res.status(404).json({ error: 'Veiculo nao encontrado.' });
  res.status(204).send();
});

module.exports = router;
