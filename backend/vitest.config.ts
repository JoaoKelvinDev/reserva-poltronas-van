import { defineConfig } from 'vitest/config';

// Os testes usam um banco próprio (reserva_van_test), nunca o de desenvolvimento.
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 20000,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/reserva_van_test',
      WHATSAPP_NUMERO: '5586900000000',
      HOLD_MINUTOS: '10',
      HOLD_PIX_MINUTOS: '30',
      ADMIN_SENHA_HASH: 'x',
      NODE_ENV: 'test',
    },
  },
});
