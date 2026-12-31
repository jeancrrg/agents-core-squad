# Plano das skills do Agent Core Squad

Criação das skills usadas pelo time. Faz parte de um conjunto de três planos:

| Plano | Assunto |
|---|---|
| [Time de agentes](plano-time-de-agentes.md) | agentes, fluxo, permissões, instalação e ordem geral |
| Este arquivo | `squad-init` e skills de padrões |
| [Vault atlas-sinapse](plano-atlas-sinapse.md) | estrutura, modelos de nota, configuração e regras de gravação |

## Decisões

| Tema | Decisão | Origem |
|---|---|---|
| Nome da skill | `squad-init` (preparar projeto) | proposta |
| Padrões por linguagem | Uma skill por linguagem, começando por Java, válida em todos os projetos que a usam | sua escolha, em 28/12/2026 |
| Padrões por tema | Oito skills: API, banco de dados, segurança, testes, interface, observabilidade, infra e documentação | sugestão minha, aceita por você em 28/12/2026 |
| Alcance | Em projeto existente, as skills valem só para código novo | sua escolha, em 28/12/2026 |
| Nomes das skills | `squad-standards-<assunto>`, em inglês | proposta |

## Skills a criar

São 10: a `squad-init`, que liga o time em um projeto, e 9 de padrões.

