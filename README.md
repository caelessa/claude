# Frota+ — SaaS de locação de veículos para motoristas de app

Aplicação multi-tenant: várias locadoras podem se cadastrar e usar o mesmo sistema, cada
uma com seus dados totalmente isolados. Cadastra **veículos a partir do CRLV** e
**motoristas a partir da CNH**, lendo os documentos automaticamente por OCR, controla
contratos e pagamentos, e cobra assinatura mensal via Stripe.

## Stack

| Camada | Tecnologia | Onde roda |
|---|---|---|
| Frontend | React + Vite + Tailwind CSS | Vercel |
| Backend | Node.js + Express + Prisma | Render |
| Banco de dados | PostgreSQL | Neon (free tier permanente) |
| Arquivos (CRLV/CNH) | Cloudinary | Cloudinary |
| OCR | Tesseract.js (open-source, sem API paga) | dentro do backend |
| Autenticação | JWT + bcrypt | — |
| Cobrança | Stripe Checkout + Customer Portal | Stripe |
| Versionamento/CI | GitHub (deploy automático a cada push) | GitHub |

## Estrutura

```
locadora-app/
├── backend/           # API REST multi-tenant (Node/Express/Prisma)
│   └── prisma/schema.prisma
├── frontend/          # Painel administrativo (React)
├── render.yaml         # Infraestrutura como código do backend (Render)
└── DEPLOY.md           # Passo a passo completo de publicação
```

## Como funciona o multi-tenant

- Cada empresa que se cadastra vira uma `Organization` (tenant), com 14 dias de teste
  grátis (`subscriptionStatus: trialing`).
- Todo usuário pertence a uma organização; todo veículo, motorista, contrato e pagamento
  tem um `organizationId` e é sempre filtrado por ele — nenhuma empresa enxerga dado de
  outra.
- Depois do teste, a organização precisa de assinatura ativa (Stripe) para continuar
  usando a API — isso é validado a cada requisição pelo middleware
  `requireActiveSubscription`.

## Rodando localmente

Veja o [DEPLOY.md](./DEPLOY.md) para o passo a passo completo de configuração de banco
(Neon), armazenamento (Cloudinary), cobrança (Stripe) e publicação (Render + Vercel).

Resumo rápido para rodar local:

```bash
# Backend
cd backend
cp .env.example .env   # preencha DATABASE_URL (Neon), Cloudinary e Stripe
npm install
npx prisma migrate dev --name init
npm run dev

# Frontend (em outro terminal)
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Publicando como SaaS

Siga o guia completo em **[DEPLOY.md](./DEPLOY.md)**: GitHub → Render (backend + Neon) →
Vercel (frontend) → Cloudinary → Stripe, com deploy automático a cada `git push`.
