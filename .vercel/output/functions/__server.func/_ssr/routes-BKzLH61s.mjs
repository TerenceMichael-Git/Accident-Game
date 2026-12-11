import { o as __toESM } from "../_runtime.mjs";
import { K as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Circle, i as Copy, n as Lightbulb, o as CircleMinus, r as Delete, s as Ban } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BKzLH61s.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var OPENINGS = {
	"1234": "Standard Line",
	"5678": "Classic Opening",
	"2468": "Even Pattern",
	"1357": "Odd Pattern",
	"0123": "Low Line",
	"9876": "High Line",
	"6789": "Upper Line",
	"0987": "Mirror Line"
};
var codeCache = null;
function everyCode() {
	if (codeCache) return codeCache;
	const out = [];
	for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) {
		if (b === a) continue;
		for (let c = 0; c < 10; c++) {
			if (c === a || c === b) continue;
			for (let d = 0; d < 10; d++) {
				if (d === a || d === b || d === c) continue;
				out.push(`${a}${b}${c}${d}`);
			}
		}
	}
	codeCache = out;
	return out;
}
function isValidCode(code) {
	return /^[0-9]{4}$/.test(code) && new Set(code).size === 4;
}
/** Dead = right digit, right place. Injury = right digit, wrong place. */
function feedback(secret, guess) {
	let dead = 0;
	let injury = 0;
	for (let i = 0; i < 4; i++) if (guess[i] === secret[i]) dead += 1;
	else if (secret.includes(guess[i] ?? "")) injury += 1;
	return {
		dead,
		injury
	};
}
function narrow(candidates, guess, dead, injury) {
	return candidates.filter((code) => {
		const hit = feedback(code, guess);
		return hit.dead === dead && hit.injury === injury;
	});
}
function candidatesFor(rows, by) {
	let list = everyCode();
	for (const row of rows) {
		if (row.by !== by) continue;
		list = narrow(list, row.guess, row.dead, row.injury);
	}
	return list;
}
function digitMarks(candidates) {
	return Array.from({ length: 10 }, (_, digit) => {
		const ch = String(digit);
		let hits = 0;
		for (const code of candidates) if (code.includes(ch)) hits += 1;
		if (candidates.length > 0 && hits === 0) return "out";
		if (candidates.length > 0 && hits === candidates.length) return "in";
		return "open";
	});
}
function gradeGuess(input) {
	const { guess, before, after, dead, injury, earlier } = input;
	if (earlier.includes(guess)) return "blunder";
	const alive = /* @__PURE__ */ new Set();
	for (const code of before) for (const ch of code) alive.add(ch);
	if ([...guess].some((digit) => !alive.has(digit))) return "blunder";
	if (dead === 4 || dead >= 3 || injury === 4 || after.length <= 1) return "brilliant";
	const removed = before.length - after.length;
	const ratio = before.length === 0 ? 0 : removed / before.length;
	if (dead === 0 && injury === 0 && ratio >= .25) return "great";
	if (dead >= 2 || injury >= 3 || ratio >= .45) return "great";
	if (removed > 0 || dead + injury > 0) return "good";
	return "inaccuracy";
}
function recordVerdict(rows, by, id, guess, dead, injury) {
	if (!isValidCode(guess)) return [...rows];
	if (dead < 0 || injury < 0 || dead + injury > 4) return [...rows];
	if (rows.some((row) => row.id === id)) return [...rows];
	const earlier = rows.filter((row) => row.by === by).map((row) => row.guess);
	const before = candidatesFor(rows, by);
	const grade = gradeGuess({
		guess,
		before,
		after: narrow(before, guess, dead, injury),
		dead,
		injury,
		earlier
	});
	const row = {
		id,
		by,
		guess,
		dead,
		injury,
		grade
	};
	if (earlier.length === 0 && OPENINGS[guess]) row.opening = OPENINGS[guess];
	if (grade === "brilliant" && dead === 4 && earlier.length === 0) row.flourish = "God Eye";
	else if (grade === "brilliant" && dead === 4) row.flourish = "Solved";
	return [...rows, row];
}
function freshMatch() {
	return {
		phase: "secrets",
		selfReady: false,
		peerReady: false,
		turn: null,
		pendingId: null,
		rows: [],
		outcome: null,
		draw: "none"
	};
}
function reduceMatch(match, action) {
	if (match.phase === "over" && action.type !== "ready-self") return match;
	switch (action.type) {
		case "ready-self": return {
			...match,
			selfReady: true
		};
		case "ready-peer": return {
			...match,
			peerReady: true
		};
		case "begin":
			if (match.phase !== "secrets") return match;
			if (!match.selfReady || !match.peerReady) return match;
			return {
				...match,
				phase: "live",
				turn: action.iAmHost ? "self" : "peer",
				draw: "none"
			};
		case "stage-guess":
			if (match.phase !== "live" || match.turn !== "self" || match.pendingId) return match;
			return {
				...match,
				pendingId: action.id
			};
		case "verdict": {
			if (match.pendingId !== action.id) return match;
			const rows = recordVerdict(match.rows, "self", action.id, action.guess, action.dead, action.injury);
			if (rows === match.rows || rows.length === match.rows.length) return {
				...match,
				pendingId: null
			};
			if (action.dead === 4) return {
				...match,
				rows,
				pendingId: null,
				turn: null,
				phase: "over",
				outcome: {
					winner: "self",
					reason: "Four dead. Their number is yours."
				}
			};
			return {
				...match,
				rows,
				pendingId: null,
				turn: "peer",
				draw: "none"
			};
		}
		case "peer-guess": {
			if (match.phase !== "live" || match.turn !== "peer") return match;
			const rows = recordVerdict(match.rows, "peer", action.id, action.guess, action.dead, action.injury);
			if (rows.length === match.rows.length) return match;
			if (action.dead === 4) return {
				...match,
				rows,
				turn: null,
				phase: "over",
				outcome: {
					winner: "peer",
					reason: "They found your number."
				}
			};
			return {
				...match,
				rows,
				turn: "self",
				draw: "none"
			};
		}
		case "resign-self":
			if (match.phase !== "live") return match;
			return {
				...match,
				phase: "over",
				turn: null,
				pendingId: null,
				outcome: {
					winner: "peer",
					reason: "You resigned."
				}
			};
		case "resign-peer":
			if (match.phase !== "live") return match;
			return {
				...match,
				phase: "over",
				turn: null,
				pendingId: null,
				outcome: {
					winner: "self",
					reason: "They resigned."
				}
			};
		case "draw-offer":
			if (match.phase !== "live" || match.draw === "got") return match;
			return {
				...match,
				draw: "sent"
			};
		case "draw-incoming":
			if (match.phase !== "live") return match;
			return {
				...match,
				draw: "got"
			};
		case "draw-accept":
			if (match.phase !== "live") return match;
			return {
				...match,
				phase: "over",
				turn: null,
				pendingId: null,
				draw: "none",
				outcome: {
					winner: "draw",
					reason: "Drawn by agreement."
				}
			};
		case "draw-decline": return {
			...match,
			draw: "none"
		};
		default: return match;
	}
}
function parseNet(data) {
	if (!data || typeof data !== "object") return null;
	const msg = data;
	switch (msg.t) {
		case "ready":
		case "begin":
		case "resign":
		case "draw":
		case "draw-yes":
		case "draw-no": return { t: msg.t };
		case "guess":
			if (typeof msg.id !== "string" || typeof msg.guess !== "string") return null;
			if (!/^[a-zA-Z0-9]{4,32}$/.test(msg.id) || !isValidCode(msg.guess)) return null;
			return {
				t: "guess",
				id: msg.id,
				guess: msg.guess
			};
		case "verdict":
			if (typeof msg.id !== "string" || typeof msg.dead !== "number" || typeof msg.injury !== "number") return null;
			if (!/^[a-zA-Z0-9]{4,32}$/.test(msg.id)) return null;
			if (!Number.isInteger(msg.dead) || !Number.isInteger(msg.injury)) return null;
			if (msg.dead < 0 || msg.injury < 0 || msg.dead + msg.injury > 4) return null;
			return {
				t: "verdict",
				id: msg.id,
				dead: msg.dead,
				injury: msg.injury
			};
		default: return null;
	}
}
function newGuessId() {
	const bytes = /* @__PURE__ */ new Uint8Array(8);
	crypto.getRandomValues(bytes);
	return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
var ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function isRoomCode(code) {
	return code.length === 4 && [...code].every((ch) => ROOM_ALPHABET.includes(ch));
}
function roomCode() {
	const bytes = /* @__PURE__ */ new Uint8Array(4);
	crypto.getRandomValues(bytes);
	return [...bytes].map((b) => ROOM_ALPHABET[b % 32]).join("");
}
function peerId() {
	return newGuessId();
}
function searchShare(mine, theirs) {
	const total = mine + theirs;
	if (total <= 0) return .5;
	return theirs / total;
}
var GRADE_LABEL = {
	brilliant: "Brilliant",
	great: "Great",
	good: "Good",
	inaccuracy: "Inaccuracy",
	blunder: "Blunder"
};
function Frame({ children, onExit, exitLabel = "Back", showMark = true }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-5",
		children: [showMark || onExit ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "mb-5 flex items-center justify-between gap-3",
			children: [showMark ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-xl",
				children: "Accident"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}), onExit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onExit,
				className: "h-11 rounded-lg px-3 text-sm text-muted",
				children: exitLabel
			}) : null]
		}) : null, children]
	});
}
function GradeMark({ grade, flourish }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: `inline-flex items-center gap-1.5 text-sm ${grade === "brilliant" ? "text-accent" : grade === "blunder" ? "text-danger" : grade === "great" ? "text-fg" : "text-muted"}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(grade === "blunder" ? Ban : grade === "inaccuracy" ? CircleMinus : grade === "good" ? Circle : Lightbulb, {
				className: `size-4 ${grade === "brilliant" ? "fill-current" : ""}`,
				"aria-hidden": true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: GRADE_LABEL[grade] }),
			flourish ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-display text-base text-accent",
				children: flourish
			}) : null
		]
	});
}
function cellTone(mark) {
	if (mark === "out") return "text-muted line-through";
	if (mark === "in") return "bg-raised text-accent";
	return "bg-surface text-fg";
}
function NumberLine({ digits, caption }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "mb-2 text-sm text-muted",
		children: caption
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid grid-cols-10 gap-1",
		"aria-label": caption,
		children: digits.map((mark, digit) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: `flex h-9 items-center justify-center rounded-md text-sm tabular ${cellTone(mark)}`,
			children: digit
		}, digit))
	})] });
}
function PossibilityBar({ leftLabel, rightLabel, left, right }) {
	const share = searchShare(left, right);
	const pct = Math.round(share * 100);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-2 grid grid-cols-3 items-baseline gap-2 text-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "min-w-0 truncate",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-muted",
						children: [leftLabel, " "]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tabular text-fg",
						children: left
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-center text-muted",
					children: "codes left"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "min-w-0 truncate text-right",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tabular text-fg",
						children: right
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-muted",
						children: [" ", rightLabel]
					})]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "h-2 overflow-hidden rounded-full bg-raised",
			role: "meter",
			"aria-valuemin": 0,
			"aria-valuemax": 100,
			"aria-valuenow": pct,
			"aria-label": "Search balance. A longer brass bar means the left seat has fewer codes left.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bar-fill h-full bg-accent transition-[width] duration-300 ease-out",
				style: { width: `${pct}%` }
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-sm text-muted",
			children: "Fewer codes left is the better seat."
		})
	] });
}
function GuessLine({ guess }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "font-display text-2xl tabular tracking-widest",
		children: guess.split("").join(" ")
	});
}
function History({ rows, labelFor, pendingGuess, pendingLabel }) {
	if (rows.length === 0 && !pendingGuess) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "py-6 text-sm text-muted",
		children: "No guesses yet. The field is all 5,040 codes."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
		className: "divide-y divide-line",
		children: [rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
			className: "py-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: labelFor(row.by)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GuessLine, { guess: row.guess })]
				}),
				row.opening ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-right text-sm text-accent",
					children: row.opening
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-1 flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-muted",
								children: "Dead "
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "tabular",
								children: row.dead
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-muted",
								children: " · Injury "
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "tabular",
								children: row.injury
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GradeMark, {
						grade: row.grade,
						flourish: row.flourish
					})]
				})
			]
		}, row.id)), pendingGuess ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
			className: "py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-baseline justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: pendingLabel
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GuessLine, { guess: pendingGuess })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-right text-sm text-muted",
				children: "Waiting for the count"
			})]
		}) : null]
	});
}
function CodePad({ value, onChange, onSubmit, submitLabel, disabled, marks }) {
	function push(digit) {
		if (disabled || value.length >= 4 || value.includes(digit)) return;
		onChange(value + digit);
	}
	function pop() {
		if (disabled || value.length === 0) return;
		onChange(value.slice(0, -1));
	}
	const ready = isValidCode(value) && !disabled;
	const keys = [
		"1",
		"2",
		"3",
		"4",
		"5",
		"6",
		"7",
		"8",
		"9"
	];
	function digitKey(digit) {
		const used = value.includes(digit);
		const mark = marks?.[Number(digit)] ?? "open";
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			disabled: disabled || used,
			onClick: () => push(digit),
			className: `h-12 rounded-lg bg-surface text-lg tabular disabled:opacity-40 ${mark === "out" ? "text-muted line-through" : mark === "in" ? "text-accent" : "text-fg"}`,
			children: digit
		}, digit);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		tabIndex: 0,
		autoFocus: true,
		className: "outline-none",
		onKeyDown: (event) => {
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
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-3 grid grid-cols-4 gap-2",
				"aria-label": "Four digits",
				children: [
					0,
					1,
					2,
					3
				].map((slot) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex h-14 items-center justify-center rounded-lg border border-line bg-surface font-display text-2xl tabular",
					children: value[slot] ?? ""
				}, slot))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-3 gap-2",
				children: [
					keys.map((digit) => digitKey(digit)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}),
					digitKey("0"),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: pop,
						disabled: disabled || value.length === 0,
						className: "h-12 rounded-lg bg-surface text-muted disabled:opacity-40",
						"aria-label": "Delete digit",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Delete, {
							className: "mx-auto size-5",
							"aria-hidden": true
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onSubmit,
				disabled: !ready,
				className: "mt-3 h-12 w-full rounded-lg bg-accent font-medium text-ink disabled:opacity-40",
				children: submitLabel
			})
		]
	});
}
function MatchBoard({ leftLabel, rightLabel, leftKey, rightKey, focusKey, focusLabel, rows, pendingGuess, pendingLabel, canGuess, outcome, draw, hold, onGuess, onResign, onDraw, onDrawYes, onDrawNo }) {
	const left = candidatesFor(rows, leftKey);
	const right = candidatesFor(rows, rightKey);
	const marks = digitMarks(focusKey === leftKey ? left : candidatesFor(rows, focusKey));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-1 flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PossibilityBar, {
				leftLabel,
				rightLabel,
				left: left.length,
				right: right.length
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberLine, {
					digits: marks,
					caption: `${focusLabel} — digits still in play`
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 flex-1",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, {
					rows,
					labelFor: (by) => by === leftKey ? leftLabel : rightLabel,
					pendingGuess,
					pendingLabel
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky bottom-0 bg-bg pt-3",
				children: [outcome ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-lg border border-line bg-surface px-4 py-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-2xl",
						children: outcome
					})
				}) : hold ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg border border-line bg-surface px-4 py-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display text-xl",
							children: hold.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-muted",
							children: hold.body
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: hold.onAction,
							className: "mt-3 h-12 w-full rounded-lg bg-accent font-medium text-ink",
							children: hold.action
						})
					]
				}) : draw === "got" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg border border-line bg-surface px-4 py-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display text-xl",
							children: "Draw offered"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-muted",
							children: "Agree, and neither seat wins."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onDrawYes,
								className: "h-12 rounded-lg bg-accent font-medium text-ink",
								children: "Agree"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onDrawNo,
								className: "h-12 rounded-lg border border-line bg-raised text-fg",
								children: "Play on"
							})]
						})
					]
				}) : canGuess ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GuessEntry, {
					marks,
					onGuess
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-4 text-sm text-muted",
					"aria-live": "polite",
					children: pendingGuess ? "Waiting for the count." : "Waiting for the other guess."
				}), outcome ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onResign,
						className: "h-11 flex-1 rounded-lg text-sm text-danger",
						children: "Resign"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onDraw,
						disabled: draw === "sent",
						className: "h-11 flex-1 rounded-lg text-sm text-muted disabled:opacity-40",
						children: draw === "sent" ? "Draw offered" : "Offer draw"
					})]
				})]
			})
		]
	});
}
function GuessEntry({ marks, onGuess }) {
	const [value, setValue] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodePad, {
		value,
		onChange: setValue,
		marks,
		submitLabel: "Guess",
		onSubmit: () => {
			if (!isValidCode(value)) return;
			onGuess(value);
			setValue("");
		}
	});
}
var FAST_POLL_MS = 400;
var IDLE_POLL_MS = 2e3;
var PING_INTERVAL_MS = 2e3;
var STALL_MS = 1e4;
var MAX_RECOVERY_ATTEMPTS = 3;
var SIGNAL_RETRY_DELAYS_MS = [250, 750];
function defaultIceServers() {
	return [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
}
var P2PRoom = class {
	opts;
	peers = /* @__PURE__ */ new Map();
	/** Per-remote-peer signal delivery chains (order-preserving). */
	signalQueues = /* @__PURE__ */ new Map();
	cursor = 0;
	pollTimer = null;
	pingTimer = null;
	closed = false;
	everPolled = false;
	lastPeersFingerprint = "";
	constructor(opts) {
		this.opts = opts;
	}
	/**
	* The first poll IS the join: it registers this peer and returns the
	* roster. A failed first poll (cold DB, offline tab) must not strand the
	* room: the loop and timers start regardless and the next poll retries.
	*/
	async join() {
		try {
			await this.pollOnce();
		} catch {}
		if (this.closed) return;
		this.schedulePoll(this.anyPairConnecting() ? FAST_POLL_MS : IDLE_POLL_MS);
		this.pingTimer = setInterval(() => {
			this.pingAll();
			this.watchdog();
		}, PING_INTERVAL_MS);
	}
	close() {
		this.closed = true;
		if (this.pollTimer) clearTimeout(this.pollTimer);
		if (this.pingTimer) clearInterval(this.pingTimer);
		for (const slot of this.peers.values()) slot.pc.close();
		this.peers.clear();
		fetch("/api/rtc", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				op: "leave",
				room: this.opts.room,
				peer: this.opts.selfId
			}),
			keepalive: true
		}).catch(() => {});
	}
	/** Send on the unreliable game-state channel (drops stale packets). */
	broadcast(data) {
		const wire = JSON.stringify({
			t: "d",
			d: data
		});
		for (const slot of this.peers.values()) if (slot.state?.readyState === "open") slot.state.send(wire);
	}
	/** Send reliably (ordered) to one peer, or to all when peerId is omitted. */
	send(data, peerId) {
		const wire = JSON.stringify({
			t: "d",
			d: data
		});
		const targets = peerId ? [this.peers.get(peerId)] : [...this.peers.values()];
		for (const slot of targets) if (slot?.reliable?.readyState === "open") slot.reliable.send(wire);
	}
	peerList() {
		return [...this.peers.values()].map((s) => ({ ...s.info }));
	}
	schedulePoll(delay) {
		if (this.closed) return;
		if (this.pollTimer) clearTimeout(this.pollTimer);
		this.pollTimer = setTimeout(() => void this.poll(), delay);
	}
	anyPairConnecting() {
		for (const s of this.peers.values()) {
			if (s.terminal) continue;
			if (s.info.connectionState !== "connected") return true;
		}
		return false;
	}
	async pollOnce() {
		const params = new URLSearchParams({
			room: this.opts.room,
			peer: this.opts.selfId,
			name: this.opts.name ?? "",
			since: String(this.cursor)
		});
		const res = await fetch(`/api/rtc?${params}`);
		if (this.closed) return;
		if (!res.ok) throw new Error(`signaling poll failed: ${res.status}`);
		const body = await res.json();
		if (this.closed) return;
		if (!this.everPolled) {
			this.everPolled = true;
			this.opts.onConnected?.();
		}
		this.reconcileRoster(body.peers);
		const roster = new Set(body.peers.map((p) => p.id));
		for (const sig of body.signals) {
			this.cursor = Math.max(this.cursor, sig.id);
			await this.onSignal(sig.from, sig.kind, sig.payload, roster);
			if (this.closed) return;
		}
	}
	async poll() {
		if (this.closed) return;
		try {
			await this.pollOnce();
		} catch {}
		this.schedulePoll(this.anyPairConnecting() ? FAST_POLL_MS : IDLE_POLL_MS);
	}
	reconcileRoster(peers) {
		const alive = new Set(peers.map((p) => p.id));
		for (const p of peers) {
			if (p.id === this.opts.selfId) continue;
			const existing = this.peers.get(p.id);
			if (existing) existing.info.name = p.name;
			else this.connectTo(p.id, p.name, this.opts.selfId > p.id);
		}
		for (const [id, slot] of this.peers) if (!alive.has(id)) {
			slot.pc.close();
			this.peers.delete(id);
		}
		this.emitPeers();
	}
	connectTo(peerId, name, initiator) {
		if (this.closed) return null;
		const pc = new RTCPeerConnection({ iceServers: this.opts.iceServers ?? defaultIceServers() });
		const slot = {
			pc,
			makingOffer: false,
			ignoreOffer: false,
			pendingCandidates: [],
			lastProgressAt: Date.now(),
			recoveryAttempts: 0,
			info: {
				id: peerId,
				name,
				connectionState: pc.connectionState,
				candidateType: null,
				rttMs: null
			}
		};
		this.peers.set(peerId, slot);
		pc.onicecandidate = (e) => {
			if (e.candidate) this.sendSignal(peerId, "ice", e.candidate.toJSON());
		};
		pc.onconnectionstatechange = () => {
			slot.info.connectionState = pc.connectionState;
			if (pc.connectionState === "connecting" || pc.connectionState === "connected") slot.lastProgressAt = Date.now();
			if (pc.connectionState === "connected") {
				slot.recoveryAttempts = 0;
				slot.terminal = false;
				this.readCandidateType(slot);
			}
			this.emitPeers();
			if (pc.connectionState === "failed") pc.restartIce();
			if (pc.connectionState === "failed" || pc.connectionState === "disconnected") this.schedulePoll(FAST_POLL_MS);
		};
		pc.onnegotiationneeded = async () => {
			try {
				slot.makingOffer = true;
				await pc.setLocalDescription();
				await this.sendSignal(peerId, "offer", pc.localDescription.toJSON());
			} catch {} finally {
				slot.makingOffer = false;
			}
		};
		pc.ondatachannel = (e) => this.attachChannel(slot, e.channel);
		if (initiator) {
			this.attachChannel(slot, pc.createDataChannel("state", {
				ordered: false,
				maxRetransmits: 0
			}));
			this.attachChannel(slot, pc.createDataChannel("reliable", { ordered: true }));
		}
		return slot;
	}
	attachChannel(slot, channel) {
		if (channel.label === "state") slot.state = channel;
		else slot.reliable = channel;
		channel.onopen = () => {
			slot.lastProgressAt = Date.now();
		};
		channel.onmessage = (e) => {
			let msg;
			try {
				msg = JSON.parse(e.data);
			} catch {
				return;
			}
			if (msg.t === "ping") {
				if (slot.state?.readyState === "open") slot.state.send(JSON.stringify({ t: "pong" }));
			} else if (msg.t === "pong") {
				if (slot.pingSentAt) {
					slot.info.rttMs = Math.round(performance.now() - slot.pingSentAt);
					slot.pingSentAt = void 0;
					this.emitPeers();
				}
			} else this.opts.onMessage?.(slot.info.id, msg.d, channel.label === "state" ? "state" : "reliable");
		};
	}
	/** Apply buffered ICE candidates once a remote description is in place. */
	async flushPendingCandidates(slot) {
		while (slot.pendingCandidates.length > 0) {
			const candidate = slot.pendingCandidates.shift();
			try {
				await slot.pc.addIceCandidate(candidate);
			} catch (err) {
				if (!slot.ignoreOffer) console.warn("[p2p] addIceCandidate failed:", err);
			}
			if (this.closed) return;
		}
	}
	async onSignal(from, kind, payload, roster) {
		if (this.closed) return;
		let slot = this.peers.get(from);
		if (!slot) {
			if (!roster.has(from)) return;
			const created = this.connectTo(from, "", false);
			if (!created) return;
			slot = created;
		}
		const polite = this.opts.selfId < from;
		try {
			if (kind === "offer" || kind === "answer") {
				const description = payload;
				const collision = kind === "offer" && (slot.makingOffer || slot.pc.signalingState !== "stable");
				slot.ignoreOffer = !polite && collision;
				if (slot.ignoreOffer) return;
				try {
					await slot.pc.setRemoteDescription(description);
				} catch (err) {
					if (kind !== "offer" || slot.recreatedForOffer) throw err;
					const attempts = slot.recoveryAttempts;
					const name = slot.info.name;
					slot.pc.close();
					this.peers.delete(from);
					const fresh = this.connectTo(from, name, false);
					if (!fresh) return;
					fresh.recoveryAttempts = attempts;
					fresh.recreatedForOffer = true;
					slot = fresh;
					await slot.pc.setRemoteDescription(description);
				}
				if (this.closed) return;
				await this.flushPendingCandidates(slot);
				if (this.closed) return;
				if (kind === "offer") {
					await slot.pc.setLocalDescription();
					if (this.closed) return;
					await this.sendSignal(from, "answer", slot.pc.localDescription.toJSON());
				}
			} else if (kind === "ice") {
				const candidate = payload;
				if (!slot.pc.remoteDescription) {
					slot.pendingCandidates.push(candidate);
					return;
				}
				try {
					await slot.pc.addIceCandidate(candidate);
				} catch (err) {
					if (!slot.ignoreOffer) console.warn("[p2p] addIceCandidate failed:", err);
				}
			}
		} catch {}
	}
	/**
	* Signals are serialized per remote peer (a candidate must never overtake
	* its SDP into the DB) and retried on failure with short backoff.
	*/
	sendSignal(to, kind, payload) {
		const next = (this.signalQueues.get(to) ?? Promise.resolve()).then(() => this.postSignal(to, kind, payload));
		this.signalQueues.set(to, next.catch(() => {}));
		return next;
	}
	async postSignal(to, kind, payload) {
		for (let attempt = 0;; attempt++) {
			if (this.closed) return;
			try {
				const res = await fetch("/api/rtc", {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						op: "signal",
						room: this.opts.room,
						from: this.opts.selfId,
						to,
						kind,
						payload
					})
				});
				if (res.ok) return;
				throw new Error(`signal POST failed: ${res.status}`);
			} catch (err) {
				if (attempt >= SIGNAL_RETRY_DELAYS_MS.length) {
					console.warn(`[p2p] signal ${kind} to ${to} failed after retries`, err);
					return;
				}
				await new Promise((r) => setTimeout(r, SIGNAL_RETRY_DELAYS_MS[attempt]));
			}
		}
	}
	pingAll() {
		const wire = JSON.stringify({ t: "ping" });
		for (const slot of this.peers.values()) {
			if (slot.state?.readyState !== "open") continue;
			const stale = slot.pingSentAt !== void 0 && performance.now() - slot.pingSentAt > 2 * PING_INTERVAL_MS;
			if (slot.pingSentAt === void 0 || stale) {
				slot.pingSentAt = performance.now();
				slot.state.send(wire);
			}
		}
	}
	/**
	* Stuck-pair recovery, piggybacked on the ping interval. A pair that has
	* made no progress for STALL_MS gets rebuilt by the dialer with a FRESH
	* RTCPeerConnection (new DTLS identity — fixes the suspend/resume
	* fingerprint wedge). After MAX_RECOVERY_ATTEMPTS the pair is terminal:
	* visible to the app as its last connectionState, ignored by fast-poll.
	*/
	watchdog() {
		if (this.closed) return;
		const now = Date.now();
		for (const [peerId, slot] of this.peers) {
			const live = slot.pc.connectionState;
			if (live !== slot.info.connectionState) {
				slot.info.connectionState = live;
				if (live === "connecting" || live === "connected") slot.lastProgressAt = now;
				this.emitPeers();
			}
			if (slot.terminal || live === "connected") continue;
			if (now - slot.lastProgressAt <= STALL_MS) continue;
			if (slot.recoveryAttempts >= MAX_RECOVERY_ATTEMPTS) {
				slot.terminal = true;
				this.emitPeers();
				continue;
			}
			slot.recoveryAttempts += 1;
			slot.lastProgressAt = now;
			if (this.opts.selfId > peerId) {
				const { name } = slot.info;
				const attempts = slot.recoveryAttempts;
				slot.pc.close();
				this.peers.delete(peerId);
				const fresh = this.connectTo(peerId, name, true);
				if (fresh) fresh.recoveryAttempts = attempts;
				this.schedulePoll(FAST_POLL_MS);
			}
		}
	}
	async readCandidateType(slot) {
		try {
			const stats = await slot.pc.getStats();
			let selected;
			stats.forEach((s) => {
				if (s.type === "candidate-pair" && s.nominated) selected = s;
			});
			const localId = selected?.localCandidateId;
			if (localId) {
				const local = stats.get(localId);
				slot.info.candidateType = local?.candidateType ?? null;
				this.emitPeers();
			}
		} catch {}
	}
	emitPeers() {
		const list = this.peerList();
		const fingerprint = JSON.stringify(list.map((p) => [
			p.id,
			p.name,
			p.connectionState,
			p.candidateType,
			p.rttMs
		]));
		if (fingerprint === this.lastPeersFingerprint) return;
		this.lastPeersFingerprint = fingerprint;
		this.opts.onPeersChanged?.(list);
	}
};
function LanMatch({ code, name, seat, onExit }) {
	const [match, setMatch] = (0, import_react.useState)(freshMatch);
	const [secret, setSecret] = (0, import_react.useState)(null);
	const [draft, setDraft] = (0, import_react.useState)("");
	const [peers, setPeers] = (0, import_react.useState)([]);
	const [registered, setRegistered] = (0, import_react.useState)(false);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [leaveAsk, setLeaveAsk] = (0, import_react.useState)(false);
	const matchRef = (0, import_react.useRef)(match);
	const secretRef = (0, import_react.useRef)(secret);
	const stagedRef = (0, import_react.useRef)(null);
	const roomRef = (0, import_react.useRef)(null);
	const partnerIdRef = (0, import_react.useRef)(null);
	const beganRef = (0, import_react.useRef)(false);
	const onNetRef = (0, import_react.useRef)(() => {});
	const selfId = (0, import_react.useState)(() => peerId())[0];
	matchRef.current = match;
	secretRef.current = secret;
	const partner = peers.find((peer) => peer.connectionState === "connected") ?? peers[0] ?? null;
	const linked = partner?.connectionState === "connected";
	const partnerId = partner?.id ?? null;
	partnerIdRef.current = partnerId;
	function send(msg, to = partnerIdRef.current) {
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
			setMatch((current) => reduceMatch(reduceMatch(current, { type: "ready-peer" }), {
				type: "begin",
				iAmHost: false
			}));
			return;
		}
		if (msg.t === "guess") {
			const mine = secretRef.current;
			const current = matchRef.current;
			if (!mine || current.phase !== "live" || current.turn !== "peer") return;
			const score = feedback(mine, msg.guess);
			send({
				t: "verdict",
				id: msg.id,
				dead: score.dead,
				injury: score.injury
			}, from);
			setMatch((state) => reduceMatch(state, {
				type: "peer-guess",
				id: msg.id,
				guess: msg.guess,
				dead: score.dead,
				injury: score.injury
			}));
			return;
		}
		if (msg.t === "verdict") {
			const staged = stagedRef.current;
			if (!staged || staged.id !== msg.id) return;
			stagedRef.current = null;
			setMatch((state) => reduceMatch(state, {
				type: "verdict",
				id: msg.id,
				guess: staged.guess,
				dead: msg.dead,
				injury: msg.injury
			}));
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
	(0, import_react.useEffect)(() => {
		const room = new P2PRoom({
			room: `accident-${code}`,
			selfId,
			name,
			onPeersChanged: (next) => setPeers(next),
			onConnected: () => setRegistered(true),
			onMessage: (from, data) => onNetRef.current(from, data)
		});
		roomRef.current = room;
		room.join();
		return () => {
			room.close();
			roomRef.current = null;
		};
	}, [
		code,
		name,
		selfId
	]);
	(0, import_react.useEffect)(() => {
		if (!secret || !linked || !partnerId) return;
		roomRef.current?.send({ t: "ready" }, partnerId);
	}, [
		secret,
		linked,
		partnerId
	]);
	(0, import_react.useEffect)(() => {
		if (seat !== "host" || beganRef.current || !linked || !partnerId) return;
		if (match.phase !== "secrets" || !match.selfReady || !match.peerReady) return;
		beganRef.current = true;
		roomRef.current?.send({ t: "begin" }, partnerId);
		setMatch((current) => reduceMatch(current, {
			type: "begin",
			iAmHost: true
		}));
	}, [
		seat,
		linked,
		partnerId,
		match.phase,
		match.selfReady,
		match.peerReady
	]);
	(0, import_react.useEffect)(() => {
		if (!linked || !partnerId) return;
		const staged = stagedRef.current;
		if (!staged || match.pendingId !== staged.id) return;
		roomRef.current?.send({
			t: "guess",
			id: staged.id,
			guess: staged.guess
		}, partnerId);
	}, [
		linked,
		partnerId,
		match.pendingId
	]);
	function lockSecret() {
		if (!isValidCode(draft)) return;
		setSecret(draft);
		setDraft("");
		setMatch((current) => reduceMatch(current, { type: "ready-self" }));
	}
	function guess(value) {
		if (!isValidCode(value) || !partnerId) return;
		const id = newGuessId();
		stagedRef.current = {
			id,
			guess: value
		};
		setMatch((current) => reduceMatch(current, {
			type: "stage-guess",
			id
		}));
		roomRef.current?.send({
			t: "guess",
			id,
			guess: value
		}, partnerId);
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Frame, {
		onExit: askExit,
		exitLabel: "Leave",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-5 flex items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs uppercase tracking-widest text-accent",
					children: "Room"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-display text-4xl tabular tracking-widest",
					children: code
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => void copyCode(),
					className: "mt-1 inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, {
						className: "size-4",
						"aria-hidden": true
					}), copied ? "Copied" : "Copy"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-fg",
				"aria-live": "polite",
				children: link.title
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: link.detail
			}),
			leaveAsk ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 rounded-lg border border-line bg-surface px-4 py-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-xl",
						children: "Leave this match?"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: "The other device will lose the link. Your number stays here."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onExit,
							className: "h-12 rounded-lg bg-danger font-medium text-fg",
							children: "Leave"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setLeaveAsk(false),
							className: "h-12 rounded-lg border border-line bg-raised",
							children: "Stay"
						})]
					})
				]
			}) : null,
			!secret && !leaveAsk ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-3xl",
						children: "Lock your number"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm leading-relaxed text-muted",
						children: "Four different digits. It never leaves this device. Only guesses, Dead, and Injury travel."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodePad, {
							value: draft,
							onChange: setDraft,
							onSubmit: lockSecret,
							submitLabel: "Lock number"
						})
					})
				]
			}) : null,
			secret && match.phase === "secrets" && !leaveAsk ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-3xl",
						children: "Number locked"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm leading-relaxed text-muted",
						children: match.peerReady ? seat === "host" ? "Both numbers are in. Starting." : `Waiting for ${them} to open the match.` : `Waiting for ${them} to lock a number.`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-6 text-sm text-muted",
						children: "Stay on this page. Reloading drops the match on this device."
					})
				]
			}) : null,
			secret && match.phase !== "secrets" && !leaveAsk ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex flex-1 flex-col",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchBoard, {
					leftLabel: name,
					rightLabel: them,
					leftKey: "self",
					rightKey: "peer",
					focusKey: "self",
					focusLabel: "Your field",
					rows: match.rows,
					pendingGuess: match.pendingId ? stagedRef.current?.guess ?? null : null,
					pendingLabel: name,
					canGuess: match.phase === "live" && match.turn === "self" && !match.pendingId && match.draw !== "got",
					outcome: match.outcome ? solved ? `${match.outcome.reason} Their number was ${solved.guess}.` : match.outcome.reason : null,
					draw: match.draw,
					onGuess: guess,
					onResign: () => {
						send({ t: "resign" });
						setMatch((current) => reduceMatch(current, { type: "resign-self" }));
					},
					onDraw: () => {
						send({ t: "draw" });
						setMatch((current) => reduceMatch(current, { type: "draw-offer" }));
					},
					onDrawYes: () => {
						send({ t: "draw-yes" });
						setMatch((current) => reduceMatch(current, { type: "draw-accept" }));
					},
					onDrawNo: () => {
						send({ t: "draw-no" });
						setMatch((current) => reduceMatch(current, { type: "draw-decline" }));
					}
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 text-sm text-muted",
					children: [match.turn === "self" ? "Your guess." : `${them} is guessing.`, " Rooms are for people you trust. The count comes from their device."]
				})]
			}) : null
		]
	});
}
function linkCopy(registered, partner, crowded) {
	if (crowded && partner) return {
		title: "This room is for two",
		detail: "Extra devices are ignored. Share the code with one person."
	};
	if (!registered) return {
		title: "Opening the room",
		detail: "The first handshake needs a network so the two devices can find each other. After that, guesses go directly between you."
	};
	if (!partner) return {
		title: "Waiting for the other device",
		detail: "Read them the code. Same Wi-Fi is the cleanest link. Phone, tablet, and laptop can all join."
	};
	if (partner.connectionState === "failed") return {
		title: "No direct link",
		detail: "Try the same Wi-Fi, then leave and open a new room."
	};
	if (partner.connectionState !== "connected") return {
		title: "Finding the other device",
		detail: partner.name ? `${partner.name} is in the room.` : "They joined the room."
	};
	if (partner.candidateType === "host") return {
		title: "Linked on this network",
		detail: "Guesses go directly between the two devices. Your number stays here."
	};
	return {
		title: "Linked",
		detail: "Guesses go directly between the two devices. Your number stays here."
	};
}
var initial = {
	phase: "secret-a",
	secretA: "",
	secretB: "",
	turn: "a",
	rows: [],
	drawFrom: null,
	drawStep: "none",
	outcome: null
};
var LABEL = {
	a: "Player 1",
	b: "Player 2"
};
function TableMatch({ onExit }) {
	const [state, setState] = (0, import_react.useState)(initial);
	const [draft, setDraft] = (0, import_react.useState)("");
	function lockA() {
		if (!isValidCode(draft)) return;
		setState((current) => ({
			...current,
			secretA: draft,
			phase: "handoff-b"
		}));
		setDraft("");
	}
	function lockB() {
		if (!isValidCode(draft)) return;
		setState((current) => ({
			...current,
			secretB: draft,
			phase: "handoff-play"
		}));
		setDraft("");
	}
	function guess(value) {
		setState((current) => {
			if (current.phase !== "live" || current.drawFrom) return current;
			if (!isValidCode(value)) return current;
			const by = current.turn;
			const score = feedback(by === "a" ? current.secretB : current.secretA, value);
			const rows = recordVerdict(current.rows, by, newGuessId(), value, score.dead, score.injury);
			if (rows.length === current.rows.length) return current;
			if (score.dead === 4) return {
				...current,
				rows,
				phase: "over",
				turn: by,
				drawFrom: null,
				drawStep: "none",
				outcome: {
					winner: by,
					reason: `${LABEL[by]} found the number.`
				}
			};
			return {
				...current,
				rows,
				turn: by === "a" ? "b" : "a",
				drawFrom: null,
				drawStep: "none"
			};
		});
	}
	const otherLabel = LABEL[state.turn === "a" ? "b" : "a"];
	const offering = state.drawStep === "pass" && state.drawFrom ? LABEL[state.drawFrom] : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Frame, {
		onExit,
		exitLabel: "Leave",
		children: [
			state.phase === "secret-a" || state.phase === "secret-b" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SecretStep, {
				who: state.phase === "secret-a" ? "Player 1" : "Player 2",
				value: draft,
				onChange: setDraft,
				onSubmit: state.phase === "secret-a" ? lockA : lockB
			}) : null,
			state.phase === "handoff-b" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Handoff, {
				title: "Pass the device",
				body: "Player 1's number is locked on this device. Player 2 should enter next, without having watched.",
				action: "I'm Player 2",
				onAction: () => setState((current) => ({
					...current,
					phase: "secret-b"
				}))
			}) : null,
			state.phase === "handoff-play" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Handoff, {
				title: "Both numbers are locked",
				body: "They stay on this device. Nothing is sent anywhere. Player 1 guesses first.",
				action: "Begin",
				onAction: () => setState((current) => ({
					...current,
					phase: "live",
					turn: "a"
				}))
			}) : null,
			state.phase === "live" || state.phase === "over" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-1 flex-col",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mb-4 text-sm text-muted",
						"aria-live": "polite",
						children: state.phase === "over" ? "The table is closed." : `${LABEL[state.turn]} to guess. Hand the device across. Both numbers stay hidden.`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchBoard, {
						leftLabel: "Player 1",
						rightLabel: "Player 2",
						leftKey: "a",
						rightKey: "b",
						focusKey: state.phase === "over" ? "a" : state.turn,
						focusLabel: state.phase === "over" ? "Player 1's field" : `${LABEL[state.turn]}'s field`,
						rows: state.rows,
						pendingGuess: null,
						pendingLabel: "",
						canGuess: state.phase === "live" && state.drawStep === "none",
						outcome: state.outcome ? state.outcome.reason : null,
						draw: state.drawStep === "answer" ? "got" : "none",
						hold: offering ? {
							title: `${offering} offers a draw`,
							body: `Hand the device to ${otherLabel}. Only they should answer.`,
							action: "They have the device",
							onAction: () => setState((current) => ({
								...current,
								drawStep: "answer"
							}))
						} : null,
						onGuess: guess,
						onResign: () => setState((current) => {
							if (current.phase !== "live") return current;
							const winner = current.turn === "a" ? "b" : "a";
							return {
								...current,
								phase: "over",
								drawFrom: null,
								drawStep: "none",
								outcome: {
									winner,
									reason: `${LABEL[current.turn]} resigned.`
								}
							};
						}),
						onDraw: () => setState((current) => ({
							...current,
							drawFrom: current.turn,
							drawStep: "pass"
						})),
						onDrawYes: () => setState((current) => current.phase !== "live" ? current : {
							...current,
							phase: "over",
							drawFrom: null,
							drawStep: "none",
							outcome: {
								winner: "draw",
								reason: "Drawn by agreement."
							}
						}),
						onDrawNo: () => setState((current) => ({
							...current,
							drawFrom: null,
							drawStep: "none"
						}))
					}),
					state.phase === "over" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 rounded-lg border border-line bg-surface px-4 py-4 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted",
							children: "Player 1 wrote "
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tabular tracking-widest",
							children: state.secretA
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-muted",
								children: "Player 2 wrote "
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "tabular tracking-widest",
								children: state.secretB
							})]
						})]
					}) : null
				]
			}) : null
		]
	});
}
function SecretStep({ who, value, onChange, onSubmit }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs uppercase tracking-widest text-accent",
			children: "One table"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
			className: "mt-2 font-display text-3xl",
			children: [who, ", lock your number"]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-sm leading-relaxed text-muted",
			children: "Four different digits. The other player should look away. This number is not shown again until the match ends."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-5",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CodePad, {
				value,
				onChange,
				onSubmit,
				submitLabel: "Lock number"
			})
		})
	] });
}
function Handoff({ title, body, action, onAction }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
			className: "font-display text-3xl",
			children: title
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-sm leading-relaxed text-muted",
			children: body
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			onClick: onAction,
			className: "mt-6 h-12 w-full rounded-lg bg-accent font-medium text-ink",
			children: action
		})
	] });
}
function Home() {
	const [screen, setScreen] = (0, import_react.useState)({ kind: "menu" });
	const [name, setName] = (0, import_react.useState)("");
	const [code, setCode] = (0, import_react.useState)("");
	if (screen.kind === "lan") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanMatch, {
		code: screen.code,
		name: screen.name,
		seat: screen.seat,
		onExit: () => setScreen({ kind: "menu" })
	});
	if (screen.kind === "table") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableMatch, { onExit: () => setScreen({ kind: "menu" }) });
	const cleanName = name.trim().slice(0, 24);
	const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Frame, {
		showMark: screen.kind !== "menu",
		children: [
			screen.kind === "menu" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-1 flex-col",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs uppercase tracking-widest text-accent",
						children: "Two seats"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-2 font-display text-5xl",
						children: "Accident"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-4 max-w-sm text-lg leading-relaxed text-muted",
						children: "Hide four different digits. Guess the other number. First to four Dead wins."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
						className: "mt-6 grid grid-cols-2 gap-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg border border-line bg-surface px-3 py-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-fg",
								children: "Dead"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "mt-1 text-muted",
								children: "Right digit, right place."
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg border border-line bg-surface px-3 py-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-fg",
								children: "Injury"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "mt-1 text-muted",
								children: "Right digit, wrong place."
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-8 grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setScreen({ kind: "create" }),
								className: "h-12 rounded-lg bg-accent font-medium text-ink",
								children: "Create a room"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setScreen({ kind: "join" }),
								className: "h-12 rounded-lg border border-line bg-surface text-fg",
								children: "Join a room"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setScreen({ kind: "table" }),
								className: "h-12 rounded-lg border border-line text-fg",
								children: "Play at one table"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-8 text-sm leading-relaxed text-muted",
						children: "A room finds the two devices, then guesses travel between them. Same Wi-Fi is the cleanest link, on a phone, tablet, or laptop. Your number never leaves your device."
					})
				]
			}) : null,
			screen.kind === "create" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "flex flex-1 flex-col",
				onSubmit: (event) => {
					event.preventDefault();
					if (!cleanName) return;
					setScreen({
						kind: "lan",
						code: roomCode(),
						name: cleanName,
						seat: "host"
					});
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setScreen({ kind: "menu" }),
						className: "mb-4 self-start text-sm text-muted",
						children: "Back"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-3xl",
						children: "Create a room"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm leading-relaxed text-muted",
						children: "You will get a four-character code. The other person joins with it. The handshake needs a network once. After you are linked, the guesses go peer to peer."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "mt-6 text-sm text-muted",
						htmlFor: "host-name",
						children: "Your name"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "host-name",
						value: name,
						onChange: (event) => setName(event.target.value.slice(0, 24)),
						autoComplete: "nickname",
						className: "mt-2 h-12 rounded-lg border border-line bg-surface px-3 text-fg",
						placeholder: "Ada"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						disabled: !cleanName,
						className: "mt-4 h-12 rounded-lg bg-accent font-medium text-ink disabled:opacity-40",
						children: "Open room"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-6 text-sm text-muted",
						children: "Rooms are for people you trust. There is no referee in the middle."
					})
				]
			}) : null,
			screen.kind === "join" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "flex flex-1 flex-col",
				onSubmit: (event) => {
					event.preventDefault();
					if (!cleanName || !isRoomCode(cleanCode)) return;
					setScreen({
						kind: "lan",
						code: cleanCode,
						name: cleanName,
						seat: "guest"
					});
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setScreen({ kind: "menu" }),
						className: "mb-4 self-start text-sm text-muted",
						children: "Back"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-3xl",
						children: "Join a room"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "mt-6 text-sm text-muted",
						htmlFor: "guest-name",
						children: "Your name"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "guest-name",
						value: name,
						onChange: (event) => setName(event.target.value.slice(0, 24)),
						autoComplete: "nickname",
						className: "mt-2 h-12 rounded-lg border border-line bg-surface px-3 text-fg",
						placeholder: "Grace"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "mt-4 text-sm text-muted",
						htmlFor: "room-code",
						children: "Room code"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "room-code",
						value: cleanCode,
						onChange: (event) => setCode(event.target.value),
						autoCapitalize: "characters",
						autoComplete: "off",
						spellCheck: false,
						inputMode: "text",
						className: "mt-2 h-14 rounded-lg border border-line bg-surface text-center font-display text-2xl tabular tracking-widest text-fg",
						placeholder: "ABCD"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						disabled: !cleanName || !isRoomCode(cleanCode),
						className: "mt-4 h-12 rounded-lg bg-accent font-medium text-ink disabled:opacity-40",
						children: "Join"
					})
				]
			}) : null
		]
	});
}
//#endregion
export { Home as component };
