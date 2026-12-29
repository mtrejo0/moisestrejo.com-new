const SUITS = ["s", "h", "d", "c"];
const RANK_LABEL = {
  11: "J",
  12: "Q",
  13: "K",
  14: "A",
};
const SUIT_LABEL = { s: "♠", h: "♥", d: "♦", c: "♣" };
const HAND_NAMES = [
  "High card",
  "Pair",
  "Two pair",
  "Three of a kind",
  "Straight",
  "Flush",
  "Full house",
  "Four of a kind",
  "Straight flush",
];

export const START_STACK = 1000;
export const SMALL_BLIND = 10;
export const BIG_BLIND = 20;

export function rankLabel(card) {
  return RANK_LABEL[card.rank] || String(card.rank);
}

export function suitLabel(card) {
  return SUIT_LABEL[card.suit];
}

export function cardLabel(card) {
  return `${rankLabel(card)}${suitLabel(card)}`;
}

export function isRed(card) {
  return card.suit === "h" || card.suit === "d";
}

export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank += 1) {
      deck.push({ rank, suit });
    }
  }
  return deck;
}

export function shuffle(deck, random = Math.random) {
  const cards = deck.map((card) => ({ ...card }));
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function straightHigh(ranks) {
  const unique = [...new Set(ranks)].sort((a, b) => b - a);
  if (unique.includes(14)) unique.push(1);
  let run = 1;
  for (let i = 1; i < unique.length; i += 1) {
    if (unique[i] === unique[i - 1] - 1) {
      run += 1;
      if (run >= 5) return unique[i] + 4;
    } else {
      run = 1;
    }
  }
  return 0;
}

export function evaluateFive(cards) {
  const ranks = cards.map((card) => card.rank).sort((a, b) => b - a);
  const suits = cards.map((card) => card.suit);
  const flush = suits.every((suit) => suit === suits[0]);
  const counts = new Map();
  for (const rank of ranks) counts.set(rank, (counts.get(rank) || 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const straight = straightHigh(ranks);

  if (flush && straight) return [8, straight];
  if (groups[0][1] === 4) return [7, groups[0][0], groups[1][0]];
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return [6, groups[0][0], groups[1][0]];
  }
  if (flush) return [5, ...ranks];
  if (straight) return [4, straight];
  if (groups[0][1] === 3) {
    const kickers = groups.slice(1).map((group) => group[0]);
    return [3, groups[0][0], ...kickers];
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    const highPair = Math.max(groups[0][0], groups[1][0]);
    const lowPair = Math.min(groups[0][0], groups[1][0]);
    return [2, highPair, lowPair, groups[2][0]];
  }
  if (groups[0][1] === 2) {
    const kickers = groups.slice(1).map((group) => group[0]);
    return [1, groups[0][0], ...kickers];
  }
  return [0, ...ranks];
}

export function compareScores(a, b) {
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff) return diff;
  }
  return 0;
}

function combinations(cards, size) {
  const result = [];
  const walk = (start, picked) => {
    if (picked.length === size) {
      result.push(picked.slice());
      return;
    }
    for (let i = start; i < cards.length; i += 1) {
      picked.push(cards[i]);
      walk(i + 1, picked);
      picked.pop();
    }
  };
  walk(0, []);
  return result;
}

export function evaluateHand(cards) {
  if (cards.length < 5) {
    const ranks = cards.map((card) => card.rank).sort((a, b) => b - a);
    const counts = new Map();
    for (const rank of ranks) counts.set(rank, (counts.get(rank) || 0) + 1);
    const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
    if (groups[0]?.[1] === 2) return [1, groups[0][0], ...groups.slice(1).map((g) => g[0])];
    return [0, ...ranks];
  }

  let best = null;
  for (const combo of combinations(cards, 5)) {
    const score = evaluateFive(combo);
    if (!best || compareScores(score, best) > 0) best = score;
  }
  return best;
}

export function handName(score) {
  if (!score) return "No hand yet";
  if (score[0] === 8 && score[1] === 14) return "Royal flush";
  return HAND_NAMES[score[0]] || "High card";
}

