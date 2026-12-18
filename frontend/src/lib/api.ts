/**
 * Cliente API tipado para o frontend
 */

import {
  Viagem,
  PoltronaComStatus,
  CriarReservaDTO,
  ReservaCriada,
  ViagemComPassageiros,
  AdminLoginDTO,
  AdminToken,
  BloqueioPoltronaDTO,
  ListarViagensQuery,
} from '@reserva-poltronas/shared';

const API_BASE = '/api';

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  // Adicionar token admin se existir
  const adminToken = localStorage.getItem('admin_token');
  if (adminToken) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${adminToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Erro desconhecido' }));
    throw new ApiError(
      error.message || `Erro ${response.status}`,
      response.status,
      error.error || 'API_ERROR',
      error.details
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** ============================================
 *  Rotas Públicas (Passageiro)
 *  ============================================ */

/** GET /api/viagens?data=YYYY-MM-DD&status=aberta */
export async function listarViagens(query?: ListarViagensQuery): Promise<Viagem[]> {
  const params = new URLSearchParams();
  if (query?.data) params.set('data', query.data);
  if (query?.status) params.set('status', query.status);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return request<Viagem[]>(`/viagens${qs}`);
}

/** GET /api/viagens/:id */
export async function buscarViagem(id: number): Promise<Viagem & { poltronas: PoltronaComStatus[] }> {
  return request(`/viagens/${id}`);
}

/** GET /api/viagens/:id/poltronas */
export async function buscarPoltronasViagem(id: number): Promise<{
  viagemId: number;
  data: string;
  horario: string;
  origem: string;
  destino: string;
  paradas: string[];
  poltronas: PoltronaComStatus[];
}> {
  return request(`/viagens/${id}/poltronas`);
}

/** POST /api/viagens/:id/reservas */
export async function criarReserva(
  viagemId: number,
  dados: CriarReservaDTO
): Promise<ReservaCriada> {
  return request<ReservaCriada>(`/viagens/${viagemId}/reservas`, {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

/** ============================================
 *  Rotas Admin (Protegidas)
 *  ============================================ */

/** POST /api/admin/login */
export async function adminLogin(dados: AdminLoginDTO): Promise<AdminToken> {
  const response = await request<AdminToken>('/admin/login', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
  // Salvar token
  localStorage.setItem('admin_token', response.token);
  return response;
}

/** GET /api/admin/viagens */
export async function adminListarViagens(query?: ListarViagensQuery): Promise<Viagem[]> {
  const params = new URLSearchParams();
  if (query?.data) params.set('data', query.data);
  if (query?.status) params.set('status', query.status);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return request<Viagem[]>(`/admin/viagens${qs}`);
}

/** GET /api/admin/viagens/:id */
export async function adminBuscarViagem(id: number): Promise<Viagem & { poltronas: PoltronaComStatus[] }> {
  return request(`/admin/viagens/${id}`);
}

/** GET /api/admin/viagens/:id/passageiros */
export async function adminListarPassageiros(viagemId: number): Promise<ViagemComPassageiros> {
  return request(`/admin/viagens/${viagemId}/passageiros`);
}

/** PATCH /api/admin/reservas/:id */
export async function adminAtualizarReserva(
  reservaId: number,
  dados: { status?: string; pagamentoStatus?: string; compareceu?: boolean }
): Promise<{ id: number; status: string; pagamentoStatus: string; compareceu: boolean | null }> {
  return request(`/admin/reservas/${reservaId}`, {
    method: 'PATCH',
    body: JSON.stringify(dados),
  });
}

/** POST /api/admin/viagens/:id/bloqueios */
export async function adminBloquearPoltrona(
  viagemId: number,
  dados: BloqueioPoltronaDTO
): Promise<{ message: string }> {
  return request(`/admin/viagens/${viagemId}/bloqueios`, {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

/** DELETE /api/admin/viagens/:viagemId/bloqueios/:poltrona */
export async function adminLiberarBloqueio(viagemId: number, poltrona: number): Promise<{ message: string }> {
  return request(`/admin/viagens/${viagemId}/bloqueios/${poltrona}`, {
    method: 'DELETE',
  });
}

/** POST /api/admin/viagens/gerar */
export async function adminGerarViagens(semanas: number = 4): Promise<{ message: string; criadas: number }> {
  return request('/admin/viagens/gerar', {
    method: 'POST',
    body: JSON.stringify({ semanas }),
  });
}

/** PATCH /api/admin/viagens/:id/fechar */
export async function adminFecharViagem(id: number): Promise<Viagem> {
  return request(`/admin/viagens/${id}/fechar`, { method: 'PATCH' });
}

/** PATCH /api/admin/viagens/:id/reabrir */
export async function adminReabrirViagem(id: number): Promise<Viagem> {
  return request(`/admin/viagens/${id}/reabrir`, { method: 'PATCH' });
}

/** PATCH /api/admin/viagens/:id/cancelar */
export async function adminCancelarViagem(id: number): Promise<Viagem> {
  return request(`/admin/viagens/${id}/cancelar`, { method: 'PATCH' });
}

/** Logout admin */
export function adminLogout(): void {
  localStorage.removeItem('admin_token');
}

/** Verifica se está logado como admin */
export function isAdminLoggedIn(): boolean {
  return !!localStorage.getItem('admin_token');
}