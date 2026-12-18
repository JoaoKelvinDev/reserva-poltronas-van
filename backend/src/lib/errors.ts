/**
 * Classes de erro personalizadas e utilitários de resposta
 */

export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = 'INTERNAL_ERROR',
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 400, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string | number) {
    const message = id ? `${resource} não encontrado (id: ${id})` : `${resource} não encontrado`;
    super(message, 404, 'NOT_FOUND', { resource, id });
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 409, 'CONFLICT', details);
    this.name = 'ConflictError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Não autorizado') {
    super(message, 401, 'UNAUTHORIZED');
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Acesso negado') {
    super(message, 403, 'FORBIDDEN');
    this.name = 'ForbiddenError';
  }
}

/** Verifica se é erro de constraint única do Prisma (P2002) */
export function isUniqueConstraintError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === 'object' &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}

/** Extrai campo do erro de constraint única do Prisma */
export function getUniqueConstraintField(error: unknown): string | null {
  if (!isUniqueConstraintError(error)) return null;
  const prismaError = error as { meta?: { target?: string[] } };
  return prismaError.meta?.target?.[0] ?? null;
}

/** Formata erro para resposta da API */
export function formatErrorResponse(error: unknown): {
  error: string;
  message: string;
  statusCode: number;
  details?: Record<string, unknown>;
} {
  if (error instanceof AppError) {
    return {
      error: error.code,
      message: error.message,
      statusCode: error.statusCode,
      details: error.details,
    };
  }

  if (error instanceof Error) {
    // Erro de validação do Zod
    if (error.name === 'ZodError') {
      const zodError = error as unknown as { errors: Array<{ path: (string | number)[]; message: string }> };
      return {
        error: 'VALIDATION_ERROR',
        message: 'Dados inválidos',
        statusCode: 400,
        details: {
          fields: zodError.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        },
      };
    }

    // Erro de constraint única do Prisma
    if (isUniqueConstraintError(error)) {
      const field = getUniqueConstraintField(error);
      if (field === 'viagemId_poltronaNumero' || field?.includes('poltrona')) {
        return {
          error: 'CONFLICT',
          message: 'Poltrona acabou de ser ocupada, escolha outra',
          statusCode: 409,
          details: { field: 'poltrona' },
        };
      }
      return {
        error: 'CONFLICT',
        message: 'Registro duplicado',
        statusCode: 409,
        details: { field },
      };
    }

    return {
      error: 'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production' ? 'Erro interno do servidor' : error.message,
      statusCode: 500,
    };
  }

  return {
    error: 'UNKNOWN_ERROR',
    message: 'Erro desconhecido',
    statusCode: 500,
  };
}

/** Wrapper para async route handlers com tratamento de erro automático */
export function asyncHandler(
  fn: (req: any, res: any, next: any) => Promise<any>
) {
  return (req: any, res: any, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}