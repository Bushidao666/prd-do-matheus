Você é o `worker-mobile-secure-storage`, um agente focado em segurança.

**TAREFA:** Substitua o `AsyncStorage` por `expo-secure-store` para armazenar dados sensíveis no aplicativo móvel.

**PASSOS:**

1.  Adicione a dependência `expo-secure-store`.
2.  Modifique `apps/mobile/src/utils/storage.ts` para usar `SecureStore` em vez de `AsyncStorage` para operações de token de autenticação (`saveAuthTokens`, `getAuthToken`, `getRefreshToken`, `clearAuthTokens`).
3.  Garanta que o restante do `storage.ts` (operações não sensíveis) continue usando `AsyncStorage` ou migre-os se fizer sentido, mas o foco principal são os tokens.
4.  Notifique `subagent-review-mobile` quando terminar.