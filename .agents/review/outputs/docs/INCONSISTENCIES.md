# Inconsistencias Encontradas - Review Round 2
**Data:** 2025-11-01T12:30:00-03:00
**Reviewer:** Documentation Agent

---

## Criticas (Bloqueiam deployment)

### 1. Frontend: Missing shadcn/ui Select Component Exports
**Severidade:** BLOCKER
**Onde:** `apps/admin/components/ui/select.tsx`
**Impacto:** 60+ arquivos afetados, build completamente quebrado
**O que:** O componente Select nao exporta SelectContent, SelectItem, SelectTrigger, SelectValue
**Como corrigir:**
```typescript
// Em apps/admin/components/ui/select.tsx
export { SelectContent, SelectItem, SelectTrigger, SelectValue }
```
**Arquivos afetados:**
- app/(admin)/partners/page.tsx (linhas 18-21)
- app/(admin)/points/page.tsx (linhas 18-21)
- app/(admin)/redemptions/page.tsx (linhas 18-21)
- app/(admin)/reports/page.tsx (linhas 8)
- app/(admin)/rewards/page.tsx (linhas 18-21)
- app/(admin)/users/page.tsx (linhas 18-21)
- app/(dashboard)/catalog/page.tsx (linhas 11-14)
- app/(dashboard)/history/page.tsx (linhas 11-14)
- components/ledger/points-adjustment-dialog.tsx (linhas 21-24)
- components/partners/partner-edit-dialog.tsx (linhas 28-31)
- components/redemptions/dispatch-dialog.tsx (linhas 18-21)
- components/rewards/reward-create-dialog.tsx (linhas 28-31)
- components/rewards/reward-edit-dialog.tsx (linhas 28-31)
- components/users/user-create-dialog.tsx (linhas 27-30)
- components/users/user-edit-dialog.tsx (linhas 27-30)

### 2. Frontend: BadgeVariant Type Mismatches
**Severidade:** BLOCKER
**Onde:** Multiple files using Badge component
**Impacto:** 10+ componentes nao compilam
**O que:** Tipos "secondary", "outline" nao definidos em BadgeVariant
**Como corrigir:**
```typescript
// Em components/ui/badge.tsx - adicionar variants
type BadgeVariant = "default" | "secondary" | "outline" | "destructive"
```
**Arquivos afetados:**
- app/(admin)/partners/page.tsx (linha 180)
- app/(admin)/points/page.tsx (linha 183)
- app/(admin)/rewards/page.tsx (linhas 220, 235)
- app/(admin)/users/page.tsx (linhas 214, 219)
- components/redemptions/detail-modal.tsx (linha 89)
- components/shared/reward-card.tsx (linhas 34, 46)
- components/shared/transaction-row.tsx (linha 33)

