require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const vehicleRoutes = require('./routes/vehicles');
const driverRoutes = require('./routes/drivers');
const contractRoutes = require('./routes/contracts');
const paymentRoutes = require('./routes/payments');
const billingRoutes = require('./routes/billing');

const app = express();

// Aceita a origem configurada em produção (frontend na Vercel) e qualquer
// preview deploy do mesmo projeto na Vercel (*.vercel.app), além do
// localhost durante o desenvolvimento.
const allowedOrigins = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true); // chamadas server-to-server, curl, etc.
      const ok =
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app') ||
        origin.startsWith('http://localhost');
      callback(ok ? null : new Error('Origem não permitida pelo CORS.'), ok);
    },
  })
);

// O webhook do Stripe precisa do corpo em formato "raw" (bytes originais)
// para validar a assinatura — por isso essa rota especifica recebe raw()
// antes do parser JSON global. O body-parser evita reprocessar o corpo
// (via req._body), então isso não quebra as outras rotas de /api/billing.
app.use('/api/billing/webhook', express.raw({ type: 'application/json' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/billing', billingRoutes);

app.use((req, res) => res.status(404).json({ error: 'Rota nao encontrada.' }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API da locadora rodando em http://localhost:${PORT}`));
