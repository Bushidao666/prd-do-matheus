# 🚀 Início Rápido - 3 Passos

## Rodar o Projeto Fidelidade Sustentável

### Opção A: Setup Automático (RECOMENDADO)

```bash
./dev-start.sh
```

Este script vai:
1. Verificar e subir o PostgreSQL
2. Instalar dependências se necessário
3. Gerar Prisma Client
4. Aplicar migrations
5. Perguntar se quer rodar o seed (dados de teste)

Depois, escolha como rodar:

**Com Docker Compose:**
```bash
docker-compose up
```

**Ou Manual (2 terminais):**
```bash
# Terminal 1
cd apps/api
npm run dev

# Terminal 2
cd apps/admin
npm run dev
```

### Opção B: Passo a Passo Manual

```bash
# 1. Subir PostgreSQL
docker-compose up -d postgres

# 2. Instalar dependências
npm install

# 3. Setup do Prisma
cd apps/api
npm run prisma:generate
npm run prisma:migrate

# 4. Popular com dados de teste
npm run prisma:seed
cd ../..

# 5. Rodar aplicação
docker-compose up
# OU rodar manualmente (2 terminais - ver Opção A)
```

---

## 🌐 Acessar Aplicação

Após rodar:

- **Frontend Admin:** http://localhost:3001
- **Backend API:** http://localhost:3000

## 🔐 Login

Use um destes usuários criados pelo seed:

| Tipo | Email | Senha | Acesso |
|------|-------|-------|---------|
| **Admin** | `admin@fidelidade.com` | `Admin123!` | Total |
| **Parceiro** | `partner@empresa.com` | `Partner123!` | Recompensas |
| **Membro** | `member@email.com` | `Member123!` | Catálogo |

---

## 🎨 Interface

O sistema usa o tema **"Eco-Fidelidade"**:
- Verde Folha (#22c55e, #16a34a)
- Fundo Branco Sólido
- Tipografia: Inter + Poppins

---

## 📊 Visualizar Dados

Para abrir o Prisma Studio (interface visual do banco):

```bash
cd apps/api
npm run prisma:studio
```

Abre em: http://localhost:5555

---

## 🔄 Reset do Banco

Se quiser limpar tudo e recomeçar:

```bash
cd apps/api
npx prisma migrate reset  # Confirme com 'y'
```

Isso apaga tudo, recria as tabelas e roda o seed automaticamente.

---

## 📚 Documentação Completa

Veja [DEV-SETUP.md](DEV-SETUP.md) para:
- Troubleshooting
- Scripts disponíveis
- Configurações avançadas
- Arquitetura do projeto

---

## ✅ Pronto!

Acesse http://localhost:3001 e faça login! 🎉
