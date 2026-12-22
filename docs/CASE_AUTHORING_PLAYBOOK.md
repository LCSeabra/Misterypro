# docs/CASE_AUTHORING_PLAYBOOK.md — Manual Oficial de Autoria, Rigor Forense & Qualidade de Casos

> **Fonte Canônica de Produção:** Todo caso real da plataforma (`CASO #001` em diante — Antiguidade, Idade Média ou Contemporânea) deve cumprir integralmente este playbook. Nos marcos de infraestrutura, usa-se apenas a fixture técnica em `cases-data/fixture-dev/`.

---

## 1. Estrutura Obrigatória de um Caso (`cases-data/<slug>/`)

```text
cases-data/<slug>/
├── truth-matrix.md       # Verdade absoluta, matriz de eliminação, DAG das charadas e auditoria Advogado de Defesa
├── case.meta.json        # Metadados públicos do catálogo (código, era, dificuldade, tempo estimado, capa pública)
├── case.manifest.json    # Manifesto secreto completo validado por CaseBlueprintSchema (server-only)
├── documents.json        # Especificação declarativa dos documentos A4 para scripts/render-pdfs.ts
└── assets/               # Binários privados (.pdf, .mp3, .webm, .webp) — NUNCA versionados no Git; vão ao bucket case-assets

public/images/cases/<slug>-cover.jpg   # ÚNICA imagem pública do caso (capa da vitrine em /agencia)
tests/cases/<slug>-integrity.test.ts   # Suíte obrigatória de integridade, anti-spoiler e anti-entrega do caso
```

### Higiene de Repositório (Regra Zero Binários Privados)
- Nenhum `.pdf`, `.mp3`, `.webp`, `.webm` ou `.mp4` dentro de `cases-data/**` pode ser commitado no Git (protegido pelo `.gitignore`).
- Somente os arquivos textuais (`truth-matrix.md`, `case.meta.json`, `case.manifest.json`, `documents.json`) ficam versionados; todos os binários privados residem exclusivamente no bucket privado `case-assets` do Supabase, publicados via `npm run seed:case -- <slug>`.

---

## 2. Escopo Padrão de um Caso Oficial (Meta: 60–75+ Minutos)

| Dimensão | Padrão Obrigatório | Observações |
| :--- | :--- | :--- |
| **Prólogo Cinematográfico (`preamble`)** | Obrigatório | Vídeo narrado de **55–65s** (`.webm` 1280×720, legendas queimadas, narração neural PT, ambiência sonora da era) + pôster `.webp` + *Mandado / Briefing* explicando **por que o jogador foi convocado** e apresentando o crime e os suspeitos. |
| **Suspeitos (`suspects`)** | **5 dossiês completos** | Todos devem preencher `short_bio` + os 4 campos profundos: `relationship_to_victim`, `suspected_motive`, `declared_alibi`, `interrogation_notes` (cada um > 20 caracteres, sem revelar culpa ou absolvição). |
| **Motivos (`motives`)** | **5 opções plausíveis** | Um motivo real + quatro motivos verossímeis diretamente ligados aos segredos reais dos 4 suspeitos inocentes. |
| **Estrutura de Pastas (`folders`)** | **4 pastas** (`1` inicial + `3` seladas) | Fluxo linear ou ramificado em **Grafo Acíclico (DAG)**. Cada pasta selada define `unlock_success_message` curta e imersiva para o ritual visual/sonoro de ruptura. |
| **Volume & Mix Visual (`evidences`)** | **14 a 18 indícios (≤ 25–30% PDFs puros)** | Priorizar **meios visuais, interativos e multimídia** (`interactive_view`, fotos/pranchas `.webp`, áudios/vídeos/depoimentos). Apenas **3 a 4 documentos curtos** de referência/laudo devem permanecer como PDF puro; demais documentos usam `interactive_view` mantendo o botão opcional `"Ver PDF Original"` e os 5 arquétipos PDF no Dossiê Imprimível. |
| **Candidatos à Prova-Chave** | **4 a 6 evidências** | Marcar `is_alibi_breaker_candidate: true` em **4 a 6 provas espalhadas pelas pastas** (nunca apenas na prova correta!), para que a pergunta 3 do Veredito exija discernimento real. |
| **Dicas (`hints`)** | **9 dicas** (`3` por pasta selada) | Escala fixa em 3 níveis: Nível I (`-50`), Nível II (`-100`) e Nível III Emergencial (`-250`). |

