# Blackjack (recriação) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Blackjack jogável no navegador, em português, recriando o visual e as regras de um jogo Flash antigo, para portfólio.

**Architecture:** Lógica pura em `src/core` (sem DOM, testada com Vitest), separada da interface em `src/ui` (DOM + SVG/CSS) e de um tema de arte em `src/theme` (trocável). `main.ts` liga as duas camadas.

**Tech Stack:** Vite, TypeScript (strict), Vitest, GitHub Pages (via GitHub Actions). Sem framework de UI.

**Spec:** `docs/superpowers/specs/2026-12-11-blackjack-design.md`

## Global Constraints

- Vite + TypeScript puro, sem framework de UI; `tsconfig` com `"strict": true`.
- Todo texto visível ao usuário em português.
- Mesa mostra: "blackjack paga 3 para 2", "seguro paga 2 para 1", "crupiê deverá manter em 17 e pedir em 16".
- Jogador "Juca" começa com 1015 fichas; BOT 5, BOT 4, BOT 2 e BOT 1 com saldos próprios (BOT 1: 971, BOT 2: 871, BOT 4: 1004, BOT 5: 1152); o Juca ocupa o assento 3, não existe BOT 3.
- Fichas: 1, 5, 25, 100, 500, 1000 ("1k"), 5000 ("5k").
- Botões de aposta: "apostar", "aposta anterior", "próxima rodada". Botões de jogada: "pedir", "dobrar" (2x), "manter", "correr", "dividir".
- Ícones de som, informação e fechar no canto superior.
- Nenhum asset copiado do vídeo; arte própria em SVG/CSS dentro de `src/theme`.
- Retrato do Juca: arquivo `src/theme/juca.png` trocável; sem ele, mostra silhueta.
- Regras decididas (calls do plano): 6 baralhos, reembaralha quando restam menos de 25% das cartas; crupiê mantém em qualquer 17 (inclusive soft 17); blackjack natural paga 3:2; vitória 1:1; empate devolve a aposta; seguro custa metade da aposta e paga 2:1; "correr" devolve metade da aposta (só como primeira jogada); dobrar só nas duas primeiras cartas e recebe uma carta; dividir pares de mesmo valor, até 4 mãos, ases divididos recebem uma carta cada; 21 após dividir paga 1:1.

## Review Focus

- Mão com vários ases (A,A,9 = 21 soft; A,A,9,K = 21 hard) tem total correto — Task 2.
- Baralho acaba no meio da rodada: reembaralha sem perder ou duplicar cartas — Task 2.
- Jogador ou bot sem fichas suficientes para dobrar/dividir/seguro: ação indisponível, nunca saldo negativo — Task 4.
- Crupiê com blackjack e jogador com seguro: seguro paga, aposta principal perde — Task 3.
- Juca sem fichas (saldo 0): não consegue apostar; "reiniciar" devolve 1015 — Task 4.
- `localStorage` com valor inválido/negativo: ignora e usa 1015 — Task 4.
- Imagem do retrato ausente: mostra silhueta, sem ícone quebrado — Task 6.

---

### Task 1: Esqueleto do projeto

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `.gitignore`, `.github/workflows/deploy.yml`, `README.md`
- Test: `src/core/smoke.test.ts`

**Interfaces:**
- Produces: scripts `npm run dev`, `npm run build`, `npm test`; `vite.config.ts` com `base: './'`.

- [ ] **Step 1:** `git init` em `/home/user/blackjack-portfolio` (se ainda não for repositório) e `npm create`-free setup manual: instalar `vite`, `typescript`, `vitest` como devDependencies.
- [ ] **Step 2: Write test** `smoke.test.ts` com `it("roda", () => expect(1 + 1).toBe(2))`; rodar `npm test` → PASS.
- [ ] **Step 3:** Workflow de deploy do GitHub Pages que roda `npm ci && npm run build` e publica `dist/`. README com título e "em construção".
- [ ] **Step 4:** Rodar `npm run build` → sucesso, gera `dist/index.html`.
- [ ] **Step 5: Commit** `chore: esqueleto vite + typescript + vitest`.

### Task 2: Cartas, baralho e valor da mão

**Files:**
- Create: `src/core/cards.ts`
- Test: `src/core/cards.test.ts`

**Interfaces:**
- Produces:
  - `type Suit = "paus" | "copas" | "espadas" | "ouros"`; `type Rank = "A"|"2"|…|"10"|"J"|"Q"|"K"`
  - `interface Card { suit: Suit; rank: Rank }`
  - `type Rng = () => number` (0 ≤ n < 1)
  - `class Shoe { constructor(decks: number, rng: Rng); draw(): Card; get remaining(): number; get needsShuffle(): boolean; shuffle(): void }`
  - `handValue(cards: Card[]): { total: number; soft: boolean }`
  - `isBlackjack(cards: Card[]): boolean` (exatamente 2 cartas somando 21)
  - `cardPoints(rank: Rank): number` (figuras 10, A 11)

