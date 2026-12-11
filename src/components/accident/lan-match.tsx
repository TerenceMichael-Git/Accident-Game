import { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { P2PRoom, type PeerInfo } from "@/lib/multiplayer";
import {
  feedback,
  freshMatch,
  isValidCode,
  newGuessId,
  parseNet,
  peerId,
  reduceMatch,
  type Match,
  type NetMessage,
} from "@/lib/accident/engine";
import { CodePad, Frame, MatchBoard } from "./board";

type Seat = "host" | "guest";

export function LanMatch({
  code,
  name,
  seat,
  onExit,
}: {
  code: string;
  name: string;
  seat: Seat;
  onExit: () => void;
}) {
  const [match, setMatch] = useState<Match>(freshMatch);
  const [secret, setSecret] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [peers, setPeers] = useState<PeerInfo[]>([]);
  const [registered, setRegistered] = useState(false);
  const [copied, setCopied] = useState(false);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const matchRef = useRef(match);
  const secretRef = useRef(secret);
  const stagedRef = useRef<{ id: string; guess: string } | null>(null);
  const roomRef = useRef<P2PRoom | null>(null);
  const partnerIdRef = useRef<string | null>(null);
  const beganRef = useRef(false);
  const onNetRef = useRef<(from: string, data: unknown) => void>(() => {});
  const selfId = useState(() => peerId())[0];
  matchRef.current = match;
  secretRef.current = secret;

  const partner = peers.find((peer) => peer.connectionState === "connected") ?? peers[0] ?? null;
  const linked = partner?.connectionState === "connected";
  const partnerId = partner?.id ?? null;
  partnerIdRef.current = partnerId;

  function send(msg: NetMessage, to = partnerIdRef.current) {
    if (!to) return;
    roomRef.current?.send(msg, to);
  }

  onNetRef.current = (from, data) => {
    const msg = parseNet(data);
    if (!msg) return;
    if (msg.t === "ready") {
      setMatch((current) => reduceMatch(current, { type: "ready-peer" }));
      if (seat === "host" && matchRef.current.phase === "live") send({ t: "begin" }, from);
      return;
    }
    if (msg.t === "begin") {
      if (seat === "host") return;
      setMatch((current) => reduceMatch(reduceMatch(current, { type: "ready-peer" }), { type: "begin", iAmHost: false }));
      return;
    }
    if (msg.t === "guess") {
      const mine = secretRef.current;
      const current = matchRef.current;
      if (!mine || current.phase !== "live" || current.turn !== "peer") return;
      const score = feedback(mine, msg.guess);
      send({ t: "verdict", id: msg.id, dead: score.dead, injury: score.injury }, from);
      setMatch((state) =>
        reduceMatch(state, { type: "peer-guess", id: msg.id, guess: msg.guess, dead: score.dead, injury: score.injury }),
      );
      return;
    }
    if (msg.t === "verdict") {
      const staged = stagedRef.current;
      if (!staged || staged.id !== msg.id) return;
      stagedRef.current = null;
      setMatch((state) =>
        reduceMatch(state, { type: "verdict", id: msg.id, guess: staged.guess, dead: msg.dead, injury: msg.injury }),
      );
      return;
    }
    if (msg.t === "resign") {
      setMatch((state) => reduceMatch(state, { type: "resign-peer" }));
      return;
    }
    if (msg.t === "draw") {
      if (matchRef.current.draw === "sent") {
        send({ t: "draw-yes" }, from);
        setMatch((state) => reduceMatch(state, { type: "draw-accept" }));
        return;
      }
      setMatch((state) => reduceMatch(state, { type: "draw-incoming" }));
      return;
    }
    if (msg.t === "draw-yes") {
      setMatch((state) => reduceMatch(state, { type: "draw-accept" }));
      return;
    }
    if (msg.t === "draw-no") setMatch((state) => reduceMatch(state, { type: "draw-decline" }));
  };

  useEffect(() => {
    const room = new P2PRoom({
      room: `accident-${code}`,
      selfId,
      name,
      onPeersChanged: (next) => setPeers(next),
      onConnected: () => setRegistered(true),
      onMessage: (from, data) => onNetRef.current(from, data),
    });
    roomRef.current = room;
    void room.join();
    return () => {
      room.close();
      roomRef.current = null;
    };
  }, [code, name, selfId]);

  useEffect(() => {
    if (!secret || !linked || !partnerId) return;
    roomRef.current?.send({ t: "ready" } satisfies NetMessage, partnerId);
  }, [secret, linked, partnerId]);

  useEffect(() => {
    if (seat !== "host" || beganRef.current || !linked || !partnerId) return;
    if (match.phase !== "secrets" || !match.selfReady || !match.peerReady) return;
    beganRef.current = true;
    roomRef.current?.send({ t: "begin" } satisfies NetMessage, partnerId);
    setMatch((current) => reduceMatch(current, { type: "begin", iAmHost: true }));
  }, [seat, linked, partnerId, match.phase, match.selfReady, match.peerReady]);

  useEffect(() => {
    if (!linked || !partnerId) return;
    const staged = stagedRef.current;
    if (!staged || match.pendingId !== staged.id) return;
    roomRef.current?.send({ t: "guess", id: staged.id, guess: staged.guess }, partnerId);
  }, [linked, partnerId, match.pendingId]);

  function lockSecret() {
    if (!isValidCode(draft)) return;
    setSecret(draft);
    setDraft("");
    setMatch((current) => reduceMatch(current, { type: "ready-self" }));
  }

  function guess(value: string) {
    if (!isValidCode(value) || !partnerId) return;
    const id = newGuessId();
    stagedRef.current = { id, guess: value };
    setMatch((current) => reduceMatch(current, { type: "stage-guess", id }));
    roomRef.current?.send({ t: "guess", id, guess: value }, partnerId);
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  function askExit() {
    if (match.phase === "live") {
      setLeaveAsk(true);
      return;
    }
    onExit();
  }

  const them = partner?.name?.trim() || "Them";
  const link = linkCopy(registered, partner, peers.length > 1);
  const solved = match.rows.find((row) => row.by === "self" && row.dead === 4);

  return (
    <Frame onExit={askExit} exitLabel="Leave">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-accent">Room</p>
          <p className="font-display text-4xl tabular tracking-widest">{code}</p>
        </div>
        <button type="button" onClick={() => void copyCode()} className="mt-1 inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm">
          <Copy className="size-4" aria-hidden />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="text-sm text-fg" aria-live="polite">
        {link.title}
      </p>
      <p className="mt-1 text-sm text-muted">{link.detail}</p>

      {leaveAsk ? (
        <div className="mt-6 rounded-lg border border-line bg-surface px-4 py-4">
          <p className="font-display text-xl">Leave this match?</p>
          <p className="mt-1 text-sm text-muted">The other device will lose the link. Your number stays here.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={onExit} className="h-12 rounded-lg bg-danger font-medium text-fg">
              Leave
            </button>
            <button type="button" onClick={() => setLeaveAsk(false)} className="h-12 rounded-lg border border-line bg-raised">
              Stay
            </button>
          </div>
        </div>
      ) : null}

      {!secret && !leaveAsk ? (
        <div className="mt-8">
          <h1 className="font-display text-3xl">Lock your number</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Four different digits. It never leaves this device. Only guesses, Dead, and Injury travel.
          </p>
          <div className="mt-5">
            <CodePad value={draft} onChange={setDraft} onSubmit={lockSecret} submitLabel="Lock number" />
          </div>
        </div>
      ) : null}

      {secret && match.phase === "secrets" && !leaveAsk ? (
        <div className="mt-8">
          <h1 className="font-display text-3xl">Number locked</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {match.peerReady
              ? seat === "host"
                ? "Both numbers are in. Starting."
                : `Waiting for ${them} to open the match.`
              : `Waiting for ${them} to lock a number.`}
          </p>
          <p className="mt-6 text-sm text-muted">Stay on this page. Reloading drops the match on this device.</p>
        </div>
      ) : null}

      {secret && match.phase !== "secrets" && !leaveAsk ? (
        <div className="mt-6 flex flex-1 flex-col">
          <MatchBoard
            leftLabel={name}
            rightLabel={them}
            leftKey="self"
            rightKey="peer"
            focusKey="self"
            focusLabel="Your field"
            rows={match.rows}
            pendingGuess={match.pendingId ? stagedRef.current?.guess ?? null : null}
            pendingLabel={name}
            canGuess={match.phase === "live" && match.turn === "self" && !match.pendingId && match.draw !== "got"}
            outcome={
              match.outcome
                ? solved
                  ? `${match.outcome.reason} Their number was ${solved.guess}.`
                  : match.outcome.reason
                : null
            }
            draw={match.draw}
            onGuess={guess}
            onResign={() => {
              send({ t: "resign" });
              setMatch((current) => reduceMatch(current, { type: "resign-self" }));
            }}
            onDraw={() => {
              send({ t: "draw" });
              setMatch((current) => reduceMatch(current, { type: "draw-offer" }));
            }}
            onDrawYes={() => {
              send({ t: "draw-yes" });
              setMatch((current) => reduceMatch(current, { type: "draw-accept" }));
            }}
            onDrawNo={() => {
              send({ t: "draw-no" });
              setMatch((current) => reduceMatch(current, { type: "draw-decline" }));
            }}
          />
          <p className="mt-3 text-sm text-muted">
            {match.turn === "self" ? "Your guess." : `${them} is guessing.`} Rooms are for people you trust. The count comes from their device.
          </p>
        </div>
      ) : null}
    </Frame>
  );
}

function linkCopy(registered: boolean, partner: PeerInfo | null, crowded: boolean): { title: string; detail: string } {
  if (crowded && partner) {
    return {
      title: "This room is for two",
      detail: "Extra devices are ignored. Share the code with one person.",
    };
  }
  if (!registered) {
    return {
      title: "Opening the room",
      detail: "The first handshake needs a network so the two devices can find each other. After that, guesses go directly between you.",
    };
  }
  if (!partner) {
    return {
      title: "Waiting for the other device",
      detail: "Read them the code. Same Wi-Fi is the cleanest link. Phone, tablet, and laptop can all join.",
    };
  }
  if (partner.connectionState === "failed") {
    return {
      title: "No direct link",
      detail: "Try the same Wi-Fi, then leave and open a new room.",
    };
  }
  if (partner.connectionState !== "connected") {
    return {
      title: "Finding the other device",
      detail: partner.name ? `${partner.name} is in the room.` : "They joined the room.",
    };
  }
  if (partner.candidateType === "host") {
    return {
      title: "Linked on this network",
      detail: "Guesses go directly between the two devices. Your number stays here.",
    };
  }
  return {
    title: "Linked",
    detail: "Guesses go directly between the two devices. Your number stays here.",
  };
}
