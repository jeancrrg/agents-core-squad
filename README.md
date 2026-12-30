# Agent Core Squad

Time de 14 agentes para o Claude Code que leva aplicações web, mobile, APIs e seus dados do pedido à entrega, em qualquer stack. Você aprova cada etapa, e o conhecimento dos projetos fica em um vault Obsidian próprio.

**Situação:** em validação. Até ela terminar, use o time só em projetos descartáveis. As 9 skills de padrões ainda não têm conteúdo.

## Requisitos

- Claude Code 2.1.295 ou mais novo
- Node.js 20 ou mais novo
- Git
- Uma pasta para o vault, já criada
- Opcional: `gh` autenticado, para o time abrir o PR. Sem ele, o time faz o push e entrega o texto do PR

## Instalar

Simule antes, sem alterar nada:

```
node scripts/install.mjs --vault "C:\caminho\do\vault" --dry-run
```

Depois, instale:

```
node scripts/install.mjs --vault "C:\caminho\do\vault"
```

O instalador mostra as mudanças e pede confirmação. Ele grava em `~/.claude`:

| Destino | Conteúdo |
|---|---|
| `agents/squad/` | os 14 agentes |
| `skills/` | `squad-init` e, quando existirem, as skills de padrões |
| `squad/` | guard, configuração e modelos de nota |
| `settings.json` | só a pasta do vault, em `permissions.additionalDirectories`, com cópia de segurança |

Para remover: `node scripts/install.mjs --uninstall`. Use `--target <pasta>` para instalar ou remover em outra pasta.

## Atualizar o time global

Depois de mudar algo neste repositório, feche as sessões que usam o time e rode no PowerShell:

```powershell
cd "$HOME\documents\dev\artificial-intelligence\agents-core-squad"
node scripts/install.mjs --vault "$HOME\Documents\dev\obsidian\atlas-sinapse"
```

Responda `s` quando ele perguntar `Aplicar estas mudanças?`. No fim deve aparecer `Situação: instalado.` Para só ver o que mudaria, acrescente `--dry-run` ao segundo comando.

Arquivo que você editou em `~/.claude` é mantido e avisado. A mudança vale em sessões novas.

## Usar

1. No projeto, abra uma sessão comum do Claude Code e digite `/squad-init`. É uma vez por projeto.
2. Abra uma nova sessão na mesma pasta:

   ```
   claude --permission-mode auto
   ```

3. Peça normalmente. O `tech-lead-agent` classifica o pedido e aciona os especialistas.

**Modo de permissão:** use o `auto`. Nele, o guard continua pedindo a sua confirmação em cada commit, push, PR e merge. O `bypassPermissions` não é recomendado, porque dispensa as demais permissões do Claude Code.

Para desativar em um projeto, remova a linha `agent` de `.claude/settings.local.json` e abra outra sessão.

### Onde você decide

| Momento | Fluxo completo | Correção rápida |
|---|---|---|
| Aprovação 1: escopo, desenho e tarefas | sim | não; a ficha de correção é mostrada e o time segue |
| Aprovação 2: o que foi desenvolvido | sim | sim |
| Aprovação 3: testes e entrega; autoriza commit, push e PR | sim | sim |

O merge só acontece com um pedido seu, separado. Deploy é sempre seu.

## Agentes

| Agente | O que faz |
|---|---|
| `tech-lead-agent` | conduz a demanda, pede suas aprovações e faz os commits |
| `product-agent` | escreve requisitos e critérios de aceite |
| `architect-agent` | levanta o perfil do projeto e define a solução |
| `ux-agent` | define telas e confere a interface pelos arquivos |
| `backend-agent` | implementa servidor, APIs e regras de negócio |
| `frontend-agent` | implementa a interface web |
| `mobile-agent` | implementa o aplicativo móvel |
| `data-agent` | cuida de modelagem, migrations, índices e cargas |
| `devops-agent` | prepara contêiner, CI/CD, ambientes e observabilidade |
| `reviewer-agent` | procura defeitos no diff |
| `security-agent` | procura riscos de segurança |
| `qa-agent` | prova que os critérios de aceite passam |
| `docs-agent` | mantém a documentação do projeto |
| `vault-keeper-agent` | consulta e grava no vault; é o único com acesso a ele |

## Limites do guard

O `guard.mjs` recusa ou pede confirmação antes de ações sensíveis e bloqueia a ação se ele próprio falhar. Em comandos de shell, ele analisa só o texto: um script em arquivo ou comando montado durante a execução pode passar. É uma proteção adicional, não isolamento. As regras estão em [Ferramentas e permissões](docs/plano-time-de-agentes.md#ferramentas-e-permissões).

## Criar um agente novo

1. Escreva a ficha em `docs/fichas-nucleo.md` e o template em `docs/templates-plataforma/`, no formato dos atuais, e aprove os dois.
2. Inclua o agente nas tabelas de ferramentas e de modelos do [plano](docs/plano-time-de-agentes.md).
3. Registre-o em `scripts/team.mjs`.
4. No `guard.mjs`, inclua o nome em `AGENTS` e, conforme o papel, nas demais listas. Escreva antes os testes do que ele pode e não pode fazer. Agente fora de `AGENTS` tem todas as ações recusadas.
5. No template e no arquivo do `tech-lead-agent`, inclua o nome em `Agent(...)` e em "Especialistas do time".
6. Crie `src/agents/<nome>-agent.md`, seguindo o [guia](docs/templates-plataforma/README.md).
7. Rode os testes e a validação e instale de novo.

## Desenvolver

```
node --test
node scripts/validate.mjs
node scripts/validate.mjs --installed <pasta do Claude>
```

## Documentos

- [Plano do time](docs/plano-time-de-agentes.md): fluxo, permissões, ordem de execução e critérios de pronto
- [Plano das skills](docs/plano-skills.md)
- [Plano do vault](docs/plano-atlas-sinapse.md)
- [Fichas dos agentes](docs/fichas-nucleo.md)
- [Auditoria](docs/auditoria.md): lacunas e decisões
