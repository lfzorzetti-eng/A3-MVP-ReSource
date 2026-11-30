/** Tema claro/escuro: segue o sistema até a pessoa escolher; a escolha fica salva no navegador. */

import { preferencias } from '../infrastructure/index.js';

/** Mesma chave lida pelo script do <head> (aplica o tema antes de pintar). */
const CHAVE = 'resource_tema';
const TEMAS = ['light', 'dark'];

/** Tema em uso: o salvo, se houver; senão o do sistema. */
export function temaEmUso(salvo, sistemaEscuro) {
  if (TEMAS.includes(salvo)) return salvo;
  return sistemaEscuro ? 'dark' : 'light';
}

export const temaController = {
  atual: (sistemaEscuro) => temaEmUso(preferencias.getItem(CHAVE), sistemaEscuro),

  /** Troca e salva. Devolve o tema novo. */
  alternar(sistemaEscuro) {
    const novo = this.atual(sistemaEscuro) === 'dark' ? 'light' : 'dark';
    preferencias.setItem(CHAVE, novo);
    return novo;
  },
};
