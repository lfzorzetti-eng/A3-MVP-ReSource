/** Back falso do front: mesmas rotas, sessão e permissões do back real. */

import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { transporteMock, resetarMock } from '../../public/js/infrastructure/mock.js';

const require = createRequire(import.meta.url);
const enviar = (metodo, endpoint, json, token) => transporteMock.enviar({ metodo, endpoint, json, token });

async function entrar(email) {
  return (await enviar('POST', '/auth/login', { email, password: 'demo123' })).token;
}

test.beforeEach(() => resetarMock({ semLatencia: true }));

test('mock-dados.js está igual ao que o gerador produz', () => {
  const { gerarConteudo, DESTINO } = require('../../scripts/gerar-mock.js');
  assert.strictEqual(fs.readFileSync(DESTINO, 'utf8'), gerarConteudo(), 'rode: npm run mock:dados');
});

test('sem sessão: 401; senha errada: 401', async () => {
  await assert.rejects(enviar('GET', '/materiais'), (e) => e.status === 401 && e.semLogin);
  await assert.rejects(enviar('POST', '/auth/login', { email: 'gestor@econova.com', password: 'x' }), (e) => e.status === 401);
});

test('auditor não escreve material (403)', async () => {
  const t = await entrar('auditor@econova.com');
  await assert.rejects(enviar('POST', '/materiais', { nome: 'X', categoria: 'Papel' }, t), (e) => e.status === 403);
});

test('CRUD de material e filtro', async () => {
  const t = await entrar('estoque@econova.com');
  const antes = (await enviar('GET', '/materiais', undefined, t)).length;
  const m = await enviar('POST', '/materiais', { nome: 'Teste', categoria: 'Papel', saldo: '5' }, t);
  assert.strictEqual(m.saldo, 5);
  await enviar('PUT', `/materiais/${m._id}`, { saldo: 9 }, t);
  const achados = await enviar('GET', '/materiais?q=INS-013', undefined, t);
  assert.deepStrictEqual(achados.map((x) => [x._id, x.saldo]), [[m._id, 9]]);
  await enviar('DELETE', `/materiais/${m._id}`, undefined, t);
  assert.strictEqual((await enviar('GET', '/materiais', undefined, t)).length, antes);
  await assert.rejects(enviar('DELETE', `/materiais/${m._id}`, undefined, t), (e) => e.status === 404);
});

test('chat cria conversa que só o dono e o admin enxergam', async () => {
  const gestor = await entrar('gestor@econova.com');
  const auditor = await entrar('auditor@econova.com');
  const admin = await entrar('admin@econova.com');
  const r = await enviar('POST', '/chat', { message: 'destino do solvente perigoso' }, gestor);
  assert.strictEqual(r.source, 'mock');
  assert.ok(r.sources.length > 0);
  await assert.rejects(enviar('GET', `/chats/${r.chatId}`, undefined, auditor), (e) => e.status === 403);
  assert.strictEqual((await enviar('GET', '/chats', undefined, admin)).length, 1);
  assert.strictEqual((await enviar('GET', '/chats', undefined, auditor)).length, 0);
});

