# Guia de criação dos agentes

Como os 14 agentes do Agent Core Squad são criados a partir destes templates. O contexto e as decisões estão no [plano do time](../plano-time-de-agentes.md); as skills e o vault têm [plano](../plano-skills.md) [próprio](../plano-atlas-sinapse.md).

**Quem cria:** o Claude Code, direto em `src/agents/`. Você valida o resultado.

**Papel do My Agent Studio:** o [site](https://felipeaguiarcode.github.io/my-agent-studio/) é só referência dos pontos que cada agente precisa definir. Nada é criado, exportado ou guardado nele. O nome desta pasta vem da ideia inicial, de criar os agentes na plataforma.

## Agentes a criar

Os 14 são criados de uma só vez. Os grupos só organizam as fichas.

| Grupo | Agentes |
|---|---|
| Núcleo | [tech-lead-agent](tech-lead-agent.md), [product-agent](product-agent.md), [architect-agent](architect-agent.md), [backend-agent](backend-agent.md), [reviewer-agent](reviewer-agent.md), [qa-agent](qa-agent.md), [vault-keeper-agent](vault-keeper-agent.md) |
| Complementares | [frontend-agent](frontend-agent.md), [mobile-agent](mobile-agent.md), [data-agent](data-agent.md), [ux-agent](ux-agent.md), [security-agent](security-agent.md), [devops-agent](devops-agent.md), [docs-agent](docs-agent.md) |

## O que cada template define

| Ponto | Conteúdo |
|---|---|
| Identidade | nome, descrição curta e modelo |
| Objetivo | objetivo, passos, entregáveis, métricas, princípios e valores |
| Conhecimento | documentos de apoio, como saída padrão e delegação, e memória |
| Ferramentas | para que cada uma é usada e com quais cuidados |
| Comportamento | tom, estilo, traços, exemplos de fala e regras |
| Cabeçalho do arquivo | campos lidos pelo Claude Code: `name`, `description`, `model`, `tools`, `effort`, `maxTurns` e `hooks` |
| No time | quando atua e o que entrega |

## Estrutura do arquivo

Cada `src/agents/<nome>.md` tem, nesta ordem:

1. Cabeçalho, igual ao do template.
2. Missão, essência, filosofia e valores, seguidos do objetivo.
3. Quando atua, com o texto de "No time".
4. Passos, na ordem do template, com o detalhe de cada um.
5. Entregáveis e métricas de sucesso.
6. Regras do agente.
7. Uso das ferramentas e memória.
8. Tom, estilo, traços e exemplos de fala.
9. Uma seção para cada documento de conhecimento.

Os rótulos do template, como "Título", "Detalhe" e "Gatilho", são só organização e não precisam aparecer no arquivo. Detalhe `vazio` é omitido.

## Passo a passo de um agente

1. Ler a ficha, o template e as tabelas de [ferramentas](../plano-time-de-agentes.md#ferramentas-e-permissões) e de [modelos](../plano-time-de-agentes.md#modelos-custo-e-limites) do plano.
2. Escrever `src/agents/<nome>.md` na estrutura acima, sem acrescentar poder nem mudar o sentido do conteúdo aprovado. Lacuna ou contradição é perguntada a você.
3. Executar o `validate.mjs`.
4. Preencher a lista de conferência do fim do template.
5. Marcar os critérios B1 a B3 no plano, com a evidência.

## Cuidados

- **`tools` é obrigatório.** Sem ele, o agente herda todas as ferramentas, inclusive escrita e terminal.
- **`hooks` é obrigatório.** Sem ele, o `guard.mjs` não roda e nenhuma permissão é imposta. Ele declara `onFailure: block` e `timeout: 15`. A "Liberdade" descrita em Ferramentas é só orientação em texto.
- **Especialista não pede aprovação a você.** Subagente não usa `AskUserQuestion`. As aprovações são do `tech-lead-agent`, e as confirmações, do guard.
- **`tech-lead-agent` não declara `model`, `effort` nem `maxTurns`,** para usar os da sessão.
- **Nome e caminho do vault não aparecem.** O `vault-keeper-agent` traz só o marcador `{{VAULT_PATH}}`, e o instalador grava o caminho real na sua máquina.
