import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { isRoomCode, roomCode } from "@/lib/accident/engine";
import { Frame } from "@/components/accident/board";
import { LanMatch } from "@/components/accident/lan-match";
import { TableMatch } from "@/components/accident/table-match";

export const Route = createFileRoute("/")({ component: Home });

type Screen =
  | { kind: "menu" }
  | { kind: "create" }
  | { kind: "join" }
  | { kind: "lan"; code: string; name: string; seat: "host" | "guest" }
  | { kind: "table" };

function Home() {
  const [screen, setScreen] = useState<Screen>({ kind: "menu" });
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  if (screen.kind === "lan") {
    return <LanMatch code={screen.code} name={screen.name} seat={screen.seat} onExit={() => setScreen({ kind: "menu" })} />;
  }
  if (screen.kind === "table") {
    return <TableMatch onExit={() => setScreen({ kind: "menu" })} />;
  }

  const cleanName = name.trim().slice(0, 24);
  const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);

  return (
    <Frame showMark={screen.kind !== "menu"}>
      {screen.kind === "menu" ? (
        <div className="flex flex-1 flex-col">
          <p className="text-xs uppercase tracking-widest text-accent">Two seats</p>
          <h1 className="mt-2 font-display text-5xl">Accident</h1>
          <p className="mt-4 max-w-sm text-lg leading-relaxed text-muted">
            Hide four different digits. Guess the other number. First to four Dead wins.
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-line bg-surface px-3 py-3">
              <dt className="text-fg">Dead</dt>
              <dd className="mt-1 text-muted">Right digit, right place.</dd>
            </div>
            <div className="rounded-lg border border-line bg-surface px-3 py-3">
              <dt className="text-fg">Injury</dt>
              <dd className="mt-1 text-muted">Right digit, wrong place.</dd>
            </div>
          </dl>
          <div className="mt-8 grid gap-3">
            <button type="button" onClick={() => setScreen({ kind: "create" })} className="h-12 rounded-lg bg-accent font-medium text-ink">
              Create a room
            </button>
            <button
              type="button"
              onClick={() => setScreen({ kind: "join" })}
              className="h-12 rounded-lg border border-line bg-surface text-fg"
            >
              Join a room
            </button>
            <button type="button" onClick={() => setScreen({ kind: "table" })} className="h-12 rounded-lg border border-line text-fg">
              Play at one table
            </button>
          </div>
          <p className="mt-8 text-sm leading-relaxed text-muted">
            A room finds the two devices, then guesses travel between them. Same Wi-Fi is the cleanest link, on a phone, tablet, or laptop. Your number never leaves your device.
          </p>
        </div>
      ) : null}

      {screen.kind === "create" ? (
        <form
          className="flex flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            if (!cleanName) return;
            setScreen({ kind: "lan", code: roomCode(), name: cleanName, seat: "host" });
          }}
        >
          <button type="button" onClick={() => setScreen({ kind: "menu" })} className="mb-4 self-start text-sm text-muted">
            Back
          </button>
          <h1 className="font-display text-3xl">Create a room</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            You will get a four-character code. The other person joins with it. The handshake needs a network once. After you are linked, the guesses go peer to peer.
          </p>
          <label className="mt-6 text-sm text-muted" htmlFor="host-name">
            Your name
          </label>
          <input
            id="host-name"
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 24))}
            autoComplete="nickname"
            className="mt-2 h-12 rounded-lg border border-line bg-surface px-3 text-fg"
            placeholder="Ada"
          />
          <button type="submit" disabled={!cleanName} className="mt-4 h-12 rounded-lg bg-accent font-medium text-ink disabled:opacity-40">
            Open room
          </button>
          <p className="mt-6 text-sm text-muted">Rooms are for people you trust. There is no referee in the middle.</p>
        </form>
      ) : null}

      {screen.kind === "join" ? (
        <form
          className="flex flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            if (!cleanName || !isRoomCode(cleanCode)) return;
            setScreen({ kind: "lan", code: cleanCode, name: cleanName, seat: "guest" });
          }}
        >
          <button type="button" onClick={() => setScreen({ kind: "menu" })} className="mb-4 self-start text-sm text-muted">
            Back
          </button>
          <h1 className="font-display text-3xl">Join a room</h1>
          <label className="mt-6 text-sm text-muted" htmlFor="guest-name">
            Your name
          </label>
          <input
            id="guest-name"
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 24))}
            autoComplete="nickname"
            className="mt-2 h-12 rounded-lg border border-line bg-surface px-3 text-fg"
            placeholder="Grace"
          />
          <label className="mt-4 text-sm text-muted" htmlFor="room-code">
            Room code
          </label>
          <input
            id="room-code"
            value={cleanCode}
            onChange={(event) => setCode(event.target.value)}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            inputMode="text"
            className="mt-2 h-14 rounded-lg border border-line bg-surface text-center font-display text-2xl tabular tracking-widest text-fg"
            placeholder="ABCD"
          />
          <button
            type="submit"
            disabled={!cleanName || !isRoomCode(cleanCode)}
            className="mt-4 h-12 rounded-lg bg-accent font-medium text-ink disabled:opacity-40"
          >
            Join
          </button>
        </form>
      ) : null}
    </Frame>
  );
}