---

## 3. Metodologia Anti-Furo & Lei Suprema Anti-Entrega

### 3.1 Engenharia Reversa + Auditoria "Advogado de Defesa"
1. **Verdade Absoluta Primeiro (`truth-matrix.md`):** Defina minuto a minuto o que ocorreu (vítima, culpado, motivo, arma/método, cronologia exata e o erro fatal que destrói o álibi).
2. **Pistas Falsas Honestas (4 Inocentes Fortes):** Cada um dos 4 suspeitos inocentes **deve** ter um crime, fraude ou segredo menor real — motivo concreto para mentir, esconder provas ou ter atrito com a vítima. Nenhum inocente pode parecer "figurante inofensivo".
3. **Eliminação Ativa por Cruzamento (Mínimo 2 Provas):** Um suspeito inocente **nunca** deve ser descartado por uma nota pronta do escrivão ou do perito. O jogador precisa cruzar **pelo menos 2 evidências** para eliminá-lo (ex.: propriedade química no Laudo + reação física na Acareação; janela de tempo na Perícia + registro de portaria/pedágio).
4. **Teste do Advogado de Defesa:** Antes de gerar PDFs ou áudios, tente defender o culpado em tribunal e incriminar cada inocente usando todas as evidências. Deve existir **uma única explicação** 100% coerente com todas as provas físicas e temporais.

### 3.2 Lei Suprema Anti-Entrega (*Zero Smoking-Gun Giveaway*)
> **Princípio de Ouro:** Documentos, áudios e vídeos registram **fatos físicos, químicos, contábeis e temporais brutos** — **JAMAIS conclusões policiais ou acusações prontas**. Quem liga A + B + C é a mente do jogador.

- **Proibido na Pasta Final (Pasta 04) e em Depoimentos-Chave:**
  - Nunca escrever uma "confissão pronta" ou denúncia assinada nomeando diretamente o culpado (ex.: *"Fulano me matou / Fulano forjou o documento"*).
  - Nunca colocar notas editoriais conclusivas como *"desmentindo frontalmente o álibi de X"*, *"descartando Y"*, *"NÃO é veneno"* ou carimbos como `"PROVA CABAL"`.
  - Na Pasta 04, prefira **anotações técnicas anônimas/cifradas** combinadas com um **registro institucional/financeiro multi-oficiais** (envolvendo vários nomes em igualdade formal), mantendo pelo menos **2 suspeitos fortes** até o cruzamento final com provas das Pastas 01–03.
- **Neutralidade Estrita de Metadados de Interface:**
  - `summary`, `title`, `caption` e `stamp_text` devem descrever **o que o documento/mídia é**, nunca **o que ele prova**.
  - `interrogation_notes` nos dossiês de suspeitos nunca podem apontar unilateralmente para o culpado.

---

## 4. Engenharia de Charadas & Senhas (Curva Progressiva Sem Chute)

