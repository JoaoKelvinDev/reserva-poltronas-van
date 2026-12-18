/**
 * Entry point - Backend API Reserva de Poltronas de Van
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config/index.js';
import { formatErrorResponse, asyncHandler } from './lib/errors.js';
import viagensRoutes from './routes/viagens.js';
import reservasRoutes from './routes/reservas.js';
import adminRoutes from './routes/admin.js';
import { iniciarJobs, pararJobs } from './jobs.js';

const app = express();

// Trust proxy (para rate limit e IP real atrás de proxy)
// Saltos de proxy confiáveis para ler o IP real do passageiro (Vercel + Render = 2)
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));

// Segurança básica
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS - permite frontend local e produção
app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200, // limite por IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'TOO_MANY_REQUESTS', message: 'Muitas requisições, tente novamente mais tarde' },
});
app.use(limiter);

// Rate limit mais restritivo para criação de reservas
const reservaLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 10, // 10 reservas por minuto por IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'TOO_MANY_REQUESTS', message: 'Muitas tentativas de reserva, aguarde um momento' },
});

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'reserva-poltronas-van-api',
  });
});

// Rotas admin (protegidas por JWT) - DEVE vir antes das rotas genéricas /api
app.use('/api/admin', adminRoutes);

// Rotas públicas (passageiro)
app.use('/api/viagens', viagensRoutes);
app.use('/api', reservaLimiter, reservasRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json(formatErrorResponse(new Error('Rota não encontrada')));
});

// Global error handler
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const formatted = formatErrorResponse(err);
  // Log apenas erros 500 em desenvolvimento
  if (formatted.statusCode >= 500 && config.nodeEnv === 'development') {
    console.error('💥 Erro 500:', err);
  }
  res.status(formatted.statusCode).json(formatted);
});

// Start server
const server = app.listen(config.port, () => {
  console.log(`
🚐 Reserva de Poltronas de Van - API
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🌍 Environment: ${config.nodeEnv}
🚪 Porta: ${config.port}
🔗 Frontend: ${config.frontendUrl}
📱 WhatsApp: ${config.whatsappNumero.replace(/(\d{2})(\d{5})(\d{4})/, '+$1 ($2) $3')}
⏱️  Hold (embarque): ${config.holdMinutos}min
⏱️  Hold (Pix): ${config.holdPixMinutos}min
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);
  iniciarJobs();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM recebido, encerrando servidor...');
  pararJobs();
  server.close(() => {
    console.log('✅ Servidor encerrado');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT recebido, encerrando servidor...');
  server.close(() => {
    console.log('✅ Servidor encerrado');
    process.exit(0);
  });
});

export default app;