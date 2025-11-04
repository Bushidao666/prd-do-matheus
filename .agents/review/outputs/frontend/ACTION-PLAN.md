# FRONTEND ADMIN - PLANO DE AÇÃO

**Data:** 2025-11-01
**Objetivo:** Corrigir todos erros críticos e fazer build passar

---

## FASE 1: BLOQUEADORES (P0) - 1-2 horas

### ✅ Tarefa 1.1: Fixar PostCSS Config

**Problema:** `module.exports` com `"type": "module"`

**Comando:**
```bash
cd apps/admin
mv postcss.config.js postcss.config.cjs
```

**Verificação:**
```bash
npm run build
# Não deve mais dar erro de "module is not defined"
```

---

### ✅ Tarefa 1.2: Fixar Import Paths nos Componentes UI

**Problema:** `@admin/lib/utils/cn` não existe

**Arquivos para editar (6):**
1. `components/ui/badge.tsx:4`
2. `components/ui/checkbox.tsx:4`
3. `components/ui/form.tsx:11`
4. `components/ui/select.tsx:4`
5. `components/ui/table.tsx:4`
6. `components/ui/textarea.tsx:4`

**Mudança:**
```typescript
// ANTES
import { cn } from "@admin/lib/utils/cn";

// DEPOIS
import { cn } from "@/lib/utils/cn";
```

**Script de automação:**
```bash
cd apps/admin
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/badge.tsx
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/checkbox.tsx
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/form.tsx
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/select.tsx
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/table.tsx
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/textarea.tsx
```

---

### ✅ Tarefa 1.3: Remover Duplicate React Import

**Problema:** `import * as React` duplicado

**Arquivo:** `components/ui/form.tsx`

**Edição:**
```typescript
// LINHA 3 - MANTER
import * as React from "react";

// LINHA 12 - REMOVER
// import * as React from "react";  ← DELETAR ESTA LINHA
```

**Manual:**
1. Abrir `components/ui/form.tsx`
2. Remover linha 12: `import * as React from "react";`
3. Salvar

---

### ✅ Tarefa 1.4: Adicionar Display Name ao FormItem

**Problema:** Component definition missing display name

**Arquivo:** `components/ui/form.tsx`

**Edição:**
```typescript
// DEPOIS DA DEFINIÇÃO DO COMPONENTE (linha ~50)
export const FormItem = React.forwardRef<HTMLDivElement, FormItemProps>(
  ({ className, ...props }, ref) => {
    const id = React.useId();
    return (
      <FormItemContext.Provider value={{ id }}>
        <div ref={ref} className={cn("space-y-2", className)} {...props} />
      </FormItemContext.Provider>
    );
  }
);

// ADICIONAR ESTA LINHA
FormItem.displayName = "FormItem";
```

---

## FASE 2: API CLIENT (P1) - 2-3 horas

### ✅ Tarefa 2.1: Remover Duplicate apiRequest

**Problema:** Função `apiRequest` declarada 2x

**Arquivo:** `lib/api/client.ts`

**Ação:**
1. Analisar linhas 177-190 (primeira declaração)
2. Analisar linhas 226-241 (segunda declaração)
3. Escolher uma implementação (manter a mais completa)
4. Deletar a outra

**Recomendação:** Manter segunda (linhas 226-241) que usa `buildPathWithQuery`

**Edição:**
```typescript
// DELETAR LINHAS 177-190
// export async function apiRequest<T>(
//   path: string,
//   schema: ZodSchema<T>,
//   options?: RequestOptions
// ): Promise<T> {
//   // ... deletar todo bloco
// }

// MANTER LINHAS 226-241
export async function apiRequest<T>(
  path: string,
  schema: ZodTypeAny,
  options?: ApiRequestOptions
): Promise<T> {
  // ... manter
}
```

---

### ✅ Tarefa 2.2: Refatorar exports.ts

**Problema:** Usa `apiClient.get()` que não existe

**Arquivo:** `lib/api/exports.ts`

**ANTES (linhas 26-30):**
```typescript
const response = await apiClient.get("/exports/report", {
  params,
  responseType: "blob",
});

return response.data;
```

**DEPOIS:**
```typescript
const response = await apiClient.request<Blob>("/exports/report", {
  method: "GET",
  query: Object.fromEntries(params),
  headers: {
    "Accept": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  }
});

return response;
```

---

### ✅ Tarefa 2.3: Refatorar imports.ts

**Problema:** Usa `apiClient.post()` que não existe

**Arquivo:** `lib/api/imports.ts`

**ANTES (linhas 56-66):**
```typescript
const response = await apiClient.post<ImportUsersResponse>(
  "/imports/users",
  formData,
  {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  }
);

return response.data;
```

**DEPOIS:**
```typescript
const response = await apiClient.request<ImportUsersResponse>(
  "/imports/users",
  {
    method: "POST",
    body: formData,
    headers: {
      // Content-Type será definido automaticamente pelo browser para FormData
    }
  }
);

return response;
```

