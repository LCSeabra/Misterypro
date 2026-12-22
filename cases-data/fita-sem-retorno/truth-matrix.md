# Matriz da Verdade — CASO #002: Fita Sem Retorno (17 de Julho de 1994 — Copacabana, RJ)

> **CONFIDENCIAL (SERVER / AUTORIA ONLY)** — Jamais importar em `src/**`.

## 1. Verdade Absoluta (Domingo, 17 de Julho de 1994 — Final da Copa do Mundo)
- **Local:** *Estrela Vídeo & Cineclube*, Rua Barata Ribeiro, 412 — Copacabana, Rio de Janeiro.
- **Vítima:** **Artur Peixoto** (54 anos), proprietário da locadora e ex-diretor de fotografia.
- **Culpado Real:** `susp_claudio` — **Cláudio Meirelles** (47 anos), Crítico de Cinema da *Folha Carioca* e membro do Conselho de Patrimônio Cultural (`CPC-1988/047`).
- **Motivo Real (`mot_laudo_patrimonial`):** Silenciar a **Fita VHS Sem Rótulo #00** que expunha o pagamento de `R$ 45.000` da *Construtora Atlântico Sul* à sua firma de fachada (*Lumières Assessoria Cultural*) para emitir parecer técnico fraudulento destombando o quarteirão histórico da própria locadora e do Teatro Rex vizinho.
- **Horário & Execução:** Entre **18h52 e 18h59** (durante a disputa de pênaltis Brasil × Itália). Cláudio, amigo íntimo que conhecia a senha do cofre `G-14` e tinha acesso livre à sala de projeção, desferiu um golpe único com a **mão esquerda** (canhoto) usando o troféu maciço de latão (*Festival de Gramado 1983*, 2,4 kg), abriu o cofre sem arrombamento, pegou a fita VHS #00 e fugiu pela porta do beco às **19h00** em ponto.
- **Prova Que Derruba o Álibi (`key_evidence_id`):** `ev_video_hi8_vitrine` (`VID-01`) — Fita Hi8 apreendida na vitrine de demonstração.
  - Em `AUD-02`, Cláudio jura ter deixado a locadora às **18h35** e assistido aos pênaltis em casa.
  - O relógio da câmera Hi8 em `VID-01` estava zerado em `01 JAN 1980 00:14:00`, **mas** o áudio ambiente da TV registra a **defesa de Taffarel no chute de Massaro** em `00:14:08` (`18h57` real, segundo o relato do Bar do Zeca em `DOC-07`). Exatamente **3 minutos depois (`00:17:08` → `19h00` real)**, uma silhueta de costas sai correndo da Sala de Projeção carregando a fita VHS na **mão esquerda** no exato segundo em que um **pager dispara o bipe**.
  - Cruzando `19h00` com a tabela da **Teletrim (`DOC-06`)**, houve um único chamado naquele minuto em Copacabana: assinante **`#472`** (*Redação Cultural · Ramal 204*).
  - Cruzando `Redação Cultural · Ramal 204` e `CPC-1988/047` (`DOC-11`) com o expediente da coluna de cinema no recorte da *Folha Carioca* (`DOC-12`), fecha-se sem margem de dúvida a identidade de **Cláudio Meirelles** — sem que nenhum documento ou vídeo entregue seu nome!

