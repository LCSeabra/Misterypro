# Matriz da Verdade — CASO #001: O Cálice das Completas

> **CONFIDENCIAL (SERVER / AUTORIA ONLY)** — Jamais importar em `src/**`.

## 1. Verdade Absoluta (14 de Outubro de 1347 — Abadia de São Cipriano do Vale)
- **Vítima:** Frei Anselmo de Valença (58 anos), Mestre Iluminador do *Scriptorium*.
- **Culpado Real:** `susp_gilberto` — **Prior Dom Gilberto de Santarém**.
- **Móvel Real:** `mot_bula_reliquia` — Ocultar a falsificação da Bula de Nomeação de 1341 (comprovada pela perícia caligráfica de Frei Anselmo) e a venda secreta do verdadeiro Cálice Relicário de ouro de São Cipriano (substituído por uma réplica de cobre 110 g mais leve).
- **Prova Que Derruba o Álibi (`key_evidence_id`):** `ev_testimony_sineiro` (`REL-02`) — Depoimento jurado de Irmão Tomás (sineiro do campanário) + vistoria da Sacristia: desmente frontalmente o juramento de Dom Gilberto (`REL-01`) de que não saiu da Sacristia nem subiu ao *Scriptorium* após as Vésperas (18h30), colocando-o saindo às pressas do *Scriptorium* às **20h52** (reconhecido pela barra púrpura do hábito abacial e pelo molho tríplice de chaves) e confirmando vestígios frescos de **pigmento azul-ultramarino + cera de mirra** na aldrava interna da Sacristia e no punho direito do Prior.

## 2. Cronologia Real dos Fatos
- **03/05/1341:** Morte súbita do antigo Abade; posse de Dom Gilberto amparada por uma bula forjada. No inventário oficial dessa data (`DOC-09`), o Cálice Relicário de ouro pesava **420 gramas**.
- **13/10/1347 (Vésperas):** Dona Beatriz envia missiva selada (`DOC-04`) oferecendo 300 maravedis para que Anselmo suprima o **Fólio CXIV** do *Códice Genealógico da Casa de Alencastro*. Anselmo recusa.
- **14/10/1347 — 16h30:** Dom Gilberto usa sua chave-mestra para retirar **2 dracmas de arsênico branco (*arsenicum album*)** da botica de Frei Severino sem assinar o Livro de Pesos (`DOC-02`).
- **14/10/1347 — 19h15:** Temendo represálias do Prior após confrontá-lo pela manhã, Frei Anselmo esconde dentro da Bíblia do *Scriptorium* o salmo cifrado em acróstico (`DOC-06`), cujas iniciais formam **`VERITAS`**.
- **14/10/1347 — 20h05:** Frei Severino sai pelo Portão Norte sob registro oficial (`DOC-03`, `PORTA-4819`) para atender ao parto no Molar do Rio.
- **14/10/1347 — 20h20:** Frei Anselmo finaliza sua anotação pericial no verso do **Fólio CXIV** (`DOC-08`), inocentando a linhagem de Dona Beatriz e documentando a fraude da Bula de 1341 e a venda do Cálice por 900 florins.
- **14/10/1347 — 20h35–20h42:** Dona Beatriz sobe à porta do *Scriptorium* para suplicar novamente, é dispensada por Anselmo, deixa cair um lenço na escada e retorna em prantos à Capela dos Hóspedes (vista às 20h48 durante todas as Completas).
- **14/10/1347 — 20h45:** Dom Gilberto sobe ao *Scriptorium* trazendo uma vela de **cera de abelha pura com mirra** de seu oratório (`DOC-05`) e um cálice de *hipocrás* limpo como pretexto de paz. Enquanto Anselmo limpa a pena, Gilberto mistura o arsênico branco fresco na **concha de tinta azul-ultramarino**, sabendo que o mestre umedece o pincel nos lábios.
- **14/10/1347 — 20h52:** Dom Gilberto sai apressado do *Scriptorium* rumo à Sacristia; é avistado do campanário por Irmão Tomás sob relâmpago e deixa pigmento azul e cera de mirra na aldrava da Sacristia (`REL-02`).
- **14/10/1347 — 21h00–21h25:** Dom Gilberto conduz o Ofício das Completas no altar diante de 18 monges; Irmão Tomás toca os 12 sinos no campanário; por volta das **21h10**, Frei Anselmo tomba envenenado no *Scriptorium*.
- **14/10/1347 — 21h30:** Frei Severino retorna pelo Portão Norte encharcado de chuva (`DOC-03`).
- **14/10/1347 — 21h32:** Irmão Tomás sobe ao *Scriptorium*, vê o mestre morto e, temendo que Anselmo tivesse denunciado seus contratos falsificados no verso do fólio, arranca o **Fólio CXIV** com estilete e o oculta na Cripta sob a lápide do 3º abade (`1298`).
- **14/10/1347 — 21h35:** O corpo é encontrado; o Visitador Episcopal lacra os autos.

## 3. Grafo Acíclico de Desbloqueio (DAG)
1. **LACRE 01 (`folder_01_scriptorium`, Inicial):** `DOC-01`, `IMG-01`, `DOC-02`, `DOC-03`, `DOC-04`.
2. **LACRE 02 (`folder_02_sacristia`):** Destravado por **`CXIV`** (aceita `CXIV`, `114`, `FOLIO CXIV`, `FOLIO 114`) deduzido de `DOC-01` e `DOC-04`. Contém `REL-01`, `DOC-05`, `DOC-06`.
3. **LACRE 03 (`folder_03_pericia_vigilia`):** Destravado por **`VERITAS`** (acróstico vertical dos 7 versos de `DOC-06`). Contém `DOC-07`, `IMG-02`, `REL-02` (`key_evidence_id`).
4. **LACRE 04 (`folder_04_cripta_bula`):** Destravado por **`1298`** (aceita `1298`, `MCCXCVIII`) revelado por Irmão Tomás em `REL-02`. Contém `DOC-08` e `DOC-09`.

## 4. Auditoria Advogado de Defesa
- **Frei Severino (`susp_severino`):** Inocente — ausente da abadia de 20h05 a 21h30 (`DOC-03`) e o arsênico precipita na goma-arábica fria em 40 min (`DOC-07`), exigindo mistura tardia (~20h45).
- **Dona Beatriz (`susp_beatriz`):** Inocente — sem acesso à botica nem à cera de mirra do Prior; acompanhada na Capela dos Hóspedes de 20h48 a 21h25; sua linhagem estava limpa no Fólio CXIV (`DOC-08`).
- **Irmão Tomás (`susp_tomas`):** Inocente — fisicamente no campanário puxando os sinos de 20h48 a 21h28; seu único delito foi o furto em pânico do fólio após a morte, confessado voluntariamente em `REL-02`.
- **Unicidade de `key_evidence_id`:** Somente `REL-02` contradiz diretamente o juramento de localização de Dom Gilberto (`REL-01`) com prova ocular + vestígio físico na aldrava da Sacristia e no punho do hábito.