- [ ] **Step 1: Write failing tests:** `handValue([A,A,9])` → `{total:21, soft:true}`; `[A,A,9,K]` → `{total:21, soft:false}`; `[K,Q,5]` → 25; `isBlackjack([A,K])` true, `[7,7,7]` false; `new Shoe(6, rng)` tem 312 cartas e 24 de cada valor-rank por naipe; comprar todas as cartas e uma a mais não lança erro, reembaralha e `remaining` volta a 311; seed fixa dá ordem reproduzível.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar. Fisher-Yates com `rng`; `needsShuffle` verdadeiro quando `remaining < 25%` do total; `draw()` reembaralha automaticamente se vazio.
- [ ] **Step 4:** Rodar → PASS. **Step 5: Commit** `feat: cartas, baralho e valor da mão`.

### Task 3: Regras e pagamentos

**Files:**
- Create: `src/core/rules.ts`
- Test: `src/core/rules.test.ts`

**Interfaces:**
- Consumes: `Card`, `handValue`, `isBlackjack`.
- Produces:
  - `dealerShouldHit(cards: Card[]): boolean` (true se total ≤ 16)
  - `type Outcome = "blackjack" | "win" | "push" | "lose" | "surrender"`
  - `compare(player: Card[], dealer: Card[], opts: { fromSplit: boolean; surrendered: boolean }): Outcome`
  - `payout(outcome: Outcome, bet: number): number` — retorno total ao jogador (aposta incluída): blackjack `bet*2.5`, win `bet*2`, push `bet`, lose `0`, surrender `bet/2`
  - `insurancePayout(dealerHasBlackjack: boolean, insuranceBet: number): number` — `insuranceBet*3` se há blackjack, senão 0
  - `canSplit(cards: Card[]): boolean` (2 cartas de mesmo valor de pontos), `canDouble(cards: Card[]): boolean` (2 cartas)

- [ ] **Step 1: Write failing tests** com os valores acima: dealer 17 soft mantém (`dealerShouldHit([A,6])` false); 16 pede; blackjack do jogador vs dealer 21 de 3 cartas → blackjack; blackjack de mão dividida (`fromSplit:true`) vale 21 comum → win; ambos blackjack → push; estouro do jogador → lose mesmo se dealer estoura; `payout("blackjack", 10)` = 25; `payout("surrender", 5)` = 2.5; `canSplit([K,Q])` true (mesmo valor).
- [ ] **Step 2:** FAIL → **Step 3:** implementar → **Step 4:** PASS → **Step 5: Commit** `feat: regras e pagamentos`.

### Task 4: Estratégia dos bots e motor da rodada

**Files:**
- Create: `src/core/strategy.ts`, `src/core/game.ts`, `src/core/storage.ts`
- Test: `src/core/strategy.test.ts`, `src/core/game.test.ts`, `src/core/storage.test.ts`

**Interfaces:**
- Consumes: tudo de `cards.ts` e `rules.ts`.
- Produces:
  - `type Action = "pedir" | "manter" | "dobrar" | "dividir" | "correr"`
  - `basicStrategy(hand: Card[], dealerUp: Card, canDouble: boolean, canSplit: boolean): Action` (tabela básica padrão de 6 baralhos; bots nunca usam "correr" nem seguro)
  - `interface Seat { id: string; name: string; balance: number; bet: number; hands: HandState[]; isHuman: boolean }`
  - `class Game { constructor(opts: { rng: Rng; seats?: Seat[] }); phase: "apostas" | "seguro" | "jogadas" | "crupie" | "fim"; placeBet(chip: number): void; clearBet(): void; repeatBet(): void; deal(): void; act(action: Action): void; takeInsurance(accept: boolean): void; nextRound(): void; availableActions(): Action[]; reset(): void; onChange(cb: () => void): void }`
  - `chipsFor(amount: number): number[]` — decompõe em fichas (guloso, maiores primeiro)
  - `loadBalance(): number` / `saveBalance(n: number): void` em `storage.ts` (chave `blackjack.juca.saldo`; valor ausente, não numérico ou ≤ 0 → 1015)

