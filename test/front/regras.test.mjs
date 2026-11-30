/** Funções puras do front: formatação, markdown, permissões e regras dos controllers. */

import test from 'node:test';
import assert from 'node:assert';
import { esc, renderMd, initials, riskTag } from '../../public/js/components/ui/index.js';
import { pode } from '../../public/js/entities/permissoes.js';
import { resumirSaude } from '../../public/js/controllers/status.js';
import { createRequire } from 'node:module';
import { barras, nomeFonte, fontesGanho, saudacao } from '../../public/js/controllers/dashboard.js';
import { temaEmUso } from '../../public/js/controllers/tema.js';
import { seloCertificado, opcoesParceiro } from '../../public/js/controllers/residuos.js';
import * as valoracaoFront from '../../public/js/entities/valoracao.js';
import * as registroFront from '../../public/js/entities/registro.js';
import { numeros } from '../../public/js/controllers/estoque.js';
import { qs } from '../../public/js/infrastructure/client.js';
import { mensagemErro, erroApi } from '../../public/js/infrastructure/erros.js';

test('esc escapa HTML', () => {
  assert.strictEqual(esc('<b a="1">&</b>'), '&lt;b a=&quot;1&quot;&gt;&amp;&lt;/b&gt;');
  assert.strictEqual(esc(null), '');
});

test('renderMd: títulos, negrito e listas, sem deixar HTML passar', () => {
  assert.strictEqual(renderMd('## Título\n**forte**\n- item'), '<h3>Título</h3>\n<strong>forte</strong>\n• item');
  assert.ok(!renderMd('<script>').includes('<script>'));
});

test('initials e riskTag', () => {
  assert.strictEqual(initials('Marina Alves'), 'MA');
  assert.strictEqual(initials(''), '??');
  assert.match(riskTag('Alto'), /class="tag high"/);
});

test('pode: * concede tudo', () => {
  assert.ok(pode({ permissions: ['*'] }, 'x'));
  assert.ok(!pode({ permissions: ['a'] }, 'b'));
  assert.ok(!pode(null, 'a'));
});

test('resumirSaude: Groq offline e modo mock', () => {
  const base = { mongo: { simulated: false, database: 'db', degraded: false, materiais: 3 }, vector: { documents: 4, vocabulary: 9 }, llm: { available: false, model: 'm' } };
  const s = resumirSaude(base);
  assert.strictEqual(s.llm.on, false);
  assert.match(s.banco.titulo, /MongoDB \(db\): materiais:3/);
  assert.match(resumirSaude({ ...base, mock: true }).llm.texto, /mock/);
});

test('barras relativas ao maior valor; nome da fonte', () => {
  assert.deepStrictEqual(barras({ A: 5, B: 10 }).map((b) => b.pct), [50, 100]);
  assert.deepStrictEqual(barras({}), []);
  assert.strictEqual(nomeFonte('groq', 'x'), 'Groq (x)');
  assert.strictEqual(nomeFonte('fallback'), 'fallback local');
});

test('numeros converte campos do formulário', () => {
  assert.deepStrictEqual(numeros({ saldo: '3.5', custo_unitario: '' , nome: 'a' }, ['saldo', 'custo_unitario']), { saldo: 3.5, custo_unitario: 0, nome: 'a' });
});

test('qs ignora vazios', () => {
  assert.strictEqual(qs({ q: 'pead', categoria: '' }), '?q=pead');
  assert.strictEqual(qs({}), '');
});

test('mensagemErro traduz falta de conexão', () => {
  assert.match(mensagemErro(erroApi('x', { offline: true })), /Sem conexão/);
  assert.strictEqual(mensagemErro(erroApi('falhou')), 'falhou');
  assert.strictEqual(mensagemErro(null, 'padrão'), 'padrão');
});

const require = createRequire(import.meta.url);
const valoracaoBack = require('../../backend/entities/valoracao.js');
const seed = require('../../data/seed.json');
const HOJE = '2026-11-30';

