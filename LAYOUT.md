# Layout

Valores tirados de `public/css/style.css`. Mudou o CSS, muda aqui.

## Régua

| Nome | Largura | O que muda |
|---|---|---|
| desktop | > 900px | login em duas colunas (apresentação + painel) |
| tablet | 821–900px | login em uma coluna |
| tablet estreito | 641–820px | dashboard e chat viram uma coluna |
| celular | ≤ 640px | formulários em uma coluna, mensagens do chat em largura total, topo compacto |

- Conteúdo centralizado com largura máxima de **1120px** e margem lateral de **20px** (16px no celular).
- Espaço entre blocos: 14–22px. Raio padrão: `--radius` (16px).
- Abas fixas no topo ao rolar (`position: sticky`).

## Grades

| Bloco | Desktop | ≤ 820px | ≤ 640px |
|---|---|---|---|
| KPIs (`.kpis`) | colunas automáticas de no mínimo 180px | idem | idem |
| `.grid-2` (dashboard) | 2 colunas | 1 coluna | 1 coluna |
| Cartões de resíduo | colunas automáticas de no mínimo 260px | idem | idem |
| `.form-grid` | 2 colunas (`.span2` ocupa as duas) | 2 colunas | 1 coluna |
| Chat (`.chat-layout`) | lista 260px + conversa | 1 coluna (lista em cima) | 1 coluna |
| Gráfico mensal | 6 colunas iguais, 240px de altura | idem | idem |
| Barras de resíduo | rótulo 92px · barra · valor 64px | idem | idem |

## Por tela

| Tela | Seções, de cima para baixo |
|---|---|
| Login | apresentação dos perfis · painel com formulário · cartões de perfil demo |
| Painel | saudação + cabeçalho com empresa, período, planilha, PDF e atualizar · KPIs · evolução mês a mês (gráfico + tabela) · resíduos por categoria + últimas movimentações · quanto os resíduos rendem (ganho por fonte) · resumo com IA |
| Estoque | cabeçalho · filtros (busca, categoria, reindexar) · tabela de materiais · formulário (oculto) |
| Resíduos | cabeçalho · formulário (oculto) · cartões de resíduo · parceiros certificados |
| Assistente IA | cabeçalho com status do LLM · suas conversas · mensagens (com cartão de registro) · ideias para começar · campo de envio |
| Auditoria | cabeçalho com excluir selecionados (só admin) · tabela de eventos com seleção (só admin) · botão de restaurar a demo (só admin) |