### 4.1 Regras Obrigatórias para Todas as Senhas
1. **Grafo Acíclico Rigoroso (DAG):** A senha da Pasta `N` deve ser 100% dedutível **exclusivamente** a partir das pastas abertas antes dela (`is_initial` ou pastas anteriores).
2. **Proibição de Chutes por Vocabulário:** O texto da charada (`lock_prompt`) jamais pode entregar substantivos/adjetivos óbvios da resposta (ex.: chamar veneno de *"pó branco contra ratos"* se a resposta for `ARSENICUM`), nem os documentos podem trazer notas do escrivão entregando a mecânica (ex.: *"lidas as iniciais..."*, *"Ver cálculo"*).
3. **Camada de Transformação Obrigatória por Etapa:**
   - **Pasta 02 (Auditoria + Conversão):** exige auditar uma tabela com múltiplos distratores (incluindo pelo menos 1 anomalia falsa que se anula ou pertence a outro crime), aplicar uma **conversão de unidade/moeda/dosagem/fuso** e responder um **código composto** (`TERMO + NÚMERO`, ex.: `ARSENICUM 2`), **rejeitando o termo isolado** sem o cálculo.
   - **Pasta 03 (Decodificação Cruzada entre 2 Documentos):** exige abrir dois documentos em paralelo (com apoio do Diário Flutuante) para mapear metáforas, símbolos, códigos telefônicos/pager/T9, ordenação litúrgica/cronológica ou grades sem entregar os rótulos literais no texto-alvo.
   - **Pasta 04 (Cruzamento Multimídia + Cálculo/Cifra Final):** exige combinar um achado de **áudio ou vídeo** com um documento tabular/histórico/espacial e realizar conversão/cálculo real (ex.: algarismos romanos cruzados entre 2 documentos, deslocamento de Horário de Verão no CFTV, código hexadecimal/bancário).
4. **Compatibilidade e Generosidade Justa com `normalizeAnswer()`:**
   - Lembre-se que `normalizeAnswer()` remove acentos, pontuação, espaços e hífens e converte para minúsculas (`"Arsênico 2"` → `"arsenico2"`).
   - Cadastre em `unlock_answers` todas as variações legítimas da mesma dedução correta (latim/português, número arábico/romano, formato curto/completo) para nunca punir um jogador que chegou à dedução certa.
5. **Vocabulário & Placeholder Fiel à Era:**
   - Nunca usar exemplos anacrônicos em `unlock_placeholder` ou `lock_prompt`; usar `presentation_overrides` no manifesto quando o caso exigir terminologia específica.

---

## 5. Política Oficial de Dicas em 3 Níveis por Pasta (Escala `-50 / -100 / -250`)

Cada pasta trancada deve possuir exatamente **3 dicas sequenciais** vinculadas à pasta imediatamente anterior (`folder_id` que precisa estar aberta para liberá-las):

| Ordem (`order`) | Penalidade (`penalty_points`) | Papel Narrativo | Regra Anti-Spoiler |
| :---: | :---: | :--- | :--- |
| **1 (Nota / Pista I)** | `50` | **Onde olhar:** indica quais 2 documentos/mídias cruzar e qual regra/tabela observar. | **PROIBIDO** revelar método completo ou resposta literal. |
| **2 (Nota / Pista II)** | `100` | **Como resolver:** explica passo a passo a conversão, ordenação ou comparação necessária. | **PROIBIDO** conter a senha literal ou qualquer variação de `unlock_answers`. |
| **3 (Emergencial)** | `250` | **Quebra-Lacre Emergencial:** destrava apenas após Níveis 1 e 2, com aviso severo na UI; entrega a resposta direta para evitar travamento definitivo. | Na última pasta, pode resumir *quais documentos cruzar* para o Veredito, ainda sem dizer diretamente *"acuse Fulano"*. |

---

## 6. Arsenal Multimídia, Coerência Histórica & Padrão Editorial

### 6.1 Coerência Histórica por Era (`type` dentro das pastas)