test('valoração do front e do back dão o mesmo resultado no seed', () => {
  const contas = (v) => {
    const ctx = { parceiros: seed.parceiros, referencia: v.custoReferencia(seed.materiais), hoje: HOJE };
    const valorados = seed.residuos.map((r) => v.valorarResiduo(r, ctx));
    const erros = seed.residuos.map((r) => v.validarResiduo(r, seed.parceiros, HOJE));
    return { valorados, ganhos: v.resumirGanhos(valorados), erros, cert: seed.parceiros.map((p) => v.situacaoCertificado(p.certificado, HOJE)) };
  };
  assert.deepStrictEqual(contas(valoracaoFront), contas(valoracaoBack));
});

test('fontesGanho: custo negativo e saldo com tom', () => {
  const f = fontesGanho({ economia_brl: 10, receita_brl: 5, custo_brl: 20, saldo_brl: -5, reaproveitado_kg: 2, destinado_kg: 8 });
  assert.deepStrictEqual(f.map((x) => x.valor), [10, 5, -20, -5]);
  assert.deepStrictEqual(f.map((x) => x.tom), ['pos', 'pos', 'neg', 'neg']);
  assert.deepStrictEqual(fontesGanho(undefined), []);
});

test('selo do certificado e opções de parceiro (vencido fica desabilitado)', () => {
  assert.deepStrictEqual(seloCertificado({ status: 'vencendo', dias: 1 }), { texto: 'Vence em 1 dia', tom: 'mid' });
  assert.strictEqual(seloCertificado(undefined).texto, 'Sem certificado');
  const lista = seed.parceiros.map((p) => ({ ...p, certificado_situacao: valoracaoFront.situacaoCertificado(p.certificado, HOJE) }));
  assert.deepStrictEqual(opcoesParceiro(lista, 'Químico', 'Perigoso - classe I').map((o) => o.nome), ['EcoTermo', 'ÓleoVerde']);
  assert.deepStrictEqual(opcoesParceiro(lista, 'Químico', 'Não perigoso'), []);
  const vidro = opcoesParceiro(lista, 'Vidro', 'Não perigoso');
  assert.strictEqual(vidro[0].aceito, false);
  assert.strictEqual(vidro[0].selo.texto, 'Certificado vencido');
});

test('leitura do registro pelo chat: front e back iguais', () => {
  const registroBack = require('../../backend/entities/registro.js');
  const frases = [
    'Registre 50 kg de sucata de alumínio, 10 kg voltam para a produção',
    'cadastra 100kg de PET para a ReciclaPlast com 40% reaproveitado',
    'registrar 35 kg de tinta solvente pela EcoTermo',
    'anota 12,5 kg de papelão da expedição',
    'registre 20 kg de vidro quebrado?',
    'como registrar um resíduo?',
  ];
  const ler = (r) => frases.map((f) => {
    const rascunho = r.montarRascunho(r.extrairResiduo(f, seed.parceiros), seed.parceiros, HOJE);
    return [r.pedeRegistro(f), rascunho, r.respostaRegistro(rascunho, null)];
  });
  assert.deepStrictEqual(ler(registroFront), ler(registroBack));
});

test('saudação pela hora do dia', () => {
  assert.strictEqual(saudacao(8, 'Bianca'), 'Bom dia, Bianca!');
  assert.strictEqual(saudacao(14, 'Bianca'), 'Boa tarde, Bianca!');
  assert.strictEqual(saudacao(20), 'Boa noite!');
  assert.strictEqual(saudacao(2, 'Ana'), 'Boa noite, Ana!');
});

test('tema: escolha salva vale mais que o sistema', () => {
  assert.strictEqual(temaEmUso(null, true), 'dark');
  assert.strictEqual(temaEmUso(null, false), 'light');
  assert.strictEqual(temaEmUso('light', true), 'light');
  assert.strictEqual(temaEmUso('lixo', false), 'light');
});