## 2. Eliminação Ativa dos 4 Suspeitos Inocentes (Auditoria Advogado de Defesa)
1. **`susp_helena` (Helena Vasconcelos — Ex-Sócia & Fotógrafa) — INOCENTE:** Invadiu a loja às `18h15` para copiar o inventário do acervo em litígio e discutiu com Artur até `18h28`. **Eliminada por:** `DOC-04` (recibo autenticado no Leme às `18h39`) + `AUD-01` (voz viva de Artur gravando na secretária eletrônica às `18h41`).
2. **`susp_eduardo` (Dr. Eduardo Magalhães — Construtor, Grande Armadilha!) — INOCENTE:** Subornou o parecerista e ofereceu `R$ 180 mil` a Artur (`DOC-05`). **Eliminado por:** `DOC-07` (assinou comandas no Clube Caiçaras na Lagoa às `18h48` e `19h04`, com Mercedes no estacionamento de `16h10` a `19h42`) + `DOC-09` (deslocamento Lagoa→Copacabana exige 18–25 min sob trânsito de final — fisicamente impossível ir e voltar em 16 min).
3. **`susp_renato` (Renato Farias — Atendente Noturno) — INOCENTE:** Desviou `R$ 6` na fita *Chinatown* durante a conversão `CR$ → R$` (`DOC-03`) e arrancou a página de resumo do caixa às `19h18` antes de ligar ao 190. **Eliminado por:** `DOC-07` (garçom e dono do Bar do Zeca confirmam Renato pagando rodada às `18h56` e quebrando copo na defesa de Taffarel às `18h57`).
4. **`susp_marcelo` (Marcelo Coutinho — Cineasta Independente) — INOCENTE:** Devia `R$ 4.200` a Artur e invadiu o beco dos fundos às `19h06` (durante o foguetório) para reaver seus negativos retidos. **Eliminado por:** `DOC-10` (extrato Telerj comprova ligação contínua de 12 minutos da linha fixa de seu apartamento em Botafogo das `18h46` às `18h58`).

## 3. Grafo Acíclico (DAG) das 3 Senhas & 9 Dicas (3 Níveis `-50 / -100 / -250`)
1. **PASTA 01 (`folder_01_cena_caixa`, Inicial):** `DOC-01`, `IMG-01`, `DOC-02` (Mostra de Inverno — Sessões I–VI por diretor), `DOC-03` (Livro-Caixa `CR$ 2.750 = R$ 1,00`), `DOC-04` (Recibo Leme `18h39`), `DOC-05` (Fax Construtora Atlântico Sul).
2. **PASTA 02 (`folder_02_teletrim_clubes`) — Auditoria Plano Real (`DOC-03`):**
   - `1 R$ = CR$ 2.750`. Fita **`CHINATOWN`**: recebeu `CR$ 44.000` (`= R$ 16,00`), registrou `R$ 10,00` → déficit inexplicado de **`6`** reais (enquanto a fita *Laranja Mecânica* tem estorno legítimo assinado de sócio).
   - Senha: **`CHINATOWN 6`** (aceita `CHINATOWN 6`, `CHINATOWN R6`, `CHINATOWN 600`; **rejeita** `CHINATOWN` isolado).
3. **PASTA 03 (`folder_03_pericia_hi8`) — Decodificação da Mostra de Inverno (`AUD-01` + `DOC-02` + `DOC-08`):**
   - `AUD-01` (`[00:36]`) instrui ordenar as 6 fitas reservadas (`DOC-08`, que traz apenas o diretor) pela ordem das Sessões I–VI de `DOC-02` (*I. Billy Wilder, II. Orson Welles, III. Alfred Hitchcock, IV. Martin Scorsese, V. Federico Fellini, VI. Stanley Kubrick*).
   - Iniciais ordenadas: **C**repúsculo dos Deuses (`Wilder`) + **O** Cidadão Kane (`Welles`) + **R**ebecca (`Hitchcock`) + **T**axi Driver (`Scorsese`) + **E** La Nave Va (`Fellini`) + **S**partacus (`Kubrick`) → **`CORTES`**.
4. **PASTA 04 (`folder_04_cofre_imprensa`) — Sincronia Hi8 + Teletrim (`VID-01` + `DOC-07` + `DOC-06`):**
   - `VID-01`: defesa de Taffarel ocorre em `00:14:08` (`18h57` real via `DOC-07`); o bipe do pager na fuga ocorre em `00:17:08` (`+3 min` → **`19h00`** real).
   - `DOC-06`: único pager disparado às `19h00` em Copacabana → assinante **`#472`**.
   - Senha: **`472 1900`** (aceita `472 1900`, `472 19h00`, `472 19:00`, `1900 472`, `19h00 472`, `19:00 472`).
