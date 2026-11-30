/** Resíduos: parceiros certificados, parte que volta para a produção e preço da destinação. */

import { api } from '../infrastructure/index.js';
import { recebe, certificadoAceito, precoDoParceiro, custoReferencia, valorarResiduo, validarResiduo } from '../entities/valoracao.js';
import { numeros } from './estoque.js';

const CAMPOS_KG = ['quantidade_kg', 'reaproveitado_kg'];

let parceiros = [];
let referencia = {};

/** Selo da situação do certificado: texto e tom (classe da tag). */
export function seloCertificado(situacao) {
  const { status, dias } = situacao || {};
  if (status === 'valido') return { texto: 'Certificado válido', tom: 'low' };
  if (status === 'vencendo') return { texto: `Vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`, tom: 'mid' };
  if (status === 'vencido') return { texto: 'Certificado vencido', tom: 'high' };
  return { texto: 'Sem certificado', tom: 'high' };
}

/** Parceiros que recebem a categoria e a classe. Certificado vencido vem marcado para ficar desabilitado. */
export function opcoesParceiro(lista, categoria, classe) {
  return lista
    .filter((p) => recebe(p, categoria, classe))
    .map((p) => ({ id: p._id, nome: p.nome, preco: precoDoParceiro(p, categoria), aceito: certificadoAceito(p), selo: seloCertificado(p.certificado_situacao) }));
}

export const residuosController = {
  /** Resíduos já com parceiro, preço e ganho, e a lista de parceiros. */
  async carregar() {
    const [residuos, lista] = await Promise.all([api.residuos.listar(), api.parceiros.listar()]);
    parceiros = lista;
    return { residuos, parceiros: lista };
  },

  /** Parceiros e custo da matéria-prima, para a conta ao vivo do formulário. */
  async prepararFormulario() {
    const [lista, materiais] = await Promise.all([api.parceiros.listar(), api.materiais.listar()]);
    parceiros = lista;
    referencia = custoReferencia(materiais);
  },

  selo: seloCertificado,
  opcoes: (categoria, classe) => opcoesParceiro(parceiros, categoria, classe),
  parceiro: (id) => parceiros.find((p) => p._id === id) || null,

  /** Conta do formulário antes de salvar: kg que saem da fábrica, valor com o parceiro e erro, se houver. */
  previa(dados) {
    const d = numeros(dados, CAMPOS_KG);
    return { ...valorarResiduo(d, { parceiros, referencia }), erro: validarResiduo(d, parceiros) };
  },

  registrar: (dados) => api.residuos.registrar(numeros(dados, CAMPOS_KG)),
};
