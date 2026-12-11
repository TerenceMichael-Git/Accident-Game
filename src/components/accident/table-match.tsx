import { useState } from "react";
import {
  feedback,
  isValidCode,
  newGuessId,
  recordVerdict,
  type Row,
} from "@/lib/accident/engine";
import { CodePad, Frame, MatchBoard } from "./board";

type Seat = "a" | "b";
type Phase = "secret-a" | "handoff-b" | "secret-b" | "handoff-play" | "live" | "over";

type TableState = {
  phase: Phase;
  secretA: string;
  secretB: string;
  turn: Seat;
  rows: Row[];
  drawFrom: Seat | null;
  drawStep: "none" | "pass" | "answer";
  outcome: null | { winner: Seat | "draw"; reason: string };
};

const initial: TableState = {
  phase: "secret-a",
  secretA: "",
  secretB: "",
  turn: "a",
  rows: [],
  drawFrom: null,
  drawStep: "none",
  outcome: null,
};

const LABEL: Record<Seat, string> = { a: "Player 1", b: "Player 2" };

export function TableMatch({ onExit }: { onExit: () => void }) {
  const [state, setState] = useState<TableState>(initial);
  const [draft, setDraft] = useState("");

  function lockA() {
    if (!isValidCode(draft)) return;
    setState((current) => ({ ...current, secretA: draft, phase: "handoff-b" }));
    setDraft("");
  }

  function lockB() {
    if (!isValidCode(draft)) return;
    setState((current) => ({ ...current, secretB: draft, phase: "handoff-play" }));
    setDraft("");
  }

  function guess(value: string) {
    setState((current) => {
      if (current.phase !== "live" || current.drawFrom) return current;
      if (!isValidCode(value)) return current;
      const by = current.turn;
      const secret = by === "a" ? current.secretB : current.secretA;
      const score = feedback(secret, value);
      const rows = recordVerdict(current.rows, by, newGuessId(), value, score.dead, score.injury);
      if (rows.length === current.rows.length) return current;
      if (score.dead === 4) {
        return {
          ...current,
          rows,
          phase: "over",
          turn: by,
          drawFrom: null,
          drawStep: "none",
          outcome: { winner: by, reason: `${LABEL[by]} found the number.` },
        };
      }
      return { ...current, rows, turn: by === "a" ? "b" : "a", drawFrom: null, drawStep: "none" };
    });
  }

  const otherLabel = LABEL[state.turn === "a" ? "b" : "a"];
  const offering = state.drawStep === "pass" && state.drawFrom ? LABEL[state.drawFrom] : null;

  return (
    <Frame onExit={onExit} exitLabel="Leave">
      {state.phase === "secret-a" || state.phase === "secret-b" ? (
        <SecretStep
          who={state.phase === "secret-a" ? "Player 1" : "Player 2"}
          value={draft}
          onChange={setDraft}
          onSubmit={state.phase === "secret-a" ? lockA : lockB}
        />
      ) : null}

      {state.phase === "handoff-b" ? (
        <Handoff
          title="Pass the device"
          body="Player 1's number is locked on this device. Player 2 should enter next, without having watched."
          action="I'm Player 2"
          onAction={() => setState((current) => ({ ...current, phase: "secret-b" }))}
        />
      ) : null}

      {state.phase === "handoff-play" ? (
        <Handoff
          title="Both numbers are locked"
          body="They stay on this device. Nothing is sent anywhere. Player 1 guesses first."
          action="Begin"
          onAction={() => setState((current) => ({ ...current, phase: "live", turn: "a" }))}
        />
      ) : null}

      {state.phase === "live" || state.phase === "over" ? (
        <div className="flex flex-1 flex-col">
          <p className="mb-4 text-sm text-muted" aria-live="polite">
            {state.phase === "over"
              ? "The table is closed."
              : `${LABEL[state.turn]} to guess. Hand the device across. Both numbers stay hidden.`}
          </p>
          <MatchBoard
            leftLabel="Player 1"
            rightLabel="Player 2"
            leftKey="a"
            rightKey="b"
            focusKey={state.phase === "over" ? "a" : state.turn}
            focusLabel={state.phase === "over" ? "Player 1's field" : `${LABEL[state.turn]}'s field`}
            rows={state.rows}
            pendingGuess={null}
            pendingLabel=""
            canGuess={state.phase === "live" && state.drawStep === "none"}
            outcome={state.outcome ? state.outcome.reason : null}
            draw={state.drawStep === "answer" ? "got" : "none"}
            hold={
              offering
                ? {
                    title: `${offering} offers a draw`,
                    body: `Hand the device to ${otherLabel}. Only they should answer.`,
                    action: "They have the device",
                    onAction: () => setState((current) => ({ ...current, drawStep: "answer" })),
                  }
                : null
            }
            onGuess={guess}
            onResign={() =>
              setState((current) => {
                if (current.phase !== "live") return current;
                const winner = current.turn === "a" ? "b" : "a";
                return {
                  ...current,
                  phase: "over",
                  drawFrom: null,
                  drawStep: "none",
                  outcome: { winner, reason: `${LABEL[current.turn]} resigned.` },
                };
              })
            }
            onDraw={() => setState((current) => ({ ...current, drawFrom: current.turn, drawStep: "pass" }))}
            onDrawYes={() =>
              setState((current) =>
                current.phase !== "live"
                  ? current
                  : {
                      ...current,
                      phase: "over",
                      drawFrom: null,
                      drawStep: "none",
                      outcome: { winner: "draw", reason: "Drawn by agreement." },
                    },
              )
            }
            onDrawNo={() => setState((current) => ({ ...current, drawFrom: null, drawStep: "none" }))}
          />
          {state.phase === "over" ? (
            <div className="mt-4 rounded-lg border border-line bg-surface px-4 py-4 text-sm">
              <p>
                <span className="text-muted">Player 1 wrote </span>
                <span className="tabular tracking-widest">{state.secretA}</span>
              </p>
              <p className="mt-1">
                <span className="text-muted">Player 2 wrote </span>
                <span className="tabular tracking-widest">{state.secretB}</span>
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </Frame>
  );
}

function SecretStep({
  who,
  value,
  onChange,
  onSubmit,
}: {
  who: string;
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-widest text-accent">One table</p>
      <h1 className="mt-2 font-display text-3xl">{who}, lock your number</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Four different digits. The other player should look away. This number is not shown again until the match ends.
      </p>
      <div className="mt-5">
        <CodePad value={value} onChange={onChange} onSubmit={onSubmit} submitLabel="Lock number" />
      </div>
    </div>
  );
}

function Handoff({
  title,
  body,
  action,
  onAction,
}: {
  title: string;
  body: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div>
      <h1 className="font-display text-3xl">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">{body}</p>
      <button type="button" onClick={onAction} className="mt-6 h-12 w-full rounded-lg bg-accent font-medium text-ink">
        {action}
      </button>
    </div>
  );
}
