// Catálogo de serviços do laboratório, em árvore. O dentista clica num dente
// do odontograma e vai escolhendo nível por nível até chegar numa "folha"
// (um item sem filhos). O caminho escolhido vira o tipo de trabalho do
// serviço, por exemplo "PSD – Coroa – Dissilicato".

export interface NoCatalogo {
  nome: string;
  /** Texto mais explicativo mostrado no botão (opcional). */
  descricao?: string;
  filhos?: NoCatalogo[];
  /** Os filhos deste nó são materiais (vão para o campo "material"). */
  filhosSaoMaterial?: boolean;
}

const MATERIAIS_COROA: NoCatalogo[] = [
  { nome: "Zircônia" },
  { nome: "Dissilicato" },
  { nome: "Resina híbrida" },
  { nome: "Resina provisória" },
];

export const CATALOGO: NoCatalogo[] = [
  {
    nome: "PSI",
    descricao: "Prótese sobre implante",
    filhos: [
      { nome: "Coroa", filhos: MATERIAIS_COROA, filhosSaoMaterial: true },
      { nome: "Pilar personalizado + coroa" },
      { nome: "Pôntico", filhos: MATERIAIS_COROA, filhosSaoMaterial: true },
    ],
  },
  {
    nome: "PSD",
    descricao: "Prótese sobre dente",
    filhos: [
      { nome: "Coroa", filhos: MATERIAIS_COROA, filhosSaoMaterial: true },
      { nome: "Faceta", filhos: MATERIAIS_COROA, filhosSaoMaterial: true },
      { nome: "Pôntico", filhos: MATERIAIS_COROA, filhosSaoMaterial: true },
      {
        nome: "Inlay/Onlay",
        filhos: [{ nome: "Dissilicato" }, { nome: "Resina híbrida" }],
        filhosSaoMaterial: true,
      },
    ],
  },
  { nome: "Ajuste de cor" },
  { nome: "Enceramento diagnóstico" },
  {
    nome: "Protocolo",
    filhos: [
      { nome: "Provisório" },
      { nome: "Definitivo resina" },
      { nome: "Definitivo zircônia" },
    ],
  },
  { nome: "Prótese total digital", descricao: "Marca a arcada completa" },
  {
    nome: "Planejamento de implante",
    filhos: [{ nome: "Guiado" }, { nome: "Orientado" }],
  },
  {
    nome: "Placa miorelaxante",
    filhos: [{ nome: "Fresada" }, { nome: "Impressa" }],
  },
  { nome: "Impressão de modelo" },
  { nome: "Impressão de biomodelo" },
];

/** Separador usado para juntar o caminho num texto só. */
export const SEPARADOR = " – ";

/** Nó do catálogo correspondente a um caminho (ou undefined). */
export function noDoCaminho(caminho: string[]): NoCatalogo | undefined {
  let nivel: NoCatalogo[] | undefined = CATALOGO;
  let no: NoCatalogo | undefined;
  for (const parte of caminho) {
    no = nivel?.find((n) => n.nome === parte);
    if (!no) return undefined;
    nivel = no.filhos;
  }
  return no;
}

/** Opções do próximo nível depois de um caminho parcial. */
export function opcoesDepoisDe(caminho: string[]): NoCatalogo[] {
  if (caminho.length === 0) return CATALOGO;
  return noDoCaminho(caminho)?.filhos ?? [];
}

/** Material do caminho, quando o último nível é um material (PSI/PSD). */
export function materialDoCaminho(caminho: string[]): string | null {
  if (caminho.length < 2) return null;
  const pai = noDoCaminho(caminho.slice(0, -1));
  return pai?.filhosSaoMaterial ? caminho[caminho.length - 1] : null;
}

/** Pôntico segue a cor final do restante do caso. */
export function ehPontico(caminho: string[]): boolean {
  return caminho[1] === "Pôntico";
}

/** Prótese (PSI/PSD) e Ajuste de cor pedem a cor final — menos o pôntico. */
export function pedeCor(caminho: string[]): boolean {
  if (caminho[0] === "Ajuste de cor" || caminho[0] === "Prótese total digital") return true;
  return (caminho[0] === "PSI" || caminho[0] === "PSD") && !ehPontico(caminho);
}

/** Todos os serviços "finais" do catálogo (folhas), como caminhos. */
export function todasAsFolhas(nivel: NoCatalogo[] = CATALOGO, prefixo: string[] = []): string[][] {
  const saida: string[][] = [];
  for (const no of nivel) {
    const caminho = [...prefixo, no.nome];
    if (no.filhos?.length) saida.push(...todasAsFolhas(no.filhos, caminho));
    else saida.push(caminho);
  }
  return saida;
}

/** Como o serviço é feito: por dente (elemento), por arcada ou por meia arcada (lado). */
export type Unidade = "elemento" | "arcada" | "meia arcada";

const POR_ARCADA = new Set(["Protocolo", "Prótese total digital", "Placa miorelaxante", "Impressão de modelo", "Impressão de biomodelo"]);

export function unidadeDoServico(caminho: string[]): Unidade {
  if (caminho[0] === "Design CAD") {
    if (caminho[1] === "IBAR meia arcada") return "meia arcada";
    return caminho[1] === "Protocolo" || caminho[1] === "IBAR" ? "arcada" : "elemento";
  }
  return POR_ARCADA.has(caminho[0]) ? "arcada" : "elemento";
}

/** Prazo mínimo (dias corridos) — usado pelo assistente por voz. */
export function prazoMinimoDias(caminho: string[]): number {
  if (caminho[0] === "Design CAD") return caminho[1]?.startsWith("IBAR") ? 1 : 2;
  return 7;
}

/**
 * Trabalhos feitos sobre a arcada inteira que NÃO ocupam os dentes no odontograma
 * (podem vir junto com coroas, facetas etc. na mesma OS): placa e impressões de modelo.
 */
const TRABALHOS_DE_ARCADA = new Set(["Placa miorelaxante", "Impressão de modelo", "Impressão de biomodelo"]);
export const ehTrabalhoDeArcada = (caminho: string[]) => TRABALHOS_DE_ARCADA.has(caminho[0]);

/** "superior", "inferior" ou "superior e inferior", a partir dos dentes. */
export function arcadasDosDentes(dentes: string[]) {
  const sup = dentes.some((d) => d[0] === "1" || d[0] === "2");
  const inf = dentes.some((d) => d[0] === "3" || d[0] === "4");
  return sup && inf ? "superior e inferior" : sup ? "superior" : inf ? "inferior" : "";
}
