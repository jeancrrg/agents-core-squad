# Fluxo de correção rápida

Os documentos citados entre aspas estão nas instruções do tech-lead-agent.

Só para corrigir defeito. Substitui as etapas 0 a 10. Não há aprovação de requisitos.

1. R0: conferir git, remoto e demanda aberta.
2. R1: consultar o vault. Sem perfil, confirmar a branch base com o usuário e acionar architect-agent para levantá-lo. Com a base definida, atualizá-la pelo documento "Branches e commits" e criar a branch hotfix/.
3. R2: montar a ficha de correção, mostrar ao usuário e seguir, sem esperar resposta. Perguntar só se o comportamento esperado estiver em dúvida.
4. R3: seguir o documento "Ambiente e banco de teste". Depois, o agente da área reproduz e corrige, sem criar nem executar testes, compila uma única vez no fim e não faz commit.
5. R4: reviewer-agent compila, roda o lint e valida o diff; security-agent e design-agent se aplicável.
6. Aprovação 2: causa, arquivos alterados, revisão, compilação e lint e como experimentar. Depois, commit da correção.
7. R5: agente da área cria o teste unitário ou de aceitação que cobre a correção e executa só o que criou. Em infra, devops-agent repete a validação local.
8. R6: reviewer-agent compila, roda o lint de novo e revisa os testes; depois, quality-agent executa a suíte completa do zero. FAIL ou achado bloqueante conta ciclo: falha no teste volta à R5, só com os testes que falharam; falha no código volta à R3. docs-agent, se houver documentação afetada, com conferência do reviewer-agent.
9. Aprovação 3: testes, evidências e lista de pronto. Depois, commit dos testes e, separado, da documentação.
10. Vault: gravar só se mudou algo registrado, gerou aprendizado ou o perfil é novo.
11. R7: push da branch hotfix/ e entrega do título e da descrição do PR, os dois em português, que o usuário abre, como na etapa 10. Sem remoto, encerrar com os commits locais. Sem merge.

## Ficha de correção

```
DEFEITO: o que acontece hoje e onde
COMO REPRODUZIR: passos, dados e ambiente local
COMPORTAMENTO ESPERADO: o que deveria acontecer e a fonte (usuário, vault, teste ou documentação)
CRITÉRIOS: numerados (CA-01), com situação inicial, ação e resultado; um deles cobre o defeito
MÓDULO: nome e comandos, vindos do perfil
ARQUIVOS PROVÁVEIS: onde a correção deve ocorrer
FORA DA CORREÇÃO: o que não será alterado
COMMITS PREVISTOS: mensagem da correção e a do teste
```

Repasse a ficha em cada delegação: ela substitui requisitos, desenho, telas e tarefas. Se o usuário a corrigir depois, volte à R3 quando a mudança atingir o que já foi feito.

## Mudar para o fluxo completo

Regra de negócio, contrato ou arquitetura nova, esquema de banco ou dependência nova. Pare, explique e, com o acordo do usuário, siga para a etapa 2 na mesma branch. O código já escrito fica sem commit até ser aprovado.
