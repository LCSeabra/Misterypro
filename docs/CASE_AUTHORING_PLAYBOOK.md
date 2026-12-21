# docs/CASE_AUTHORING_PLAYBOOK.md — Guia de Autoria e Validação de Casos

> **Nota de Escopo:** Este playbook rege a produção narrativa de casos reais (Caso 01 em diante). Nos marcos de engenharia da plataforma, utilize exclusivamente a fixture técnica sintética em `cases-data/fixture-dev/`.

## 1. Estrutura Obrigatória de um Caso (`cases-data/<slug>/`)
```text
cases-data/<slug>/
├── truth-matrix.md       # Verdade absoluta, linha do tempo real, álibis e grafo de desbloqueio
├── case.meta.json        # Metadados públicos do catálogo (código, era, dificuldade, tempo estimado)
├── case.manifest.json    # Manifesto secreto completo validado por CaseBlueprintSchema
├── documents.json        # Especificação declarativa dos documentos A4 para scripts/render-pdfs.ts
└── assets/               # Arquivos finais (.pdf, .mp3, .webm/.mp4, .webp) enviados ao bucket privado case-assets
```

## 2. Metodologia Anti-Furo ("Engenharia Reversa + Advogado de Defesa")
1. **Verdade Absoluta Primeiro:** Defina hora a hora o que realmente aconteceu (quem, motivo, método, erro fatal do culpado).
2. **Matriz de Suspeitos (3 a 5 suspeitos):** Cada inocente deve ter um segredo plausível (pista falsa honesta), mas um álibi verificável. Apenas o culpado possui um álibi contradito por uma evidência concreta (`is_alibi_breaker_candidate: true`).
3. **Auditoria de Advogado de Defesa:** Antes de produzir qualquer PDF, áudio ou vídeo, revise `truth-matrix.md` tentando provar que o culpado é inocente ou que outro suspeito explica todas as provas igualmente bem. Se houver ambiguidade, corrija o roteiro.

## 3. Regras de Pastas, Senhas, Metadados Forenses e Anti-Spoiler Físico
- **Grafo Acíclico (DAG):** Toda senha de `unlock_answers` da Pasta `N` deve ser 100% dedutível exclusivamente das evidências contidas nas pastas desbloqueadas antes dela (`is_initial: true` ou pastas anteriores).
- **Compatibilidade com `normalizeAnswer()`:** Prefira senhas inequívocas (placas, códigos numéricos, sobrenomes únicos, datas curtas) e cadastre variações razoáveis em `unlock_answers` (ex.: `["PLK4E21", "PLK-4E21"]`).
- **Metadados para o Quadro & Cronologia:** Sempre preencha `in_world_date` (ex.: `"14/10/1997 — 22h15"` ou `"Idos de Maio, Vigília III"`) e `origin_label` (ex.: `"Delegacia Regional"` ou `"Scriptorium da Abadia"`) nas evidências principais para alimentar automaticamente a aba **Quadro & Cronologia** no Terminal.
- **Dossiê Imprimível Inicial (`printable_dossier_storage_path`):** Compilado automaticamente por `npm run render:pdfs -- <slug>` contendo **somente** documentos de pastas com `is_initial: true`. Nunca inclua provas de pastas trancadas no PDF inicial.

## 4. Arsenal Multimídia e Coerência Histórica por Era

| Tipo (`type`) | Eras Permitidas | Formato / Requisitos | Uso Ideal no Caso |
| :--- | :--- | :--- | :--- |
| `document` | Todas (`antiquity`, `medieval`, `contemporary`) | `.pdf` gerado via `documents.json` | Laudos, cartas, livros-razão, recortes de imprensa, éditos, recibos e bilhetes. |
| `photo` | Todas | `.webp` otimizado | Fotografias forenses anos 90, mapas/ilustrações medievais, esboços de artefatos antigos. |
| `audio` | Todas | `.mp3` + `transcript` com `[MM:SS]` | Escutas telefônicas, fitas secretária eletrônica ou reconstituição acústica ambiente. |
| `video` | **Exclusivo `contemporary` (Anos 90–2000)** | `.mp4` ou `.webm` + `poster_storage_path` opcional + `transcript` com `[MM:SS]` | Câmeras CFTV de portaria/banco, fitas VHS apreendidas, gravações Hi8. **Bloqueado por Zod em `antiquity` e `medieval`.** |
| `testimony` | Todas (**padrão para `antiquity` e `medieval`**) | `.mp3` (narração) + `testimony_scenes` (`start_seconds`, `image_storage_path`, `caption`) + `transcript` `[MM:SS]` | Relatos orais de testemunhas/suspeitos acompanhados por **quadros ilustrados sincronizados** (*"Reconstituição Visual do Relato"*), sem anacronismo de câmera. |
| `record` | Todas | `.pdf` ou `.webp` | Fichas cadastrais, tabelas de registro civil/portuário ou prontuários. |

### Transcrições Forenses Interativas (`[MM:SS]`)
Em qualquer evidência `audio`, `video` ou `testimony`, estruture `transcript` com um timestamp no início de cada fala:
```text
[00:00] Escriba da Corte: Início da tomada do testemunho sob juramento.
[00:14] Mercador Lúcio: Vi a âncora deixar o cais antes do toque da terceira vigília.
[00:29] Escriba da Corte: O registro da lanterna do farol contradiz a direção informada.
```
O Terminal transforma automaticamente cada `[MM:SS]` em um botão de salto direto para o segundo exato e destaca a fala ativa em sincronia com a mídia.

## 5. Os 5 Arquétipos da Fábrica HTML/CSS → PDF A4 (`documents.json`)
Nunca gere blocos longos de texto em geradores de imagem. Utilize os 5 arquétipos vetoriais nativos (todos estilizados automaticamente pela `era` do caso ou `era_override` individual):
1. **`official-report`:** Boletins de ocorrência, laudos necroscópicos/periciais, autos inquisitoriais, tábuas magistratuais.
2. **`ledger-receipt`:** Extratos bancários, folhas contábeis, inventários de mosteiro, registros de tributos/cargas (`ledger_rows`).
3. **`correspondence`:** Cartas pessoais, memorandos internos, missivas seladas com lacre, epístolas antigas.
4. **`press-clipping`:** Recortes de jornal em 2 colunas com manchete garrafal (Anos 90), crônicas/panfletos medievais ou proclamações públicas do Fórum.
5. **`ticket-stub`:** Comprovantes físicos curtos com barra de serial/autenticação — tickets de pedágio/estacionamento/hotel, salvo-condutos reais ou tésseras portuárias.

## 6. Telemetria, Curiosidades e Validação Pré-Deploy
- Escolha deliberadamente `key_evidence_id` (a prova incontestável que quebra o álibi do culpado): o motor de **Autópsia da Investigação** verifica se o jogador marcou essa prova com `★ Pista-Chave` durante a leitura e gera curiosidades personalizadas e comparativos comunitários (armadilha de suspeito inocente mais acusado, motivo mais votado e pasta-gargalo com mais erros de senha).
- Fluxo obrigatório antes de publicar um caso:
  1. `npm run render:pdfs -- <slug>`
  2. `npm run validate:case -- <slug>`
  3. `npm run seed:case -- <slug>`
