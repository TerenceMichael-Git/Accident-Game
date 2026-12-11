/** Pure rules for Accident — no UI, no network. */

export type Grade = "brilliant" | "great" | "good" | "inaccuracy" | "blunder";

export type Row = {
  id: string;
  /** Who guessed. "self" / "peer" on the wire; table mode uses "a" / "b". */
  by: string;
  guess: string;
  dead: number;
  injury: number;
  grade: Grade;
  /** Extra line under Brilliant. Not a higher grade. */
  flourish?: string;
  opening?: string;
};

export type MatchPhase = "secrets" | "live" | "over";

export type Match = {
  phase: MatchPhase;
  selfReady: boolean;
  peerReady: boolean;
  turn: "self" | "peer" | null;
  pendingId: string | null;
  rows: Row[];
  outcome: null | { winner: "self" | "peer" | "draw"; reason: string };
  draw: "none" | "sent" | "got";
};

export type NetMessage =
  | { t: "ready" }
  | { t: "begin" }
  | { t: "guess"; id: string; guess: string }
  | { t: "verdict"; id: string; dead: number; injury: number }
  | { t: "resign" }
  | { t: "draw" }
  | { t: "draw-yes" }
  | { t: "draw-no" };

const OPENINGS: Record<string, string> = {
  "1234": "Standard Line",
  "5678": "Classic Opening",
  "2468": "Even Pattern",
  "1357": "Odd Pattern",
  "0123": "Low Line",
  "9876": "High Line",
  "6789": "Upper Line",
  "0987": "Mirror Line",
};

let codeCache: string[] | null = null;

export function everyCode(): string[] {
  if (codeCache) return codeCache;
  const out: string[] = [];
  for (let a = 0; a < 10; a++) {
    for (let b = 0; b < 10; b++) {
      if (b === a) continue;
      for (let c = 0; c < 10; c++) {
        if (c === a || c === b) continue;
        for (let d = 0; d < 10; d++) {
          if (d === a || d === b || d === c) continue;
          out.push(`${a}${b}${c}${d}`);
        }
      }
    }
  }
  codeCache = out;
  return out;
}

export const TOTAL_CODES = 5040;

export function isValidCode(code: string): boolean {
  return /^[0-9]{4}$/.test(code) && new Set(code).size === 4;
}

/** Dead = right digit, right place. Injury = right digit, wrong place. */
export function feedback(secret: string, guess: string): { dead: number; injury: number } {
  let dead = 0;
  let injury = 0;
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) dead += 1;
    else if (secret.includes(guess[i] ?? "")) injury += 1;
  }
  return { dead, injury };
}

export function narrow(candidates: readonly string[], guess: string, dead: number, injury: number): string[] {
  return candidates.filter((code) => {
    const hit = feedback(code, guess);
    return hit.dead === dead && hit.injury === injury;
  });
}

export function candidatesFor(rows: readonly Row[], by: string): string[] {
  let list = everyCode();
  for (const row of rows) {
    if (row.by !== by) continue;
    list = narrow(list, row.guess, row.dead, row.injury);
  }
  return list;
}

export type DigitMark = "open" | "out" | "in";

export function digitMarks(candidates: readonly string[]): DigitMark[] {
  return Array.from({ length: 10 }, (_, digit) => {
    const ch = String(digit);
    let hits = 0;
    for (const code of candidates) if (code.includes(ch)) hits += 1;
    if (candidates.length > 0 && hits === 0) return "out";
    if (candidates.length > 0 && hits === candidates.length) return "in";
    return "open";
  });
}

export function gradeGuess(input: {
  guess: string;
  before: readonly string[];
  after: readonly string[];
  dead: number;
  injury: number;
  earlier: readonly string[];
}): Grade {
  const { guess, before, after, dead, injury, earlier } = input;
  if (earlier.includes(guess)) return "blunder";
  const alive = new Set<string>();
  for (const code of before) for (const ch of code) alive.add(ch);
  if ([...guess].some((digit) => !alive.has(digit))) return "blunder";

  // Brilliant stays the top mark. A clean wipe of digits is Great, not Brilliant.
  if (dead === 4 || dead >= 3 || injury === 4 || after.length <= 1) return "brilliant";

  const removed = before.length - after.length;
  const ratio = before.length === 0 ? 0 : removed / before.length;
  if (dead === 0 && injury === 0 && ratio >= 0.25) return "great";
  if (dead >= 2 || injury >= 3 || ratio >= 0.45) return "great";
  if (removed > 0 || dead + injury > 0) return "good";
  return "inaccuracy";
}

export function recordVerdict(
  rows: readonly Row[],
  by: string,
  id: string,
  guess: string,
  dead: number,
  injury: number,
): Row[] {
  if (!isValidCode(guess)) return [...rows];
  if (dead < 0 || injury < 0 || dead + injury > 4) return [...rows];
  if (rows.some((row) => row.id === id)) return [...rows];
  const earlier = rows.filter((row) => row.by === by).map((row) => row.guess);
  const before = candidatesFor(rows, by);
  const after = narrow(before, guess, dead, injury);
  const grade = gradeGuess({ guess, before, after, dead, injury, earlier });
  const row: Row = { id, by, guess, dead, injury, grade };
  if (earlier.length === 0 && OPENINGS[guess]) row.opening = OPENINGS[guess];
  if (grade === "brilliant" && dead === 4 && earlier.length === 0) row.flourish = "God Eye";
  else if (grade === "brilliant" && dead === 4) row.flourish = "Solved";
  return [...rows, row];
}

