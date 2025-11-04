# Fidelidade Sustentável - Mobile App

Aplicativo mobile para usuários (MEMBER role) acumularem pontos através de ações sustentáveis e resgatarem prêmios.

## Tecnologias

- **Framework**: Expo SDK 50+
- **Navigation**: Expo Router (file-based routing)
- **UI**: React Native + NativeWind (Tailwind CSS)
- **Forms**: React Hook Form + Zod
- **API Client**: Axios with interceptors
- **Storage**: AsyncStorage
- **Language**: TypeScript

## Estrutura do Projeto

```
apps/mobile/
├── app/                      # Expo Router screens
│   ├── (auth)/              # Authentication screens
│   │   ├── login.tsx
│   │   └── register.tsx
│   ├── (tabs)/              # Tab navigation screens
│   │   ├── _layout.tsx
│   │   ├── home.tsx         # Dashboard
│   │   ├── catalog.tsx      # Rewards catalog
│   │   ├── redemptions.tsx  # User redemptions
│   │   ├── history.tsx      # Transaction history
│   │   └── profile.tsx      # User profile
│   ├── reward/
│   │   └── [id].tsx         # Reward detail
│   ├── redeem/
│   │   ├── confirm.tsx      # Redemption confirmation
│   │   └── success.tsx      # Redemption success
│   ├── profile/
│   │   ├── edit.tsx         # Edit profile
│   │   └── change-password.tsx
│   ├── _layout.tsx          # Root layout
│   └── index.tsx            # Entry point
├── src/
│   ├── api/                 # API integration
│   │   ├── client.ts        # Axios config
│   │   ├── auth.ts
│   │   ├── users.ts
│   │   ├── rewards.ts
│   │   ├── ledger.ts
│   │   └── redemptions.ts
│   ├── components/          # Reusable components
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Card.tsx
│   │   ├── BalanceCard.tsx
│   │   ├── RewardCard.tsx
│   │   ├── TransactionRow.tsx
│   │   ├── RedemptionCard.tsx
│   │   ├── Loading.tsx
│   │   └── EmptyState.tsx
│   ├── contexts/
│   │   └── AuthContext.tsx  # Authentication context
│   ├── types/
│   │   └── index.ts         # TypeScript types
│   └── utils/
│       ├── storage.ts       # AsyncStorage helpers
│       ├── validation.ts    # Zod schemas
│       └── formatters.ts    # Formatting utilities
├── assets/                  # Images and icons
├── package.json
├── app.json
├── tsconfig.json
├── babel.config.js
└── tailwind.config.js
```

## Funcionalidades Implementadas

### Autenticação
- [x] Login com email e senha
- [x] Registro de novo usuário
- [x] Logout
- [x] Refresh token automático
- [x] Proteção de rotas

### Dashboard
- [x] Exibição de saldo de pontos
- [x] Transações recentes (últimas 5)
- [x] Ações rápidas (Ver Catálogo, Ver Histórico)

### Catálogo de Recompensas
- [x] Lista de recompensas ativas
- [x] Busca por nome
- [x] Exibição de imagem, nome, parceiro, pontos
- [x] Navegação para detalhes

### Detalhes da Recompensa
- [x] Informações completas
- [x] Seletor de quantidade
- [x] Verificação de saldo
- [x] Botão de resgate

### Fluxo de Resgate
- [x] Tela de confirmação
- [x] Resumo do resgate
- [x] Cálculo de saldo após resgate
- [x] Tela de sucesso
- [x] Integração com API

### Meus Resgates
- [x] Lista de resgates do usuário
- [x] Filtros por status (Todos, Solicitados, Aprovados, Enviados)
- [x] Cards com informações detalhadas

### Histórico de Transações
- [x] Lista completa de transações
- [x] Filtros por tipo (Todos, Ganhos, Resgates)
- [x] Exibição de pontos positivos/negativos
- [x] Paginação com cursor

### Perfil
- [x] Exibição de informações do usuário
- [x] Editar perfil (nome, telefone, endereço)
- [x] Alterar senha
- [x] Logout

