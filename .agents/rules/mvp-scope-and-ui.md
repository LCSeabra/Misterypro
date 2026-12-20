---
description: Trava de escopo rigoroso para o MVP e padrões de interface para o Terminal da Delegacia e Modo Sala/TV.
---

# Regra de Escopo MVP & UI do Terminal / Modo TV

## 1. Fora de Escopo no MVP (Proibido Implementar Agora)
Mesmo existindo colunas/hooks reservados no banco e nos schemas, **NÃO construir** nenhuma tela, rota ou lógica de negócio para:
- Carrinho de compras interno, checkout próprio ou gerenciamento de Passe de Temporada (vendas ocorrem no checkout externo Kiwify e entram via webhook).
- Telas, rotas ou painéis do **Modo Mestre (RPG)** (`mode = 'gm'` e `gm_layer` ficam apenas como hooks tipados).
- Sincronização Multi-Tela em tempo real via WebSockets, Supabase Realtime ou pareamento por QR Code (`room_code` e `room_sync_enabled` ficam apenas como hooks no banco).
- Criação de narrativa, roteiro ou artefatos artísticos finais de casos reais durante os Marcos 0–6 (usar apenas fixture técnica sintética em `cases-data/fixture-dev/`).

## 2. Padrões Obrigatórios de UI e Modo Sala/TV
- Antes de escrever ou alterar HTML/CSS ou lógica DOM/cliente (modais, formulários, dark mode, players, acessibilidade), consultar a skill `modern-web-guidance`.
- **Modais e Diálogos:** Usar `<dialog>` nativo com `showModal()` para desbloqueio de pastas, confirmação de penalidade de dica e submissão de veredito.
- **Modo Sala / TV (`data-tv-mode="true"`):**
  - Implementado puramente via tokens CSS/layout (sem WebSockets), persistido em `localStorage`.
  - Superfície escura de alto contraste (tema delegacia/investigação), sem fundos brancos ofuscantes em TV.
  - Tipografia escalável legível a 2,5m–3m (`clamp()`), foco de teclado altamente visível e player de áudio fixo com toggle de transcrição ampliada.
- **Autenticação para Sala de Estar:** A tela de login (`/`) deve suportar tanto digitação do **Código OTP de 6 dígitos** (para quem está na TV/notebook lendo o e-mail no celular) quanto clique direto no **Magic Link** (`/auth/callback`).

## 3. Disciplina de Contratos
- Nunca renomear tabelas, colunas, campos JSON ou rotas definidas em `docs/CONTRACTS.md` sem atualizar explicitamente `docs/CONTRACTS.md` e os testes correspondentes.
- Respostas de erro de todas as rotas `/api/**` devem obedecer rigorosamente `{ "error": { "code": "STRING_CODE", "message": "Mensagem em PT-BR" } }`.
