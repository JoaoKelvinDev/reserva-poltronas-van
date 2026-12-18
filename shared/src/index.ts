/**
 * Tipos compartilhados entre frontend e backend
 * Reserva de Poltronas de Van - A.M. Marcos Frete e Turismo
 */

/** Dias da semana (0 = domingo, ..., 6 = sábado) */
export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Status de uma poltrona em uma viagem específica */
export type StatusPoltrona = 'livre' | 'em_reserva' | 'confirmada' | 'bloqueada';

/** Status de uma reserva */
export type StatusReserva = 'em_reserva' | 'confirmada' | 'bloqueada' | 'cancelada' | 'expirada';

/** Forma de pagamento escolhida pelo passageiro */
export type FormaPagamento = 'pix_antecipado' | 'no_embarque';

/** Status do pagamento */
export type StatusPagamento = 'pendente' | 'pago';

/** Pontos de embarque permitidos por sentido da viagem */
export const PONTOS_EMBARQUE = {
  teresinaParaPaesLandim: ['POSTO KM1', 'Posto RSA Teresina', 'Casa de apoio de Paes Landim'],
  paesLandimParaTeresina: ['Praça da Igreja'],
} as const;

/** Onde a van termina a viagem, quando o passageiro não escolhe outra parada */
export function desembarqueFinal(origem: string, destino: string): string | null {
  if (origem === 'Paes Landim' && destino === 'Teresina') return 'Casa de apoio de Paes Landim';
  return null;
}

export function listarPontosEmbarque(origem: string, destino: string): readonly string[] {
  if (origem === 'Teresina' && destino === 'Paes Landim') {
    return PONTOS_EMBARQUE.teresinaParaPaesLandim;
  }
  if (origem === 'Paes Landim' && destino === 'Teresina') {
    return PONTOS_EMBARQUE.paesLandimParaTeresina;
  }
  return [];
}

/** Status de uma viagem */
export type StatusViagem = 'aberta' | 'fechada' | 'cancelada';

/** Layout de uma poltrona no veículo */
export interface PoltronaLayout {
  numero: number;
  fileira: number;
  coluna: number;
}

/** Veículo (van) */
export interface Veiculo {
  id: number;
  nome: string;
  placa: string | null;
  totalPoltronas: number;
  poltronas: PoltronaLayout[];
}

/** Modelo de viagem recorrente (template semanal) */
export interface ModeloViagem {
  id: number;
  veiculoId: number;
  diaSemana: DiaSemana;
  horario: string; // HH:mm
  origem: string;
  destino: string;
  paradas: string[];
  ativo: boolean;
}

/** Viagem concreta em uma data específica */
export interface Viagem {
  id: number;
  modeloId: number;
  data: string; // YYYY-MM-DD
  horario: string; // HH:mm
  status: StatusViagem;
  modelo?: ModeloViagem;
  veiculo?: Veiculo;
  poltronas?: PoltronaComStatus[];
}

/** Poltrona com status em uma viagem específica */
export interface PoltronaComStatus {
  numero: number;
  fileira: number;
  coluna: number;
  status: StatusPoltrona;
  reservaId?: number | null;
  passageiroNome?: string | null;
}

/** Dados para criar uma reserva (passageiro) */
export interface CriarReservaDTO {
  poltrona: number;
  nome: string;
  telefone: string;
  embarque: string;
  desembarque?: string;
  pagamentoForma: FormaPagamento;
}

/** Reserva criada com link do WhatsApp */
export interface ReservaCriada {
  id: number;
  viagemId: number;
  poltrona: number;
  nome: string;
  telefone: string;
  embarque: string;
  desembarque: string | null;
  status: StatusReserva;
  pagamentoForma: FormaPagamento;
  pagamentoStatus: StatusPagamento;
  expiraEm: string; // ISO timestamp
  whatsappUrl: string;
  codigoReserva: string;
}

/** Reserva completa (para painel admin) */
export interface ReservaCompleta extends ReservaCriada {
  compareceu: boolean | null;
  criadaEm: string;
}

/** Viagem com lista de passageiros (para impressão motorista) */
export interface ViagemComPassageiros extends Viagem {
  passageiros: PassageiroViagem[];
}