### Recursos Gerais
- [x] Loading states
- [x] Error handling
- [x] Empty states
- [x] Pull-to-refresh
- [x] Validação de formulários (Zod)
- [x] Validação de CPF
- [x] Formatação de dados (CPF, telefone, moeda, datas)

## Configuração

### 1. Instalar dependências

```bash
cd apps/mobile
npm install
```

### 2. Configurar variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
```

### 3. Configurar assets

Adicione os seguintes arquivos na pasta `assets/`:
- `icon.png` (1024x1024)
- `splash.png` (1284x2778)
- `adaptive-icon.png` (1024x1024)
- `favicon.png` (48x48)

## Executar o App

```bash
# Iniciar o servidor Expo
npm start

# Executar no Android
npm run android

# Executar no iOS
npm run ios

# Executar no navegador
npm run web
```

## Usar o Expo Go

1. Instale o app **Expo Go** no seu celular:
   - [Android (Google Play)](https://play.google.com/store/apps/details?id=host.exp.exponent)
   - [iOS (App Store)](https://apps.apple.com/app/expo-go/id982107779)

2. Execute `npm start` no terminal

3. Escaneie o QR Code:
   - **Android**: Use o app Expo Go
   - **iOS**: Use a câmera do iPhone

## API Integration

O app se conecta ao backend através das seguintes APIs:

- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Registro
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - Logout
- `GET /api/users/:id` - Obter usuário
- `PATCH /api/users/:id` - Atualizar usuário
- `GET /api/users/:userId/balance` - Obter saldo
- `GET /api/users/:userId/ledger` - Histórico de transações
- `GET /api/rewards` - Lista de recompensas
- `GET /api/rewards/:id` - Detalhes da recompensa
- `POST /api/redemptions` - Criar resgate
- `GET /api/redemptions/me` - Meus resgates

## Validações

### CPF
- Formato: 11 dígitos numéricos
- Validação de dígitos verificadores
- Rejeita CPFs com todos os dígitos iguais

### Email
- Formato válido de email
- Campo obrigatório

### Senha
- Mínimo de 6 caracteres
- Confirmação de senha deve coincidir

### Telefone
- Formato brasileiro
- Campo opcional

## Color Scheme

```css
Primary: #10b981 (green - sustainability theme)
Secondary: #3b82f6 (blue)
Success: #22c55e
Error: #ef4444
Warning: #f59e0b
Background: #ffffff
Surface: #f9fafb
Text: #111827
Text Secondary: #6b7280
```

## Próximos Passos (Fase 2)

- [ ] Suporte offline (cache de dados)
- [ ] Push notifications
- [ ] Forgot password
- [ ] Biometric authentication
- [ ] Dark mode
- [ ] Filtros avançados no catálogo
- [ ] Compartilhar recompensas
- [ ] Upload de avatar
- [ ] Histórico de pontos expirados

## Build para Produção

### Usando EAS Build (recomendado)

```bash
# Instalar EAS CLI
npm install -g eas-cli

# Login no Expo
eas login

# Configurar projeto
eas build:configure

# Build para Android
eas build --platform android

# Build para iOS
eas build --platform ios

# Build para ambos
eas build --platform all
```

### Build local (alternativa)

```bash
# Android
npx expo run:android --variant release

# iOS
npx expo run:ios --configuration Release
```

## Troubleshooting

### Erro de conexão com API

Verifique se:
1. O backend está rodando em `http://localhost:3000`
2. A variável `EXPO_PUBLIC_API_URL` está configurada
3. Se estiver usando dispositivo físico, use o IP da máquina ao invés de `localhost`

### Erro de autenticação

1. Limpe o cache do app
2. Verifique os tokens no AsyncStorage
3. Faça logout e login novamente

### Problemas com Expo Go

1. Reinicie o Expo Go
2. Execute `npx expo start --clear`
3. Verifique se está na mesma rede Wi-Fi

## Licença

Proprietary - Fidelidade Sustentável