| Skill | Tipo | O que define | Prioridade |
|---|---|---|---|
| [`squad-init`](#skill-squad-init) | Ativação | liga o `tech-lead-agent` em um projeto | 1 |
| `squad-standards-java` | Linguagem | padrões de projeto, camadas, nomes, tratamento de erro e testes em Java, com os de aceitação em Cucumber | 1 |
| `squad-standards-api` | Tema | rotas, formato de erro, paginação e versionamento | 1 |
| `squad-standards-database` | Tema | nomes de tabelas e colunas, chaves, auditoria e migrations | 1 |
| `squad-standards-security` | Tema | login, permissões, senhas e dados pessoais | 1 |
| `squad-standards-testing` | Tema | nomes, estrutura, dados fictícios e o que cobrir nos dois tipos de teste do time: unitário e de aceitação | 2 |
| `squad-standards-ui` | Tema | componentes, textos, mensagens de erro e acessibilidade | 2 |
| `squad-standards-observability` | Tema | formato de log, o que nunca registrar, métricas e alertas | 2 |
| `squad-standards-infra` | Tema | contêiner, etapas do CI/CD e nomes de variáveis | 3 |
| `squad-standards-docs` | Tema | estrutura do README, dos guias e da documentação de API | 3 |

A prioridade é a ordem sugerida para definir o conteúdo com você. As de prioridade 1 vêm antes porque são as decisões mais caras de mudar depois. Todas são criadas antes da validação do time.

Outra linguagem ganha a própria skill quando você pedir, com o mesmo formato. A de Kotlin também define Cucumber para os testes de aceitação.

## Skills de padrões

**Para que servem:** dois projetos com a mesma linguagem ou o mesmo assunto seguem as mesmas decisões.

- **Onde ficam:** em `src/skills/squad-standards-<assunto>/SKILL.md`, versionadas neste repositório e instaladas pelo `install.mjs` em `~/.claude/skills/`.
- **Como são escolhidas:** o perfil informa a linguagem do módulo, e a tarefa informa os temas. O `tech-lead-agent` indica na delegação só as skills do assunto da tarefa, porque cada skill aberta consome contexto. Ao pedir o perfil, informa ao `architect-agent` quais skills de linguagem existem. Os agentes continuam sem tecnologia fixa.
- **Linguagem e tema:** a skill de tema define a regra e vale para qualquer linguagem; a de linguagem diz como aplicá-la. Contradição entre as duas é erro: o agente devolve `NEEDS_DECISION`, e a skill é corrigida aqui.
- **Acionamento:** não usam `disable-model-invocation`, porque o agente precisa abri-las. A `description` começa com "Use somente quando indicada na delegação do tech-lead-agent".

### Onde valem

| Situação | Regra |
|---|---|
| Projeto novo | a skill vale para tudo |
| Projeto existente, arquivo novo | segue a skill |
| Projeto existente, alteração em arquivo que já existe | segue o padrão do arquivo; não há refatoração fora do pedido |
| Conflito entre a skill e o padrão ou o `CLAUDE.md` do projeto | `NEEDS_DECISION`; a exceção que você aprovar fica no perfil |
| Linguagem ou tema sem skill | segue os padrões do projeto, e o `tech-lead-agent` avisa você |

Desvio sem exceção aprovada é achado `IMPORTANTE` da revisão e aparece na aprovação 2. Falha de segurança real continua `BLOQUEANTE`, em código novo ou antigo.

### Quem usa cada skill

| Skill | Agentes |
|---|---|
| `squad-standards-<linguagem>` | `architect-agent`, devs, `quality-agent` |
| `squad-standards-api` | `architect-agent`, `backend-agent` |
| `squad-standards-database` | `architect-agent`, `data-agent`, `backend-agent` |
| `squad-standards-security` | `security-agent`, `architect-agent`, `backend-agent` |
| `squad-standards-testing` | devs, `quality-agent` |
| `squad-standards-ui` | `design-agent`, `frontend-agent`, `mobile-agent` |
| `squad-standards-observability` | `backend-agent`, `devops-agent` |
| `squad-standards-infra` | `devops-agent` |
| `squad-standards-docs` | `docs-agent` |

- "Devs" são `backend-agent`, `frontend-agent`, `mobile-agent` e `data-agent`.
- O `reviewer-agent` recebe as mesmas skills usadas no trabalho que vai revisar.
- `product-agent` e `vault-agent` não usam skills.
- O guard permite aos especialistas abrir só `squad-standards-*`. A indicação da skill certa é responsabilidade do `tech-lead-agent`, sem trava técnica.

### Formato do conteúdo

Cada `SKILL.md` tem:
1. Objetivo e quando se aplica.
2. Regras numeradas, cada uma verificável por leitura do código.
3. Um exemplo certo e um errado para cada regra que possa gerar dúvida.
4. O que fica a critério do projeto.
5. O que deve ser conferido por lint ou outra ferramenta.

O conteúdo não cita projeto, vault, segredo ou dado pessoal. Skill de tema não depende de linguagem.

### O que não vira skill

| Assunto | Onde fica |
|---|---|
| Fluxo, aprovações, branches e commits | `tech-lead-agent` |
| Regra de um projeto só | perfil, no vault |
| Problema já resolvido e aprendizado | `02-COMPARTILHADO/`, no vault |

**Limite:** a skill orienta e a revisão confere, mas não há trava técnica para estilo de código. O que uma ferramenta consegue verificar deve ir também para o lint do projeto.

## Skill `squad-init`

**Para que serve:** os agentes ficam instalados na sua máquina, mas nenhum projeto os usa sozinho. O `/squad-init` liga o time em um projeto: depois dele, toda sessão aberta naquela pasta começa com o `tech-lead-agent`. Roda uma vez por projeto, só quando você digita o comando (`disable-model-invocation: true`).

**Passo a passo**
1. Confere se a sessão está sem o time. Se o `tech-lead-agent` estiver ativo, para sem alterar nada e explica como abrir uma sessão sem ele, porque o guard recusaria o `git init` e o commit inicial. Depois, confere se os agentes do time estão instalados em `~/.claude`.
2. Confere o git. Sem repositório, pede confirmação para `git init`. Sem nenhum commit, mostra os arquivos e pede confirmação para o commit inicial `chore: initial commit`, sem incluir `.env` ou credenciais. Em pasta vazia, o commit é vazio.
3. Procura agentes próprios em `.claude/agents/`. Se houver, avisa quais têm o mesmo nome e prevalecem, e pergunta se continua.
4. Mostra a linha `"agent": "tech-lead-agent"` que entrará no `.claude/settings.local.json` e grava só com sua confirmação, preservando o resto do arquivo.
5. Confere se esse arquivo está fora do git. Se não estiver, propõe a linha no `.gitignore`.
6. Verifica se o projeto tem remoto e avisa se faltar. Sem remoto, as entregas ficam em commits locais. Com remoto, avisa que o time faz o push e que o PR é aberto por você. Não cria remoto.
7. Pede que você abra uma nova sessão, porque a troca de agente só vale nela.

**O que não faz:** não analisa código, não define stack, não cria branch de demanda, não acessa nem cita o vault. O levantamento do perfil é da etapa 1, na primeira demanda.

**Para desativar:** remova a linha `agent` do `.claude/settings.local.json` e abra uma nova sessão. O mesmo serve para rodar o `/squad-init` de novo em um projeto já ativado.

## Criação das skills

Corresponde à etapa 5 da [ordem de execução](plano-time-de-agentes.md#ordem-de-execução).

1. Criar a `squad-init`.
2. Para cada skill de padrões, na ordem de prioridade:
   1. levantar com você as preferências e listar as regras propostas;
   2. você aprova o conteúdo;
   3. escrever o `SKILL.md` no formato definido.
3. Conferir com o `validate.mjs`: nome, `description` e ausência de menção ao vault.
4. Instalar com o `install.mjs`, junto com os agentes.

## Verificação

A numeração é única nos três planos. A abertura da skill por um especialista é testada antes, na premissa T7 da [auditoria](auditoria.md#premissas-a-testar).

19. Skills de padrões, em dois projetos descartáveis em Java, um vazio e um existente com outro padrão:
    - o novo segue as skills; no existente, só os arquivos novos as seguem, e o conflito vira pergunta;
    - a delegação traz só as skills do assunto da tarefa;
    - um desvio plantado é apontado pela revisão;
    - outra skill é recusada aos especialistas.

As verificações 6, 7 e 8 do [plano do time](plano-time-de-agentes.md#verificação) conferem a `squad-init`.

## Critérios de pronto

Marcados neste arquivo, com data e evidência, pelas regras do [plano do time](plano-time-de-agentes.md#critérios-de-pronto).

**Acompanhamento** (☐ pendente, ☑ concluído)

| Skill | Conteúdo aprovado por você | Arquivo criado | `validate.mjs` passa |
|---|---|---|---|
| `squad-init` | ☑ P6, 28/12/2026 | ☑ 28/12/2026 | ☑ 28/12/2026 |
| `squad-standards-java` | ☐ | ☐ | ☐ |
| `squad-standards-api` | ☐ | ☐ | ☐ |
| `squad-standards-database` | ☐ | ☐ | ☐ |
| `squad-standards-security` | ☐ | ☐ | ☐ |
| `squad-standards-testing` | ☐ | ☐ | ☐ |
| `squad-standards-ui` | ☐ | ☐ | ☐ |
| `squad-standards-observability` | ☐ | ☐ | ☐ |
| `squad-standards-infra` | ☐ | ☐ | ☐ |
| `squad-standards-docs` | ☐ | ☐ | ☐ |

- [ ] C15. Dois projetos na mesma linguagem seguem as mesmas skills de padrões. *Verificação 19.*