test('dashboard e análise usam os dados do seed', async () => {
  const t = await entrar('gestor@econova.com');
  const d = await enviar('GET', '/dashboard', undefined, t);
  assert.strictEqual(d.totais.materiais, 12);
  const a = await enviar('POST', '/estoque/analise', undefined, t);
  assert.match(a.report, /## Situação atual/);
});

test('parceiros vêm com a situação do certificado', async () => {
  const t = await entrar('auditor@econova.com');
  const ps = await enviar('GET', '/parceiros', undefined, t);
  assert.strictEqual(ps.length, 7);
  assert.strictEqual(ps.find((p) => p._id === 'par07').certificado_situacao.status, 'vencido');
});

test('resíduo com parceiro e parte reaproveitada: valor calculado e entra no ganho por fonte', async () => {
  const t = await entrar('residuos@econova.com');
  const antes = (await enviar('GET', '/dashboard', undefined, t)).ganhos.fontes;
  const r = await enviar('POST', '/residuos', { nome: 'Sucata de PET', categoria: 'Plástico', classe: 'Não perigoso', quantidade_kg: 100, reaproveitado_kg: 40, parceiro_id: 'par01' }, t);
  assert.strictEqual(r.destinado_kg, 60);
  assert.strictEqual(r.receita_brl, 108);
  assert.strictEqual(r.economia_brl, 324);
  assert.strictEqual(r.fornecedor_destino, 'ReciclaPlast');
  assert.strictEqual(r.destino_atual, 'Reciclagem externa');
  const depois = (await enviar('GET', '/dashboard', undefined, t)).ganhos.fontes;
  assert.strictEqual(depois.receita_brl, antes.receita_brl + 108);
  assert.strictEqual(depois.reaproveitado_kg, antes.reaproveitado_kg + 40);
});

test('resíduo: parceiro vencido ou incompatível e reaproveitado maior que o gerado dão 400', async () => {
  const t = await entrar('residuos@econova.com');
  const base = { nome: 'X', categoria: 'Vidro', classe: 'Não perigoso', quantidade_kg: 10 };
  await assert.rejects(enviar('POST', '/residuos', { ...base, parceiro_id: 'par07' }, t), (e) => e.status === 400 && /vencido/.test(e.message));
  await assert.rejects(enviar('POST', '/residuos', { ...base, parceiro_id: 'par02' }, t), (e) => e.status === 400);
  await assert.rejects(enviar('POST', '/residuos', { ...base, reaproveitado_kg: 20 }, t), (e) => e.status === 400);
});

test('chat: pedido de registro vira rascunho; só grava ao confirmar', async () => {
  const t = await entrar('residuos@econova.com');
  const antes = (await enviar('GET', '/residuos', undefined, t)).length;
  const r = await enviar('POST', '/chat', { message: 'Registre 50 kg de sucata de alumínio, 10 kg voltam para a produção' }, t);
  assert.deepStrictEqual(r.acao.dados, { nome: 'Sucata de alumínio', categoria: 'Metal', classe: 'Não perigoso', quantidade_kg: 50, reaproveitado_kg: 10, parceiro_id: 'par04' });
  assert.strictEqual(r.acao.previa.receita_brl, 208);
  assert.strictEqual((await enviar('GET', '/residuos', undefined, t)).length, antes, 'o chat não grava sozinho');
  await enviar('POST', '/residuos', { ...r.acao.dados, origem: 'agente' }, t);
  assert.strictEqual((await enviar('GET', '/residuos', undefined, t)).length, antes + 1);
  assert.match((await enviar('GET', '/auditorias', undefined, t))[0].detalhe, /via agente IA/);
});

test('chat: auditor pede registro e recebe recusa, sem rascunho', async () => {
  const t = await entrar('auditor@econova.com');
  const r = await enviar('POST', '/chat', { message: 'registre 10 kg de papelão' }, t);
  assert.strictEqual(r.acao, null);
  assert.match(r.reply, /não pode registrar/);
});

test('resíduo: editar recalcula, MTR trava edição e exclusão, sem MTR dá para excluir', async () => {
  const t = await entrar('residuos@econova.com');
  const ed = await enviar('PUT', '/residuos/r004', { reaproveitado_kg: 15 }, t);
  assert.strictEqual(ed.destinado_kg, 80);
  assert.strictEqual(ed.receita_brl, 416);
  await assert.rejects(enviar('PUT', '/residuos/r004', { parceiro_id: 'par02' }, t), (e) => e.status === 400);
  const m = await enviar('POST', '/residuos/r004/mtr', undefined, t);
  assert.match(m.mtr.numero, /^MTR-\d{4}-000001$/);
  assert.strictEqual((await enviar('POST', '/residuos/r004/mtr', undefined, t)).mtr.numero, m.mtr.numero, 'um MTR por resíduo');
  assert.strictEqual((await enviar('POST', '/residuos/r001/mtr', undefined, t)).mtr.sequencia, 2);
  await assert.rejects(enviar('PUT', '/residuos/r004', { nome: 'x' }, t), (e) => e.status === 409);
  await assert.rejects(enviar('DELETE', '/residuos/r004', undefined, t), (e) => e.status === 409);
  await assert.rejects(enviar('POST', '/residuos/r007/mtr', undefined, t), (e) => e.status === 400 && /vencido/.test(e.message));
  await enviar('DELETE', '/residuos/r008', undefined, t);
  assert.ok(!(await enviar('GET', '/residuos', undefined, t)).some((r) => r._id === 'r008'));
  await assert.rejects(enviar('DELETE', '/residuos/r008', undefined, t), (e) => e.status === 404);
  const auditor = await entrar('auditor@econova.com');
  await assert.rejects(enviar('DELETE', '/residuos/r001', undefined, auditor), (e) => e.status === 403);
});

test('painel por período e evolução mensal', async () => {
  const t = await entrar('gestor@econova.com');
  const out = await enviar('GET', '/dashboard?de=2026-10-01&ate=2026-10-31', undefined, t);
  assert.strictEqual(out.totais.residuos, 8);
  assert.strictEqual(out.ganhos.fontes.saldo_brl, 1361.6);
  assert.deepStrictEqual(out.evolucao_mensal.map((m) => m.mes), ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10']);
  const tudo = await enviar('GET', '/dashboard', undefined, t);
  assert.strictEqual(tudo.totais.residuos, 16);
  await assert.rejects(enviar('GET', '/dashboard?de=ontem', undefined, t), (e) => e.status === 400);
});

test('chat acha os valores de ganho e custo', async () => {
  const t = await entrar('gestor@econova.com');
  const r = await enviar('POST', '/chat', { message: 'quanto ganhamos com plástico?' }, t);
  assert.ok(r.sources.some((s) => s.collection === 'ganhos' && /Plástico/.test(s.label)));
});

test('reset volta ao seed', async () => {
  const t = await entrar('admin@econova.com');
  await enviar('POST', '/residuos', { nome: 'Extra' }, t);
  await enviar('POST', '/reset', undefined, t);
  assert.strictEqual((await enviar('GET', '/residuos', undefined, t)).length, 16);
});

test('auditoria: admin exclui só os registros escolhidos e a exclusão fica registrada', async () => {
  const t = await entrar('admin@econova.com');
  await enviar('POST', '/auditorias/excluir', { ids: ['a001'] }, t);
  const rows = await enviar('GET', '/auditorias', undefined, t);
  assert.ok(!rows.some((a) => a._id === 'a001'));
  assert.ok(rows.some((a) => a._id === 'a002'));
  assert.strictEqual(rows[0].evento, 'Exclusão de auditoria');
  await assert.rejects(enviar('POST', '/auditorias/excluir', { ids: ['a001'] }, t), (e) => e.status === 404);
  await assert.rejects(enviar('POST', '/auditorias/excluir', { ids: [] }, t), (e) => e.status === 400);
});

test('auditoria: só o admin exclui (403 para os demais)', async () => {
  for (const email of ['gestor@econova.com', 'auditor@econova.com', 'estoque@econova.com', 'residuos@econova.com']) {
    const t = await entrar(email);
    await assert.rejects(enviar('POST', '/auditorias/excluir', { ids: ['a001'] }, t), (e) => e.status === 403);
  }
});

test('rota inexistente: 404', async () => {
  await assert.rejects(enviar('GET', '/nada'), (e) => e.status === 404);
});
