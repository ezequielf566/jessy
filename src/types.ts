export interface CapsuleData {
  tema_visual: {
    cor_fundo_hex: string;
    cor_texto_hex: string;
    vibe: string;
  };
  herói: {
    titulo: string;
    subtitulo: string;
  };
  papel: {
    titulo_envelope: string;
    paragrafo_1: string;
    paragrafo_2: string;
  };
  contador: {
    prefixo: string;
    sufixo: string;
  };
  legendas_fotos: string[];
  conexao_astral?: string;
  soneto?: string;
  motivos?: string[];
}

export type TriggerType = "Romance" | "Pedido" | "Amizade" | "Mãe";
