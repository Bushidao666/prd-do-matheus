# Frontend Admin - Documentação de Implementação

## Visão Geral

Frontend completo do painel administrativo do programa de fidelidade, implementado com **Next.js 14 App Router**, **TypeScript**, **shadcn/ui** e **React Query**.

## Estrutura do Projeto

```
apps/admin/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx          # Página de login com validação
│   │   └── layout.tsx               # Layout para rotas de autenticação
│   ├── (dashboard)/
│   │   ├── dashboard/page.tsx       # Dashboard principal do usuário
│   │   ├── catalog/page.tsx         # Catálogo de recompensas
│   │   ├── history/page.tsx         # Histórico de transações
│   │   └── layout.tsx               # Layout para rotas do dashboard
│   ├── (admin)/
│   │   ├── users/page.tsx           # CRUD de usuários
│   │   ├── partners/page.tsx        # CRUD de parceiros
│   │   ├── rewards/page.tsx         # CRUD de recompensas
│   │   └── layout.tsx               # Layout para rotas administrativas
│   ├── api/
│   │   └── session/route.ts         # API route para gerenciamento de sessão
│   └── layout.tsx                   # Root layout com providers
├── components/
│   ├── shared/
│   │   ├── balance-card.tsx         # Card de saldo de pontos
│   │   ├── reward-card.tsx          # Card de recompensa
│   │   ├── transaction-row.tsx      # Linha de transação
│   │   └── redemption-dialog.tsx    # Dialog de confirmação de resgate
│   ├── providers/
│   │   ├── auth-provider.tsx        # Context provider de autenticação
│   │   ├── query-provider.tsx       # React Query provider
│   │   └── theme-provider.tsx       # Theme provider (dark/light mode)
│   └── ui/                          # Componentes shadcn/ui
├── lib/
│   ├── api/
│   │   ├── client.ts                # Cliente HTTP base
│   │   ├── users.ts                 # API client de usuários
│   │   ├── partners.ts              # API client de parceiros
│   │   ├── rewards.ts               # API client de recompensas
│   │   ├── ledger.ts                # API client de ledger
│   │   └── redemptions.ts           # API client de resgates
│   └── auth/
│       ├── api.ts                   # API client de autenticação
│       ├── hooks.ts                 # Hooks de autenticação
│       ├── session.ts               # Gerenciamento de sessão
│       └── types.ts                 # Types de autenticação
└── middleware.ts                     # Middleware de proteção de rotas
```

## Funcionalidades Implementadas

### 1. Sistema de Autenticação

#### Login & Sessão
- **Página de Login** (`/login`)
  - Formulário com validação (Zod + React Hook Form)
  - Estados de loading e erro
  - Integração com API `/api/auth/login`
  - Redirect automático após login

- **AuthProvider**
  - Context API para gerenciamento de estado de autenticação
  - Persistência de sessão em cookies HTTP-only
  - Métodos: `login`, `logout`, `refreshUser`
  - Hook `useAuth()` para acesso ao contexto

- **Middleware de Proteção**
  - Valida sessão em todas as rotas protegidas
  - Redireciona para `/login` se não autenticado
  - Valida expiração de tokens (access e refresh)
  - Previne acesso a `/login` quando já autenticado

#### Hooks de Autenticação
- `useAuth()` - Acesso ao contexto de autenticação
- `useLogin()` - Hook para realizar login
- `useLogout()` - Hook para realizar logout
- `useRequireAuth()` - Hook para componentes que requerem autenticação
- `useRequireRole(roles)` - Hook para componentes que requerem roles específicas

### 2. Dashboard do Usuário

#### Dashboard Principal (`/dashboard`)
- **BalanceCard**: Exibe saldo de pontos disponíveis
- **Cards de Estatísticas**:
  - Ganhos recentes (últimas transações de EARN)
  - Resgates recentes (últimas transações de REDEEM)
