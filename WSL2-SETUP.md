# 🐧 Setup WSL2 - Fidelidade Sustentável

## Guia para Rodar no Windows com WSL2

Você tem **2 opções** para rodar o projeto no WSL2:

---

## 🐳 OPÇÃO 1: Docker Desktop + WSL2 (Recomendado)

### Passo 1: Instalar Docker Desktop no Windows

1. Baixe: https://www.docker.com/products/docker-desktop
2. Instale no **Windows** (não no WSL)
3. Reinicie o computador se solicitado

### Passo 2: Ativar Integração WSL2

1. Abra o **Docker Desktop** no Windows
2. Vá em **Settings** (ícone de engrenagem no topo)
3. No menu lateral, clique em **Resources** → **WSL Integration**
4. Ative estas opções:
   - ✅ **Enable integration with my default WSL distro**
   - ✅ Ative também sua distro específica (Ubuntu, Debian, etc.)
5. Clique em **Apply & Restart**
6. Aguarde o Docker Desktop reiniciar

### Passo 3: Verificar no WSL

Abra o terminal WSL e rode:

```bash
docker --version
docker-compose --version
```

**Se aparecer as versões:** Docker está configurado! ✅

Agora rode:

```bash
./dev-start.sh
```

E depois:

```bash
docker-compose up
```

**Acesse:**
- API: http://localhost:3000
- Admin: http://localhost:3001

---

## 🖥️ OPÇÃO 2: PostgreSQL Local no WSL (Sem Docker)

Se preferir não usar Docker, pode instalar PostgreSQL direto no WSL.

### Passo 1: Instalar PostgreSQL no WSL

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
```

### Passo 2: Iniciar PostgreSQL

```bash
sudo service postgresql start
```

Para iniciar automaticamente sempre que abrir o WSL, adicione ao `~/.bashrc`:

```bash
echo 'sudo service postgresql start > /dev/null 2>&1' >> ~/.bashrc
```

### Passo 3: Configurar Senha do PostgreSQL

```bash
sudo -u postgres psql
```

No prompt do PostgreSQL:

```sql
ALTER USER postgres WITH PASSWORD 'postgres';
\q
```

### Passo 4: Rodar Setup Automático

```bash
./dev-start-local.sh
```

Este script vai:
- Criar o banco de dados 'app'
- Instalar dependências
- Gerar Prisma Client
- Rodar migrations
- Perguntar se quer rodar o seed

### Passo 5: Rodar a Aplicação

**Terminal 1 - Backend:**
```bash
cd apps/api
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd apps/admin
npm run dev
```

**Acesse:**
- API: http://localhost:3000
- Admin: http://localhost:3001

---

## 🔐 Usuários para Login

Após rodar o seed, use:

| Email | Senha | Tipo |
|-------|-------|------|
| `admin@fidelidade.com` | `Admin123!` | Administrador |
| `partner@empresa.com` | `Partner123!` | Parceiro |
| `member@email.com` | `Member123!` | Membro |

---

## 🛠️ Comandos Úteis WSL2

### Gerenciar PostgreSQL (Opção 2)

```bash
# Iniciar
sudo service postgresql start

# Parar
sudo service postgresql stop

# Status
sudo service postgresql status

# Reiniciar
sudo service postgresql restart
```

### Ver Dados no Prisma Studio

```bash
cd apps/api
npm run prisma:studio
# Abre em http://localhost:5555
```

### Resetar Banco

```bash
cd apps/api
npx prisma migrate reset
# Confirme com 'y' - apaga tudo e recria com seed
```

---

## ⚠️ Troubleshooting WSL2

### Docker não funciona no WSL

**Erro:** `The command 'docker' could not be found`

**Solução:**
1. Verifique se Docker Desktop está rodando no Windows
2. Vá em Settings → Resources → WSL Integration
3. Ative sua distro e clique em Apply & Restart
4. Feche e reabra o terminal WSL

### PostgreSQL não inicia

**Erro:** `Failed to start postgresql.service`

**Solução:**
```bash
# Remover arquivo de lock
sudo rm /var/run/postgresql/.s.PGSQL.5432.lock

# Reiniciar
sudo service postgresql restart
```

### Porta já em uso

**Erro:** `Port 3000 is already in use`

**Solução:**
```bash
# Ver processos na porta 3000
lsof -i :3000

# Matar processo (substitua PID)
kill -9 <PID>
```

### Permissões negadas

**Erro:** `permission denied`

**Solução:**
```bash
# Dar permissão aos scripts
chmod +x dev-start.sh dev-start-local.sh

# Se for problema com PostgreSQL
sudo chmod -R 775 /var/run/postgresql
```

---

## 🚀 Resumo Rápido

**COM Docker Desktop:**
```bash
./dev-start.sh           # Setup
docker-compose up        # Rodar tudo
```

**SEM Docker (PostgreSQL local):**
```bash
sudo service postgresql start    # Iniciar banco
./dev-start-local.sh            # Setup
cd apps/api && npm run dev      # Terminal 1
cd apps/admin && npm run dev    # Terminal 2
```

**Acesse:** http://localhost:3001
**Login:** `admin@fidelidade.com` / `Admin123!`

---

## 📚 Mais Informações

- [DEV-SETUP.md](DEV-SETUP.md) - Guia completo de desenvolvimento
- [INICIO-RAPIDO.md](INICIO-RAPIDO.md) - Início rápido
- [Design System Report](.agents/progress/DESIGN-SYSTEM-FINAL-REPORT.md) - Tema visual

---

**Dica:** Prefira a Opção 1 (Docker Desktop) se possível, é mais fácil de gerenciar e isola melhor o ambiente de desenvolvimento.