**Repetir para `importPoints` (linhas 76-86):**
```typescript
const response = await apiClient.request<ImportPointsResponse>(
  `/imports/points${dryRun ? "?dryRun=true" : ""}`,
  {
    method: "POST",
    body: formData
  }
);

return response;
```

---

## FASE 3: COMPONENTES UI (P1) - 2-3 horas

### ✅ Tarefa 3.1: Implementar Select shadcn/ui

**Problema:** Select customizado incompatível

**Opção A: Substituir com shadcn/ui oficial**

1. Instalar dependência:
```bash
npm install @radix-ui/react-select
```

2. Substituir `components/ui/select.tsx`:
```typescript
"use client"

import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { Check, ChevronDown, ChevronUp } from "lucide-react"
import { cn } from "@/lib/utils/cn"

const Select = SelectPrimitive.Root
const SelectGroup = SelectPrimitive.Group
const SelectValue = SelectPrimitive.Value

const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      "flex h-10 w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1",
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <ChevronDown className="h-4 w-4 opacity-50" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
))
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName

const SelectScrollUpButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollUpButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn(
      "flex cursor-default items-center justify-center py-1",
      className
    )}
    {...props}
  >
    <ChevronUp className="h-4 w-4" />
  </SelectPrimitive.ScrollUpButton>
))
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName

const SelectScrollDownButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollDownButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn(
      "flex cursor-default items-center justify-center py-1",
      className
    )}
    {...props}
  >
    <ChevronDown className="h-4 w-4" />
  </SelectPrimitive.ScrollDownButton>
))
SelectScrollDownButton.displayName = SelectPrimitive.ScrollDownButton.displayName

const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = "popper", ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      className={cn(
        "relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border border-slate-200 bg-white text-slate-950 shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
        position === "popper" &&
          "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
        className
      )}
      position={position}
      {...props}
    >
      <SelectScrollUpButton />
      <SelectPrimitive.Viewport
        className={cn(
          "p-1",
          position === "popper" &&
            "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"
        )}
      >
        {children}
      </SelectPrimitive.Viewport>
      <SelectScrollDownButton />
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
))
SelectContent.displayName = SelectPrimitive.Content.displayName

const SelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Label
    ref={ref}
    className={cn("py-1.5 pl-8 pr-2 text-sm font-semibold", className)}
    {...props}
  />
))
SelectLabel.displayName = SelectPrimitive.Label.displayName

const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-slate-100 focus:text-slate-900 data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </SelectPrimitive.ItemIndicator>
    </span>

    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
))
SelectItem.displayName = SelectPrimitive.Item.displayName

const SelectSeparator = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-slate-100", className)}
    {...props}
  />
))
SelectSeparator.displayName = SelectPrimitive.Separator.displayName

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
}
```

---

### ✅ Tarefa 3.2: Adicionar Badge Variants

**Problema:** Variantes "secondary", "outline", "destructive" não existem

**Arquivo:** `components/ui/badge.tsx`

**ANTES:**
```typescript
export type BadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "muted";

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-slate-900 text-white",
  success: "bg-emerald-100 text-emerald-700",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-700",
  muted: "bg-slate-100 text-slate-700"
};
```

**DEPOIS:**
```typescript
export type BadgeVariant =
  | "default"
  | "secondary"
  | "outline"
  | "destructive"
  | "success"
  | "warning"
  | "danger"
  | "muted";

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-slate-900 text-white",
  secondary: "bg-slate-100 text-slate-900",
  outline: "border border-slate-200 bg-white text-slate-900",
  destructive: "bg-red-100 text-red-700 border border-red-200",
  success: "bg-emerald-100 text-emerald-700",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-700",
  muted: "bg-slate-100 text-slate-700"
};
```

---

### ✅ Tarefa 3.3: Fixar Checkbox API

**Problema:** `onCheckedChange` não existe

**Opção A: Adicionar suporte nativo**

**Arquivo:** `components/ui/checkbox.tsx`

**ANTES:**
```typescript
export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {}
```

**DEPOIS:**
```typescript
export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  onCheckedChange?: (checked: boolean) => void;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, onCheckedChange, ...props }, ref) => {
    return (
      <input
        type="checkbox"
        ref={ref}
        className={cn(
          "h-4 w-4 rounded border border-slate-300 bg-white text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        onChange={(e) => {
          onCheckedChange?.(e.target.checked);
          props.onChange?.(e);
        }}
        {...props}
      />
    );
  }
);
```

---

## FASE 4: TYPE SAFETY (P2) - 1-2 horas

### ✅ Tarefa 4.1: Adicionar Nullable Checks

**Arquivos com erros de undefined:**

1. **app/(admin)/admin/page.tsx:57**
```typescript
// ANTES
setTotalRedemptions(redemptionsData.meta.total);

// DEPOIS
setTotalRedemptions(redemptionsData.meta?.total ?? 0);
```

2. **app/(admin)/redemptions/page.tsx:86**
```typescript
// ANTES
setMeta(data.meta);

// DEPOIS
if (data.meta) {
  setMeta(data.meta);
}
```

