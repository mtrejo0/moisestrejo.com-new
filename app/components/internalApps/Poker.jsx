"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BIG_BLIND,
  advise,
  applyAction,
  createMatch,
  dealHand,
  isRed,
  rankLabel,
  suitLabel,
  legalActions,
  playBot,
} from "./pokerEngine";

function Card({ card, hidden }) {
  if (!card) {
    return (
      <div className="flex h-20 w-14 items-center justify-center rounded-lg border border-dashed border-emerald-200/70 bg-emerald-950/30 text-emerald-100">
        ·
      </div>
    );
  }
  if (hidden) {
    return (
      <div className="flex h-20 w-14 items-center justify-center rounded-lg border border-indigo-300 bg-indigo-800 text-lg text-white shadow">
        ▮
      </div>
    );
  }
  return (
    <div
      className={`flex h-20 w-14 flex-col items-center justify-center rounded-lg border border-slate-200 bg-white font-bold leading-none shadow ${
        isRed(card) ? "text-red-600" : "text-slate-900"
      }`}
    >
      <span className="text-lg">{rankLabel(card)}</span>
      <span className="mt-1 text-xl">{suitLabel(card)}</span>
    </div>
  );
}

function actionAmount(state, type, size) {
  const pot = state.pot + state.playerBet + state.botBet;
  if (type === "bet") {
    const target = Math.min(
      state.playerStack,
      Math.max(BIG_BLIND, Math.round(pot * size)),
    );
    return target;
  }
  const raiseTo = Math.min(
    state.playerStack + state.playerBet,
    Math.max(
      state.currentBet + Math.max(state.minRaise, BIG_BLIND),
      state.currentBet + Math.round(pot * size),
    ),
  );
  return raiseTo;
}