- **Lista de Transações Recentes**:
  - 5 últimas transações
  - Ícones e cores por tipo (ganho/resgate/ajuste)
  - Formatação de datas em português

#### Catálogo de Recompensas (`/catalog`)
- **Grid Responsivo** de RewardCards
- **Filtros**:
  - Busca por nome/descrição
  - Filtro por categoria
  - Filtro por parceiro
- **RewardCard**:
  - Imagem da recompensa (com fallback)
  - Nome, descrição, categoria
  - Custo em pontos
  - Indicador de estoque
  - Badge de status
  - Botão de resgate
- **RedemptionDialog**:
  - Seleção de quantidade
  - Campo de observações
  - Validação de saldo
  - Cálculo de saldo após resgate
  - Controle de quantidade máxima (estoque/pontos)

#### Histórico de Transações (`/history`)
- **Tabela de Transações**
  - Paginação client-side (20 itens por página)
- **Filtros**:
  - Por tipo (todos/ganhos/resgates/ajustes)
  - Ordenação (mais recentes/mais antigas)
- **TransactionRow**:
  - Ícone e cor por tipo
  - Descrição da transação
  - Data e hora formatadas
  - Valor em pontos (+ ou -)

### 3. Painel Administrativo

#### Gerenciamento de Usuários (`/users`)
- **Tabela de Usuários**
  - Avatar com ícone
  - Nome, CPF, email, telefone
  - Badge de role (Admin/Member/Partner)
  - Badge de status (Active/Inactive/Invited/Suspended)
  - Ações (Editar/Deletar)
- **Filtros**:
  - Busca por nome, email ou CPF
  - Filtro por role
  - Filtro por status
  - Paginação server-side

#### Gerenciamento de Parceiros (`/partners`)
- **Tabela de Parceiros**
  - Avatar com ícone
  - Nome, razão social, responsável
  - Contatos (email, WhatsApp, telefone)
  - Badge de status (Active/Inactive)
  - Ações (Editar/Deletar)
- **Filtros**:
  - Busca por nome ou razão social
  - Filtro por status
  - Paginação server-side

#### Gerenciamento de Recompensas (`/rewards`)
- **Tabela de Recompensas**
  - Avatar com ícone
  - Nome, descrição, categoria
  - Parceiro vinculado
  - Custo em pontos
  - Estoque (disponível/ilimitado)
  - Badge de status (Active/Inactive/Out of Stock/Archived)
  - Ações (Editar/Deletar)
- **Filtros**:
  - Busca por nome ou descrição
  - Filtro por parceiro
  - Filtro por status
  - Paginação server-side

### 4. API Clients

Todos os API clients são implementados com:
- **Zod schemas** para validação de tipos
- **TypeScript** strict mode
- **Error handling** consistente
- **Type safety** completa

#### Clients Implementados
- **UsersAPIClient** (`lib/api/users.ts`)
  - CRUD: fetchUsers, fetchUser, createUser, updateUser, deleteUser
  - Ledger: fetchUserBalance, fetchUserLedger

- **PartnersAPIClient** (`lib/api/partners.ts`)
  - CRUD: fetchPartners, fetchPartner, createPartner, updatePartner, deletePartner

- **RewardsAPIClient** (`lib/api/rewards.ts`)
  - CRUD: fetchRewards, fetchReward, createReward, updateReward, deleteReward

- **LedgerAPIClient** (`lib/api/ledger.ts`)
  - fetchLedgerSummary, fetchLedgerActivities

- **RedemptionsAPIClient** (`lib/api/redemptions.ts`)
  - getRewardDetail, createRedemption, getMyRedemptions

- **AuthAPIClient** (`lib/auth/api.ts`)
  - login, registerAdmin, refresh, logout

### 5. Componentes Compartilhados

#### BalanceCard
- Exibe saldo de pontos
- Loading state com Skeleton
- Formatação numérica em pt-BR

#### RewardCard
- Card responsivo de recompensa
- Imagem com fallback
- Badge de categoria
- Indicador de estoque
- Estado de disponibilidade
- Botão de resgate condicional