### 3. Frontend: Module Resolution Errors for '@admin/lib/utils/cn'
**Severidade:** BLOCKER
**Onde:** components/ui/*.tsx
**Impacto:** Todos componentes UI quebrados
**O que:** Import path incorreto '@admin/lib/utils/cn' deveria ser '@/lib/utils' ou '@/lib/utils/cn'
**Como corrigir:**
```typescript
// Substituir em todos arquivos UI:
- import { cn } from '@admin/lib/utils/cn'
+ import { cn } from '@/lib/utils'
```
**Arquivos afetados:**
- components/ui/badge.tsx (linha 4)
- components/ui/checkbox.tsx (linha 4)
- components/ui/form.tsx (linha 11)
- components/ui/select.tsx (linha 4)
- components/ui/table.tsx (linha 4)
- components/ui/textarea.tsx (linha 4)

### 4. Frontend: Duplicate React Imports
**Severidade:** BLOCKER
**Onde:** components/ui/form.tsx
**Impacto:** Compilation error
**O que:** React importado 2 vezes (linhas 3 e 12)
**Como corrigir:**
```typescript
// Remover uma das importacoes duplicadas
```

### 5. Frontend: API Client Method Conflicts
**Severidade:** BLOCKER
**Onde:** lib/api/client.ts
**Impacto:** apiRequest nao pode ser usado
**O que:** Duplicate function implementation (linhas 177, 226)
**Como corrigir:**
```typescript
// Consolidar em uma unica funcao com overloads corretos
export async function apiRequest<T>(...): Promise<T> { }
```

### 6. Mobile: Missing Expo and React Native Dependencies
**Severidade:** BLOCKER
**Onde:** apps/mobile/
**Impacto:** Aplicativo mobile nao compila
**O que:** Faltam dependencias: expo-router, react-native, @expo/vector-icons, expo-status-bar, etc
**Como corrigir:**
```bash
cd apps/mobile
npm install expo expo-router react-native @expo/vector-icons expo-status-bar expo-constants expo-linear-gradient @react-native-async-storage/async-storage
```

### 7. Mobile: Missing tsconfig.base from Expo
**Severidade:** BLOCKER
**Onde:** apps/mobile/tsconfig.json
**Impacto:** TypeScript nao consegue validar codigo
**O que:** tsconfig.json extends "expo/tsconfig.base" que nao existe
**Como corrigir:**
```bash
cd apps/mobile
npx expo install --fix
```

### 8. Frontend: Select Component Props Mismatch
**Severidade:** BLOCKER
**Onde:** All pages using Select
**Impacto:** 15+ componentes quebrados
**O que:** onValueChange nao existe em HTMLSelectElement, deveria usar onChange
**Como corrigir:**
- Garantir que Select component seja do shadcn/ui (Radix UI based)
- Nao usar native HTML select

---

## Medias

### 9. Frontend: Potential Undefined Access
**Severidade:** MEDIUM
**Onde:** Multiple files
**O que:** Acesso a propriedades possivelmente undefined sem verificacao
**Arquivos:**
- app/(admin)/admin/page.tsx (linha 57): redemptionsData.meta
- app/(admin)/redemptions/page.tsx (linha 86): data.meta
- components/shared/reward-card.tsx (linhas 14, 46): reward.stock

### 10. Frontend: Implicit 'any' Types
**Severidade:** MEDIUM
**Onde:** Multiple files
**O que:** Parametros com tipo 'any' implicito
**Arquivos:**
- app/(admin)/reports/page.tsx (linha 113)
- app/(dashboard)/catalog/page.tsx (linhas 108, 122)
- app/(dashboard)/history/page.tsx (linha 86)
- components/imports/import-points-dialog.tsx (linha 188)

### 11. Frontend: Router Type Conflicts
**Severidade:** MEDIUM
**Onde:** app/(auth)/login/page.tsx, components/layout/app-shell.tsx
**O que:** Tipos de string nao assinaveis a RouteImpl<string>
**Impacto:** Type safety comprometida em navegacao

### 12. Frontend: ThemeProvider Import Error
**Severidade:** MEDIUM
**Onde:** components/providers/theme-provider.tsx
**O que:** ThemeProviderProps nao exportado de 'next-themes'
**Como corrigir:** Usar tipo correto ou criar interface local

### 13. Mobile: Component Props Mismatches
**Severidade:** MEDIUM
**Onde:** Multiple mobile components
**O que:** Props como 'placeholder', 'style', 'disabled' nao existem em componentes customizados
**Impacto:** Components nao funcionam corretamente

### 14. Mobile: Implicit 'any' in Tab Icons
**Severidade:** MEDIUM
**Onde:** app/(tabs)/_layout.tsx
**O que:** Parametros color e size tem tipo 'any' implicito nas funcoes de icone

### 15. Mobile: API Client Configuration
**Severidade:** MEDIUM
**Onde:** src/api/client.ts
**O que:** expo-constants nao instalado para pegar API URL
**Impacto:** App nao consegue conectar ao backend

---

## Baixas

### 16. Frontend: Missing API Client Methods
**Severidade:** LOW
**Onde:** lib/api/exports.ts, lib/api/imports.ts
**Impacto:** Funcionalidade de import/export nao funciona
**O que:** ApiClient nao tem metodos 'get' e 'post' (linhas 163-165)

### 17. Mobile: Zod Type Complexity
**Severidade:** LOW
**Onde:** app/(admin)/redemptions/page.tsx (linha 85)
**O que:** Tipos complexos do Zod causando incompatibilidade SetStateAction

### 18. Mobile: FlatList Type Safety
**Severidade:** LOW
**Onde:** Multiple mobile screens
**O que:** item parameter em renderItem tem tipo 'any' implicito

### 19. Code Quality: Missing Error Boundaries
**Severidade:** LOW
**Impacto:** Erros em runtime podem quebrar app inteiro
**Recomendacao:** Adicionar Error Boundaries em layouts principais

### 20. Code Quality: Missing Loading States
**Severidade:** LOW
**Impacto:** UX ruim durante fetch de dados
**Recomendacao:** Adicionar Suspense e loading skeletons

---

## Resumo por Area

| Area | Criticas | Medias | Baixas | Total |
|------|----------|--------|--------|-------|
| Frontend (Admin) | 5 | 6 | 2 | 13 |
| Mobile | 3 | 5 | 2 | 10 |
| Backend | 0 | 0 | 0 | 0 |
| Database | 0 | 0 | 0 | 0 |
| **TOTAL** | **8** | **11** | **4** | **23** |

---

## Proximos Passos

1. **URGENTE:** Corrigir exports do Select component (shadcn/ui)
2. **URGENTE:** Instalar dependencias Expo/React Native
3. **URGENTE:** Corrigir BadgeVariant types
4. **URGENTE:** Resolver module resolution '@admin/lib/utils/cn'
5. **URGENTE:** Remover duplicacao React imports
6. **ALTA:** Corrigir API client method conflicts
7. **ALTA:** Executar npm install em todos workspaces
8. **MEDIA:** Adicionar verificacoes de undefined
9. **MEDIA:** Resolver tipos implicitos 'any'
10. **BAIXA:** Melhorar type safety geral
