# Deploy do Frota+ como SaaS (GitHub + Render + Vercel)

Este guia coloca o Frota+ no ar como um SaaS multi-tenant real: várias locadoras podem se
cadastrar, cada uma com seus próprios veículos, motoristas e cobranças, totalmente isolados.

## Visão geral da arquitetura

```
GitHub (código-fonte)
   ├─ Render  → backend (API Node/Express) + Postgres via Neon
   └─ Vercel  → frontend (React/Vite)

Cloudinary → fotos de CRLV/CNH (armazenamento permanente)
Stripe     → cobrança das assinaturas
```

Por que essa combinação:
- **Render**: hospeda o backend gratuitamente, com deploy automático a cada push no GitHub.
- **Neon** (não o Postgres do Render): o banco gratuito do Render é apagado após 30 dias —
  inviável para dados reais. O Neon tem um plano gratuito **permanente** e compatível 1:1
  com Postgres.
- **Cloudinary**: o disco do Render é temporário (é apagado a cada novo deploy), então as
  fotos de CRLV/CNH precisam ficar em um storage externo. O plano gratuito é suficiente.
- **Vercel**: melhor experiência para hospedar um app React/Vite, com deploy automático por
  branch/PR e domínio HTTPS grátis.

## Passo 1 — Subir o código no GitHub

```bash
cd locadora-app
git init
git add .
git commit -m "Frota+ SaaS"
```
Crie um repositório vazio no GitHub e siga as instruções que ele mostra para `git push`.

## Passo 2 — Criar o banco de dados (Neon)

1. Crie uma conta gratuita em [neon.tech](https://neon.tech)
2. Crie um projeto e copie a **Connection string** (algo como
   `postgresql://usuario:senha@ep-xxxx.neon.tech/neondb?sslmode=require`)
3. No seu computador, rode a primeira migração do banco:
   ```bash
   cd backend
   cp .env.example .env
   # cole a connection string do Neon na variável DATABASE_URL do .env
   npm install
   npx prisma migrate dev --name init
   ```
   Isso cria as tabelas no Neon e gera os arquivos de migração dentro de
   `backend/prisma/migrations` — **comite esses arquivos no Git**, o Render vai usá-los.

## Passo 3 — Armazenamento de arquivos (Cloudinary)

1. Crie uma conta gratuita em [cloudinary.com](https://cloudinary.com)
2. No painel, copie **Cloud name**, **API Key** e **API Secret**
3. Guarde para usar nas variáveis de ambiente do Render (passo 5)

## Passo 4 — Cobrança (Stripe)

1. Crie uma conta em [stripe.com](https://stripe.com) (pode começar em modo de teste, sem
   dados bancários reais)
2. Em **Product catalog**, crie um produto (ex.: "Frota+ Plano Mensal") com um preço
   recorrente (ex.: R$ 99/mês) e copie o **Price ID** (`price_...`)
3. Copie a **Secret key** de teste em **Developers → API keys** (`sk_test_...`)
4. Configure o webhook depois que o backend estiver publicado (passo 5.4)

## Passo 5 — Backend no Render

### 5.1 Criar o serviço

1. Em [render.com](https://render.com), clique em **New → Blueprint**
2. Conecte seu repositório do GitHub — o Render vai detectar o arquivo `render.yaml` na
   raiz do projeto automaticamente
3. Confirme a criação do serviço `locadora-backend`

### 5.2 Configurar as variáveis de ambiente

No painel do serviço, em **Environment**, preencha:

| Variável | Valor |
|---|---|
| `JWT_SECRET` | uma string longa e aleatória |
| `DATABASE_URL` | connection string do Neon |
| `FRONTEND_URL` | URL do seu app na Vercel (preencha depois do passo 6, ex.: `https://frota-app.vercel.app`) |
| `CORS_ORIGIN` | mesma URL da Vercel |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | do passo 3 |
| `STRIPE_SECRET_KEY` | do passo 4 |
| `STRIPE_PRICE_ID` | do passo 4 |
| `STRIPE_WEBHOOK_SECRET` | preencha depois do passo 5.4 |

### 5.3 Deploy

O Render já builda e sobe o serviço automaticamente. Anote a URL pública gerada
(ex.: `https://locadora-backend.onrender.com`) — é o `VITE_API_URL` do frontend.

> **Nota:** no plano gratuito, o serviço "dorme" após 15 minutos sem uso e demora cerca de
> 30-60 segundos para responder ao primeiro acesso seguinte. Para produção séria, o plano
> Starter (pago) remove essa espera.

### 5.4 Configurar o webhook do Stripe

1. No Stripe, vá em **Developers → Webhooks → Add endpoint**
2. URL do endpoint: `https://SEU-BACKEND.onrender.com/api/billing/webhook`
3. Eventos: `checkout.session.completed`, `customer.subscription.updated`,
   `customer.subscription.deleted`
4. Copie o **Signing secret** (`whsec_...`) e cole na variável `STRIPE_WEBHOOK_SECRET` no
   Render, depois clique em **Manual Deploy → Deploy latest commit** para aplicar

## Passo 6 — Frontend na Vercel

1. Em [vercel.com](https://vercel.com), clique em **Add New → Project** e importe o mesmo
   repositório do GitHub
2. Em **Root Directory**, selecione `frontend`
3. Em **Environment Variables**, adicione `VITE_API_URL` apontando para
   `https://SEU-BACKEND.onrender.com/api`
4. Clique em **Deploy**

Depois do deploy, volte ao Render e atualize `FRONTEND_URL` e `CORS_ORIGIN` com a URL final
da Vercel (ex.: `https://frota-app.vercel.app`), e faça um novo deploy do backend.

## Deploy automático daqui pra frente

A partir de agora, qualquer `git push` para a branch principal no GitHub dispara
automaticamente um novo deploy tanto no Render quanto na Vercel — sem nenhum passo manual
extra.

## Testando o fluxo de assinatura localmente (opcional)

Para testar webhooks do Stripe sem publicar nada, use a [Stripe CLI](https://stripe.com/docs/stripe-cli):

```bash
stripe listen --forward-to localhost:3001/api/billing/webhook
```
Ela imprime um `whsec_...` temporário para colocar no seu `.env` local.

## Resumo de custos

| Serviço | Plano usado | Custo |
|---|---|---|
| GitHub | Free | R$ 0 |
| Render (backend) | Free (ou Starter US$ 7/mês para não "dormir") | R$ 0 ou ~US$ 7/mês |
| Neon (Postgres) | Free | R$ 0 |
| Cloudinary (arquivos) | Free | R$ 0 |
| Vercel (frontend) | Free (Hobby) | R$ 0 |
| Stripe | Sem mensalidade, cobra taxa por transação | Só sobre o que você faturar |

Ou seja: dá para rodar o SaaS inteiro sem custo fixo algum até começar a faturar de verdade.
