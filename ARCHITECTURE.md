# Arquitetura do ReSource

Camadas com seta única, no back e no front. Cada camada só importa as que estão à direita dela. A regra é conferida por `test/camadas.test.js`: se alguém quebrar, o `npm test` falha.

## Back-end (`backend/`)

```
routes → controllers → infrastructure
            (todos podem ler entities)
```

| Pasta | Papel | Pode conter |
|---|---|---|
| `routes/index.js` | URL → guardas → controller | só a ligação. Nenhuma regra |
| `controllers/` | regra de cada recurso | validação, montagem da resposta, funções puras exportadas para teste |
| `controllers/guardas.js` | proteção das rotas | sessão (`requireAuth`), permissão (`requirePermission`), token de admin (`requireAdminToken`), rate limit, `wrap` de async |
| `infrastructure/` | tudo que fala com fora | `config` (único que lê `process.env`), `db` (MongoDB ou arquivo), `vetores` (TF-IDF), `groq` (LLM + fallback), `sessao` (HMAC), `auditoria` |
| `entities/` | dados fixos e regras puras | `perfis.js` (perfis, usuários demo, `can`), `prompts.js` (textos do agente), `valoracao.js` (certificado, preço, reaproveitamento e ganho por fonte), `registro.js` (lê um pedido de registro de resíduo no chat), `mtr.js` (número, sequência e quando pode emitir o MTR) |

- `app.js` só monta o Express (middlewares, `ready`, `/api`, erro). `server.js` sobe o listener local; `api/index.js` exporta o mesmo app para a Vercel.
- **Registro pelo agente:** quando a mensagem pede para registrar um resíduo (verbo + kg), `controllers/agente.js` monta um rascunho com o LLM (JSON) e, sempre, com as regras de `entities/registro.js`. A resposta traz `acao`; quem grava é a pessoa ao clicar em "Confirmar registro", pelo `POST /residuos` normal, com a permissão e a auditoria dela.
- **Período e relatórios:** o painel filtra por `?de=&ate=`. A planilha (CSV) e o relatório em PDF são montados no front com os mesmos dados do painel; o PDF usa a impressão do navegador ("Salvar como PDF"), sem biblioteca.
- **Assistente e valores:** `infrastructure/vetores.js` indexa também resumos de ganho e custo em texto (total, por categoria e por mês, de `entities/valoracao.js#resumosFinanceiros`), coleção `ganhos`.
- **IA desacoplada (RNF03):** só `controllers/agente.js` e `controllers/painel.js` usam `infrastructure/groq.js`. Rotas de dados nunca dependem dele, e `groq.chat` sempre devolve algo (fallback quando o LLM falha).

## Front-end (`public/js/`)

```
main.js → screens → controllers → infrastructure
screens → components/ui
(todos podem ler entities e models)
```

| Pasta | Papel | Pode conter |
|---|---|---|
| `main.js` | entrada (papel das rotas) | monta as telas, liga as abas, decide login × plataforma |
| `screens/` | desenho de cada tela | HTML da tela, eventos do DOM. Nunca importa `infrastructure` |
| `controllers/` | estado e regra | conversa atual, item em edição, conversão do formulário, resumo do `/health`. Devolve objetos simples para a tela |
| `infrastructure/` | fala com a API | transporte `http` ou `mock`, `client`, `sessao`, `erros`, `config`, `recursos/` |
| `components/ui/` | peças sem regra | `$`, `esc`, formatação, `toast`, markdown, `mostrar`, `preencherOpcoes` |
| `entities/` | dados fixos e regras puras | `catalogo.js` (categorias, riscos, classes, constantes), `permissoes.js` (`pode`), `valoracao.js` e `registro.js` (cópias das do back, usadas pelo mock e pelas telas; um teste compara cada par) |
| `models/` | formato da API | só tipos em JSDoc (`tipos.js`) |

Cada camada tem um `index.js` com o contrato público: telas importam de `controllers/index.js`, controllers de `infrastructure/index.js`.

## Contrato da infrastructure do front

`infrastructure/index.js` exporta `api`, `sessao`, `mensagemErro`, `configurarClient` e `MODO_API`.

