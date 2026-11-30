/** Dashboard (RF05) e relatório executivo do agente (RF01). */

import { api } from '../infrastructure/index.js';

/** Barras de resíduos por categoria, com largura relativa ao maior valor. */
export function barras(porCategoria) {
  const cats = Object.entries(porCategoria || {});
  const max = Math.max(...cats.map(([, v]) => v), 1);
  return cats.map(([categoria, kg]) => ({ categoria, kg, pct: (kg / max) * 100 }));
}

/**
 * Cartões do ganho por fonte: o que entra (reaproveitamento e venda), o que
 * sai (descarte pago) e o saldo. `tom` vira classe de cor na tela.
 */
export function fontesGanho(f) {
  if (!f) return [];
  const kg = (v) => Number(v).toLocaleString('pt-BR');
  return [
    { label: 'Reaproveitamento interno', valor: f.economia_brl, dica: `${kg(f.reaproveitado_kg)} kg voltaram para a produção`, tom: 'pos' },
    { label: 'Venda a parceiros', valor: f.receita_brl, dica: 'Resíduo vendido para reciclagem', tom: 'pos' },
    { label: 'Custo de descarte', valor: -f.custo_brl, dica: 'Pago a parceiros licenciados', tom: f.custo_brl ? 'neg' : '' },
    { label: 'Saldo', valor: f.saldo_brl, dica: `${kg(f.destinado_kg)} kg saíram da fábrica`, tom: f.saldo_brl < 0 ? 'neg' : 'pos' },
  ];
}

/** "Bom dia, Bianca!" conforme a hora (0–23). Sem nome, só o cumprimento. */
export function saudacao(hora, nome) {
  const oi = hora < 5 ? 'Boa noite' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  return nome ? `${oi}, ${nome}!` : `${oi}!`;
}

/** "Groq (modelo)", "mock" ou "fallback local". */
export function nomeFonte(source, model) {
  if (source === 'groq') return `Groq (${model})`;
  if (source === 'mock') return 'modo mock';
  return 'fallback local';
}

export const dashboardController = {
  async carregar() {
    const [empresa, dash] = await Promise.all([api.painel.empresa(), api.painel.dashboard()]);
    return {
      empresa: `${empresa.nome} · ${empresa.setor} · ${empresa.unidade}`,
      indicadores: dash.indicadores,
      totais: dash.totais,
      barras: barras(dash.residuos_por_categoria),
      fontes: fontesGanho(dash.ganhos?.fontes),
      ganhosPorCategoria: dash.ganhos?.por_categoria || [],
      movimentacoes: dash.ultimas_movimentacoes,
    };
  },

  async analisar() {
    const r = await api.painel.analisarEstoque();
    return { ...r, fonte: nomeFonte(r.source, r.model) };
  },
};