function cardKey(card) {
  return `${card.rank}${card.suit}`;
}

function remainingDeck(known) {
  const used = new Set(known.map(cardKey));
  return createDeck().filter((card) => !used.has(cardKey(card)));
}

export function estimateEquity(hole, board, samples = 500, random = Math.random) {
  const known = [...hole, ...board];
  const deck = remainingDeck(known);
  const need = 5 - board.length;
  let wins = 0;
  let ties = 0;

  for (let i = 0; i < samples; i += 1) {
    const pool = deck.slice();
    for (let j = pool.length - 1; j > 0; j -= 1) {
      const k = Math.floor(random() * (j + 1));
      [pool[j], pool[k]] = [pool[k], pool[j]];
    }
    const opp = [pool[0], pool[1]];
    const runout = board.concat(pool.slice(2, 2 + need));
    const mine = evaluateHand(hole.concat(runout));
    const theirs = evaluateHand(opp.concat(runout));
    const cmp = compareScores(mine, theirs);
    if (cmp > 0) wins += 1;
    else if (cmp === 0) ties += 1;
  }

  return (wins + ties / 2) / samples;
}

export function findOuts(hole, board) {
  if (board.length < 3 || board.length > 4) return [];
  const current = evaluateHand(hole.concat(board));
  const outs = [];
  for (const card of remainingDeck([...hole, ...board])) {
    const next = evaluateHand(hole.concat(board, [card]));
    if (next[0] > current[0]) outs.push(card);
  }
  return outs;
}