```js
api.auth.perfisDemo()                       // GET  /auth/demo-users
api.auth.entrar(email, senha)               // POST /auth/login  → { token, user }
api.auth.eu()                               // GET  /auth/me
api.auth.sair()                             // POST /auth/logout
api.sistema.saude()                         // GET  /health
api.sistema.restaurar(tokenAdmin)           // POST /reset (header x-admin-token)
api.painel.empresa()                        // GET  /empresa
api.painel.dashboard({ de, ate })           // GET  /dashboard?de=&ate= (AAAA-MM-DD; vazio = tudo; traz evolucao_mensal dos 6 meses até `ate`)
api.painel.analisarEstoque()                // POST /estoque/analise
api.painel.auditorias()                     // GET  /auditorias
api.painel.excluirAuditorias(ids, token)    // POST /auditorias/excluir (header x-admin-token)
api.materiais.listar({ q, categoria })      // GET  /materiais
api.materiais.criar(dados)                  // POST /materiais (exige nome e categoria)
api.materiais.atualizar(id, dados)          // PUT  /materiais/:id
api.materiais.excluir(id)                   // DELETE /materiais/:id
api.parceiros.listar()                      // GET  /parceiros (com certificado_situacao)
api.residuos.listar()                       // GET  /residuos (com destinado_kg, parceiro, receita/custo/economia)
api.residuos.atualizar(id, dados)           // PUT  /residuos/:id (409 se já tem MTR)
api.residuos.excluir(id)                    // DELETE /residuos/:id (409 se já tem MTR)
api.residuos.emitirMtr(id)                  // POST /residuos/:id/mtr (um por resíduo; precisa de parceiro com certificado em dia)
api.residuos.registrar(dados)               // POST /residuos (exige nome; parceiro_id precisa receber a categoria/classe e ter certificado em dia; origem: 'agente' marca a auditoria)
api.agente.perguntar(msg, historico, chatId)// POST /chat (pedido de registro de resíduo devolve `acao` com o rascunho; nada é gravado)
api.agente.conversas()                      // GET  /chats
api.agente.abrirConversa(id)                // GET  /chats/:id
api.agente.excluirConversa(id)              // DELETE /chats/:id
api.agente.reindexar()                      // POST /rag/reindex
```

Erros chegam como `erroApi` com `status`, `semLogin` (401) e `offline`. O `client` avisa a camada de cima: 401 chama `semLogin` (volta ao login), 403/429 chama `negado` (aviso na tela).

## Mock

`infrastructure/mock.js` implementa o mesmo contrato de transporte e as mesmas rotas do back, com o banco no `localStorage`. Liga com `?api=mock` na URL e desliga com `?api=http` (a escolha fica salva no navegador).

- Dados: `mock-dados.js`, **gerado** de `data/seed.json` e `backend/entities/perfis.js` por `npm run mock:dados`. Um teste falha se ficar desatualizado.
- Usuários de teste: os mesmos cinco perfis demo, senha `demo123`.
- Chat e análise respondem por regras simples (fonte `mock`), sem LLM.
- `resetarMock()` é exportado para testes.

## Telas × funcionalidades

| Aba | Tela | Controller | Requisito |
|---|---|---|---|
| Login | `screens/login.js` | `sessao` | perfis por setor |
| Painel | `screens/dashboard.js` | `dashboard` | RF05, RF01 |
| Estoque | `screens/estoque.js` | `estoque` | RF04, RF02 (reindexar) |
| Resíduos | `screens/residuos.js` | `residuos` | parceiros certificados, reaproveitamento |
| Assistente IA | `screens/chat.js` | `chat` | RF03 |
| Auditoria | `screens/auditoria.js` | `auditoria` | RF06 |
| Topo | `screens/topo.js` | `status`, `sessao`, `tema` | status do banco/vetor/LLM, tema claro/escuro |

## O que é obrigatório testar

- Regra das camadas (`test/camadas.test.js`).
- Funções puras novas de controllers e entities (back em `test/backend/`, front em `test/front/`).
- Toda rota nova no back também no mock, com teste em `test/front/mock.test.mjs`.
- Fluxo ponta a ponta da API: `npm run smoke` (MongoDB em memória).
