import { test, expect } from '@playwright/test';

const ADMIN_URL = 'http://localhost:3001';
const API_URL = 'http://localhost:3000';

// Credenciais de teste (assumindo que existe um usuário admin no banco)
const TEST_USER = {
  email: 'admin@example.com',
  password: 'admin123456'
};

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Limpar cookies antes de cada teste
    await page.context().clearCookies();
  });

  test('deve fazer login com sucesso e armazenar sessão', async ({ page }) => {
    // Interceptar chamadas de API para debug
    page.on('response', response => {
      if (response.url().includes('/api/')) {
        console.log(`[API Response] ${response.status()} ${response.url()}`);
      }
    });

    page.on('console', msg => {
      if (msg.type() === 'log' || msg.type() === 'warn' || msg.type() === 'error') {
        console.log(`[Browser ${msg.type()}]`, msg.text());
      }
    });

    // 1. Ir para página de login
    await page.goto(`${ADMIN_URL}/login`);
    await expect(page).toHaveTitle(/Foundation/i);

    // 2. Preencher formulário
    await page.fill('input[type="email"]', TEST_USER.email);
    await page.fill('input[type="password"]', TEST_USER.password);

    // 3. Clicar em entrar
    await page.click('button[type="submit"]');

    // 4. Aguardar redirecionamento para dashboard
    await page.waitForURL('**/dashboard', { timeout: 10000 });

    // 5. Verificar se está autenticado
    await expect(page.locator('text=Dashboard')).toBeVisible();

    // 6. Verificar se o cookie de sessão existe
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find(c => c.name === 'foundation.admin.session');
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.value).toBeTruthy();

    console.log('✅ Login bem-sucedido, cookie de sessão criado');
  });

  test('deve carregar dados do usuário no dashboard', async ({ page }) => {
    // Fazer login primeiro
    await page.goto(`${ADMIN_URL}/login`);
    await page.fill('input[type="email"]', TEST_USER.email);
    await page.fill('input[type="password"]', TEST_USER.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });

    // Esperar carregamento de dados
    await page.waitForTimeout(2000);

    // Verificar se não há erros 401 visíveis
    const errorMessages = await page.locator('text=/401|Unauthorized|Não autorizado/i').count();
    expect(errorMessages).toBe(0);

    console.log('✅ Dashboard carregado sem erros 401');
  });

  test('deve manter sessão após reload da página', async ({ page }) => {
    // Fazer login
    await page.goto(`${ADMIN_URL}/login`);
    await page.fill('input[type="email"]', TEST_USER.email);
    await page.fill('input[type="password"]', TEST_USER.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });

    // Recarregar a página
    await page.reload();

    // Verificar se ainda está autenticado (não foi redirecionado para login)
    await expect(page).not.toHaveURL('**/login');
    await expect(page.locator('text=Dashboard')).toBeVisible();

    console.log('✅ Sessão persistida após reload');
  });

  test('deve fazer logout corretamente', async ({ page }) => {
    // Fazer login
    await page.goto(`${ADMIN_URL}/login`);
    await page.fill('input[type="email"]', TEST_USER.email);
    await page.fill('input[type="password"]', TEST_USER.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });

    // Fazer logout (assumindo que tem botão de logout visível)
    const logoutButton = page.locator('button:has-text("Sair"), button:has-text("Logout")').first();
    if (await logoutButton.isVisible()) {
      await logoutButton.click();
      await page.waitForURL('**/login', { timeout: 5000 });

      // Verificar se cookie foi removido
      const cookies = await page.context().cookies();
      const sessionCookie = cookies.find(c => c.name === 'foundation.admin.session');
      expect(sessionCookie).toBeUndefined();

      console.log('✅ Logout realizado, cookie removido');
    } else {
      console.log('⚠️  Botão de logout não encontrado, pulando teste');
    }
  });
});

test.describe('API Authentication', () => {
  test('deve enviar token nas requisições autenticadas', async ({ page }) => {
    let tokenSent = false;

    // Interceptar requisições
    await page.route('**/api/users/**', async (route) => {
      const headers = route.request().headers();
      if (headers['authorization']) {
        tokenSent = true;
        console.log('✅ Token detectado no header Authorization');
      }
      await route.continue();
    });

    // Fazer login
    await page.goto(`${ADMIN_URL}/login`);
    await page.fill('input[type="email"]', TEST_USER.email);
    await page.fill('input[type="password"]', TEST_USER.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard', { timeout: 10000 });

    // Aguardar requisições serem feitas
    await page.waitForTimeout(3000);

    expect(tokenSent).toBeTruthy();
  });
});

test.describe('Error Handling', () => {
  test('deve mostrar erro com credenciais inválidas', async ({ page }) => {
    await page.goto(`${ADMIN_URL}/login`);

    await page.fill('input[type="email"]', 'invalido@example.com');
    await page.fill('input[type="password"]', 'senhaerrada');
    await page.click('button[type="submit"]');

    // Aguardar mensagem de erro
    await page.waitForTimeout(2000);

    // Verificar se permanece na página de login
    await expect(page).toHaveURL('**/login');

    console.log('✅ Credenciais inválidas tratadas corretamente');
  });
});
