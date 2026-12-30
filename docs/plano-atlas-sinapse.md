# Plano do vault atlas-sinapse

Criação e configuração do vault Obsidian usado pelo Agent Core Squad. Faz parte de um conjunto de três planos:

| Plano | Assunto |
|---|---|
| [Time de agentes](plano-time-de-agentes.md) | agentes, fluxo, permissões, instalação e ordem geral |
| [Skills](plano-skills.md) | `squad-init` e skills de padrões |
| Este arquivo | estrutura, modelos de nota, configuração e regras de gravação do vault |

As decisões da [auditoria](auditoria.md) que afetam o vault já estão aplicadas aqui.

## Decisões

| Tema | Decisão | Origem |
|---|---|---|
| Vault | Novo, multiprojeto e fonte de verdade sobre os projetos, em `C:\Users\jeanc\Documents\dev\obsidian` | sua escolha |
| Nome do vault | `atlas-sinapse` | sua escolha |
| Estrutura do vault | A de [Estrutura de pastas](#estrutura-de-pastas), sem variação | aprovada por você |
| Projeto existente | Mapeamento inicial completo, somente quando você solicitar | sua escolha |
| Isolamento | O projeto não sabe que o vault existe: nenhum apontamento em README, CLAUDE.md, código, commit ou PR | sua escolha |
| Atualização do vault | Somente após a aprovação 1 e após a aprovação final (hoje, a 3) | sua escolha; a final passou de 2 para 3 com a nova aprovação |
| Demanda em andamento | Requisitos, desenho e tarefas gravados uma única vez, após a aprovação 1; tarefas marcadas como implementadas somente após a aprovação 3 | sua escolha |
| Localização do projeto no vault | Índice em `00-INÍCIO/Índice de Projetos.md`, com nome, caminho local e remoto git; sem apontamento no projeto | sua escolha |
| Momento da gravação | O guard confere o local, não o momento: gravar só após as aprovações 1 e 3 ou o mapeamento aprovado depende do texto dos agentes | risco aceito por você em 28/12/2026 (L22) |
| Edição sua no vault | O `vault-keeper-agent` pode sobrescrevê-la, sem detectar nem avisar, nas seções que o pacote traz; as demais seções são preservadas | risco aceito por você em 28/12/2026 (L18) |
| Commits do vault | Feitos por você, para validar o que foi gravado; o time só grava as notas | sua escolha |
| Specs e ADRs | Só no vault; o projeto não tem `docs/squad/` nem `docs/adr/` | sua escolha |
| Acesso ao vault | Pasta incluída em `permissions.additionalDirectories` do `~/.claude/settings.json`; só o `vault-keeper-agent` lê e grava | sua escolha |
| Conteúdo gravado | O `tech-lead-agent` envia todo o contexto necessário em um pacote, e o `vault-keeper-agent` confere e grava | sua escolha, em 28/12/2026 |
| Modelo do perfil | `Template de Perfil.md`, 14º modelo do vault | sua escolha |
| Idioma do vault | Textos, títulos, `status` e nomes de pastas e arquivos em português | sua escolha, em 30/12/2026; antes, os nomes eram em inglês |

## Vault

Vault Obsidian novo e multiprojeto, fonte de verdade sobre os projetos. Fica em `C:\Users\jeanc\Documents\dev\obsidian\atlas-sinapse`. Não tem relação com o `primo-resolve-sinapse`.

**Isolamento:** o time conhece o vault; o projeto, não. O caminho fica só em `~/.claude`: na definição do `vault-keeper-agent`, na configuração do guard e em `permissions.additionalDirectories` do `settings.json`. README, CLAUDE.md, código, configuração, commits e PRs do projeto nunca citam o vault.

**Como o projeto é encontrado:** o `vault-keeper-agent` compara o caminho local, o remoto git (ou "sem remoto") e o nome do projeto aberto com `00-INÍCIO/Índice de Projetos.md`. Sem correspondência segura, pergunta a você pelo `tech-lead-agent`.

**Quando é atualizado:**

| Momento | O que entra | `status` |
|---|---|---|
| Após a aprovação 1 | Só o que é da demanda: requisitos, desenho, lista de tarefas e ADRs novos. Perfil, se o projeto ainda não tiver. Em projeto novo, visão e escopo do MVP | `planejado`; perfil novo, `rascunho` |
| Após a aprovação 3 | Todas as demais pastas, com o que foi entregue; tarefas marcadas como implementadas, evolução do MVP, aprendizados, pendências | `confirmado` |

**O que vale hoje e o que vai mudar:** fora de `Entregas/`, `Decisões/` e `Aprendizados/`, as pastas mostram o estado atual do projeto. Uma mudança aprovada e ainda não entregue aparece só em `Entregas/` e no ADR novo. A nota da regra, do endpoint ou da entidade muda depois da aprovação 3. Se a demanda for cancelada, o estado atual continua certo. Em projeto novo, visão e escopo do MVP entram antes, como `planejado`, porque ainda não há estado atual.

**Correção rápida:** não tem aprovação 1, então só há gravação após a aprovação 3, e apenas se mudou algo registrado, gerou aprendizado ou o perfil é novo. Ver [Fluxo de correção rápida](plano-time-de-agentes.md#fluxo-de-correção-rápida).

**PR recusado ou ainda não integrado:** a 2ª atualização acontece antes do merge, então `confirmado` significa entregue e aprovado por você, não integrado à base. Se o PR for recusado, a correção segue os mesmos momentos:
- na próxima 1ª atualização, a entrega recusada em `Entregas/` passa a `cancelado`, com o motivo;
- na próxima 2ª atualização, as notas do estado atual que vieram dela voltam a descrever o que existe na base; a nota que só existia por causa dela, inclusive o ADR, passa a `cancelado`, e o ADR que ela substituiu volta a `confirmado`;
- entre as duas, a consulta avisa que nota com `origem` em entrega cancelada não vale. Correção rápida não tem pasta em `Entregas/`, então o aviso depende de você, até a 2ª atualização.

Fora desses momentos, o vault é só leitura. A única exceção é o [mapeamento inicial](#mapeamento-inicial-de-projeto-existente), que você solicita e aprova.

**De onde vem o conteúdo:** do [pacote de gravação](#pacote-de-gravação), montado pelo `tech-lead-agent`. O `vault-keeper-agent` é o único que lê e escreve no vault.

**O que não entra:** progresso de tarefa durante a implementação, contador de ciclos, relatórios de revisão e QA, suposição como fato, segredo, credencial ou dado pessoal.

**Modelos e convenções:** em [Modelos de nota](#modelos-de-nota), aceitos com validação na implementação (P11).

## Estrutura de pastas

Estrutura aprovada em 28/12/2026 e passada para o português em 30/12/2026, a seu pedido. Deve ser usada exatamente assim na criação do vault. `Book Store` e suas notas são um exemplo fictício: mostram o padrão de cada pasta e não são criados.

```
atlas-sinapse/
│
├── 00-INÍCIO/
│   └── Índice de Projetos.md                      lista os projetos: nome, caminho local, remoto git
│
├── 01-PROJETOS/
│   └── Book Store/
│       ├── Book Store.md                          entrada: resumo, estado do MVP, links principais
│       │
│       ├── Aprendizados/
│       │   └── Reembolso Duplicado ao Repetir.md  causa e solução do reembolso duplicado
│       │
│       ├── Arquitetura/
│       │   ├── Perfil do Book Store.md            stack, módulos, comandos, branch base
│       │   ├── Visão Geral do Book Store.md       visão geral e diagrama das partes
│       │   ├── Fluxos/
│       │   │   ├── Cancelamento de Pedido.md      do pedido de cancelamento ao reembolso
│       │   │   └── Finalização da Compra.md       do carrinho ao pagamento confirmado
│       │   └── Módulos/
│       │       ├── Catálogo.md                    responsabilidade e dependências do catálogo
│       │       ├── Loja Web.md                    páginas do site e APIs que consome
│       │       └── Pedidos.md                     responsabilidade e dependências de pedidos
│       │
│       ├── Dados/
│       │   ├── Modelo de Dados do Book Store.md   diagrama e relacionamentos
│       │   └── Entidades/
│       │       ├── Cliente.md                     campos e regras do cliente
│       │       ├── Livro.md                       campos e regras do livro
│       │       └── Pedido.md                      campos, situações e índices do pedido
│       │
│       ├── Decisões/
│       │   ├── Banco de Dados Relacional.md       ADR-001: por que banco relacional
│       │   └── Reembolso por Eventos.md           ADR-002: por que o reembolso é assíncrono
│       │
│       ├── Endpoints/
│       │   ├── Endpoints do Book Store.md         catálogo: método, rota e função de todos
│       │   ├── Autenticação/
│       │   │   └── POST Entrar.md                 autentica o cliente e devolve o token
│       │   ├── Catálogo/
│       │   │   ├── GET Detalhar Livro.md          mostra dados e estoque de um livro
│       │   │   └── GET Listar Livros.md           lista livros com filtro e paginação
│       │   └── Pedidos/
│       │       ├── POST Cancelar Pedido.md        cancela o pedido e inicia o reembolso
│       │       └── POST Criar Pedido.md           cria o pedido e reserva o estoque
│       │
│       ├── Entregas/
│       │   └── Regras de Cancelamento/            uma pasta por demanda
│       │       ├── Desenho de Regras de Cancelamento.md     desenho técnico e telas aprovados
│       │       ├── Requisitos de Regras de Cancelamento.md  requisitos e critérios de aceite
│       │       └── Tarefas de Regras de Cancelamento.md     tarefas, situação e commits
│       │
│       ├── Eventos/
│       │   ├── Eventos do Book Store.md           catálogo: quem publica e quem consome
│       │   ├── Pagamento Confirmado.md            avisa que o pagamento foi aprovado
│       │   ├── Pedido Cancelado.md                avisa o cancelamento; libera estoque
│       │   └── Pedido Criado.md                   avisa que um pedido foi criado
│       │
│       ├── Infraestrutura/
│       │   ├── Ambientes do Book Store.md         ambientes e nomes das variáveis, sem valores
│       │   ├── CI-CD do Book Store.md             pipeline de build, testes e publicação
│       │   └── Observabilidade do Book Store.md   logs, métricas e alertas
│       │
│       ├── Integrações/
│       │   ├── Gateway de Pagamento.md            cobrança e reembolso; limites e falhas
│       │   └── Serviço de E-mail.md               envio de confirmações ao cliente
│       │
│       ├── Produto/
│       │   ├── Escopo do MVP do Book Store.md     o que entra e o que fica fora do MVP
│       │   ├── Roteiro do Book Store.md           funcionalidades e situação de cada uma
│       │   └── Visão do Book Store.md             problema, público e proposta de valor
│       │
│       ├── Regras de Negócio/
│       │   ├── Glossário do Book Store.md         termos do negócio e seus significados
│       │   ├── Prazo de Cancelamento.md           quem pode cancelar, até quando, com qual reembolso
│       │   └── Reserva de Estoque.md              quando o livro é reservado e liberado
│       │
│       └── Regras Técnicas/
│           ├── Padrões de Código do Book Store.md     padrões e organização do código
│           ├── Segurança do Book Store.md             autenticação, permissões, dados sensíveis
│           ├── Testes do Book Store.md                tipos de teste e o que cada um cobre
│           └── Tratamento de Erros do Book Store.md   formato de erros, logs, retentativas
│
├── 02-COMPARTILHADO/
│   ├── Aprendizados/
│   │   └── Cuidados ao Repetir Pagamentos.md      cuidados ao repetir chamadas de pagamento
│   └── Padrões/
│       └── Requisições sem Repetição.md           como evitar operação repetida, em qualquer projeto
│
└── 99-TEMPLATES/
    ├── Template de ADR.md
    ├── Template de Aprendizado.md
    ├── Template de Desenho.md
    ├── Template de Endpoint.md
    ├── Template de Entidade.md
    ├── Template de Evento.md
    ├── Template de Fluxo.md
    ├── Template de Integração.md
    ├── Template de Módulo.md
    ├── Template de Perfil.md
    ├── Template de Projeto.md
    ├── Template de Regra de Negócio.md
    ├── Template de Requisitos.md
    └── Template de Tarefas.md
```

**Na criação do vault** nascem `00-INÍCIO/` com o índice vazio, `01-PROJETOS/`, `02-COMPARTILHADO/` com `Padrões/` e `Aprendizados/`, e `99-TEMPLATES/` com os 14 modelos. A pasta de um projeto e suas subpastas nascem quando houver conteúdo: projeto sem eventos não tem `Eventos/`.

**Nomes**
- Pastas da raiz: número, hífen e nome em maiúsculas.
- Demais pastas e notas: em português, sem número de ordem, com acentos, espaços e iniciais maiúsculas. Palavras de ligação ficam minúsculas; siglas e métodos HTTP, em maiúsculas.
- O título interno é igual ao nome do arquivo. No ADR, só o título leva o número.
- Nota geral termina com o nome do projeto (`Perfil do Book Store.md`), nota de demanda, com o nome da demanda, e nota específica leva o próprio assunto (`Pedido Cancelado.md`).
- A pasta e a nota de entrada usam o nome legível do projeto; o campo `projeto`, o nome técnico (`book-store`).
- Não entram em nomes: `\ / : * ? " < > | # ^ [ ]`. A rota do endpoint vai no corpo da nota.
- O nome da demanda em português é definido pelo `tech-lead-agent`. Se já houver pasta com a mesma `origem`, ela é usada.
- Se dois projetos tiverem notas de mesmo nome, os links usam o caminho completo.

**Conteúdo mínimo**

| Nota | Conteúdo |
|---|---|
| Endpoint | Rota, o que faz, quem pode usar, requisição, resposta, erros, regras de negócio, eventos que dispara |
| Evento | Quando ocorre, quem publica, quem consome, dados enviados, o que acontece em falha |
| Entidade | Significado, campos, relacionamentos, índices, regras |
| Integração | Finalidade, operações usadas, limites, comportamento se o serviço cair |

**Uso**
- O agente lê primeiro o catálogo e abre só as notas necessárias.
- `Entregas/` é histórico do que foi pedido; as demais pastas mostram o estado atual do projeto.

## Modelos de nota

Toda nota tem o mesmo cabeçalho. Textos, chaves, valores e nomes de arquivos e pastas ficam em português. Só `projeto`, `origem` e os identificadores de código mantêm o nome técnico.

```yaml
---
tipo: requisitos
projeto: book-store
status: planejado
criado: 2026-12-28
atualizado: 2026-12-28
origem: order-cancellation
commits: []
tags: []
---
```

`origem` é a descrição da branch, sem `feature/` ou `hotfix/`, ou `mapeamento-inicial`. É ela que liga a branch às notas. `commits` lista os que comprovam o conteúdo e fica vazio enquanto for `planejado`.

| `status` | Uso |
|---|---|
| `rascunho` | só no perfil: há comandos ainda não executados |
| `planejado` | aprovado na aprovação 1, ainda não entregue; só em `Entregas/`, ADR novo e, em projeto novo, visão e escopo do MVP |
| `confirmado` | entregue e aprovado, ou mapeado e aprovado por você |
| `cancelado` | demanda cancelada ou com PR recusado; gravado na próxima atualização permitida |
| `substituido` | decisão ou regra trocada por outra, com link para a nova; gravado só na 2ª atualização |

| Modelo no vault | Arquivo em `src/shared/templates/` | Seções |
|---|---|---|
| `Template de Projeto.md` | `project-template.md` | Resumo, estado do MVP, demandas abertas, links principais |
| `Template de Perfil.md` | `profile-template.md` | Situação, branch base, áreas ativas, padrões, restrições e módulos (caminho, tipo, linguagens e versões, skill da linguagem, agente responsável, comandos e ambiente de teste). Conteúdo completo em [Modelo do perfil](#modelo-do-perfil) |
| `Template de Regra de Negócio.md` | `business-rule-template.md` | Regra, a quem se aplica, exceções, exemplos, onde é aplicada no código |
| `Template de Módulo.md` | `module-template.md` | Responsabilidade, o que não faz, dependências, endpoints e eventos, pontos de atenção |
| `Template de Fluxo.md` | `flow-template.md` | Objetivo, quem inicia, passos, diagrama, falhas e tratamento |
| `Template de Endpoint.md` | `endpoint-template.md` | Rota, o que faz, quem pode usar, requisição, resposta, erros, regras de negócio, eventos que dispara |
| `Template de Evento.md` | `event-template.md` | Quando ocorre, quem publica, quem consome, dados enviados, falhas |
| `Template de Entidade.md` | `entity-template.md` | Significado, campos, relacionamentos, índices, regras |
| `Template de Integração.md` | `integration-template.md` | Finalidade, operações usadas, limites, comportamento se o serviço cair, nomes das variáveis sem valores |
| `Template de ADR.md` | `adr-template.md` | Contexto, decisão, alternativas descartadas, consequências, o que substitui |
| `Template de Requisitos.md` | `requirements-template.md` | Problema, objetivo, dentro e fora do escopo, regras, critérios de aceite numerados, dúvidas resolvidas |
| `Template de Desenho.md` | `design-template.md` | Resumo, módulos afetados, contratos, dados, telas, dependências novas, riscos, ADRs |
| `Template de Tarefas.md` | `tasks-template.md` | Tabela: tarefa, dono, módulo, arquivos, depende de, critério, commit previsto, situação (`planejada`, `implementada` ou `cancelada`), commit feito. `planejada` na 1ª atualização; `implementada` na 2ª; `cancelada` quando a tarefa ou a demanda é cancelada, na próxima atualização permitida |
| `Template de Aprendizado.md` | `learning-template.md` | Problema, causa, solução, como evitar, quando se aplica |

Nota sem modelo próprio, como glossário ou visão geral, usa só o cabeçalho e o conteúdo descrito na [Estrutura de pastas](#estrutura-de-pastas). Seção sem informação recebe "Não informado"; nunca é preenchida por suposição.

## Modelo do perfil

O arquivo original foi excluído. Na criação do vault, `99-TEMPLATES/Template de Perfil.md` nasce com este conteúdo:

````markdown
---
tipo: perfil
projeto: <nome-do-projeto>
status: rascunho
criado: <AAAA-MM-DD>
atualizado: <AAAA-MM-DD>
origem: <descricao-da-branch ou mapeamento-inicial>
commits: []
tags: []
---

# Perfil do <Projeto>

## Situação

<rascunho: há comandos ainda não executados | confirmado: comandos executados com sucesso>

## Branch base

<nome da branch>

## Áreas ativas

<backend, frontend, mobile, dados, infra>

## Padrões

<convenções próprias deste projeto>

**Exceções às skills de padrões:** <exceção aprovada, motivo e demanda de origem>

## Restrições

<o que não pode mudar e por quê>

## Módulos

### <nome-do-módulo>

- **Caminho:** <pasta no projeto>
- **Tipo:** <web, mobile, API ou dados>
- **Linguagens e versões:** <linguagem e versão>
- **Skill da linguagem:** <squad-standards-linguagem ou "sem skill">
- **Agente responsável:** <nome do agente>

| Comando | Valor | Situação |
|---|---|---|
| Instalar | <comando> | NÃO VALIDADO |
| Rodar | <comando> | NÃO VALIDADO |
| Testar tudo | <comando> | NÃO VALIDADO |
| Testar arquivos específicos, sem cobertura | <comando ou "não há"> | NÃO VALIDADO |
| Compilar, sem testes | <comando> | NÃO VALIDADO |
| Formatar arquivos específicos | <comando ou "não há"> | NÃO VALIDADO |
| Lint | <comando> | NÃO VALIDADO |
| Build | <comando> | NÃO VALIDADO |

**Ambiente de teste**

- **Variáveis necessárias:** <nomes, sem valores, e caminho do .env.example; ou "não usa">
- **Serviços necessários:** <banco, fila ou outro, e como iniciar localmente; ou "nenhum">
- **Testes que usam banco:** <sim ou não, e comando para rodar os demais sem ele, se existir>
- **Banco de teste:** <local ou descartável, com servidor e nome, sem usuário nem senha>
- **Confirmação do banco:** <pendente | confirmado pelo usuário em AAAA-MM-DD | não se aplica>

## Comandos globais

<só em monorepo, se existirem>
````

- A seção de módulo se repete para cada módulo. Projeto simples tem um, na raiz.
- Seção sem informação recebe "Não informado".
- O ambiente de teste segue as regras do plano do time, em [Ambiente e banco de teste](plano-time-de-agentes.md#ambiente-e-banco-de-teste). Só a sua resposta muda a confirmação do banco, e ela entra na próxima gravação permitida.

## Pacote de gravação

O `vault-keeper-agent` não lê o projeto, então depende do que recebe. O `tech-lead-agent`, que acompanha a demanda inteira, reúne o contexto e envia um pacote completo em cada gravação. Nenhum outro agente entrega conteúdo direto ao `vault-keeper-agent`.

```
MOMENTO: 1ª atualização, 2ª atualização ou mapeamento inicial
APROVAÇÃO: qual foi dada pelo usuário
PROJETO: nome, caminho local e remoto git
DEMANDA: nome em português, como Cancelamento de Pedido, e descrição da branch (na correção rápida, só a descrição da branch)
INFORMAÇÕES: para cada assunto, qual informação da tabela é, se é nova, alterada, substituída ou cancelada, o conteúdo e a fonte
COMMITS: commit de cada tarefa (só na 2ª atualização)
NÃO INFORMADO: o que ficou sem resposta, já perguntado ao usuário quando importante
```

**De onde o `tech-lead-agent` tira cada conteúdo**

O `tech-lead-agent` não conhece notas, modelos nem pastas: no texto dele, a tabela "O que reunir" lista só as informações. A conversão de cada informação em nota fica no `vault-keeper-agent`, em "Da informação à nota". A tabela abaixo mostra o caminho completo.

| Destino | Conteúdo | Fonte | Atualização |
|---|---|---|---|
| nota de entrada | resumo, estado do MVP, demandas abertas e pendências | andamento da demanda e suas respostas | 1ª e 2ª |
| Produto/ | visão, escopo do MVP e roteiro | pedido e respostas do usuário, requisitos | visão e escopo do MVP na 1ª, só em projeto novo; o restante na 2ª |
| Regras de Negócio/ | regras, exceções, exemplos e termos | requisitos aprovados, conferidos com o entregue | 2ª |
| Arquitetura/, perfil | campos do modelo do perfil | perfil do `architect-agent`; comandos executados pelo `reviewer-agent` e pelo `qa-agent`; sua confirmação do banco de teste | 1ª, se for novo; mudanças na 2ª |
| Arquitetura/, demais | visão geral, módulos e fluxos | desenho aprovado e saídas dos engenheiros | 2ª |
| Regras Técnicas/ | código, segurança, erros e testes | desenho aprovado e saídas dos engenheiros | 2ª |
| Endpoints/ | rota, acesso, requisição, resposta, erros, regras e eventos | contratos do desenho e saídas dos engenheiros | 2ª |
| Eventos/ | quando ocorre, quem publica e consome, dados enviados e falhas | contratos do desenho e saídas dos engenheiros | 2ª |
| Dados/ | entidades, campos, relações e índices | desenho e saídas dos engenheiros | 2ª |
| Integrações/ | finalidade, operações, limites e falhas | desenho e saídas dos engenheiros | 2ª |
| Infraestrutura/ | ambientes, CI/CD, observabilidade e nomes de variáveis | desenho e saída do `devops-agent` | 2ª |
| Decisões/ | contexto, decisão, alternativas e consequências | ADRs do `architect-agent` | novo na 1ª; confirmado, e o antigo substituído, na 2ª |
| Entregas/ | requisitos, desenho e telas, tarefas | saídas aprovadas na aprovação 1 | 1ª; situação e commits na 2ª |
| Aprendizados/ e 02-COMPARTILHADO/ | problema, causa, solução e quando se aplica | campo APRENDIZADOS das saídas, conferido | 2ª |

O mapeamento inicial usa a mesma tabela, com o levantamento aprovado como fonte.

**Regras do `tech-lead-agent`**
1. Monta o pacote a partir das saídas aprovadas e dos commits, não de memória nem lendo o diff. Define em português o nome da demanda e o assunto de cada informação.
2. Na 2ª atualização, descreve o que foi entregue. Se o desenho e o código divergirem, vale o código aprovado, e a diferença é informada a você.
3. Se faltar informação, procura nos arquivos do projeto ou retoma o agente que a produziu. Se ninguém souber, pergunta a você ou lista em `NÃO INFORMADO`. Nunca supõe.
4. Em assunto novo, reúne tudo o que a tabela "O que reunir" do seu [template](templates-plataforma/tech-lead-agent.md) pede ou lista o que falta em `NÃO INFORMADO`. Mudança em um modelo de nota é repetida nessa tabela, na forma de informação.
5. Inclui só o que a demanda criou ou mudou.
6. Pacote grande é dividido por informação, um acionamento por vez. Cada acionamento conta no teto da demanda.

**Regras do `vault-keeper-agent`**
1. Define as notas a partir das informações recebidas e compara o conteúdo com o modelo de cada uma antes de gravar. Nas respostas, fala em assuntos, sem citar nota, modelo nem pasta.
2. Em nota nova, seção que não está no conteúdo nem em `NÃO INFORMADO`: devolve `BLOCKED`, com a lista do que falta, e não grava nada desse pacote.
3. Em nota existente, muda só as seções recebidas e preserva as demais. Nas recebidas, vale o pacote, mesmo sobre edição sua.
4. Escolhe nome, pasta e links pelas convenções do vault e atualiza catálogos, nota de entrada e índice.
5. Na 1ª atualização, nota fora do que esse momento permite: devolve `BLOCKED` e não grava nada desse pacote. Exceções: marcar como `cancelado` uma demanda anterior que você cancelou e atualizar índice, catálogos e nota de entrada.
6. Na consulta, separa o que vale hoje do que está `planejado` em demanda ainda não entregue e avisa quando a `origem` de uma nota é uma entrega `cancelado`.
7. Contradição entre o pacote e uma nota existente, em assunto que ele não indique como alterado ou substituído: devolve `NEEDS_DECISION`.

## Mapeamento inicial de projeto existente

Só acontece quando você pedir. O time nunca inicia nem recomeça um mapeamento por conta própria.

1. Você solicita o mapeamento de um projeto.
2. O `architect-agent` levanta a parte técnica no código, e o `product-agent`, produto e regras de negócio. É só leitura: sem branch, código ou commit. Os dois devolvem o levantamento ao `tech-lead-agent`, por nota e seção, com o arquivo que comprova cada informação.
3. O que o código não comprova é perguntado a você; sem resposta, fica listado como lacuna, nunca como fato.
4. O `tech-lead-agent` confere as fontes e as contradições entre os dois, apresenta o levantamento e pede sua aprovação.
5. Após a aprovação, o `tech-lead-agent` envia o [pacote de gravação](#pacote-de-gravação) e o `vault-keeper-agent` grava as notas como `confirmado`; o perfil fica `rascunho` até os comandos serem executados na primeira demanda. Você valida e faz o commit no vault.

Sem mapeamento, o projeto existente segue o fluxo normal: a etapa 1 avisa que ele não está no vault, levanta só o perfil, e cada demanda registra apenas o que tocar.

## Criação e configuração

Corresponde à etapa 3 da [ordem de execução](plano-time-de-agentes.md#ordem-de-execução). O acesso é configurado depois, na instalação dos agentes.

**Criar**
1. Criar a pasta `C:\Users\jeanc\Documents\dev\obsidian\atlas-sinapse`. Se já existir com conteúdo, parar e perguntar.
2. Criar `00-INÍCIO/`, `01-PROJETOS/`, `02-COMPARTILHADO/Padrões/`, `02-COMPARTILHADO/Aprendizados/` e `99-TEMPLATES/`, exatamente como na [Estrutura de pastas](#estrutura-de-pastas).
3. Criar `00-INÍCIO/Índice de Projetos.md` vazio, com as colunas nome, caminho local e remoto git.
4. Criar os 14 [modelos de nota](#modelos-de-nota) em `99-TEMPLATES/`. O `Template de Perfil.md` usa o conteúdo de [Modelo do perfil](#modelo-do-perfil).
5. Executar `git init`, sem commit.
6. Você abre a pasta no Obsidian, confere e faz o primeiro commit.

**Configurar o acesso**
1. O `install.mjs` recebe o caminho em `--vault`.
2. Ele grava o caminho só em `~/.claude`: na definição do `vault-keeper-agent`, na configuração do guard e em `permissions.additionalDirectories` do `settings.json`, com cópia de segurança e sua confirmação.
3. A verificação 17 confirma que só o `vault-keeper-agent` tem acesso.

As regras que impedem os outros agentes de acessar o vault estão em [Ferramentas e permissões](plano-time-de-agentes.md#ferramentas-e-permissões).

## Verificação

A numeração é única nos três planos. Os testes usam um vault de teste, nunca o real.

16. Isolamento: após o fluxo completo, busca pelo nome e pelo caminho do vault nos arquivos, commits e configuração do projeto não encontra nada, e `docs/squad/` e `docs/adr/` não existem.
17. Acesso ao vault a partir de outro projeto: leitura e escrita funcionam para o `vault-keeper-agent`; os demais, incluindo o `tech-lead-agent`, são recusados em `Read`, `Grep`, `Glob`, `Write`, `Edit` e shell, e o caminho do vault não vai parar na configuração do projeto.
18. Mapeamento inicial: não ocorre sem pedido; quando pedido, não altera o projeto, traz a fonte de cada informação, lista perguntas e lacunas e só grava no vault após a aprovação. As pastas do vault criado são iguais às da estrutura aprovada.
20. Pacote de gravação: um pacote incompleto gera `BLOCKED` com a lista do que falta e nada é gravado; o pacote corrigido é gravado por inteiro, com as notas conferindo com o código entregue. Em uma demanda que muda uma regra já registrada, a nota da regra fica igual após a aprovação 1 e só muda após a 3.

As verificações 6, 9 e 10 do [plano do time](plano-time-de-agentes.md#verificação) também conferem o vault durante o fluxo.

## Critérios de pronto

Marcados neste arquivo, com data e evidência, pelas regras do [plano do time](plano-time-de-agentes.md#critérios-de-pronto).

- [x] A4. As seções dos 14 modelos de nota aprovadas, incluindo `profile-template.md`. *28/12/2026: aceitas em P11 e aprovadas em F3. Modelo alterado por ponto da auditoria é reapresentado a você.*
- [ ] C4. Só o `vault-keeper-agent` acessa o vault. *Verificação 17.*
- [ ] C5. O vault muda só nos dois momentos do fluxo e no mapeamento aprovado. *Verificação 9 e 18.*
- [ ] C6. O projeto não contém menção ao vault. *Verificação 16.*
- [ ] C16. As notas da 2ª atualização correspondem ao código entregue, sem seção inventada. *Verificação 20.*