#### TransactionRow
- Linha de transação formatada
- Ícones por tipo (ganho/resgate/ajuste)
- Cores condicionais
- Formatação de data com date-fns
- Valor com sinal (+ ou -)

#### RedemptionDialog
- Modal de confirmação de resgate
- Input de quantidade com validação
- Campo de observações
- Cálculo de saldo em tempo real
- Validação de pontos suficientes
- Preview de saldo após resgate

## Tecnologias Utilizadas

- **Next.js 14** - App Router, Server Components, API Routes
- **TypeScript** - Type safety
- **shadcn/ui** - Componentes UI (15 componentes instalados)
- **React Hook Form** - Gerenciamento de formulários
- **Zod** - Validação de schemas
- **Tanstack React Query** - Cache e estado server
- **date-fns** - Formatação de datas
- **lucide-react** - Ícones
- **sonner** - Toast notifications
- **Tailwind CSS** - Estilização
- **next-themes** - Dark/Light mode

## Componentes shadcn/ui Instalados

1. button
2. card
3. input
4. label
5. dialog
6. dropdown-menu
7. toast
8. skeleton
9. table
10. badge
11. select
12. checkbox
13. textarea
14. form

## Padrões de Código

### Validação de Forms
```tsx
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(schema)
});
```

### API Calls
```tsx
import { fetchUsers } from "@/lib/api/users";

const data = await fetchUsers({
  role: "MEMBER",
  status: "ACTIVE",
  page: 1,
  pageSize: 20
});
```

### Autenticação
```tsx
import { useAuth } from "@/components/providers/auth-provider";

const { user, isAuthenticated, logout } = useAuth();
```

## Rotas Implementadas

### Públicas
- `/login` - Página de login

### Protegidas (Dashboard)
- `/dashboard` - Dashboard principal
- `/catalog` - Catálogo de recompensas
- `/history` - Histórico de transações

### Protegidas (Admin)
- `/users` - Gerenciamento de usuários
- `/partners` - Gerenciamento de parceiros
- `/rewards` - Gerenciamento de recompensas

### API Routes
- `POST /api/session` - Criar sessão
- `GET /api/session` - Obter sessão atual
- `DELETE /api/session` - Deletar sessão (logout)

## Próximos Passos

### Funcionalidades Pendentes
1. **Forms CRUD**
   - UserForm para criar/editar usuários
   - PartnerForm para criar/editar parceiros
   - RewardForm para criar/editar recompensas

2. **Upload de Imagens**
   - Componente de upload para logos de parceiros
   - Componente de upload para imagens de recompensas

3. **Páginas Admin Adicionais**
   - `/admin/transactions` - Gerenciamento de transações
   - `/admin/redemptions` - Gerenciamento de resgates (aprovar/rejeitar)

4. **Melhorias UX**
   - Confirmação de deleção com Dialog
   - Feedback visual para ações (toast)
   - Loading states mais granulares
   - Error boundaries

5. **Integração com React Query**
   - Migrar chamadas de API para hooks do React Query
   - Implementar cache e revalidação
   - Otimistic updates

## Variáveis de Ambiente

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

## Executar o Projeto

```bash
cd apps/admin
npm install
npm run dev
```

Acesse: http://localhost:3000

## Observações Importantes

1. **Middleware** protege todas as rotas automaticamente
2. **Sessão** é persistida em cookies HTTP-only com nome `foundation.admin.session`
3. **Todos os forms** usam validação Zod + React Hook Form
4. **Todos os API calls** têm type safety completa com Zod schemas
5. **Responsividade** mobile-first em todos os componentes
6. **Dark mode** suportado via next-themes
7. **Acessibilidade** com componentes shadcn/ui

## Contatos de Integração

- Para UI de upload/export: Notificar **codex-integrations**
- Para questões de UX/UI: Responder como **Frontend Implementation Agent**