| Tipo (`type`) | Eras Permitidas | Formato / Requisitos | Uso Ideal no Caso |
| :--- | :--- | :--- | :--- |
| `document` | Todas (`antiquity`, `medieval`, `contemporary`) | `.pdf` gerado via `documents.json` | Laudos, autos, cartas, extratos, livros-razão, recortes de imprensa, fax, atas e tickets. |
| `photo` | Todas | `.webp` otimizado (`<= 1600px`) | Plantas arquitetônicas, fotografias forenses, pranchas periciais, mapas e diagramas para inspeção no Lightbox. |
| `audio` | Todas | `.mp3` + `transcript` `[MM:SS]` | Ligações 190, transmissões de rádio, fitas K7/microcassete, secretária eletrônica, escutas telefônicas. |
| `video` | **Exclusivo `contemporary` (Anos 90–2000)** | `.webm` ou `.mp4` + `poster_storage_path` + `transcript` `[MM:SS]` | CFTV de corredor/elevador/cofre, fitas VHS/Hi8 apreendidas. **Bloqueado por Zod dentro de pastas em `antiquity` e `medieval`.** *(Obs.: o vídeo do `preamble` é recurso cinematográfico de abertura, permitido em todas as eras.)* |
| `testimony` | Todas (**padrão em `antiquity` e `medieval`**) | `.mp3` + `testimony_scenes` (`start_seconds`, `image_storage_path`, `caption`) + `transcript` `[MM:SS]` | Depoimentos falados com quadros ilustrados sincronizados (*Reconstituição Visual do Relato*), sem anacronismo de câmera. |
| `record` | Todas | `.pdf` ou `.webp` | Fichas cadastrais, prontuários, logs tabulares ou registros portuários/civis. |

### 6.2 Sincronia Exata de Áudio, Vídeo e Transcrições `[MM:SS]`
- Toda evidência `audio`, `video` ou `testimony` deve usar timestamps `[MM:SS]` no início de cada fala:
  ```text
  [00:00] Operador 190: Emergência Polícia Militar, qual a sua ocorrência?
  [00:07] Testemunha: Estou no 23º andar da Paulista, houve um acidente na cabine de som!
  ```
- **Regra de Precisão Acústica:** Ao sintetizar áudios (ex.: via Edge-TTS com vozes distintas e estáveis como `pt-BR-AntonioNeural`, `pt-BR-FranciscaNeural`, `pt-PT-DuarteNeural`, `pt-PT-RaquelNeural`), **sempre** medir a duração real de cada faixa (`mutagen.mp3` ou `ffprobe`) antes de gravar `duration_seconds`, `testimony_scenes[].start_seconds` e os timestamps `[MM:SS]` no `case.manifest.json`. Jamais chutar tempos no olho.
- **Vídeos CFTV/VHS (Contemporânea) & Prólogos:** manter cada `.webm` abaixo de ~10–15 MB (VP8/VP9 + Opus, 1280×720) para carregamento rápido via Signed URL do Supabase Storage (suporte nativo a HTTP 206 Range).

### 6.4 Evidências Visuais & Interativas (`interactive_view` — Padrão Obrigatório)
Para eliminar o cansaço de leitura em PDFs sequenciais, **pelo menos 70–80% das evidências de um caso** devem ser consumidas como peças visuais, táteis, auditivas ou audiovisuais, declarando `interactive_view` em `case.manifest.json` (mantendo o PDF original como fallback acessível via botão `"Ver PDF Original"`):

