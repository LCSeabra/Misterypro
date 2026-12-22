# Matriz da Verdade — CASO #001: O Cálice das Completas (Edição Trilha C — Alta Dedução)

> **CONFIDENCIAL (SERVER / AUTORIA ONLY)** — Jamais importar em `src/**`.

## 1. Verdade Absoluta (14 de Outubro de 1347 — Abadia de São Cipriano do Vale)
- **Vítima:** Frei Anselmo de Valença (58 anos), Mestre Iluminador do *Scriptorium*.
- **Culpado Real:** `susp_gilberto` — **Prior Dom Gilberto de Santarém**.
- **Móvel Real:** `mot_bula_reliquia` — Ocultar a falsificação da Bula de Nomeação de 1341 (`MCCCXLI`) e a venda ilícita do Cálice Relicário de ouro de `420g` (`CDXX`) por `900` florins (`CM`), substituído por réplica de cobre de `310g`.
- **Prova Que Derruba o Álibi (`key_evidence_id`):** `ev_testimony_sineiro` (`REL-02`) — Depoimento jurado do sineiro Irmão Tomás + termo físico na aldrava interna da Sacristia. **Sem nomear o culpado**: coloca um vulto encapuzado de hábito escuro com molho pesado de chaves saindo do Scriptorium às **20h52** direto para dentro da **Sacristia**, deixando **azul-ultramarino + cera de mirra** na aldrava interna — derrubando o juramento de Dom Gilberto em `REL-01` (que jurou estar **sozinho e trancado dentro da Sacristia** das 20h00 às 21h00).

## 2. Princípio Anti-Entrega (Zero Confissão Pronta em Documentos)
- **Nenhum documento ou áudio cita o culpado diretamente em contexto incriminador** (`REL-02` e `DOC-11` jamais mencionam "Dom Gilberto").
- **Eliminação dos 4 Inocentes exige cruzamento ativo:**
  1. **`susp_severino` (Boticário):** Tem chave da botica (`DOC-03`), mas saiu pelo Portão Norte às `20h05` e voltou às `21h30` (`DOC-04`); o arsênico decanta em 40 min na goma-arábica (`DOC-09`), impossibilitando preparo prévio antes das 20h05.
  2. **`susp_malaquias` (Cantor-Mor & Tesoureiro):** Suspeito fortíssimo até o Lacre 04 (acesso à Sacristia e velas de mirra em `DOC-06`, co-assinou a ata de 1341 em `DOC-12`, sumiu de `20h20–20h56`, voltou com pó branco). Eliminado cruzando 3 fatos: (a) o pó branco das unhas **efervesceu no vinagre** (`DOC-07`) → carbonato de cal, não arsênico (`DOC-09`); (b) **não tem chave do armário de venenos** (`DOC-03`); (c) não tinha poder para dispensar Anselmo das Completas (`DOC-01` + `DOC-11`).
  3. **`susp_beatriz` (Viúva):** Esteve na escada às `20h38–20h45` sem álibi pronto de rodapé (`DOC-05`). Eliminada cruzando ausência de chave da botica (`DOC-03`), genealogia limpa (`DOC-11`) e o vulto de hábito monástico com chaves entrando na Sacristia (`REL-02`).
  4. **`susp_tomas` (Sineiro):** Arrancou o Fólio CXIV às `21h32`, mas esteve nas cordas do sino no campanário de `20h48` às `21h28` (`DOC-02` / `REL-02`) e sem chave da botica.

## 3. Grafo Acíclico das 3 Charadas Endurecidas (DAG) & Dicas em 3 Níveis
1. **LACRE 02 (`folder_02_sacristia`) — Auditoria com Conversão Onça → Dracma (`DOC-03`):**
   - `1 onça = 8 dracmas`. `Arsenicum Album`: Matinal `2 onças` (`16 dr`) - Assinado `3 dr` = `13 dr`, Aferido `11 dr` → déficit inexplicado de **`2` dracmas** (enquanto Lápis-Lazúli `-3 onças` e Azurita `+3 onças` são troca equivalente).
   - Resposta: **`ARSENICUM 2`** (aceita `ARSENICUM 2`, `ARSENICUM ALBUM 2`, `ARSENICO 2`, `ARSENICO BRANCO 2`; rejeita `ARSENICUM` sem número).
2. **LACRE 03 (`folder_03_pericia_vigilia`) — Acróstico das 7 Horas Sem Nomes Literais (`DOC-02` + `DOC-08`):**
   - `DOC-08` não cita os nomes das horas; exige mapear cada metáfora solar contra `DOC-02` (*Matinas → Prima → Terça → Sexta → Noa → Vésperas → Completas*) → **`VERITAS`**.
3. **LACRE 04 (`folder_04_cripta_bula`) — Epigrafia Romana Cruzada (`REL-02` + `DOC-10` + `DOC-02`):**
   - `REL-02` aponta o Abade do Grande Sino e chaves de São Pedro (`III Abade Dom Gonçalo` em `DOC-10`, data corroída).
   - `DOC-02` informa o ano da Grande Geada: **`MCCLXXXIV`** (`1284`). `DOC-10` soma `X` invernos + `IV` outonos → `1284 + 10 + 4 =` **`1298`** (`1298`, `MCCXCVIII`).
