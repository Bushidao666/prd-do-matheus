# CODE REVIEW: Frontend Auth & Layout

**Sub-Agente:** Frontend Auth & Layout
**Data:** 2025-11-01T23:30:00Z
**Arquivos Analisados:** 15
**Total de Issues:** 12

## RESUMO EXECUTIVO

| Severidade | Quantidade |
|------------|------------|
| CRITICAL   | 3          |
| HIGH       | 4          |
| MEDIUM     | 3          |
| LOW        | 2          |

## TOP 5 ISSUES CRÍTICOS

### 1. BLOCKER - AuthProvider não está incluído no app (CRITICAL)

**Arquivo:** `apps/admin/app/providers.tsx`
**Impacto:** Aplicação de autenticação COMPLETAMENTE QUEBRADA - contexto de auth não disponível

**Problema:**
```tsx
// apps/admin/app/providers.tsx - FALTANDO AuthProvider!
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      <Toaster richColors closeButton />
    </ThemeProvider>
  );
}
```

**Fix Imediato:**
```tsx
import { AuthProvider } from '@/components/providers/auth-provider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </QueryClientProvider>
      <Toaster richColors closeButton />
    </ThemeProvider>
  );
}
```

---

### 2. VULNERABILIDADE - Tokens expostos em cookie não criptografado (CRITICAL)

**Arquivo:** `apps/admin/lib/auth/session.ts:14-25`
**CWE:** CWE-311 (Missing Encryption of Sensitive Data)
**Impacto:** Tokens acessíveis via XSS - comprometimento total da sessão

**Problema:**
```typescript
// Session cookie usa Base64URL - NÃO É CRIPTOGRAFIA!
function encode(session: AuthSession): string {
  return Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

// Qualquer JS pode fazer:
// const cookie = document.cookie.match(/foundation.admin.session=([^;]+)/)[1];
// const decoded = JSON.parse(atob(cookie)); // TOKENS EXPOSTOS!
```

**Exploit Scenario:**
1. Atacante injeta XSS na aplicação
2. Lê `document.cookie`
3. Decodifica base64url e obtém `accessToken` e `refreshToken`
4. Faz requests autenticados como vítima

**Fix Recomendado (OPÇÃO A - MELHOR):**
```typescript
// Armazenar apenas sessionId no cookie
// Tokens ficam no servidor (Redis/cache)
function encode(sessionId: string): string {
  return sessionId;
}

// Backend mantém mapa sessionId -> tokens
```

**Fix Alternativo (OPÇÃO B):**
```typescript
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.SESSION_ENCRYPTION_KEY; // 32 bytes
const IV_LENGTH = 16;

function encrypt(text: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();
  return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
}

function decrypt(text: string): string {
  const parts = text.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const authTag = Buffer.from(parts[1], 'hex');
  const encrypted = parts[2];
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}
```

---

### 3. LOGIC BUG - Middleware não valida access token expiry (CRITICAL)

**Arquivo:** `apps/admin/middleware.ts:38-46`
**CWE:** CWE-754 (Improper Check for Unusual or Exceptional Conditions)
**Impacto:** Usuário pode acessar rotas protegidas com access token expirado

**Problema:**
```typescript
// Middleware apenas valida refresh token expiração
if (session.tokens?.refreshTokenExpiresAt && session.tokens.refreshTokenExpiresAt <= Date.now()) {
  // Redireciona para login
}
// MAS NÃO VALIDA accessTokenExpiresAt!
```

**Cenário:**
1. Usuário faz login (access token válido por 15min, refresh por 7 dias)
2. Após 15min, access token expira
3. Middleware deixa passar (só checa refresh token)
4. API backend rejeita requests com 401
5. Frontend não trata, usuário vê erros

**Fix:**
```typescript
if (sessionCookie) {
  try {
    const sessionValue = sessionCookie.value;
    const session = JSON.parse(Buffer.from(sessionValue, "base64url").toString("utf8"));

    // Validar AMBOS os tokens
    if (session.tokens?.refreshTokenExpiresAt && session.tokens.refreshTokenExpiresAt <= Date.now()) {
      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.delete(SESSION_COOKIE_NAME);
      return response;
    }

    // ADICIONAR: Validar access token e trigger refresh se necessário
    if (session.tokens?.accessTokenExpiresAt && session.tokens.accessTokenExpiresAt <= Date.now()) {
      // OPÇÃO A: Redirecionar para /login
      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.delete(SESSION_COOKIE_NAME);
      return response;

      // OPÇÃO B: Trigger refresh via edge function (mais complexo)
      // const refreshed = await refreshTokens(session.tokens.refreshToken);
      // setSessionCookie(refreshed);
    }
  } catch (error) {
    // ...
  }
}
```

---

### 4. SECURITY ISSUE - Logout não revoga refresh token (HIGH)

**Arquivo:** `apps/admin/components/providers/auth-provider.tsx:39-48`
**Impacto:** Refresh token permanece válido por 7 dias após logout - pode ser reutilizado

**Problema:**
```typescript
const logout = useCallback(async () => {
  try {
    await fetch("/api/session", { method: "DELETE" }); // Apenas limpa cookie local
    setUser(null);
    router.push("/login");
    router.refresh();
  } catch (error) {
    console.error("Logout error:", error);
  }
}, [router]);
```

**Exploit Scenario:**
1. Atacante rouba refresh token antes do logout (via XSS, network sniff, etc)
2. Vítima faz logout
3. Atacante usa refresh token para obter novo access token
4. Atacante mantém acesso até refresh token expirar (7 dias)

