# Relatório de atualização — Retrospectiva GI/TI
Data da atualização: 30/11/2026

## Arquivos atualizados
- `pipefy/chamados.json` — adicionados 57 registros do relatório de novembro; total final: 1.938.
- `pipefy/dados.js` — indicadores agregados recalculados e sincronizados.
- `pipefy/dados/dados.js` — cópia runtime dos indicadores, sincronizada com `pipefy/dados.js`.
- `pipefy/build_data.py` — novo script para reconstruir os indicadores sem recalcular ou alterar os chamados individuais.
- `pipefy/index.js` — texto do total corrigido para “chamados registrados”; ritmo semanal baseado em concluídos; ranking exibido referente ao recorte de novembro; invalidação do cache local anterior à versão 30/11.
- `pipefy/setores.js` — classificação de marcadores Sistema/Infra/Gov independente, para preservar registros que contenham mais de um marcador.
- `central.js` — importação local agora conta tipos por marcador, mede conclusões no mês de conclusão (não no mês de abertura), mantém totais concluídos/abertos, setores válidos e ranking de solicitantes de novembro.
- `README.md` — documentação da atualização.
- `pipefy/README.md` — documentação da fonte, cobertura e pendências.
- `pipefy/ATUALIZACAO-2026-11-30.md` — este relatório.

## Arquivos não alterados
- Todos os arquivos de `impressoras/` (incluindo dados JSON, PDFs, HTML, CSS e JS).
- `index.html`, `acesso.html`, `retrospectiva.html`, `retrospectiva.js`, `retrospectiva.css`, `config-publico.js`, `colaboradores.json`.
- `central.css`, `pipefy/index.html`, `pipefy/setores.html`, `pipefy/setores.css`, `pipefy/index.css`, `pipefy/video-export.js`.
- Exemplos, vídeos, imagens, Dockerfile, teste local e demais arquivos não listados como atualizados.
- A pasta `.git` do ZIP original foi preservada sem alterações.

## Validação da base
- Base anterior: 1.881 registros, último `criadoEm` em 06/11/2026.
- Planilha adicionada: 57 registros, de 09/11/2026 a 30/11/2026.
- Não há sobreposição temporal por data de criação; o arquivo Excel não contém ID de chamado.
- Total: 1.938 registros.
- Concluídos: 1.923.
- Sem data de conclusão: 15.
- Tipos por marcador: Sistema 791; Infra 638; Gov 34; sem marcador de classificação 479. Registros com mais de um marcador podem contar em mais de uma categoria, conforme os marcadores presentes.
- Setores distintos preenchidos (nomes brutos): 42.
- Solicitantes do recorte de novembro: ranking calculado a partir dos 57 registros.

## Pendências preservadas
- 4 registros sem `ETQ- Tipo de Demanda`.
- 1 registro sem `Setor`.
- O JSON histórico não contém nomes de solicitantes. Por isso, o total único de solicitantes de todo o período não pode ser recalculado com precisão; o campo agregado anterior foi preservado apenas como referência histórica, e não é mais exibido como total atualizado.
