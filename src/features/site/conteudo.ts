/** Aquarelas da identidade (vinhetas, ramos, envelope), servidas de `public/images/aquarela`. */
export const aquarela = (arquivo: string) => `/images/aquarela/${arquivo}`;

/** Vinhetas que um capítulo da história pode ter (mesma lista do back, `VINHETAS_HISTORIA`). */
export const VINHETAS_HISTORIA = {
  'v-encontro': 'Pipoca',
  'v-viagem': 'Praia',
  'v-pedido': 'Aliança',
  'v-galeria': 'Câmera',
  'v-chegar': 'Mapa',
  'v-duvidas': 'Envelope',
} as const;
export type VinhetaHistoria = keyof typeof VINHETAS_HISTORIA;

export const IGREJA_AQUARELA = aquarela('igreja.webp');
