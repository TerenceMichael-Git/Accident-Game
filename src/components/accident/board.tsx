import { useRef, useState, type ReactNode } from "react";
import { Ban, Circle, CircleMinus, Delete, Lightbulb } from "lucide-react";
import {
  candidatesFor,
  digitMarks,
  isValidCode,
  searchShare,
  type DigitMark,
  type Grade,
  type Row,
} from "@/lib/accident/engine";

const GRADE_LABEL: Record<Grade, string> = {
  brilliant: "Brilliant",
  great: "Great",
  good: "Good",
  inaccuracy: "Inaccuracy",
  blunder: "Blunder",
};

export function Frame({
  children,
  onExit,
  exitLabel = "Back",
  showMark = true,
}: {
  children: ReactNode;
  onExit?: () => void;
  exitLabel?: string;
  showMark?: boolean;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-5">
      {showMark || onExit ? (
        <header className="mb-5 flex items-center justify-between gap-3">
          {showMark ? <p className="font-display text-xl">Accident</p> : <span />}
          {onExit ? (
            <button type="button" onClick={onExit} className="h-11 rounded-lg px-3 text-sm text-muted">
              {exitLabel}
            </button>
          ) : null}
        </header>
      ) : null}
      {children}
    </div>
  );
}

export function GradeMark({ grade, flourish }: { grade: Grade; flourish?: string }) {
  const Icon = grade === "blunder" ? Ban : grade === "inaccuracy" ? CircleMinus : grade === "good" ? Circle : Lightbulb;
  const tone =
    grade === "brilliant" ? "text-accent" : grade === "blunder" ? "text-danger" : grade === "great" ? "text-fg" : "text-muted";
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm ${tone}`}>
      <Icon className={`size-4 ${grade === "brilliant" ? "fill-current" : ""}`} aria-hidden />
      <span>{GRADE_LABEL[grade]}</span>
      {flourish ? <span className="font-display text-base text-accent">{flourish}</span> : null}
    </span>
  );
}

function cellTone(mark: DigitMark): string {
  if (mark === "out") return "text-muted line-through";
  if (mark === "in") return "bg-raised text-accent";
  return "bg-surface text-fg";
}

export function NumberLine({ digits, caption }: { digits: DigitMark[]; caption: string }) {
  return (
    <div>
      <p className="mb-2 text-sm text-muted">{caption}</p>
      <div className="grid grid-cols-10 gap-1" aria-label={caption}>
        {digits.map((mark, digit) => (
          <span
            key={digit}
            className={`flex h-9 items-center justify-center rounded-md text-sm tabular ${cellTone(mark)}`}
          >
            {digit}
          </span>
        ))}
      </div>
    </div>
  );
}

export function PossibilityBar({
  leftLabel,
  rightLabel,
  left,
  right,
}: {
  leftLabel: string;
  rightLabel: string;
  left: number;
  right: number;
}) {
  const share = searchShare(left, right);
  const pct = Math.round(share * 100);
  return (
    <div>
      <div className="mb-2 grid grid-cols-3 items-baseline gap-2 text-sm">
        <p className="min-w-0 truncate">
          <span className="text-muted">{leftLabel} </span>
          <span className="tabular text-fg">{left}</span>
        </p>
        <p className="text-center text-muted">codes left</p>
        <p className="min-w-0 truncate text-right">
          <span className="tabular text-fg">{right}</span>
          <span className="text-muted"> {rightLabel}</span>
        </p>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-raised"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Search balance. A longer brass bar means the left seat has fewer codes left."
      >
        <div className="bar-fill h-full bg-accent transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-sm text-muted">Fewer codes left is the better seat.</p>
    </div>
  );
}

function GuessLine({ guess }: { guess: string }) {
  return <p className="font-display text-2xl tabular tracking-widest">{guess.split("").join(" ")}</p>;
}

export function History({
  rows,
  labelFor,
  pendingGuess,
  pendingLabel,
}: {
  rows: Row[];
  labelFor: (by: string) => string;
  pendingGuess?: string | null;
  pendingLabel?: string;
}) {
  if (rows.length === 0 && !pendingGuess) {
    return <p className="py-6 text-sm text-muted">No guesses yet. The field is all 5,040 codes.</p>;
  }
  return (
    <ol className="divide-y divide-line">
      {rows.map((row) => (
        <li key={row.id} className="py-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm text-muted">{labelFor(row.by)}</p>
            <GuessLine guess={row.guess} />
          </div>
          {row.opening ? <p className="text-right text-sm text-accent">{row.opening}</p> : null}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              <span className="text-muted">Dead </span>
              <span className="tabular">{row.dead}</span>
              <span className="text-muted"> · Injury </span>
              <span className="tabular">{row.injury}</span>
            </p>
            <GradeMark grade={row.grade} flourish={row.flourish} />
          </div>
        </li>
      ))}
      {pendingGuess ? (
        <li className="py-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm text-muted">{pendingLabel}</p>
            <GuessLine guess={pendingGuess} />
          </div>
          <p className="mt-1 text-right text-sm text-muted">Waiting for the count</p>
        </li>
      ) : null}
    </ol>
  );
}

export function CodePad({
  value,
  onChange,
  onSubmit,
  submitLabel,
  disabled,
  marks,
}: {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  submitLabel: string;
  disabled?: boolean;
  marks?: DigitMark[];
}) {
  const valueRef = useRef(value);
  valueRef.current = value;

  function push(digit: string) {
    const current = valueRef.current;
    if (disabled || current.length >= 4 || current.includes(digit)) return;
    const next = current + digit;
    valueRef.current = next;
    onChange(next);
  }
  function pop() {
    const current = valueRef.current;
    if (disabled || current.length === 0) return;
    const next = current.slice(0, -1);
    valueRef.current = next;
    onChange(next);
  }

  const ready = isValidCode(value) && !disabled;
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  function digitKey(digit: string) {
    const used = value.includes(digit);
    const mark = marks?.[Number(digit)] ?? "open";
    return (
      <button
        key={digit}
        type="button"
        disabled={disabled || used}
        onClick={() => push(digit)}
        className={`h-12 rounded-lg bg-surface text-lg tabular disabled:opacity-40 ${
          mark === "out" ? "text-muted line-through" : mark === "in" ? "text-accent" : "text-fg"
        }`}
      >
        {digit}
      </button>
    );
  }

  return (
    <div
      tabIndex={0}
      autoFocus
      className="outline-none"
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          if (ready) onSubmit();
          return;
        }
        if (event.key === "Backspace") {
          event.preventDefault();
          pop();
          return;
        }
        if (/^[0-9]$/.test(event.key)) {
          event.preventDefault();
          push(event.key);
        }
      }}
    >
      <div className="mb-3 grid grid-cols-4 gap-2" aria-label="Four digits">
        {[0, 1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="flex h-14 items-center justify-center rounded-lg border border-line bg-surface font-display text-2xl tabular"
          >
            {value[slot] ?? ""}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {keys.map((digit) => digitKey(digit))}
        <span />
        {digitKey("0")}
        <button
          type="button"
          onClick={pop}
          disabled={disabled || value.length === 0}
          className="h-12 rounded-lg bg-surface text-muted disabled:opacity-40"
          aria-label="Delete digit"
        >
          <Delete className="mx-auto size-5" aria-hidden />
        </button>
      </div>
      <button
        type="button"
        onClick={onSubmit}
        disabled={!ready}
        className="mt-3 h-12 w-full rounded-lg bg-accent font-medium text-ink disabled:opacity-40"
      >
        {submitLabel}
      </button>
    </div>
  );
}

export function MatchBoard({
  leftLabel,
  rightLabel,
  leftKey,
  rightKey,
  focusKey,
  focusLabel,
  rows,
  pendingGuess,
  pendingLabel,
  canGuess,
  outcome,
  draw,
  hold,
  onGuess,
  onResign,
  onDraw,
  onDrawYes,
  onDrawNo,
}: {
  leftLabel: string;
  rightLabel: string;
  leftKey: string;
  rightKey: string;
  focusKey: string;
  focusLabel: string;
  rows: Row[];
  pendingGuess: string | null;
  pendingLabel: string;
  canGuess: boolean;
  outcome: string | null;
  draw: "none" | "sent" | "got";
  hold?: { title: string; body: string; action: string; onAction: () => void } | null;
  onGuess: (guess: string) => void;
  onResign: () => void;
  onDraw: () => void;
  onDrawYes: () => void;
  onDrawNo: () => void;
}) {
  const left = candidatesFor(rows, leftKey);
  const right = candidatesFor(rows, rightKey);
  const focus = focusKey === leftKey ? left : candidatesFor(rows, focusKey);
  const marks = digitMarks(focus);

  return (
    <div className="flex flex-1 flex-col">
      <PossibilityBar leftLabel={leftLabel} rightLabel={rightLabel} left={left.length} right={right.length} />
      <div className="mt-5">
        <NumberLine digits={marks} caption={`${focusLabel} — digits still in play`} />
      </div>
      <div className="mt-4 flex-1">
        <History rows={rows} labelFor={(by) => (by === leftKey ? leftLabel : rightLabel)} pendingGuess={pendingGuess} pendingLabel={pendingLabel} />
      </div>
      <div className="sticky bottom-0 bg-bg pt-3">
        {outcome ? (
          <div className="rounded-lg border border-line bg-surface px-4 py-4">
            <p className="font-display text-2xl">{outcome}</p>
          </div>
        ) : hold ? (
          <div className="rounded-lg border border-line bg-surface px-4 py-4">
            <p className="font-display text-xl">{hold.title}</p>
            <p className="mt-1 text-sm text-muted">{hold.body}</p>
            <button type="button" onClick={hold.onAction} className="mt-3 h-12 w-full rounded-lg bg-accent font-medium text-ink">
              {hold.action}
            </button>
          </div>
        ) : draw === "got" ? (
          <div className="rounded-lg border border-line bg-surface px-4 py-4">
            <p className="font-display text-xl">Draw offered</p>
            <p className="mt-1 text-sm text-muted">Agree, and neither seat wins.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={onDrawYes} className="h-12 rounded-lg bg-accent font-medium text-ink">
                Agree
              </button>
              <button type="button" onClick={onDrawNo} className="h-12 rounded-lg border border-line bg-raised text-fg">
                Play on
              </button>
            </div>
          </div>
        ) : canGuess ? (
          <GuessEntry marks={marks} onGuess={onGuess} />
        ) : (
          <p className="py-4 text-sm text-muted" aria-live="polite">
            {pendingGuess ? "Waiting for the count." : "Waiting for the other guess."}
          </p>
        )}
        {outcome ? null : (
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={onResign} className="h-11 flex-1 rounded-lg text-sm text-danger">
              Resign
            </button>
            <button
              type="button"
              onClick={onDraw}
              disabled={draw === "sent"}
              className="h-11 flex-1 rounded-lg text-sm text-muted disabled:opacity-40"
            >
              {draw === "sent" ? "Draw offered" : "Offer draw"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function GuessEntry({ marks, onGuess }: { marks: DigitMark[]; onGuess: (guess: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <CodePad
      value={value}
      onChange={setValue}
      marks={marks}
      submitLabel="Guess"
      onSubmit={() => {
        if (!isValidCode(value)) return;
        onGuess(value);
        setValue("");
      }}
    />
  );
}