export function freshMatch(): Match {
  return {
    phase: "secrets",
    selfReady: false,
    peerReady: false,
    turn: null,
    pendingId: null,
    rows: [],
    outcome: null,
    draw: "none",
  };
}

export type MatchAction =
  | { type: "ready-self" }
  | { type: "ready-peer" }
  | { type: "begin"; iAmHost: boolean }
  | { type: "stage-guess"; id: string }
  | { type: "verdict"; id: string; guess: string; dead: number; injury: number }
  | { type: "peer-guess"; id: string; guess: string; dead: number; injury: number }
  | { type: "resign-self" }
  | { type: "resign-peer" }
  | { type: "draw-offer" }
  | { type: "draw-incoming" }
  | { type: "draw-accept" }
  | { type: "draw-decline" };

export function reduceMatch(match: Match, action: MatchAction): Match {
  if (match.phase === "over" && action.type !== "ready-self") return match;

  switch (action.type) {
    case "ready-self":
      return { ...match, selfReady: true };
    case "ready-peer":
      return { ...match, peerReady: true };
    case "begin": {
      if (match.phase !== "secrets") return match;
      if (!match.selfReady || !match.peerReady) return match;
      return {
        ...match,
        phase: "live",
        turn: action.iAmHost ? "self" : "peer",
        draw: "none",
      };
    }
    case "stage-guess": {
      if (match.phase !== "live" || match.turn !== "self" || match.pendingId) return match;
      return { ...match, pendingId: action.id };
    }
    case "verdict": {
      if (match.pendingId !== action.id) return match;
      const rows = recordVerdict(match.rows, "self", action.id, action.guess, action.dead, action.injury);
      if (rows === match.rows || rows.length === match.rows.length) {
        return { ...match, pendingId: null };
      }
      if (action.dead === 4) {
        return {
          ...match,
          rows,
          pendingId: null,
          turn: null,
          phase: "over",
          outcome: { winner: "self", reason: "Four dead. Their number is yours." },
        };
      }
      return { ...match, rows, pendingId: null, turn: "peer", draw: "none" };
    }
    case "peer-guess": {
      if (match.phase !== "live" || match.turn !== "peer") return match;
      const rows = recordVerdict(match.rows, "peer", action.id, action.guess, action.dead, action.injury);
      if (rows.length === match.rows.length) return match;
      if (action.dead === 4) {
        return {
          ...match,
          rows,
          turn: null,
          phase: "over",
          outcome: { winner: "peer", reason: "They found your number." },
        };
      }
      return { ...match, rows, turn: "self", draw: "none" };
    }
    case "resign-self":
      if (match.phase !== "live") return match;
      return {
        ...match,
        phase: "over",
        turn: null,
        pendingId: null,
        outcome: { winner: "peer", reason: "You resigned." },
      };
    case "resign-peer":
      if (match.phase !== "live") return match;
      return {
        ...match,
        phase: "over",
        turn: null,
        pendingId: null,
        outcome: { winner: "self", reason: "They resigned." },
      };
    case "draw-offer":
      if (match.phase !== "live" || match.draw === "got") return match;
      return { ...match, draw: "sent" };
    case "draw-incoming":
      if (match.phase !== "live") return match;
      return { ...match, draw: "got" };
    case "draw-accept":
      if (match.phase !== "live") return match;
      return {
        ...match,
        phase: "over",
        turn: null,
        pendingId: null,
        draw: "none",
        outcome: { winner: "draw", reason: "Drawn by agreement." },
      };
    case "draw-decline":
      return { ...match, draw: "none" };
    default:
      return match;
  }
}

export function parseNet(data: unknown): NetMessage | null {
  if (!data || typeof data !== "object") return null;
  const msg = data as Record<string, unknown>;
  switch (msg.t) {
    case "ready":
    case "begin":
    case "resign":
    case "draw":
    case "draw-yes":
    case "draw-no":
      return { t: msg.t };
    case "guess": {
      if (typeof msg.id !== "string" || typeof msg.guess !== "string") return null;
      if (!/^[a-zA-Z0-9]{4,32}$/.test(msg.id) || !isValidCode(msg.guess)) return null;
      return { t: "guess", id: msg.id, guess: msg.guess };
    }
    case "verdict": {
      if (typeof msg.id !== "string" || typeof msg.dead !== "number" || typeof msg.injury !== "number") {
        return null;
      }
      if (!/^[a-zA-Z0-9]{4,32}$/.test(msg.id)) return null;
      if (!Number.isInteger(msg.dead) || !Number.isInteger(msg.injury)) return null;
      if (msg.dead < 0 || msg.injury < 0 || msg.dead + msg.injury > 4) return null;
      return { t: "verdict", id: msg.id, dead: msg.dead, injury: msg.injury };
    }
    default:
      return null;
  }
}

export function newGuessId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function isRoomCode(code: string): boolean {
  return code.length === 4 && [...code].every((ch) => ROOM_ALPHABET.includes(ch));
}

export function roomCode(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => ROOM_ALPHABET[b % ROOM_ALPHABET.length]!).join("");
}

export function peerId(): string {
  return newGuessId();
}

export function searchShare(mine: number, theirs: number): number {
  const total = mine + theirs;
  if (total <= 0) return 0.5;
  return theirs / total;
}