/** Passageiro em uma viagem (para lista do motorista) */
export interface PassageiroViagem {
  reservaId: number;
  poltrona: number;
  nome: string;
  telefone: string;
  embarque: string;
  desembarque: string | null;
  pagamentoForma: FormaPagamento;
  pagamentoStatus: StatusPagamento;
  status: StatusReserva;
  compareceu: boolean | null;
}

/** Login do painel admin */
export interface AdminLoginDTO {
  usuario: string;
  senha: string;
}

/** Token de sessão admin */
export interface AdminToken {
  token: string;
  expiraEm: string;
}

/** Bloqueio manual de poltrona */
export interface BloqueioPoltronaDTO {
  poltrona: number;
  motivo: string;
}

/** Parâmetros de query para listar viagens */
export interface ListarViagensQuery {
  data?: string; // YYYY-MM-DD
  status?: StatusViagem;
}

/** Resposta de erro da API */
export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
  details?: Record<string, unknown>;
}

/** Configurações do sistema (variáveis de ambiente tipadas) */
export interface ConfigSistema {
  databaseUrl: string;
  whatsappNumero: string; // Ex: 5586999999999 (sem +, sem espaços)
  holdMinutos: number; // Prazo reserva temporária "no_embarque" (padrão: 10)
  holdPixMinutos: number; // Prazo reserva temporária "pix_antecipado" (padrão: 30)
  adminUsuario: string;
  adminSenhaHash: string; // bcrypt hash
  port: number;
  nodeEnv: 'development' | 'production' | 'test';
}

/** Mapa de cores para status de poltrona (frontend) */
export const CORES_STATUS_POLTRONA: Record<StatusPoltrona, string> = {
  livre: '#22c55e',        // green-500
  em_reserva: '#eab308',   // yellow-500
  confirmada: '#3b82f6',   // blue-500
  bloqueada: '#64748b',    // slate-500
};

/** Labels em português para status */
export const LABELS_STATUS_POLTRONA: Record<StatusPoltrona, string> = {
  livre: 'Livre',
  em_reserva: 'Em reserva',
  confirmada: 'Confirmada',
  bloqueada: 'Bloqueada',
};

export const LABELS_STATUS_RESERVA: Record<StatusReserva, string> = {
  em_reserva: 'Em reserva',
  confirmada: 'Confirmada',
  bloqueada: 'Bloqueada',
  cancelada: 'Cancelada',
  expirada: 'Expirada',
};

export const LABELS_FORMA_PAGAMENTO: Record<FormaPagamento, string> = {
  pix_antecipado: 'Pix antecipado',
  no_embarque: 'No embarque',
};

export const LABELS_STATUS_PAGAMENTO: Record<StatusPagamento, string> = {
  pendente: 'Pendente',
  pago: 'Pago',
};

export const DIAS_SEMANA_LABELS: Record<DiaSemana, string> = {
  0: 'Domingo',
  1: 'Segunda-feira',
  2: 'Terça-feira',
  3: 'Quarta-feira',
  4: 'Quinta-feira',
  5: 'Sexta-feira',
  6: 'Sábado',
};

/** Validação de telefone brasileiro (DDD + 9 dígitos) */
export function validarTelefoneBR(telefone: string): boolean {
  const limpo = telefone.replace(/\D/g, '');
  return /^55\d{2}9\d{8}$/.test(limpo); // 55 + DDD + 9 + 8 dígitos
}

/** Formata telefone para exibição: (DD) 9XXXX-XXXX */
export function formatarTelefoneBR(telefone: string): string {
  const limpo = telefone.replace(/\D/g, '');
  if (limpo.length === 13 && limpo.startsWith('55')) {
    return `(${limpo.slice(2, 4)}) ${limpo.slice(4, 5)} ${limpo.slice(5, 9)}-${limpo.slice(9)}`;
  }
  return telefone;
}

/** Gera código de reserva legível: #12345 */
export function gerarCodigoReserva(id: number): string {
  return `#${id.toString().padStart(5, '0')}`;
}

/** Calcula expiração baseada na forma de pagamento */
export function calcularExpiracao(pagamentoForma: FormaPagamento, config: Pick<ConfigSistema, 'holdMinutos' | 'holdPixMinutos'>): Date {
  const minutos = pagamentoForma === 'pix_antecipado' ? config.holdPixMinutos : config.holdMinutos;
  const agora = new Date();
  return new Date(agora.getTime() + minutos * 60 * 1000);
}
