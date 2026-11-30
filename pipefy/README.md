# Retrospectivas GI — visão por setor

## O que foi adicionado
- Nova página `setores.html` com pesquisa e seleção dinâmica dos setores encontrados em `chamados.json`.
- Cada setor possui uma retrospectiva própria, com métricas calculadas exclusivamente a partir dos registros daquele setor.
- A retrospectiva original do GI · TI foi preservada em `index.html` / `index.js`.
- Um atalho para a nova página foi incluído na barra superior da retrospectiva de TI.
- A apresentação setorial mantém navegação por toque/clique, teclado, pausa, compartilhamento e exportação do cartão-resumo em PNG.

## Como executar
1. Mantenha a estrutura de pastas do pacote.
2. Abra um terminal na pasta do projeto.
3. Inicie um servidor HTTP local, por exemplo:
   - Python: `python -m http.server 8000`
4. Acesse `http://localhost:8000`.
5. Na retrospectiva GI · TI, clique no ícone de grade no topo para abrir as retrospectivas por setor. Também é possível acessar diretamente `http://localhost:8000/setores.html`.

> Não abra `setores.html` diretamente via `file://`: a página carrega `chamados.json` usando `fetch`, o que exige um servidor HTTP local.

## Fonte e critérios
- `chamados.json` é a fonte dos registros individuais; foi atualizada em 30/11/2026 para 1.938 registros, incluindo 57 chamados criados entre 09/11 e 30/11.
- A atualização inclui 1.923 registros com data de conclusão e 15 ainda sem conclusão.
- `dados.js` e `dados/dados.js` contêm os indicadores agregados até 30/11/2026; ambos foram sincronizados.
- O setor `GI | TI` não aparece como um cartão na seleção, pois sua retrospectiva já existe na página original.
- As métricas setoriais são calculadas com os campos disponíveis: `setor`, `unidade`, `categoria`, `tipoDemanda`, `criadoEm`, `finalizadoEm` e `horasAteConcluir`.
- Registros sem duração válida não entram nos cálculos de tempo de resolução.
- A página setorial não exibe nomes de solicitantes. Os nomes da planilha de novembro são usados apenas no ranking agregado da apresentação, não são adicionados a `chamados.json`.
- A planilha não contém identificador de chamado; os 57 registros foram adicionados porque todos têm data de criação posterior à última data da base anterior (06/11/2026).
- Há 4 registros de novembro sem tipo de demanda e 1 sem setor. Os valores ausentes foram mantidos em branco, sem inferência.
- Os indicadores de evolução mensal, horário e dia da semana usam `criadoEm` (momento de abertura/registro).

## Regerar os indicadores
Depois de atualizar `chamados.json`, execute na raiz do projeto:

```bash
python -m pip install openpyxl
python pipefy/build_data.py --report /caminho/relatorio.xlsx --month 2026-11 --generated-on 2026-11-30
```

O script recalcula os dois arquivos `dados.js`. Ele **não** adiciona nem atualiza registros em `chamados.json`; faça essa etapa e valide a ausência de duplicatas antes de executá-lo.