| `kind` | Estéticas / Variantes | Uso Recomendado | Regra Anti-Spoiler |
| :--- | :--- | :--- | :--- |
| **`scene_hotspots`** | Cena pericial dedicada (`image_storage_path` `.webp`) ou planta existente (`ev.signed_url`) | `DOC-01` (Cena do crime clicável com 5+ vestígios) e `IMG-01` (Planta/Mapa clicável com rotas e linhas de visão). | **Inspecionar a imagem gerada antes de fixar `(x_percent, y_percent)`**; jamais citar segredos de pastas trancadas nos detalhes dos pins iniciais. |
| **`flippable_artifact`** | `parchment_folio`, `wax_letter`, `thermal_fax`, `receipt_stub`, `carbon_copy` | Artefatos físicos frente-e-verso com giro 3D: salvo-condutos, cartas com lacre, cupons fiscais, faxes com anotação no verso, fólios e recibos carbonados. | Na Pasta 04 (`DOC-11`), manter o verso 100% livre de entrega nominal do culpado. |
| **`interactive_ledger`** | `medieval_ledger`, `stone_tablets`, `cash_register`, `crt_terminal` | Tabelas de auditoria com marcação `Confere / Anomalia`, busca por linha, barras proporcionais de duração (`duration_bar_percent`), lápides clicáveis e **auxiliar manual neutro** (`oz_to_dr`, `cr_to_brl`, `roman_ref`). | O auxiliar jamais valida respostas nem entrega qual linha está errada; é apenas ferramenta neutra. |
| **`reorderable_strips`** | `parchment_strips`, `vhs_cards` | Enigmas de ordenação (ex.: tiras de versos, fichas de acervo, extratos cronológicos) com arraste e botões `▲ / ▼` + visor neutro da sequência atual. | Jamais embutir a ordem correta ou validação automática no cliente; proibido incluir rótulos literais proibidos pela charada. |
| **`interactive_clipping`** | `medieval_chronicle`, `newspaper_90s` | Recortes de jornal, editais, proclamações e atas em colunas clicáveis com **Marca-Texto** e botão `+ Diário`. | Manter múltiplos suspeitos/fatos em igualdade formal para exigir cruzamento. |

### 6.5 Fábrica de PDFs A4 (`documents.json`) & Inspeção Visual Obrigatória
Nunca renderize documentos textuais longos em geradores de imagem. Utilize os **5 arquétipos vetoriais nativos** (todos obrigatórios em cada caso completo):
1. **`official-report`:** Boletins de ocorrência, laudos do IML/periciais, autos inquisitoriais, tábuas magistratuais.
2. **`ledger-receipt`:** Extratos bancários, contas telefônicas, logs de catraca, livros de botica, inventários (`ledger_rows`).
3. **`correspondence`:** Cartas pessoais, fax térmicos, e-mails/memorandos internos, missivas seladas, preces manuscritas.
4. **`press-clipping`:** Recortes de jornal em 2 colunas com manchete, editais capitulares, proclamações públicas.
5. **`ticket-stub`:** Tickets curtos com serial/autenticação — pedágios, estacionamentos, cartões de embarque, salvo-condutos, tésseras.

**Regras Visuais de Qualidade dos PDFs:**
- **Estética de Época Full-Bleed:** em `medieval` e `antiquity`, o fundo de pergaminho/papiro deve preencher 100% da folha A4 (`@page { margin: 0 }`) com molduras e selos vetoriais de época; em `contemporary`, estética limpa de ofício/formulário contínuo/jornal anos 90.
- **Regra da Folha Única Limpa:** após rodar `npm run render:pdfs -- <slug>`, **inspecione visualmente os PDFs gerados** (via leitura direta do PDF) garantindo que nenhum documento curto transborde apenas a linha de assinatura/selo para uma página 2 vazia.
- **Anti-Spoiler Físico do Dossiê Inicial Imprimível:** compilado automaticamente por `npm run render:pdfs -- <slug>` contendo **estritamente** os documentos das pastas com `is_initial: true`.

---

## 7. Integração com o Terminal, UX, Telemetria & Replay

