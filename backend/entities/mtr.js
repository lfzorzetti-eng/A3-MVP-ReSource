/**
 * MTR (Manifesto de Transporte de Resíduos), versão de demonstração. O MTR
 * oficial é emitido no SINIR; aqui o sistema numera, guarda quem emitiu e
 * monta o documento para imprimir. Funções puras.
 */

/** "MTR-2026-000007". */
const numeroMtr = (ano, sequencia) => `MTR-${ano}-${String(sequencia).padStart(6, '0')}`;

/** Próxima sequência do ano, olhando os MTRs já emitidos. */
function proximaSequencia(residuos, ano) {
  const doAno = residuos.filter((r) => r.mtr?.numero?.startsWith(`MTR-${ano}-`)).map((r) => r.mtr.sequencia || 0);
  return Math.max(0, ...doAno) + 1;
}

/**
 * Erro que impede emitir o MTR (texto) ou null. Recebe o resíduo já valorado:
 * precisa de parceiro com certificado em dia e de algo saindo da fábrica.
 */
function erroMtr(valorado) {
  if (valorado.mtr) return null; // já emitido: devolve o mesmo
  if (!valorado.parceiro) return 'escolha um parceiro certificado antes de emitir o MTR';
  if (!['valido', 'vencendo'].includes(valorado.parceiro.certificado?.status)) return `certificado de ${valorado.parceiro.nome} está vencido`;
  if (!(valorado.destinado_kg > 0)) return 'nada sai da fábrica: todo o resíduo volta para a produção';
  return null;
}

/** Resíduo com MTR não pode mais mudar: o documento já saiu com esses dados. */
const travadoPorMtr = (residuo) => (residuo?.mtr ? `este resíduo já tem o ${residuo.mtr.numero}; não dá para alterar nem excluir` : null);

module.exports = { numeroMtr, proximaSequencia, erroMtr, travadoPorMtr };
