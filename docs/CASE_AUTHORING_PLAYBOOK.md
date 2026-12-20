# docs/CASE_AUTHORING_PLAYBOOK.md — Guia de Autoria e Validação de Casos

> **Nota de Escopo:** Este playbook aplica-se apenas a partir da fase de produção de conteúdo (Marco 7 em diante). Nos Marcos 0–6 da arquitetura comum, utilize exclusivamente a fixture técnica sintética em `cases-data/fixture-dev/`.

## 1. Estrutura Obrigatória de um Caso (`cases-data/<slug>/`)
```text
cases-data/<slug>/
├── truth-matrix.md       # Verdade absoluta, linha do tempo real, álibis e grafo de desbloqueio
├── case.manifest.json    # Manifesto completo validado por CaseBlueprintSchema
├── templates/            # Templates HTML/CSS A4 para compilação de documentos realistas
└── assets/               # Arquivos finais (.pdf, .mp3, .webp) enviados ao bucket privado case-assets
```

## 2. Metodologia Anti-Furo ("Engenharia Reversa + Advogado de Defesa")
1. **Verdade Absoluta Primeiro:** Defina hora a hora o que realmente aconteceu (quem, motivo, método, erro fatal do culpado).
2. **Matriz de Suspeitos (3 a 5 suspeitos):** Cada inocente deve ter um segredo plausível (pista falsa honesta), mas um álibi verificável. Apenas o culpado possui um álibi contradito por uma evidência concreta (`is_alibi_breaker_candidate: true`).
3. **Auditoria de Advogado de Defesa:** Antes de produzir qualquer PDF ou áudio, revisar `truth-matrix.md` tentando provar que o culpado é inocente ou que outro suspeito explica todas as provas igualmente bem. Se houver ambiguidade, corrigir o roteiro.

## 3. Regras de Pastas, Senhas e Anti-Spoiler Físico
- **Grafo Acíclico (DAG):** Toda senha de `unlock_answers` da Pasta `N` deve ser 100% dedutível exclusivamente das evidências contidas nas pastas desbloqueadas antes dela (`is_initial: true` ou pastas anteriores).
- **Compatibilidade com `normalizeAnswer()`:** Prefira senhas inequívocas (placas, códigos numéricos, sobrenomes únicos, datas curtas) e cadastre variações razoáveis em `unlock_answers` (ex.: `["PLK4E21", "PLK-4E21"]`).
- **Dossiê Imprimível Inicial (`printable_dossier_storage_path`):** Deve conter **somente** documentos da(s) pasta(s) com `is_initial: true`. Nunca incluir provas de pastas trancadas no PDF inicial.

## 4. Padrão de Artefatos Multi-Era (HTML/CSS -> PDF + Mídia)
- **Adaptação à Era Histórica:** Defina `"era": "contemporary" | "medieval" | "antiquity"` em `case.manifest.json` (com `presentation_overrides` opcionais). A camada interna de banco/API mantém terminologia canônica, enquanto a interface do jogador e os PDFs assumem automaticamente vocabulário, cargos e estética da era do caso.
- **Documentos via Fábrica HTML/CSS → PDF A4 (`scripts/render-pdfs.ts`):** Defina os documentos em `cases-data/<slug>/documents.json` usando os arquétipos reutilizáveis (`official-report`, `ledger-receipt`, `correspondence`) e rode `npm run render:pdfs -- <slug>`. O script gera todos os PDFs individuais e compila automaticamente o **Dossiê Inicial Imprimível** incluindo **apenas** documentos de pastas `is_initial: true` (barreira anti-spoiler física).
- Nunca renderize blocos longos de texto via geradores de imagem.
- Fotos/ilustrações de evidências e suspeitos: `.webp` otimizado.
- Áudios: `.mp3` com tratamento sonoro da época (telefone/chiado/ambiente ou dramatização acústica) acompanhados obrigatoriamente de `transcript` completo para acessibilidade e leitura no Modo Sala/TV.
- Todo caso só pode ser publicado após passar por `npm run validate:case -- <slug>`.
