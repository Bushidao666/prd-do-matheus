
import { vi } from 'vitest';

vi.mock('../lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    reward: {
      findMany: vi.fn(),
    },
    redemption: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    // Adicione outros modelos e métodos conforme necessário
  },
}));