- [ ] **Step 1: Write failing tests:** `chipsFor(1015)` = `[1000, 5, 5, 5]`; `basicStrategy` com 16 vs 10 pede, 11 vs 6 dobra se `canDouble` senão pede, par de 8 divide, 17 mantém, par de 10 mantém; `Game` com `rng` fixa: apostar mais que o saldo lança/ignora; `availableActions()` omite "dobrar"/"dividir" quando saldo < aposta; após `deal()` com dealer mostrando A, fase vira "seguro"; seguro aceito + dealer com blackjack → saldo líquido 0 na rodada; Juca com saldo 0 não consegue `placeBet`, e `reset()` volta a 1015; bots apostam `max(1, round(5% do saldo))` e jogam sozinhos até Juca agir; `loadBalance` com `"abc"`, `"-5"` e `"0"` → 1015; round-trip `saveBalance(500)`.
- [ ] **Step 2:** FAIL → **Step 3:** implementar (a ordem das jogadas é da esquerda para a direita com Juca no centro; bots resolvem suas mãos automaticamente assim que chega a vez deles; saldo do Juca persiste a cada fim de rodada) → **Step 4:** PASS → **Step 5: Commit** `feat: motor da rodada, bots e persistência`.

### Task 5: Mesa e tema visual

**Files:**
- Create: `src/theme/theme.css`, `src/theme/chips.ts`, `src/theme/cards.ts`, `src/ui/table.ts`
- Modify: `index.html`, `src/main.ts`
- Test: `src/ui/table.test.ts` (Vitest com `jsdom`; instalar `jsdom`)

**Interfaces:**
- Consumes: `Game`, `Seat`, `Card`.
- Produces: `chipSvg(value: number): string`; `cardSvg(card: Card | null): string` (`null` = verso); `renderTable(root: HTMLElement, game: Game): void` que (re)desenha tudo a partir do estado do jogo.

- [ ] **Step 1: Write failing test:** após `renderTable`, o DOM contém 5 elementos `[data-seat]` com os nomes "BOT 5", "BOT 4", "Juca", "BOT 2", "BOT 1" e seus saldos, o texto "blackjack paga 3 para 2", "seguro paga 2 para 1" e "crupiê deverá manter em 17 e pedir em 16", e a bandeja com as 7 fichas.
- [ ] **Step 2:** FAIL → **Step 3:** implementar layout fiel ao print (mesa oval verde sobre madeira, crupiê e bandeja no topo, baralho no canto superior direito, bots dispostos em arco, Juca ao centro-baixo) com SVG/CSS próprios; layout responsivo em proporção 7:5 (medida no print) com escala por CSS.
- [ ] **Step 4:** PASS; abrir `npm run dev` e conferir visualmente contra o print. **Step 5: Commit** `feat: mesa e tema visual`.

### Task 6: Interação, animações e acabamento

**Files:**
- Create: `src/ui/controls.ts`, `src/ui/animations.ts`, `src/ui/sound.ts`, `src/theme/juca.png` (opcional), `src/theme/silhouette.svg`
- Modify: `src/ui/table.ts`, `src/main.ts`
- Test: `src/ui/controls.test.ts`

**Interfaces:**
- Consumes: `renderTable`, `Game`.
- Produces: `bindControls(root: HTMLElement, game: Game): void`.

- [ ] **Step 1: Write failing tests:** clicar numa ficha chama `placeBet(valor)`; botões "pedir/dobrar/manter/correr/dividir" ficam `disabled` conforme `availableActions()`; "aposta anterior" chama `repeatBet()`; "próxima rodada" só habilitado na fase "fim"; com saldo 0 aparece botão "reiniciar" que chama `reset()`; `<img>` do retrato com erro de carregamento é trocado pela silhueta.
- [ ] **Step 2:** FAIL → **Step 3:** implementar controles, animações simples de distribuir/virar carta com CSS transitions (respeitando `prefers-reduced-motion`), ícone de som (liga/desliga, sons curtos gerados via Web Audio, sem arquivos externos), ícone de informação (modal com as regras e o crédito), ícone de fechar (volta ao estado de apostas).
- [ ] **Step 4:** PASS; jogar uma rodada completa no navegador (apostar → seguro/jogadas → fim → próxima). **Step 5: Commit** `feat: interação e acabamento`.

### Task 7: README, créditos e publicação

**Files:**
- Modify: `README.md`; Create: `docs/screenshot.png` (captura da tela do jogo)

- [ ] **Step 1:** README em português: o que é, link do jogo publicado, regras implementadas, como rodar (`npm install`, `npm run dev`, `npm test`), estrutura de pastas, nota de que é uma recriação feita a partir de gameplay (sem código ou assets originais), crédito de que o autor atuou no jogo original, e como trocar o retrato e o tema.
- [ ] **Step 2:** `npm test && npm run build` → tudo passa. **Step 3:** captura de tela com Playwright salva em `docs/screenshot.png` e referenciada no README. **Step 4: Commit** `docs: readme, créditos e captura`.
- [ ] **Step 5:** Publicar no GitHub e ativar Pages (ação do autor, pois depende da conta dele).