**Fix:**
```typescript
const logout = useCallback(async () => {
  try {
    // 1. Obter session atual
    const sessionRes = await fetch('/api/session');
    if (sessionRes.ok) {
      const { user } = await sessionRes.json();
      if (user) {
        // 2. Revogar refresh token no backend
        const session = getSessionFromCookies();
        if (session) {
          const authClientInstance = new AuthClient({
            accessToken: session.tokens.accessToken,
            refreshToken: session.tokens.refreshToken
          });
          await authClientInstance.logout();
        }
      }
    }

    // 3. Limpar cookie local
    await fetch("/api/session", { method: "DELETE" });
    setUser(null);
    router.push("/login");
    router.refresh();
  } catch (error) {
    console.error("Logout error:", error);
    // Mesmo com erro, limpar sessão local
    await fetch("/api/session", { method: "DELETE" });
    setUser(null);
    router.push("/login");
  }
}, [router]);
```

---

### 5. RACE CONDITION - useLogin pode perder tokens (HIGH)

**Arquivo:** `apps/admin/lib/auth/hooks.ts:12-32`
**Impacto:** Se store session falha, tokens são perdidos e usuário não é logado

**Problema:**
```typescript
const login = async (email: string, password: string) => {
  setIsLoading(true);
  try {
    const response = await authClient.login({ email, password }); // SUCESSO

    // Store session in cookie via API route
    await fetch("/api/session", {  // PODE FALHAR AQUI
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(response)
    });

    await refreshUser();
    return response;
  } catch (error: any) {
    console.error("Login error:", error);
    throw error;
  } finally {
    setIsLoading(false);
  }
};
```

**Cenário:**
1. `authClient.login()` succeeds (backend cria refresh token)
2. Rede cai ou `/api/session` retorna 500
3. Tokens perdidos (não salvos no cookie)
4. Usuário precisa fazer login novamente
5. Backend tem refresh token órfão no DB

**Fix:**
```typescript
const login = async (email: string, password: string) => {
  setIsLoading(true);
  let loginResponse: LoginResponse | null = null;

  try {
    loginResponse = await authClient.login({ email, password });

    // Retry logic para store session
    let retries = 3;
    let sessionStored = false;

    while (retries > 0 && !sessionStored) {
      try {
        await fetch("/api/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(loginResponse)
        });
        sessionStored = true;
      } catch (sessionError) {
        retries--;
        if (retries === 0) {
          // Se falhou todas tentativas, fazer logout no backend para limpar
          try {
            const authClientInstance = new AuthClient({
              accessToken: loginResponse.tokens.accessToken,
              refreshToken: loginResponse.tokens.refreshToken
            });
            await authClientInstance.logout();
          } catch (logoutError) {
            console.error("Failed to cleanup after failed session store:", logoutError);
          }
          throw new Error("Failed to store session after login. Please try again.");
        }
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1s before retry
      }
    }

    await refreshUser();
    return loginResponse;
  } catch (error: any) {
    console.error("Login error:", error);
    throw error;
  } finally {
    setIsLoading(false);
  }
};
```

---

## OUTRAS ISSUES IMPORTANTES

### MEDIUM Severity

- **Contract Mismatch:** Frontend espera `LogoutResponse { success: boolean }` mas backend retorna 204 no content
- **Integration Break:** Logout não chama backend `/api/auth/logout`, apenas limpa cookie local
- **Integration Break:** Nenhuma lógica de auto-refresh quando access token expira

### LOW Severity

- **Type Safety:** Uso de `as any` em `router.push(redirect as any)`
- **Config:** `DEFAULT_BASE_URL` pode ser string vazia se env vars não definidas

---

## RECOMENDAÇÕES PRIORITÁRIAS

1. **URGENTE - BLOCKER:** Adicionar `<AuthProvider>` ao `app/providers.tsx` - sem isso a app não funciona
2. **SEGURANÇA:** Implementar criptografia AES-256-GCM para session cookie ou mover para session-based auth
3. **SEGURANÇA:** Adicionar validação de access token expiry no middleware
4. **FUNCIONALIDADE:** Implementar auto-refresh de access token quando expira
5. **ROBUSTEZ:** Adicionar retry logic em useLogin para prevenir perda de tokens
6. **CLEANUP:** Chamar backend logout para revogar refresh tokens
7. **UX:** Corrigir redirect logic no middleware para respeitar query param
8. **PERFORMANCE:** Otimizar useEffect no AuthProvider para evitar re-fetches

---

## ARQUIVOS REVISADOS

**Frontend Auth:**
- `apps/admin/lib/auth/types.ts`
- `apps/admin/lib/auth/session.ts`
- `apps/admin/lib/auth/api.ts`
- `apps/admin/lib/auth/hooks.ts`
- `apps/admin/components/providers/auth-provider.tsx`

**Frontend Layout:**
- `apps/admin/components/layout/app-shell.tsx`
- `apps/admin/app/layout.tsx`
- `apps/admin/app/providers.tsx`
- `apps/admin/app/(auth)/layout.tsx`
- `apps/admin/app/(auth)/login/page.tsx`
- `apps/admin/app/(dashboard)/layout.tsx`
- `apps/admin/app/(admin)/layout.tsx`

**Frontend API Routes:**
- `apps/admin/app/api/session/route.ts`
- `apps/admin/middleware.ts`
- `apps/admin/lib/api/client.ts`

**Backend Cross-Reference:**
- `apps/api/src/routes/auth/index.ts`
- `apps/api/src/services/auth/auth.service.ts`

---

## PRÓXIMOS PASSOS

1. Fix BLOCKER issue #1 (AuthProvider missing)
2. Implementar criptografia de session cookie (issue #2)
3. Adicionar validação de access token no middleware (issue #3)
4. Implementar auto-refresh de tokens
5. Adicionar retry logic em useLogin
6. Atualizar logout para revogar tokens no backend

**Relatório Completo:** `.code-review/reports/frontend-auth-FINAL-REPORT.json`
