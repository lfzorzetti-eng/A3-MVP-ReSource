/** Dashboard (RF05), período, evolução mensal, relatórios para baixar e relatório do agente (RF01). */

import { api } from '../infrastructure/index.js';
import { PERIODOS } from '../entities/catalogo.js';
import { noPeriodo } from '../entities/valoracao.js';

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const iso = (d) => d.toISOString().slice(0, 10);
const diaUTC = (ano, mes, dia) => new Date(Date.UTC(ano, mes, dia));

/** Datas do período escolhido ({} = tudo). `hoje` em AAAA-MM-DD. */
export function intervaloPeriodo(chave, hoje) {
  const [ano, mes] = hoje.split('-').map(Number);
  const m = mes - 1;
  if (chave === 'mes') return { de: iso(diaUTC(ano, m, 1)), ate: iso(diaUTC(ano, m + 1, 0)) };
  if (chave === 'mes-passado') return { de: iso(diaUTC(ano, m - 1, 1)), ate: iso(diaUTC(ano, m, 0)) };
  if (chave === 'trimestre') return { de: iso(diaUTC(ano, m - 2, 1)), ate: hoje };
  if (chave === 'ano') return { de: `${ano}-01-01`, ate: hoje };
  return {};
}

/** Colunas do gráfico mensal: altura de cada parte relativa ao mês de maior total. */
export function colunasMensais(evolucao) {
  const max = Math.max(...(evolucao || []).map((m) => m.gerado_kg), 1);
  return (evolucao || []).map((m) => {
    const [ano, mes] = m.mes.split('-').map(Number);
    return {
      ...m,
      rotulo: MESES_CURTOS[mes - 1],
      rotuloLongo: `${MESES_CURTOS[mes - 1]}/${ano}`,
      pctReaproveitado: (m.reaproveitado_kg / max) * 100,
      pctDestinado: (m.destinado_kg / max) * 100,
    };
  });
}

// planilha: ";" e vírgula decimal abrem certo no Excel em português; o BOM garante os acentos
const BOM = '\ufeff';
const celula = (v) => {
  if (typeof v === 'number') return String(v).replace('.', ',');
  const t = String(v ?? '');
  return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const linhaCsv = (valores) => valores.map(celula).join(';');

/** Planilha (CSV) do período: resumo por fonte, por categoria e cada resíduo. */
export function csvRelatorio({ periodo, empresa, ganhos, residuos }) {
  const f = ganhos.fontes;
  const linhas = [
    linhaCsv([`Relatório de resíduos - ${empresa}`]),
    linhaCsv(['Período', periodo]),
    '',
    linhaCsv(['Fonte', 'Valor (R$)']),
    linhaCsv(['Reaproveitamento interno', f.economia_brl]),
    linhaCsv(['Venda a parceiros', f.receita_brl]),
    linhaCsv(['Custo de descarte', -f.custo_brl]),
    linhaCsv(['Saldo', f.saldo_brl]),
    '',
    linhaCsv(['Categoria', 'Gerado (kg)', 'Reaproveitado (kg)', 'Destinado (kg)', 'Economia (R$)', 'Receita (R$)', 'Custo (R$)', 'Saldo (R$)']),
    ...ganhos.por_categoria.map((c) => linhaCsv([c.categoria, c.gerado_kg, c.reaproveitado_kg, c.destinado_kg, c.economia_brl, c.receita_brl, c.custo_brl, c.saldo_brl])),
    '',
    linhaCsv(['Data', 'Resíduo', 'Categoria', 'Classe', 'Gerado (kg)', 'Reaproveitado (kg)', 'Destinado (kg)', 'Parceiro', 'Destino', 'Receita (R$)', 'Custo (R$)', 'Economia (R$)', 'MTR']),
    ...residuos.map((r) => linhaCsv([r.gerado_em, r.nome, r.categoria, r.classe, r.quantidade_kg, r.reaproveitado_kg, r.destinado_kg, r.parceiro?.nome || '', r.destino_atual, r.receita_brl, r.custo_brl, r.economia_brl, r.mtr?.numero || ''])),
  ];
  return BOM + linhas.join('\r\n') + '\r\n';
}

let periodoAtual = 'tudo';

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
  periodo: () => periodoAtual,
  escolherPeriodo(chave) {
    periodoAtual = PERIODOS[chave] ? chave : 'tudo';
  },

  async carregar() {
    const intervalo = intervaloPeriodo(periodoAtual, iso(new Date()));
    const [empresa, dash] = await Promise.all([api.painel.empresa(), api.painel.dashboard(intervalo)]);
    return {
      empresa: `${empresa.nome} · ${empresa.setor} · ${empresa.unidade}`,
      periodoRotulo: PERIODOS[periodoAtual],
      colunas: colunasMensais(dash.evolucao_mensal),
      indicadores: dash.indicadores,
      totais: dash.totais,
      barras: barras(dash.residuos_por_categoria),
      fontes: fontesGanho(dash.ganhos?.fontes),
      ganhosPorCategoria: dash.ganhos?.por_categoria || [],
      movimentacoes: dash.ultimas_movimentacoes,
    };
  },

  /**
   * Tudo o que os relatórios (planilha e PDF) precisam, já filtrado pelo
   * período escolhido no painel.
   */
  async dadosRelatorio() {
    const intervalo = intervaloPeriodo(periodoAtual, iso(new Date()));
    const [empresa, dash, residuos] = await Promise.all([api.painel.empresa(), api.painel.dashboard(intervalo), api.residuos.listar()]);
    const doPeriodo = residuos.filter((r) => noPeriodo(r.gerado_em, intervalo)).sort((a, b) => String(a.gerado_em).localeCompare(String(b.gerado_em)));
    const datas = intervalo.de ? ` (${intervalo.de.split('-').reverse().join('/')} a ${intervalo.ate.split('-').reverse().join('/')})` : '';
    return {
      empresa: empresa.nome,
      cnpj: empresa.cnpj,
      unidade: empresa.unidade,
      periodo: PERIODOS[periodoAtual] + datas,
      chave: periodoAtual,
      ganhos: dash.ganhos,
      residuos: doPeriodo,
    };
  },

  async planilha() {
    const d = await this.dadosRelatorio();
    return { nome: `relatorio-residuos-${d.chave}-${iso(new Date())}.csv`, conteudo: csvRelatorio(d) };
  },

  async analisar() {
    const r = await api.painel.analisarEstoque();
    return { ...r, fonte: nomeFonte(r.source, r.model) };
  },
};