export default function Poker() {
  const [match, setMatch] = useState(() => createMatch());
  const [advice, setAdvice] = useState(null);
  const [thinking, setThinking] = useState(false);

  const playerTurn = match.phase === "betting" && match.toAct === "player";
  const actions = useMemo(
    () => (playerTurn ? legalActions(match) : []),
    [playerTurn, match],
  );

  useEffect(() => {
    if (match.phase !== "betting" || match.toAct !== "bot") return undefined;
    const timer = setTimeout(() => {
      setMatch((current) => {
        if (current.phase !== "betting" || current.toAct !== "bot") return current;
        return playBot(current);
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [match]);

  useEffect(() => {
    if (!playerTurn) {
      setAdvice(null);
      setThinking(false);
      return undefined;
    }
    setThinking(true);
    const snapshot = match;
    const timer = setTimeout(() => {
      setAdvice(advise(snapshot));
      setThinking(false);
    }, 20);
    return () => clearTimeout(timer);
  }, [playerTurn, match]);

  const startHand = () => {
    setAdvice(null);
    setMatch((current) => dealHand(current.phase === "matchOver" ? createMatch() : current));
  };

  const act = (action) => {
    if (!playerTurn) return;
    setMatch((current) => applyAction(current, action));
  };

  const pot = (match.pot || 0) + (match.playerBet || 0) + (match.botBet || 0);
  const canBet = actions.find((action) => action.type === "bet");
  const canRaise = actions.find((action) => action.type === "raise");

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-2 text-3xl font-bold text-slate-800">Poker</h1>
      <p className="mb-6 text-slate-600">
        Heads-up Texas Hold&apos;em. You get two cards, then advice on whether to
        play the hand, fold, check, call, bet, or raise.
      </p>

      <div className="rounded-2xl bg-emerald-800 p-4 text-white shadow-lg sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p>Hand {match.handNumber || 0}</p>
          <p>Pot {pot}</p>
          <p>
            Blinds 10/20 · You {match.playerStack} · Bot {match.botStack}
          </p>
        </div>

        <div className="mb-5">
          <p className="mb-2 text-sm text-emerald-100">Bot</p>
          <div className="flex gap-2">
            <Card card={match.botHole?.[0]} hidden={!match.revealBot} />
            <Card card={match.botHole?.[1]} hidden={!match.revealBot} />
          </div>
        </div>

        <div className="mb-5">
          <p className="mb-2 text-sm text-emerald-100">Board</p>
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3, 4].map((index) => (
              <Card key={index} card={match.board?.[index]} />
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm text-emerald-100">You</p>
          <div className="flex gap-2">
            <Card card={match.playerHole?.[0]} />
            <Card card={match.playerHole?.[1]} />
          </div>
        </div>
      </div>

      <p className="mt-4 text-lg font-semibold text-slate-800">
        {match.phase === "betting" && match.toAct === "bot"
          ? "Bot is deciding…"
          : match.message}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {(match.phase === "idle" ||
          match.phase === "handOver" ||
          match.phase === "matchOver") && (
          <button
            type="button"
            onClick={startHand}
            className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
          >
            {match.phase === "matchOver" ? "New match" : "Deal hand"}
          </button>
        )}
        {actions.some((action) => action.type === "fold") && (
          <button
            type="button"
            onClick={() => act({ type: "fold" })}
            className="rounded-lg bg-slate-700 px-4 py-2 font-semibold text-white hover:bg-slate-800"
          >
            Fold
          </button>
        )}
        {actions.some((action) => action.type === "check") && (
          <button
            type="button"
            onClick={() => act({ type: "check" })}
            className="rounded-lg bg-slate-200 px-4 py-2 font-semibold text-slate-800 hover:bg-slate-300"
          >
            Check
          </button>
        )}
        {actions
          .filter((action) => action.type === "call")
          .map((action) => (
            <button
              key="call"
              type="button"
              onClick={() => act({ type: "call" })}
              className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              {action.amount === match.playerStack ? "Call all-in" : `Call ${action.amount}`}
            </button>
          ))}
        {canBet && (
          <>
            <button
              type="button"
              onClick={() => act({ type: "bet", amount: actionAmount(match, "bet", 0.5) })}
              className="rounded-lg bg-amber-500 px-4 py-2 font-semibold text-white hover:bg-amber-600"
            >
              Bet {actionAmount(match, "bet", 0.5)}
            </button>
            <button
              type="button"
              onClick={() => act({ type: "bet", amount: actionAmount(match, "bet", 1) })}
              className="rounded-lg bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700"
            >
              Bet {actionAmount(match, "bet", 1)}
            </button>
          </>
        )}
        {canRaise && (
          <>
            <button
              type="button"
              onClick={() =>
                act({ type: "raise", amount: actionAmount(match, "raise", 0.75) })
              }
              className="rounded-lg bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700"
            >
              Raise to {actionAmount(match, "raise", 0.75)}
            </button>
            <button
              type="button"
              onClick={() =>
                act({
                  type: "raise",
                  amount: match.playerStack + match.playerBet,
                })
              }
              className="rounded-lg bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700"
            >
              All-in
            </button>
          </>
        )}
      </div>

      {playerTurn && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <h2 className="text-xl font-bold text-slate-800">Advice</h2>
          {thinking || !advice ? (
            <p className="mt-2 text-slate-600">Sampling opponent cards and board runouts…</p>
          ) : (
            <div className="mt-3 space-y-3 text-slate-700">
              <p className="text-lg font-semibold text-slate-900">{advice.headline}</p>
              <p>
                {advice.play
                  ? "Play this hand."
                  : "Do not play this hand."}{" "}
                Hold&apos;em does not let you hit for another hole card.
              </p>
              <ul className="list-disc space-y-2 pl-5">
                {advice.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              <div>
                <h3 className="font-semibold text-slate-800">Action estimates</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {advice.alternatives.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <p className="text-sm text-slate-500">
                The recommendation searches likely hidden cards and future board
                cards, then picks the action with the best estimated chips. It is
                not a guarantee.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