function streetName(boardLength) {
  if (boardLength === 0) return "preflop";
  if (boardLength === 3) return "flop";
  if (boardLength === 4) return "turn";
  return "river";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function roundChips(value) {
  return Math.max(0, Math.round(value));
}

export function legalActions(state) {
  if (state.phase !== "betting" || state.toAct !== "player") return [];
  const toCall = state.currentBet - state.playerBet;
  const actions = [];
  if (toCall > 0) actions.push({ type: "fold" });
  if (toCall <= 0) actions.push({ type: "check" });
  if (toCall > 0) {
    actions.push({ type: "call", amount: Math.min(toCall, state.playerStack) });
  }

  const canBet = state.playerStack > toCall;
  if (canBet && state.currentBet === 0) {
    const minBet = Math.min(BIG_BLIND, state.playerStack);
    actions.push({ type: "bet", min: minBet, max: state.playerStack });
  }
  if (canBet && state.currentBet > 0) {
    const minRaiseTo = Math.min(
      state.playerStack + state.playerBet,
      state.currentBet + Math.max(state.minRaise, BIG_BLIND),
    );
    const maxRaiseTo = state.playerStack + state.playerBet;
    if (maxRaiseTo > state.currentBet) {
      actions.push({
        type: "raise",
        min: Math.min(minRaiseTo, maxRaiseTo),
        max: maxRaiseTo,
      });
    }
  }
  return actions;
}

function scoreActions(state, equity, pot, toCall) {
  const stack = state.playerStack;
  const scores = [];

  if (toCall > 0) scores.push({ type: "fold", ev: 0, label: "Fold" });

  if (toCall <= 0) {
    scores.push({
      type: "check",
      ev: equity * pot,
      label: "Check",
    });
    if (state.currentBet === 0) {
      const sizes = [
        ...new Set(
          [0.5, 1].map((fraction) =>
            Math.min(stack, Math.max(BIG_BLIND, roundChips(pot * fraction))),
          ),
        ),
      ];
      for (const bet of sizes) {
        if (bet <= 0 || stack <= 0) continue;
        const foldChance = clamp(0.18 + 0.22 * (bet / Math.max(pot, 1)), 0.12, 0.42);
        const calledPot = pot + bet * 2;
        const ev = foldChance * pot + (1 - foldChance) * (equity * calledPot - bet);
        scores.push({
          type: "bet",
          amount: bet,
          ev,
          label: bet === stack ? `Bet all-in ${bet}` : `Bet ${bet}`,
        });
      }
    } else {
      const raiseTo = Math.min(
        stack + state.playerBet,
        Math.max(
          state.currentBet + Math.max(state.minRaise, BIG_BLIND),
          state.currentBet + roundChips(pot * 0.75),
        ),
      );
      const raiseCost = raiseTo - state.playerBet;
      if (raiseCost > 0 && raiseTo > state.currentBet) {
        const foldChance = clamp(0.16 + 0.2 * (raiseCost / Math.max(pot, 1)), 0.1, 0.4);
        const calledPot = pot + raiseCost + Math.max(0, raiseTo - state.botBet);
        const ev =
          foldChance * pot + (1 - foldChance) * (equity * calledPot - raiseCost);
        scores.push({
          type: "raise",
          amount: raiseTo,
          ev,
          label:
            raiseTo === stack + state.playerBet
              ? `Raise all-in to ${raiseTo}`
              : `Raise to ${raiseTo}`,
        });
      }
    }
  } else {
    const callAmount = Math.min(toCall, stack);
    scores.push({
      type: "call",
      amount: callAmount,
      ev: equity * (pot + callAmount) - callAmount,
      label: callAmount === stack ? `Call all-in ${callAmount}` : `Call ${callAmount}`,
    });

    const raiseTo = Math.min(
      stack + state.playerBet,
      Math.max(
        state.currentBet + Math.max(state.minRaise, BIG_BLIND),
        state.currentBet + roundChips(pot * 0.75),
      ),
    );
    const raiseCost = raiseTo - state.playerBet;
    if (raiseCost > callAmount && raiseTo > state.currentBet) {
      const foldChance = clamp(0.16 + 0.2 * (raiseCost / Math.max(pot, 1)), 0.1, 0.4);
      const calledPot = pot + raiseCost + Math.max(0, raiseTo - state.botBet);
      const ev =
        foldChance * pot + (1 - foldChance) * (equity * calledPot - raiseCost);
      scores.push({
        type: "raise",
        amount: raiseTo,
        ev,
        label: raiseTo === stack + state.playerBet ? `Raise all-in to ${raiseTo}` : `Raise to ${raiseTo}`,
      });
    }
  }

  scores.sort((a, b) => b.ev - a.ev);
  return scores;
}

function describeHand(hole) {
  const [a, b] = hole;
  const high = Math.max(a.rank, b.rank);
  const low = Math.min(a.rank, b.rank);
  const suited = a.suit === b.suit;
  const pair = a.rank === b.rank;
  const highName = RANK_LABEL[high] || String(high);
  const lowName = RANK_LABEL[low] || String(low);
  if (pair) return `a pair of ${highName}s`;
  return `${highName}${lowName}${suited ? " suited" : " offsuit"}`;
}

export function advise(state, samples = 700) {
  const hole = state.playerHole;
  const board = state.board;
  const pot = state.pot + state.playerBet + state.botBet;
  const toCall = Math.max(0, state.currentBet - state.playerBet);
  const equity = estimateEquity(hole, board, samples);
  const made = evaluateHand(hole.concat(board));
  const outs = findOuts(hole, board);
  const scores = scoreActions(state, equity, pot, toCall);
  let best = scores[0];
  if (best && best.type === "call" && best.ev < -1 && equity < 0.34) {
    best = scores.find((score) => score.type === "fold") || best;
  }

  const potOdds = toCall > 0 ? toCall / (pot + toCall) : 0;
  const play = best?.type !== "fold";
  const reasons = [];
  const street = streetName(board.length);

  reasons.push(
    `You hold ${cardLabel(hole[0])} ${cardLabel(hole[1])}, ${describeHand(hole)}.`,
  );
  if (board.length >= 3) {
    const boardPair = board.some(
      (card, index) => board.findIndex((other) => other.rank === card.rank) !== index,
    );
    const holeHelps =
      hole.some((card) => board.some((boardCard) => boardCard.rank === card.rank)) ||
      hole[0].rank === hole[1].rank ||
      made[0] >= 4;
    if (boardPair && !holeHelps && made[0] <= 1) {
      reasons.push(
        `Your hole cards are ${describeHand(hole)}. The board is paired, so the best five-card hand right now is ${handName(made).toLowerCase()}, and that pair is on the board.`,
      );
    } else {
      reasons.push(
        `Counting the board, your best five-card hand right now is ${handName(made).toLowerCase()}.`,
      );
    }
  }
  reasons.push(
    `Against a random opposing hand, sampled over likely board runouts, you win about ${Math.round(equity * 100)}% of the time.`,
  );

  if (toCall > 0) {
    reasons.push(
      `Calling ${Math.min(toCall, state.playerStack)} into a pot of ${pot} needs about ${Math.round(potOdds * 100)}% equity to break even if no more betting happens.`,
    );
    if (equity + 0.02 >= potOdds) {
      reasons.push("Your equity is high enough to continue.");
    } else {
      reasons.push("Your equity is short of the price, so continuing is usually a losing call.");
    }
  } else {
    reasons.push("You can check for free, so folding is not required.");
  }

  if (outs.length) {
    const shown = outs.slice(0, 8).map(cardLabel).join(", ");
    reasons.push(
      `${outs.length} unseen card${outs.length === 1 ? "" : "s"} would improve your hand class: ${shown}${outs.length > 8 ? ", …" : ""}.`,
    );
  } else if (board.length === 3 || board.length === 4) {
    reasons.push("No single next card improves your hand class. You are mostly hoping the current hand holds up.");
  }

  if (street === "preflop") {
    reasons.push(
      "You do not hit or draw extra hole cards in Hold'em. After this betting round, the flop adds three community cards.",
    );
  } else if (street === "flop") {
    reasons.push("The next card is the turn, and it comes only after this betting round.");
  } else if (street === "turn") {
    reasons.push("The next card is the river, and it comes only after this betting round.");
  } else {
    reasons.push("No more cards are coming. This decision is only about the showdown price.");
  }

  const alternatives = scores.map((score) => {
    return `${score.label}: estimated ${score.ev >= 0 ? "+" : ""}${score.ev.toFixed(1)} chips.`;
  });

  let headline;
  if (!play) {
    headline = "Do not play. Fold.";
  } else if (best.type === "check") {
    headline = "Play on. Check.";
  } else if (best.type === "call") {
    headline = `Play on. ${best.label}.`;
  } else if (best.type === "bet" || best.type === "raise") {
    headline = `Play on. ${best.label}.`;
  } else {
    headline = best?.label || "Wait";
  }

  return {
    equity,
    potOdds,
    made: handName(made),
    outs,
    best,
    scores,
    headline,
    play,
    reasons,
    alternatives,
    street,
  };
}

function actorName(who) {
  return who === "player" ? "You" : "Bot";
}

function logEvent(state, text, extra = {}) {
  state.handLog = [...(state.handLog || []), { street: state.street || "preflop", text, ...extra }];
}

function addCommitted(state, who, amount) {
  if (who === "player") state.playerCommitted = (state.playerCommitted || 0) + amount;
  else state.botCommitted = (state.botCommitted || 0) + amount;
}

function finishHandLog(state) {
  const entry = {
    handNumber: state.handNumber,
    events: state.handLog || [],
    playerBet: state.playerCommitted || 0,
    botBet: state.botCommitted || 0,
    result: state.message,
  };
  const history = (state.handHistory || []).filter((hand) => hand.handNumber !== state.handNumber);
  state.handHistory = [...history, entry];
}

function postBlind(state, who, amount) {
  const stackKey = who === "player" ? "playerStack" : "botStack";
  const betKey = who === "player" ? "playerBet" : "botBet";
  const paid = Math.min(amount, state[stackKey]);
  state[stackKey] -= paid;
  state[betKey] += paid;
  state.currentBet = Math.max(state.currentBet, state[betKey]);
  addCommitted(state, who, paid);
  return paid;
}

export function createMatch() {
  return {
    playerStack: START_STACK,
    botStack: START_STACK,
    button: "player",
    handNumber: 0,
    phase: "idle",
    handHistory: [],
    handLog: [],
    playerCommitted: 0,
    botCommitted: 0,
    message: "Deal a hand to get two cards and advice.",
  };
}

export function dealHand(match, random = Math.random) {
  if (match.playerStack <= 0 || match.botStack <= 0) {
    return {
      ...match,
      phase: "matchOver",
      message:
        match.playerStack <= 0
          ? "You are out of chips."
          : "The bot is out of chips. You win the match.",
    };
  }

  const deck = shuffle(createDeck(), random);
  const button = match.handNumber === 0 ? "player" : match.button === "player" ? "bot" : "player";
  const state = {
    ...match,
    button,
    handNumber: match.handNumber + 1,
    deck,
    playerHole: [deck[0], deck[2]],
    botHole: [deck[1], deck[3]],
    board: [],
    nextCard: 4,
    pot: 0,
    playerBet: 0,
    botBet: 0,
    currentBet: 0,
    minRaise: BIG_BLIND,
    phase: "betting",
    street: "preflop",
    toAct: button,
    lastAggressor: null,
    acted: { player: false, bot: false },
    revealBot: false,
    winner: null,
    handHistory: match.handHistory || [],
    handLog: [],
    playerCommitted: 0,
    botCommitted: 0,
    message: "",
  };

  const small = button;
  const big = button === "player" ? "bot" : "player";
  const smallPaid = postBlind(state, small, SMALL_BLIND);
  const bigPaid = postBlind(state, big, BIG_BLIND);
  logEvent(
    state,
    `${actorName(small)} ${small === "player" ? "post" : "posts"} the small blind, ${smallPaid}.`,
  );
  logEvent(
    state,
    `${actorName(big)} ${big === "player" ? "post" : "posts"} the big blind, ${bigPaid}.`,
  );
  state.toAct = button;
  state.message = "Preflop. You have two cards.";
  return maybeFinishStreet(state);
}

function returnUncalled(state) {
  if (state.playerBet > state.botBet && state.botStack === 0) {
    const extra = state.playerBet - state.botBet;
    state.playerBet -= extra;
    state.playerStack += extra;
    state.playerCommitted = Math.max(0, (state.playerCommitted || 0) - extra);
    state.currentBet = state.botBet;
    logEvent(state, `Uncalled ${extra} returned to you.`);
  } else if (state.botBet > state.playerBet && state.playerStack === 0) {
    const extra = state.botBet - state.playerBet;
    state.botBet -= extra;
    state.botStack += extra;
    state.botCommitted = Math.max(0, (state.botCommitted || 0) - extra);
    state.currentBet = state.playerBet;
    logEvent(state, `Uncalled ${extra} returned to the bot.`);
  }
}

function bothMatched(state) {
  returnUncalled(state);
  if (state.playerBet !== state.botBet) return false;
  if (state.playerStack === 0 && state.botStack === 0) return true;
  if (state.playerStack === 0 || state.botStack === 0) {
    return state.acted.player && state.acted.bot;
  }
  return state.acted.player && state.acted.bot;
}

function drawBoard(state, count) {
  const board = state.board.slice();
  let nextCard = state.nextCard;
  for (let i = 0; i < count; i += 1) {
    board.push(state.deck[nextCard]);
    nextCard += 1;
  }
  return { board, nextCard };
}

function showdown(state) {
  let board = state.board;
  let nextCard = state.nextCard;
  if (board.length < 5) {
    const drawn = drawBoard(state, 5 - board.length);
    const added = drawn.board.slice(board.length).map(cardLabel).join(" ");
    board = drawn.board;
    nextCard = drawn.nextCard;
    logEvent(state, `Board runs out ${added}.`);
  }
  const pot = state.pot + state.playerBet + state.botBet;
  const mine = evaluateHand(state.playerHole.concat(board));
  const theirs = evaluateHand(state.botHole.concat(board));
  const cmp = compareScores(mine, theirs);
  const next = {
    ...state,
    board,
    nextCard,
    pot,
    playerBet: 0,
    botBet: 0,
    phase: "handOver",
    revealBot: true,
    toAct: null,
  };
  if (cmp > 0) {
    next.playerStack += pot;
    next.winner = "player";
    next.message = `You win ${pot} with ${handName(mine).toLowerCase()}.`;
  } else if (cmp < 0) {
    next.botStack += pot;
    next.winner = "bot";
    next.message = `Bot wins ${pot} with ${handName(theirs).toLowerCase()}.`;
  } else {
    const half = Math.floor(pot / 2);
    next.playerStack += half;
    next.botStack += pot - half;
    next.winner = "split";
    next.message = `Split pot. Both have ${handName(mine).toLowerCase()}.`;
  }
  if (next.playerStack <= 0 || next.botStack <= 0) {
    next.phase = "matchOver";
    next.message +=
      next.playerStack <= 0 ? " You are out of chips." : " The bot is out of chips.";
  }
  logEvent(
    next,
    `Showdown. You have ${cardLabel(next.playerHole[0])} ${cardLabel(next.playerHole[1])}. Bot has ${cardLabel(next.botHole[0])} ${cardLabel(next.botHole[1])}.`,
  );
  logEvent(next, next.message);
  finishHandLog(next);
  return next;
}

function advanceStreet(state) {
  const collected = {
    ...state,
    pot: state.pot + state.playerBet + state.botBet,
    playerBet: 0,
    botBet: 0,
    currentBet: 0,
    minRaise: BIG_BLIND,
    acted: { player: false, bot: false },
    lastAggressor: null,
  };

  if (collected.board.length === 5) return showdown(collected);

  const add = collected.board.length === 0 ? 3 : 1;
  const drawn = drawBoard(collected, add);
  collected.board = drawn.board;
  collected.nextCard = drawn.nextCard;
  collected.street = streetName(collected.board.length);
  collected.toAct = collected.button === "player" ? "bot" : "player";
  collected.message = `${collected.street[0].toUpperCase()}${collected.street.slice(1)}.`;
  const dealt = collected.board.slice(collected.board.length - add).map(cardLabel).join(" ");
  logEvent(
    collected,
    `${collected.message} ${dealt}. Pot ${collected.pot}. You have bet ${collected.playerCommitted || 0}. Bot has bet ${collected.botCommitted || 0}.`,
  );

  if (collected.playerStack === 0 || collected.botStack === 0) {
    return showdown(collected);
  }
  return collected;
}

function maybeFinishStreet(state) {
  if (state.phase !== "betting") return state;
  if (bothMatched(state)) return advanceStreet(state);
  return state;
}

function pay(state, who, amount) {
  const stackKey = who === "player" ? "playerStack" : "botStack";
  const betKey = who === "player" ? "playerBet" : "botBet";
  const paid = Math.min(amount, state[stackKey]);
  state[stackKey] -= paid;
  state[betKey] += paid;
  addCommitted(state, who, paid);
  return paid;
}

export function applyAction(current, action) {
  if (current.phase !== "betting") return current;
  const state = {
    ...current,
    acted: { ...current.acted },
    playerHole: current.playerHole,
    botHole: current.botHole,
    board: current.board,
    handLog: [...(current.handLog || [])],
    handHistory: current.handHistory || [],
  };
  const who = state.toAct;
  const betKey = who === "player" ? "playerBet" : "botBet";
  const stackKey = who === "player" ? "playerStack" : "botStack";
  const toCall = state.currentBet - state[betKey];

  if (action.type === "fold") {
    const pot = state.pot + state.playerBet + state.botBet;
    if (who === "player") state.botStack += pot;
    else state.playerStack += pot;
    state.pot = pot;
    state.playerBet = 0;
    state.botBet = 0;
    state.phase = state.playerStack <= 0 || state.botStack <= 0 ? "matchOver" : "handOver";
    state.revealBot = false;
    state.toAct = null;
    state.winner = who === "player" ? "bot" : "player";
    state.message =
      who === "player" ? `You fold. Bot wins ${pot}.` : `Bot folds. You win ${pot}.`;
    logEvent(state, `${actorName(who)} ${who === "player" ? "fold" : "folds"}.`);
    logEvent(state, state.message);
    finishHandLog(state);
    return state;
  }

  if (action.type === "check") {
    if (toCall > 0) return current;
    state.acted[who] = true;
    state.message = who === "player" ? "You check." : "Bot checks.";
    logEvent(state, state.message);
  } else if (action.type === "call") {
    const paid = pay(state, who, toCall);
    state.acted[who] = true;
    const allIn = state[stackKey] === 0 ? " and is all-in" : "";
    state.message =
      who === "player" ? `You call ${paid}${state.playerStack === 0 ? " and are all-in" : ""}.` : `Bot calls ${paid}${allIn}.`;
    logEvent(
      state,
      `${state.message} Street bets: you ${state.playerBet}, bot ${state.botBet}.`,
    );
  } else if (action.type === "bet" || action.type === "raise") {
    const target = action.amount;
    const need = target - state[betKey];
    if (need <= 0 || need > state[stackKey]) return current;
    const raiseBy = target - state.currentBet;
    const paid = pay(state, who, need);
    if (raiseBy > 0) state.minRaise = Math.max(state.minRaise, raiseBy);
    state.currentBet = Math.max(state.currentBet, state[betKey]);
    state.acted = { player: false, bot: false };
    state.acted[who] = true;
    state.lastAggressor = who;
    const allIn = state[stackKey] === 0;
    if (action.type === "bet") {
      state.message =
        who === "player"
          ? `You bet ${paid}${allIn ? " and are all-in" : ""}.`
          : `Bot bets ${paid}${allIn ? " and is all-in" : ""}.`;
    } else {
      state.message =
        who === "player"
          ? `You raise to ${state.playerBet}, adding ${paid}${allIn ? ", and are all-in" : ""}.`
          : `Bot raises to ${state.botBet}, adding ${paid}${allIn ? ", and is all-in" : ""}.`;
    }
    logEvent(
      state,
      `${state.message} Street bets: you ${state.playerBet}, bot ${state.botBet}.`,
    );
  } else {
    return current;
  }

  state.toAct = who === "player" ? "bot" : "player";
  return maybeFinishStreet(state);
}

export function chooseBotAction(state, random = Math.random) {
  if (state.phase !== "betting" || state.toAct !== "bot") return null;
  const toCall = state.currentBet - state.botBet;
  const pot = state.pot + state.playerBet + state.botBet;
  const equity = estimateEquity(state.botHole, state.board, 220, random);
  const roll = random();

  if (toCall <= 0) {
    if (equity > 0.64 && state.botStack > 0 && roll > 0.25) {
      const amount = Math.min(state.botStack, Math.max(BIG_BLIND, roundChips(pot * 0.6)));
      return { type: "bet", amount: state.botBet + amount };
    }
    if (equity > 0.55 && state.botStack >= BIG_BLIND && roll > 0.7) {
      const amount = Math.min(state.botStack, BIG_BLIND * 2);
      return { type: "bet", amount: state.botBet + amount };
    }
    return { type: "check" };
  }

  const potOdds = toCall / (pot + toCall);
  if (equity + 0.03 < potOdds && equity < 0.42 && roll > 0.12) {
    return { type: "fold" };
  }
  if (equity > 0.72 && state.botStack > toCall && roll > 0.35) {
    const raiseTo = Math.min(
      state.botStack + state.botBet,
      state.currentBet + Math.max(state.minRaise, roundChips(pot * 0.7)),
    );
    if (raiseTo > state.currentBet) return { type: "raise", amount: raiseTo };
  }
  return { type: "call" };
}

export function playBot(state, random = Math.random) {
  const action = chooseBotAction(state, random);
  if (!action) return state;
  return applyAction(state, action);
}
