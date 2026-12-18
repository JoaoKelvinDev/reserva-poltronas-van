/**
 * Configuração do sistema - variáveis de ambiente tipadas
 */

export interface Config {
  databaseUrl: string;
  whatsappNumero: string;
  holdMinutos: number;
  holdPixMinutos: number;
  adminUsuario: string;
  adminSenhaHash: string;
  port: number;
  nodeEnv: 'development' | 'production' | 'test';
  jwtSecret: string;
  jwtExpiresIn: string;
  frontendUrl: string;
}

function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue !== undefined) return defaultValue;
    throw new Error(`Variável de ambiente obrigatória não definida: ${key}`);
  }
  return value;
}

export const config: Config = {
  databaseUrl: getEnv('DATABASE_URL'),
  whatsappNumero: getEnv('WHATSAPP_NUMERO'),
  holdMinutos: parseInt(getEnv('HOLD_MINUTOS', '10'), 10),
  holdPixMinutos: parseInt(getEnv('HOLD_PIX_MINUTOS', '30'), 10),
  adminUsuario: getEnv('ADMIN_USUARIO', 'admin'),
  adminSenhaHash: getEnv('ADMIN_SENHA_HASH', ''), // legado: o login usa a tabela admin_users
  port: parseInt(getEnv('PORT', '3001'), 10),
  nodeEnv: (getEnv('NODE_ENV', 'development') as Config['nodeEnv']),
  // Em produção o segredo é obrigatório; o padrão só existe para desenvolvimento local
  jwtSecret: process.env.NODE_ENV === 'production' ? getEnv('JWT_SECRET') : getEnv('JWT_SECRET', 'dev-secret-somente-local'),
  jwtExpiresIn: getEnv('JWT_EXPIRES_IN', '8h'),
  frontendUrl: getEnv('FRONTEND_URL', 'http://localhost:5173'),
};

// Validação básica
if (config.nodeEnv === 'production' && config.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET deve ter pelo menos 32 caracteres em produção');
}
if (config.whatsappNumero.length < 10) {
  throw new Error('WHATSAPP_NUMERO deve ter pelo menos 10 dígitos (ex: 5586999999999)');
}