- **Pouso Pós-Prólogo:** ao concluir o vídeo do Prólogo (`preamble`), o jogador cai automaticamente no **Quadro & Cronologia / Tábua de Indícios**. Por isso, **sempre** preencha `in_world_date` e `origin_label` em todas as evidências para popular a régua cronológica e os cartões.
- **Diário Flutuante (`Alt+D`):** redija charadas que recompensem o jogador por abrir o Diário ao lado de um PDF/áudio para anotar cálculos, horários ou letras.
- **Leitura Automática & Contadores `X/Y`:** o Terminal marca automaticamente cada evidência aberta como `reviewed` (atualizando o contador da pasta e o filtro `Pendentes`), preservando `starred` (`★ Pista-Chave`) e `ruled_out` (`Descartada`).
- **Efeitos Sonoros & Visuais de Lacre:** o `UnlockFolderDialog` reproduz automaticamente animação e SFX específicos da era ao acertar ou errar uma senha — capriche no texto curto de `unlock_success_message` para brilhar durante o ritual de ruptura.
- **Autópsia da Investigação & Ranking Justo:** escolha `key_evidence_id` de forma inequívoca (a prova que destrói o álibi do culpado); o motor calcula automaticamente perfil forense, percentil, curiosidades personalizadas, armadilha mais votada e suporte a *Modo Sala / Rejogar* sem contaminar o placar oficial.

---

## 8. Checklist Obrigatório de Testes, Validação & Publicação

Nenhum caso pode ser marcado como concluído sem passar integralmente pelas 5 etapas abaixo:

### Etapa 1 — Suíte Automatizada Dedicada (`tests/cases/<slug>-integrity.test.ts`)
Criar testes Vitest validando obrigatoriamente:
1. `validateCaseDirectory('<slug>')` retorna `ok: true` (todos os ativos existem, coerência de era preservada, prólogo presente).
2. Todos os 5 suspeitos possuem os 4 campos de dossiê profundo preenchidos; todos os 5 arquétipos PDF estão cobertos.
3. **Anti-Spoiler Físico:** `selectInitialPrintableDocuments` e `renderUnifiedDossierHtml` contêm exclusivamente documentos da Pasta 01 e zero segredos das Pastas 02–04.
4. **Anti-Spoiler Runtime:** `collectRequiredStoragePaths` e `projectTerminalState` na sessão inicial não assinam nem vazam nada das pastas trancadas ou da solução.
5. **Anti-Entrega & Rigor das Charadas:**
   - Dicas `order <= 2` não contêm nenhuma senha literal; dicas `order === 3` têm `penalty_points === 250`.
   - Respostas parciais/chutes óbvios falham (`matchesFolderUnlockAnswer(...) === false`) e todas as variações válidas passam.
   - Documentos da Pasta 04 e depoimento/mídia chave não nomeiam diretamente o culpado em formato de entrega pronta.
6. **Unicidade do Veredito:** acusar suspeitos inocentes fortes falha (`resolved: false`), e acusar `(culprit_suspect_id, motive_id, key_evidence_id)` encerra de primeira com `1000 pts` e os 3 selos.

### Etapa 2 — Geração, Validação & Inspeção Visual
```bash
npm run render:pdfs -- <slug>
npm run validate:case -- <slug>
```
Inspecionar visualmente os PDFs-chave (e as artes geradas) garantindo qualidade editorial impecável e ausência de quebras órfãs.

### Etapa 3 — Os 4 Portões Oficiais (`AGENTS.md`)
Todos devem sair com código `0`:
```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

### Etapa 4 — Publicação no Supabase & Entitlements
```bash
npm run seed:case -- <slug>
```
Conferir publicação em `public.cases` (`status: 'published'`), capa pública em `public/images/cases/<slug>-cover.jpg` e liberação de acesso para testes do proprietário quando aplicável.

### Etapa 5 — Playtest Visual & Funcional E2E no Navegador
Rodar jornada real completa no navegador (Prólogo em vídeo → Quadro/Tábua → leitura automática `0/X` e filtro `Pendentes` → Diário Flutuante + PDF → erro proposital e acerto com ritual de quebra de lacre → reprodução de áudio/vídeo → Veredito → Relatório Final com `1000 pts` e zero erros de console/HTTP), limpando a conta descartável de teste e restaurando `case_community_stats` antes do commit/deploy em produção.
