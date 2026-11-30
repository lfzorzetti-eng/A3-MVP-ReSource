/** Dashboard (RF05), análise de estoque com IA (RF01) e trilha de auditoria (RF06). */

const db = require('../infrastructure/db');
const groq = require('../infrastructure/groq');
const auditoria = require('../infrastructure/auditoria');
const { PROMPT_ANALISE } = require('../entities/prompts');
const { resumirGanhos, lerPeriodo, noPeriodo, evolucaoMensal } = require('../entities/valoracao');
const { residuosValorados } = require('./estoque');

const SALDO_BAIXO = 100;
const LIMITE_AUDITORIA = 50;

const ehPerigoso = (r) => r.classe.includes('Perigoso');

/** Totais do dashboard a partir das coleções. Pura, para teste. */
function resumirPainel(materiais, residuos) {
  const porCategoria = {};
  for (const r of residuos) porCategoria[r.categoria] = (porCategoria[r.categoria] || 0) + Number(r.quantidade_kg);
  const valorEstoque = materiais.reduce((s, m) => s + m.saldo * m.custo_unitario, 0);
  return {
    totais: {
      materiais: materiais.length,
      residuos: residuos.length,
      kg_residuos: residuos.reduce((s, r) => s + Number(r.quantidade_kg), 0),
      valor_estoque_brl: Number(valorEstoque.toFixed(2)),
      materiais_risco_alto: materiais.filter((m) => m.risco === 'Alto').length,
      residuos_perigosos: residuos.filter(ehPerigoso).length,
    },
    residuos_por_categoria: porCategoria,
  };
}

/** Movimentações com o nome do material (o banco guarda só o id). Pura, para teste. */
function comNomeDoMaterial(movimentacoes, materiais) {
  const porId = new Map(materiais.map((m) => [m._id, m.nome]));
  return movimentacoes.map((mv) => ({ ...mv, material_nome: porId.get(mv.material_id) || '—' }));
}

/**
 * Painel do período pedido (?de=AAAA-MM-DD&ate=AAAA-MM-DD; sem datas = tudo).
 * A evolução mensal mostra sempre os 6 meses que terminam no fim do período.
 */
async function dashboard(req, res) {
  const periodo = lerPeriodo(req.query);
  if (!periodo) return res.status(400).json({ error: 'período inválido: use de e ate no formato AAAA-MM-DD' });
  const materiais = await db.collection('materiais').all();
  const todos = await residuosValorados();
  const residuos = todos.filter((r) => noPeriodo(r.gerado_em, periodo));
  const movimentacoes = (await db.collection('movimentacoes').all()).filter((mv) => noPeriodo(mv.data, periodo));
  res.json({
    periodo,
    indicadores: await db.config('indicadores'),
    ...resumirPainel(materiais, residuos),
    ganhos: resumirGanhos(residuos),
    evolucao_mensal: evolucaoMensal(todos, periodo.ate || undefined),
    ultimas_movimentacoes: comNomeDoMaterial(movimentacoes.slice(-5).reverse(), materiais),
  });
}

async function listarAuditorias(req, res) {
  const rows = (await db.collection('auditorias').all()).slice().reverse().slice(0, LIMITE_AUDITORIA);
  res.json(rows);
}

/**
 * Ids da exclusão, sem repetição; null se a lista for inválida. Só strings:
 * um objeto aqui viraria operador do Mongo. Pura, para teste.
 */
function idsParaExcluir(ids) {
  if (!Array.isArray(ids) || !ids.length || ids.length > LIMITE_AUDITORIA) return null;
  if (!ids.every((id) => typeof id === 'string' && id.trim())) return null;
  return [...new Set(ids)];
}

async function excluirAuditorias(req, res) {
  const ids = idsParaExcluir(req.body?.ids);
  if (!ids) return res.status(400).json({ error: `informe de 1 a ${LIMITE_AUDITORIA} registros para excluir` });
  const excluidos = await db.collection('auditorias').deleteMany({ _id: { $in: ids } });
  if (!excluidos) return res.status(404).json({ error: 'registros não encontrados' });
  await auditoria.registrar('Exclusão de auditoria', `${excluidos} registro(s) excluído(s)`, req.user);
  res.json({ ok: true, excluidos });
}

async function analisarEstoque(req, res) {
  const materiais = await db.collection('materiais').all();
  const residuos = await db.collection('residuos').all();
  const ind = await db.config('indicadores');

  const criticos = materiais.filter((m) => m.risco === 'Alto');
  const baixoEstoque = materiais.filter((m) => m.saldo < SALDO_BAIXO);
  const perigosos = residuos.filter(ehPerigoso);
  const g = resumirGanhos(await residuosValorados()).fontes;

  const dados = `MATERIAIS (${materiais.length}): ${materiais.map((m) => `${m.nome} [${m.categoria}] saldo=${m.saldo}${m.unidade} risco=${m.risco}`).join('; ')}
RESÍDUOS (${residuos.length}): ${residuos.map((r) => `${r.nome} ${r.quantidade_kg}kg ${r.classe} destino=${r.destino_atual}`).join('; ')}
INDICADORES: taxa reciclagem=${ind.taxa_reciclagem_atual_pct}%, meta zero waste=${ind.meta_zero_waste_pct}%, CO2 evitado=${ind.co2_evitado_kg_mes}kg/mês, economia=R$${ind.economia_mensal_brl}/mês
GANHO POR FONTE: reaproveitamento interno=R$${g.economia_brl} (${g.reaproveitado_kg}kg), venda a parceiros=R$${g.receita_brl}, custo de descarte=R$${g.custo_brl}, saldo=R$${g.saldo_brl}
ALERTAS: ${criticos.length} materiais de risco alto (${criticos.map((m) => m.nome).join(', ')}), ${baixoEstoque.length} materiais com saldo baixo, ${perigosos.length} resíduos perigosos no período.`;

  const t0 = Date.now();
  const result = await groq.chat(
    [{ role: 'system', content: PROMPT_ANALISE }, { role: 'user', content: dados }],
    { temperature: 0.3, timeoutMs: 60000 }
  );
  const latencyMs = Date.now() - t0;

  await auditoria.registrar('Análise de estoque', `Agente analisou ${materiais.length} materiais (${result.source}, ${latencyMs}ms)`, req.user);

  res.json({
    report: result.text,
    source: result.source,
    model: result.model,
    latency_ms: latencyMs,
    resumo: {
      materiais: materiais.length,
      risco_alto: criticos.length,
      saldo_baixo: baixoEstoque.length,
      residuos_perigosos: perigosos.length,
    },
  });
}

module.exports = { resumirPainel, comNomeDoMaterial, dashboard, listarAuditorias, idsParaExcluir, excluirAuditorias, analisarEstoque };
