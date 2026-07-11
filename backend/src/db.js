const { PrismaClient } = require('@prisma/client');

// Client unico reaproveitado em toda a aplicacao (recomendado pela Prisma
// para evitar esgotar o pool de conexoes do Postgres, especialmente em
// plataformas serverless/free-tier como Render + Neon).
const prisma = new PrismaClient();

module.exports = prisma;
