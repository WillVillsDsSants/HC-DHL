// Mapeamento 1:1 com a estrutura já existente na planilha "Chamada_Geral".
// Se novos campos cadastrais forem adicionados na planilha, basta inserir
// a coluna aqui — o resto do sistema (dashboard, tabela, edição) já se adapta,
// pois tudo é lido dinamicamente a partir do cabeçalho (linha 2).

export const SHEET_NAMES = {
  chamada: "Chamada_Geral",
  legendas: "LEGENDAS",
  folgas: "1_Folgas_programadas_SVC",
  usuarios: "Usuarios_Sistema", // nova aba, criada pelo seed
  logs: "Logs_Sistema" // nova aba, criada pelo seed
};

// Linha onde está o cabeçalho e linha onde começam os dados dos colaboradores
export const CHAMADA_HEADER_ROW = 2;
export const CHAMADA_DATA_START_ROW = 3;

// Colunas cadastrais fixas (antes das colunas de data), na ordem da planilha.
// key = nome interno usado no sistema | header = texto exato na planilha
export const CADASTRO_COLUMNS = [
  { key: "nome", header: "NOME" },
  { key: "dataEntrada", header: "DATA_DE_ENTRADA" },
  { key: "operacao", header: "OPERAÇÃO" },
  { key: "cargo", header: "CARGO" },
  { key: "funcao", header: "FUNÇÃO" },
  { key: "setor", header: "SETOR" },
  { key: "escala", header: "ESCALA" },
  { key: "turno", header: "TURNO" },
  { key: "ciclo", header: "CICLO" },
  { key: "agencia", header: "AGÊNCIA" },
  { key: "coordenador", header: "CORDENADOR" },
  { key: "gerente", header: "GERENTE" },
  { key: "supervisor", header: "SUPERVISOR" },
  { key: "idGroot", header: "ID_GROOT" }
];

// A primeira coluna de data é a coluna seguinte ao último campo cadastral.
// Índice em base 1 (A=1, B=2, ...). Na planilha atual: coluna P = 16.
export const FIRST_DATE_COLUMN_INDEX = 16;

// Legendas de status (também sincronizadas com a aba LEGENDAS)
export const STATUS_LEGEND = {
  P: { label: "Presente", kind: "positivo" },
  FA: { label: "Falta Injustificada", kind: "negativo" },
  AT: { label: "Atestado", kind: "atencao" },
  LI: { label: "Licença", kind: "atencao" },
  DSR: { label: "Descanso Remunerado", kind: "neutro" },
  FE: { label: "Férias", kind: "neutro" },
  TR: { label: "Treinamento", kind: "info" },
  FO: { label: "Folga Planejada", kind: "neutro" }
};

// Status que contam como "falta" para os indicadores de absenteísmo
export const STATUS_CONTA_COMO_FALTA = new Set(["FA"]);
// Status que contam como presença efetiva
export const STATUS_CONTA_COMO_PRESENCA = new Set(["P"]);

// Perfis de acesso e o que cada um pode fazer.
// A arquitetura permite adicionar novos perfis aqui sem alterar o restante do sistema.
export const ROLES = {
  admin: {
    label: "Administrador",
    canEditPresenca: true,
    canEditCadastro: true,
    canManageUsers: true,
    canViewLogs: true
  },
  user: {
    label: "Usuário",
    canEditPresenca: true,
    canEditCadastro: false,
    canManageUsers: false,
    canViewLogs: false
  },
  viewer: {
    label: "Visualizador",
    canEditPresenca: false,
    canEditCadastro: false,
    canManageUsers: false,
    canViewLogs: false
  }
};

export function colIndexToLetter(index) {
  let n = index;
  let letter = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}