3. **components/shared/redemption-dialog.tsx:35**
```typescript
// ANTES
const maxQuantity = Math.min(
  reward.quantityLimit?.max ?? Infinity,
  Math.floor(balance / reward.pointsCost)
);

// DEPOIS
const maxQuantity = Math.min(
  reward.quantityLimit?.max ?? Infinity,
  Math.floor(balance / (reward.pointsCost ?? 1))
);
```

4. **components/shared/reward-card.tsx:14,46**
```typescript
// ANTES
const stockInfo = reward.stock !== null
  ? `${reward.stock} disponíveis`
  : "Estoque ilimitado";

// DEPOIS
const stockInfo = (reward.stock !== null && reward.stock !== undefined)
  ? `${reward.stock} disponíveis`
  : "Estoque ilimitado";
```

---

### ✅ Tarefa 4.2: Fixar ThemeProviderProps

**Problema:** `ThemeProviderProps` não existe em next-themes

**Arquivo:** `components/providers/theme-provider.tsx`

**ANTES:**
```typescript
import { type ThemeProviderProps } from 'next-themes';
```

**DEPOIS:**
```typescript
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes/dist/types';
```

**OU (mais simples):**
```typescript
import { ThemeProvider as NextThemesProvider } from 'next-themes';

interface ThemeProviderProps {
  children: React.ReactNode;
  attribute?: string;
  defaultTheme?: string;
  enableSystem?: boolean;
  disableTransitionOnChange?: boolean;
  storageKey?: string;
  themes?: string[];
  forcedTheme?: string;
  enableColorScheme?: boolean;
  nonce?: string;
}
```

---

## FASE 5: REACT HOOKS WARNINGS (P2) - 1 hora

### ✅ Tarefa 5.1: Fixar useEffect Dependencies

**Padrão de correção:**

**ANTES:**
```typescript
const loadData = async () => {
  // ... fetch data
};

useEffect(() => {
  loadData();
}, [filters]); // Warning: missing 'loadData'
```

**DEPOIS (Opção A - useCallback):**
```typescript
const loadData = useCallback(async () => {
  // ... fetch data
}, [filters]);

useEffect(() => {
  loadData();
}, [loadData]);
```

**DEPOIS (Opção B - inline):**
```typescript
useEffect(() => {
  const loadData = async () => {
    // ... fetch data
  };
  loadData();
}, [filters]);
```

**Arquivos para corrigir:**
1. `app/(admin)/partners/page.tsx:73`
2. `app/(admin)/points/page.tsx:93`
3. `app/(admin)/redemptions/page.tsx:97`
4. `app/(admin)/rewards/page.tsx:81`
5. `app/(admin)/users/page.tsx:75`
6. `components/partners/partner-edit-dialog.tsx:116`
7. `components/rewards/reward-edit-dialog.tsx:125`
8. `components/users/user-edit-dialog.tsx:103`

---

## VERIFICAÇÃO FINAL

### ✅ Checklist

Após completar todas tarefas, executar:

```bash
cd apps/admin

# 1. TypeScript
npx tsc --noEmit
# Resultado esperado: 0 erros

# 2. Lint
npm run lint
# Resultado esperado: 0 erros, 0 warnings

# 3. Build
npm run build
# Resultado esperado: Build successful

# 4. Dev Server
npm run dev
# Resultado esperado: Server running sem erros
```

---

## RESUMO DE ESFORÇO

| Fase | Tarefas | Tempo Estimado |
|------|---------|----------------|
| P0 - Bloqueadores | 4 tarefas | 1-2 horas |
| P1 - API Client | 3 tarefas | 2-3 horas |
| P1 - Componentes UI | 3 tarefas | 2-3 horas |
| P2 - Type Safety | 2 tarefas | 1-2 horas |
| P2 - React Hooks | 1 tarefa | 1 hora |
| **TOTAL** | **13 tarefas** | **7-11 horas** |

---

## SCRIPTS DE AUTOMAÇÃO

### Script Completo (Bash)

```bash
#!/bin/bash

echo "=== FRONTEND ADMIN - AUTO FIX ==="

cd apps/admin

# FASE 1: P0
echo "[1/5] Fixando PostCSS config..."
mv postcss.config.js postcss.config.cjs

echo "[2/5] Fixando import paths..."
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/badge.tsx
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/checkbox.tsx
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/form.tsx
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/select.tsx
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/table.tsx
sed -i 's/@admin\/lib\/utils\/cn/@\/lib\/utils\/cn/g' components/ui/textarea.tsx

echo "[3/5] Instalando @radix-ui/react-select..."
npm install @radix-ui/react-select

echo "[4/5] Verificando TypeScript..."
npx tsc --noEmit

echo "[5/5] Build test..."
npm run build

echo "=== DONE ==="
echo "Tarefas manuais pendentes:"
echo "- Remover duplicate React import em components/ui/form.tsx"
echo "- Adicionar FormItem.displayName"
echo "- Substituir components/ui/select.tsx com shadcn/ui"
echo "- Adicionar Badge variants"
echo "- Refatorar lib/api/exports.ts e imports.ts"
echo "- Adicionar nullable checks"
```

---

**Plano criado em:** 2025-11-01
**Agent:** Review Frontend Admin Agent
