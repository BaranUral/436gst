const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const roles = {
  "red-agent": { label: "Red Agent", team: "red", type: "agent" },
  "blue-agent": { label: "Blue Agent", team: "blue", type: "agent" },
  "red-player": { label: "Red Player", team: "red", type: "player" },
  "blue-player": { label: "Blue Player", team: "blue", type: "player" },
  "solo-agent": { label: "Agent", team: "red", type: "agent", mode: "solo" },
  "solo-player-1": { label: "Player 1", team: "red", type: "player", mode: "solo" },
  "solo-player-2": { label: "Player 2", team: "red", type: "player", mode: "solo" },
  "solo-player-3": { label: "Player 3", team: "red", type: "player", mode: "solo" },
};

const wordPool = [
  { code: "total = 0", role: "D", variable: "total", note: "Definition of total." },
  { code: "if (total > limit):", role: "p-use", variable: "total", note: "total controls a branch." },
  { code: "total = total + 1", role: "c-use", variable: "total", alsoDefines: true, note: "total is read and then redefined." },
  { code: "print(total)", role: "c-use", variable: "total", note: "total is used as output." },
  { code: "count = 1", role: "D", variable: "count", note: "Definition of count." },
  { code: "result = count + 2", role: "c-use", variable: "count", note: "count is used in an assignment expression." },
  { code: "if (count > max):", role: "p-use", variable: "count", note: "count controls a predicate." },
  { code: "name = input()", role: "D", variable: "name", note: "Definition of name." },
  { code: "print(name)", role: "c-use", variable: "name", note: "name is printed." },
  { code: "score = 10", role: "D", variable: "score", note: "Definition of score." },
  { code: "final = score * 2", role: "c-use", variable: "score", note: "score is used in computation." },
  { code: "if (flag):", role: "p-use", variable: "flag", note: "flag controls a branch." },
  { code: "flag = True", role: "D", variable: "flag", note: "Definition of flag." },
  { code: "return flag", role: "c-use", variable: "flag", note: "flag is returned." },
  { code: "sum = a + b", role: "D", variable: "sum", note: "Definition of sum." },
  { code: "avg = sum / n", role: "c-use", variable: "sum", note: "sum is used in computation." },
  { code: "return sum", role: "c-use", variable: "sum", note: "sum is returned." },
  { code: "x = read()", role: "D", variable: "x", note: "Definition of x." },
  { code: "if (x > 10):", role: "p-use", variable: "x", note: "x controls a branch." },
  { code: "y = x * 2", role: "c-use", variable: "x", note: "x is used in computation." },
  { code: "result = x + y", role: "c-use", variable: "x", note: "x is used in assignment expression." },
  { code: "result = compute()", role: "D", variable: "result", note: "Definition of result." },
  { code: "print(result)", role: "c-use", variable: "result", note: "result is printed." },
  { code: "return result", role: "c-use", variable: "result", note: "result is returned." },
  { code: "while (ready):", role: "p-use", variable: "ready", note: "ready controls a loop." },
  { code: "ready = check()", role: "D", variable: "ready", note: "Definition of ready." },
  { code: "items.append(x)", role: "c-use", variable: "x", note: "x is used in a function call." },
  { code: "temp = 99", role: "D", variable: "temp", note: "Distractor definition." },
  { code: "limit = 10", role: "D", variable: "limit", note: "Definition of limit." },
  { code: "if (limit < total):", role: "p-use", variable: "limit", note: "limit controls a branch." },
];

const guidedClues = [
  { variable: "total", criterion: "all-c-uses", expectedRole: "c-use", total: 2, explanation: "Find c-uses of total that are reached by a clear definition path." },
  { variable: "total", criterion: "all-p-uses", expectedRole: "p-use", total: 1, explanation: "Find p-uses where total controls flow." },
  { variable: "flag", criterion: "all-p-uses", expectedRole: "p-use", total: 1, explanation: "Find a predicate use of flag." },
  { variable: "sum", criterion: "all-c-uses", expectedRole: "c-use", total: 2, explanation: "Find computation or return uses of sum." },
  { variable: "x", criterion: "all-uses", expectedRole: "any-use", total: 3, explanation: "Find p-uses and c-uses of x, not definitions." },
  { variable: "result", criterion: "all-du-paths", expectedRole: "c-use", total: 2, explanation: "Find uses reached by the current result definition through clear paths." },
  { variable: "count", criterion: "all-uses", expectedRole: "any-use", total: 2, explanation: "Find both predicate and computation uses of count." },
  { variable: "ready", criterion: "all-p-uses", expectedRole: "p-use", total: 1, explanation: "Find the predicate use controlling the loop." },
];

const warmupCardPool = [
  { code: "total = 0", role: "D", variable: "total" },
  { code: "print(total)", role: "c-use", variable: "total", targetFor: "total" },
  { code: "count = 1", role: "D", variable: "count" },
  { code: "result = count + 2", role: "c-use", variable: "count", targetFor: "count" },
  { code: "name = input()", role: "D", variable: "name" },
  { code: "print(name)", role: "c-use", variable: "name", targetFor: "name" },
  { code: "score = 10", role: "D", variable: "score" },
  { code: "final = score * 2", role: "c-use", variable: "score", targetFor: "score" },
  { code: "temp = 99", role: "D", variable: "temp" },
];

const warmupGuides = [
  { variable: "total", clue: "total, c-use, 1", explanation: "Correct: print(total) is a c-use reached from total = 0 with no intervening definition." },
  { variable: "count", clue: "count, c-use, 1", explanation: "Correct: result = count + 2 is a c-use reached from count = 1 with no intervening definition." },
  { variable: "name", clue: "name, c-use, 1", explanation: "Correct: print(name) is a c-use reached from name = input() with no intervening definition." },
];

const rooms = new Map();
const socketMeta = new Map();

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeRoomCode() {
  let code = "";
  do {
    code = String(Math.floor(1000 + Math.random() * 9000));
  } while (rooms.has(code));
  return code;
}

function createGameState(gameMode = "teams") {
  const startingTeam = gameMode === "solo" ? "red" : Math.random() < 0.5 ? "red" : "blue";
  const cards = generateBoard(startingTeam, gameMode);
  const redRemaining = cards.filter((card) => card.owner === "red").length;
  const blueRemaining = cards.filter((card) => card.owner === "blue").length;
  const realStartingTeam = gameMode === "solo" ? "red" : redRemaining === 9 ? "red" : "blue";
  return {
    gameMode,
    mode: "game",
    currentTeam: realStartingTeam,
    startingTeam: realStartingTeam,
    phase: "agent",
    currentClue: "",
    clueNumber: 1,
    guessesRemaining: 0,
    selectedGuess: null,
    cards,
    redRemaining,
    blueRemaining,
    gameOver: false,
    winner: null,
    log: [logEntry("system", "System", gameMode === "solo" ? "One Agent + 3 Players mode. Agent starts with 9 target cards." : `${teamName(realStartingTeam)} starts with 9 cards. First required role: ${realStartingTeam}-agent.`)],
    guidedIndex: 0,
    activeGuide: null,
    coverage: guidedClues.map((guide) => ({
      criterion: guide.criterion,
      variable: guide.variable,
      covered: 0,
      total: guide.total,
      coveredCards: [],
    })),
    warmup: createWarmupState(false),
  };
}

function generateBoard(startingTeam, gameMode = "teams") {
  if (gameMode === "solo") {
    const owners = shuffle([...Array(9).fill("red"), ...Array(15).fill("neutral"), "black"]);
    return shuffle(wordPool).slice(0, 25).map((word, index) => ({
      ...word,
      id: `${String.fromCharCode(65 + (index % 5))}${Math.floor(index / 5) + 1}`,
      owner: owners[index],
      category: categoryForCard(word),
      revealed: false,
    }));
  }
  const second = startingTeam === "red" ? "blue" : "red";
  const owners = shuffle([...Array(9).fill(startingTeam), ...Array(8).fill(second), ...Array(7).fill("neutral"), "black"]);
  return shuffle(wordPool).slice(0, 25).map((word, index) => ({
    ...word,
    id: `${String.fromCharCode(65 + (index % 5))}${Math.floor(index / 5) + 1}`,
    owner: owners[index],
    category: categoryForCard(word),
    revealed: false,
  }));
}

function createWarmupState(active) {
  return {
    active,
    phase: "agent",
    clue: "",
    clueNumber: 1,
    guessesRemaining: 0,
    selectedGuess: null,
    guideIndex: 0,
    status: active ? "Agent loads or writes a clue. Player must choose the matching c-use and justify the DU pair." : "Host can start a synchronized warm-up.",
    progress: 0,
    cards: shuffle(warmupCardPool).map((card, index) => ({ ...card, id: `W${index + 1}`, revealed: false, covered: false })),
  };
}

function addLog(state, type, label, message) {
  state.log.unshift(logEntry(type, label, message));
  state.log = state.log.slice(0, 60);
}

function logEntry(type, label, message) {
  const now = new Date();
  return { type, label, message, time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` };
}

function serializeState(room, socketId) {
  const meta = socketMeta.get(socketId);
  const role = meta?.role || null;
  const roleInfo = roles[role] || null;
  const isHost = room.hostId === socketId;
  const canSeeOwners = Boolean(roleInfo?.type === "agent" || (isHost && !role));
  const publicCards = room.state.cards.map((card) => {
    const base = {
      id: card.id,
      code: card.code,
      revealed: card.revealed,
      selected: room.state.selectedGuess === card.id,
    };
    if (canSeeOwners || card.revealed) {
      base.owner = card.owner;
      base.category = card.category;
    }
    return base;
  });

  const warmupCanSee = roleInfo?.type === "agent";
  const warmup = {
    ...room.state.warmup,
    cards: room.state.warmup.cards.map((card) => ({
      id: card.id,
      code: card.code,
      variable: warmupCanSee || card.revealed ? card.variable : "",
      owner: warmupCanSee || card.revealed ? (card.role === "D" ? "neutral" : "target") : "",
      revealed: card.revealed,
      selected: room.state.warmup.selectedGuess === card.id,
    })),
  };

  return {
    roomCode: room.code,
    isHost,
    role,
    rolesTaken: room.rolesTaken,
    gameMode: room.state.gameMode,
    requiredRole: requiredRoleForState(room.state),
    state: {
      ...room.state,
      cards: publicCards,
      warmup,
    },
  };
}

function broadcastRoom(room) {
  for (const socketId of room.clients) {
    io.to(socketId).emit("stateUpdate", serializeState(room, socketId));
  }
}

function getRoomForSocket(socket) {
  const meta = socketMeta.get(socket.id);
  if (!meta?.roomCode) return null;
  return rooms.get(meta.roomCode) || null;
}

function roleAllowedInMode(roleKey, gameMode) {
  if (gameMode === "solo" && roleKey === "solo-player") return true;
  const role = roles[roleKey];
  if (!role) return false;
  if (gameMode === "solo") return role.mode === "solo";
  return !role.mode;
}

function firstAvailableSoloPlayer(room) {
  return ["solo-player-1", "solo-player-2", "solo-player-3"].find((role) => !room.rolesTaken[role]) || null;
}

function assignRoleToSocket(room, socket, role) {
  if (!roleAllowedInMode(role, room.state.gameMode)) return false;
  if (room.rolesTaken[role] && room.rolesTaken[role] !== socket.id) return false;
  const meta = socketMeta.get(socket.id);
  if (meta.role) delete room.rolesTaken[meta.role];
  room.rolesTaken[role] = socket.id;
  meta.role = role;
  socket.emit("roleSelected", { role });
  addLog(room.state, "system", "Role", `${roles[role].label} connected.`);
  return true;
}

function requiredRoleForState(state) {
  if (state.gameOver) return null;
  if (state.gameMode === "solo") return state.phase === "agent" ? "solo-agent" : "solo-player";
  return `${state.currentTeam}-${state.phase}`;
}

function requireRole(socket, type) {
  const meta = socketMeta.get(socket.id);
  const role = roles[meta?.role];
  return role && role.type === type;
}

function isCurrentTeamRole(socket, type) {
  const room = getRoomForSocket(socket);
  const meta = socketMeta.get(socket.id);
  const role = roles[meta?.role];
  if (!room || !role || role.type !== type || !roleAllowedInMode(meta?.role, room.state.gameMode)) return false;
  if (room.state.gameMode === "solo") return role.team === "red";
  return role.team === room.state.currentTeam;
}

function categoryForCard(card) {
  const code = card.code.toLowerCase();
  if (code.includes("print") || code.includes("return")) return "output";
  if (code.includes("+") || code.includes("*") || code.includes("/") || code.includes("append")) return "calculation";
  if (code.includes("if")) return "condition";
  if (code.includes("while")) return "repeat";
  if (code.includes("input") || code.includes("read")) return "entry";
  if (card.alsoDefines) return "update";
  if (card.role === "D") return "setup";
  return "decision";
}

function categoryClueWord(category) {
  return {
    output: "output",
    calculation: "calculation",
    condition: "condition",
    setup: "setup",
    entry: "entry",
    update: "update",
    decision: "decision",
    repeat: "repeat",
    finish: "finish",
  }[category] || "decision";
}

function codeTokens(cards) {
  const banned = new Set(["result", "total", "count", "flag", "x", "y", "if", "while", "return", "print", "sum", "name", "score"]);
  for (const card of cards) {
    for (const token of card.code.toLowerCase().match(/[a-z_]+/g) || []) banned.add(token);
  }
  return banned;
}

function generateSafeGuidedClue(state) {
  const teamCards = state.cards.filter((card) => card.owner === state.currentTeam && !card.revealed);
  const bannedTokens = codeTokens(state.cards);
  const groups = new Map();
  for (const card of teamCards) {
    if (!groups.has(card.category)) groups.set(card.category, []);
    groups.get(card.category).push(card);
  }

  const candidates = [...groups.entries()]
    .map(([category, cards]) => {
      const clueWord = categoryClueWord(category);
      const blackOverlap = state.cards.some((card) => !card.revealed && card.owner === "black" && card.category === category);
      const overlap = state.cards.filter((card) => !card.revealed && card.owner !== state.currentTeam && card.owner !== "black" && card.category === category).length;
      const safeCount = overlap > 0 ? Math.max(0, cards.length - overlap) : cards.length;
      return { category, clueWord, cards, blackOverlap, overlap, safeCount };
    })
    .filter((item) => !item.blackOverlap && item.safeCount > 0 && !bannedTokens.has(item.clueWord))
    .sort((a, b) => b.safeCount - a.safeCount || a.overlap - b.overlap);

  const picked = candidates.find((item) => item.safeCount >= 2) || candidates.find((item) => item.safeCount === 1);
  if (!picked) return null;
  const targetIds = picked.cards.slice(0, picked.safeCount).map((card) => card.id);
  return {
    category: picked.category,
    variable: "",
    criterion: "safe-category",
    expectedRole: "category",
    total: targetIds.length,
    clue: `${picked.clueWord}, ${targetIds.length}`,
    targetIds,
    explanation: `Safe clue for ${teamName(state.currentTeam)} ${picked.category} cards: ${targetIds.join(", ")}.`,
  };
}

function parseGuideFromClue(clue, number) {
  const parts = clue.split(",").map((part) => part.trim().toLowerCase());
  return {
    variable: parts[0] || "",
    criterion: parts[1] || "manual",
    expectedRole: parts[1]?.includes("p-use") ? "p-use" : parts[1]?.includes("c-use") ? "c-use" : "any-use",
    total: number,
    clue,
    explanation: "Manual clue. Feedback checks variable and use type when possible.",
  };
}

function dataFlowFeedback(state, card, guide) {
  if (!guide) return { correct: false, message: "Bug: infeasible path - no guided data-flow target is active." };
  if (guide.category) {
    if (!guide.targetIds.includes(card.id)) {
      if (card.owner === "black") return { correct: false, message: "Bug: infeasible path - the guided clue never targets the Assassin." };
      if (card.owner !== state.currentTeam) return { correct: false, message: "Bug: wrong target set - this guided clue was generated only for your team's safe cards." };
      return { correct: false, message: `Bug: wrong semantic category - this clue asks for ${guide.category}, but the selected card is ${card.category}.` };
    }
    return { correct: true, message: `${guide.explanation} Selected ${card.id}: ${card.code}.` };
  }
  const coverageItem = state.coverage.find((row) => row.criterion === guide.criterion && row.variable === guide.variable);
  if (coverageItem?.coveredCards.includes(card.id)) return { correct: false, message: "Bug: duplicate/already covered - this item was already counted." };
  if (card.variable !== guide.variable) return { correct: false, message: `Bug: wrong variable - this clue asks for ${guide.variable}, but the selected card is about ${card.variable}.` };
  if (card.role === "D") return { correct: false, message: "Bug: wrong use type - this clue asks for a use, but the selected card is a definition." };
  if (guide.expectedRole !== "any-use" && card.role !== guide.expectedRole) return { correct: false, message: `Bug: wrong use type - this clue asks for a ${guide.expectedRole}, but the selected card is a ${card.role}.` };
  if (guide.criterion === "all-du-paths" && card.alsoDefines) return { correct: false, message: "Bug: intervening definition - the original definition is overwritten before later uses." };
  return { correct: true, message: `${guide.explanation} Selected ${card.id}: ${card.code}.` };
}

function updateCoverage(state, card, correct) {
  if (!correct || !state.activeGuide) return;
  if (state.activeGuide.category) {
    let item = state.coverage.find((row) => row.criterion === "safe-category" && row.variable === state.activeGuide.category);
    if (!item) {
      item = { criterion: "safe-category", variable: state.activeGuide.category, covered: 0, total: state.activeGuide.total, coveredCards: [] };
      state.coverage.unshift(item);
    }
    if (!item.coveredCards.includes(card.id)) {
      item.coveredCards.push(card.id);
      item.covered = Math.min(item.total, item.covered + 1);
    }
    return;
  }
  const item = state.coverage.find((row) => row.criterion === state.activeGuide.criterion && row.variable === state.activeGuide.variable);
  if (item && !item.coveredCards.includes(card.id)) {
    item.coveredCards.push(card.id);
    item.covered = Math.min(item.total, item.covered + 1);
  }
}

function switchTurn(state, reason) {
  addLog(state, "system", "Turn", reason);
  if (state.gameMode !== "solo") state.currentTeam = state.currentTeam === "red" ? "blue" : "red";
  state.phase = "agent";
  state.currentClue = "";
  state.clueNumber = 1;
  state.guessesRemaining = 0;
  state.selectedGuess = null;
  state.activeGuide = null;
}

function decrementRemaining(state, owner) {
  if (owner === "red") state.redRemaining = Math.max(0, state.redRemaining - 1);
  if (owner === "blue") state.blueRemaining = Math.max(0, state.blueRemaining - 1);
}

function checkWinCondition(state) {
  if (state.redRemaining <= 0) return endGame(state, state.gameMode === "solo" ? "Players win. All target cards were revealed." : "Red Team wins. All red cards were revealed.");
  if (state.gameMode === "solo") return false;
  if (state.blueRemaining <= 0) return endGame(state, "Blue Team wins. All blue cards were revealed.");
  return false;
}

function endGame(state, message) {
  state.gameOver = true;
  state.phase = "gameOver";
  state.winner = message;
  state.selectedGuess = null;
  addLog(state, "success", "Winner", message);
  return true;
}

function teamName(team) {
  return team === "red" ? "Red Team" : "Blue Team";
}

io.on("connection", (socket) => {
  socketMeta.set(socket.id, { roomCode: null, role: null });

  socket.on("createRoom", ({ gameMode } = {}) => {
    const code = makeRoomCode();
    const mode = gameMode === "solo" ? "solo" : "teams";
    const room = { code, hostId: socket.id, clients: new Set([socket.id]), rolesTaken: {}, state: createGameState(mode) };
    rooms.set(code, room);
    socket.join(code);
    socketMeta.set(socket.id, { roomCode: code, role: null });
    socket.emit("roomCreated", { roomCode: code });
    broadcastRoom(room);
  });

  socket.on("joinRoom", ({ roomCode }) => {
    const code = String(roomCode || "").trim();
    const room = rooms.get(code);
    if (!room) {
      socket.emit("roomNotFound");
      socket.emit("errorMessage", "Room not found.");
      return;
    }
    room.clients.add(socket.id);
    socket.join(code);
    socketMeta.set(socket.id, { roomCode: code, role: null });
    socket.emit("roomJoined", { roomCode: code });
    if (room.state.gameMode === "solo" && room.rolesTaken["solo-agent"]) {
      const playerRole = firstAvailableSoloPlayer(room);
      if (playerRole) assignRoleToSocket(room, socket, playerRole);
      else socket.emit("errorMessage", "All Player seats are taken.");
    }
    broadcastRoom(room);
  });

  socket.on("selectRole", ({ role }) => {
    const room = getRoomForSocket(socket);
    if (!room || !roleAllowedInMode(role, room.state.gameMode)) return;
    if (room.state.gameMode === "solo" && role === "solo-player") {
      const playerRole = firstAvailableSoloPlayer(room);
      if (!playerRole) return socket.emit("roleTaken", "All Player seats are taken.");
      role = playerRole;
    }
    if (room.rolesTaken[role] && room.rolesTaken[role] !== socket.id) {
      socket.emit("roleTaken", "Role already taken");
      return;
    }
    assignRoleToSocket(room, socket, role);
    broadcastRoom(room);
  });

  socket.on("leaveRole", () => {
    const room = getRoomForSocket(socket);
    const meta = socketMeta.get(socket.id);
    if (room && meta?.role) delete room.rolesTaken[meta.role];
    if (meta) meta.role = null;
    if (room) broadcastRoom(room);
  });

  socket.on("submitClue", ({ clue, number }) => {
    const room = getRoomForSocket(socket);
    if (!room || !isCurrentTeamRole(socket, "agent") || room.state.phase !== "agent" || room.state.gameOver) return;
    const clean = String(clue || "").trim();
    const clueNumber = Number(number);
    if (!clean || !Number.isInteger(clueNumber) || clueNumber < 1 || clueNumber > 9) return socket.emit("errorMessage", "Enter a clue and choose a number from 1 to 9.");
    if (!room.state.activeGuide) room.state.activeGuide = parseGuideFromClue(clean, clueNumber);
    room.state.currentClue = clean;
    room.state.clueNumber = clueNumber;
    room.state.guessesRemaining = clueNumber;
    room.state.selectedGuess = null;
    room.state.phase = "player";
    addLog(room.state, "clue", "Clue", `${teamName(room.state.currentTeam)} clue: ${clean.toUpperCase()} ${clueNumber}.`);
    broadcastRoom(room);
  });

  socket.on("useGuidedClue", () => {
    const room = getRoomForSocket(socket);
    if (!room || !isCurrentTeamRole(socket, "agent") || room.state.phase !== "agent" || room.state.gameOver) return;
    const guide = generateSafeGuidedClue(room.state);
    if (!guide) {
      addLog(room.state, "bug", "Guided Clue", "No safe guided clue available for this team.");
      socket.emit("errorMessage", "No safe guided clue available for this team.");
    } else {
      room.state.activeGuide = guide;
    }
    broadcastRoom(room);
  });

  socket.on("selectGuess", ({ cardId }) => {
    const room = getRoomForSocket(socket);
    if (!room || !isCurrentTeamRole(socket, "player") || room.state.phase !== "player" || room.state.gameOver) return;
    const card = room.state.cards.find((item) => item.id === cardId);
    if (!card || card.revealed) return;
    room.state.selectedGuess = room.state.selectedGuess === cardId ? null : cardId;
    broadcastRoom(room);
  });

  socket.on("submitGuess", ({ justification }) => {
    const room = getRoomForSocket(socket);
    if (!room || !isCurrentTeamRole(socket, "player") || room.state.phase !== "player" || room.state.gameOver || !room.state.selectedGuess) return;
    const text = String(justification || "").trim();
    if (!text) return socket.emit("errorMessage", "Please write a short data-flow justification before submitting.");
    const card = room.state.cards.find((item) => item.id === room.state.selectedGuess);
    if (!card || card.revealed) return;
    card.revealed = true;
    room.state.selectedGuess = null;
    const feedback = dataFlowFeedback(room.state, card, room.state.activeGuide);
    addLog(room.state, feedback.correct ? "success" : "bug", feedback.correct ? "Correct" : "Bug", `${card.id}: ${feedback.message} Justification: ${text}`);
    updateCoverage(room.state, card, feedback.correct);
    if (card.owner === "black") {
      if (room.state.gameMode === "solo") {
        endGame(room.state, "Players lose. The Assassin was revealed.");
        broadcastRoom(room);
        return;
      }
      const winner = room.state.currentTeam === "red" ? "blue" : "red";
      endGame(room.state, `${teamName(winner)} wins. ${teamName(room.state.currentTeam)} revealed the Assassin.`);
    } else if (card.owner === "neutral" || card.owner !== room.state.currentTeam) {
      if (card.owner === "red" || card.owner === "blue") decrementRemaining(room.state, card.owner);
      if (!checkWinCondition(room.state)) switchTurn(room.state, card.owner === "neutral" ? "Neutral card revealed." : `${teamName(card.owner)} card revealed.`);
    } else {
      decrementRemaining(room.state, card.owner);
      room.state.guessesRemaining = Math.max(0, room.state.guessesRemaining - 1);
      if (!checkWinCondition(room.state) && room.state.guessesRemaining === 0) switchTurn(room.state, "No guesses remaining.");
    }
    broadcastRoom(room);
  });

  socket.on("passTurn", () => {
    const room = getRoomForSocket(socket);
    if (!room || !isCurrentTeamRole(socket, "player") || room.state.phase !== "player" || room.state.gameOver) return;
    switchTurn(room.state, `${teamName(room.state.currentTeam)} passed.`);
    broadcastRoom(room);
  });

  socket.on("newGame", ({ warmup } = {}) => {
    const room = getRoomForSocket(socket);
    if (!room || room.hostId !== socket.id) return;
    const taken = room.rolesTaken;
    const clients = room.clients;
    const hostId = room.hostId;
    if (warmup) {
      room.state.warmup = createWarmupState(true);
      room.state.mode = "warmup";
    } else {
      room.state = createGameState(room.state.gameMode);
    }
    room.rolesTaken = taken;
    room.clients = clients;
    room.hostId = hostId;
    broadcastRoom(room);
  });

  socket.on("warmupAction", ({ action, clue, number, cardId, justification } = {}) => {
    const room = getRoomForSocket(socket);
    if (!room || !room.state.warmup.active) return;
    const warmup = room.state.warmup;
    if (action === "guided" && requireRole(socket, "agent")) {
      const guide = warmupGuides[warmup.guideIndex];
      if (guide) {
        warmup.clue = guide.clue;
        warmup.clueNumber = 1;
        warmup.status = `Guided clue loaded: ${guide.clue}.`;
      }
    }
    if (action === "submitClue" && requireRole(socket, "agent") && warmup.phase === "agent") {
      const clean = String(clue || warmup.clue || "").trim();
      const clueNumber = Number(number || 1);
      if (clean && Number.isInteger(clueNumber)) {
        warmup.clue = clean;
        warmup.clueNumber = clueNumber;
        warmup.guessesRemaining = clueNumber;
        warmup.selectedGuess = null;
        warmup.phase = "player";
        warmup.status = "Player view: choose the matching c-use and justify why the path is clear.";
      }
    }
    if (action === "select" && requireRole(socket, "player") && warmup.phase === "player") {
      const card = warmup.cards.find((item) => item.id === cardId);
      if (card && !card.revealed) warmup.selectedGuess = warmup.selectedGuess === cardId ? null : cardId;
    }
    if (action === "guess" && requireRole(socket, "player") && warmup.phase === "player" && warmup.selectedGuess) {
      const text = String(justification || "").trim();
      if (!text) return socket.emit("errorMessage", "Please write a short data-flow justification before submitting.");
      const guide = warmupGuides[warmup.guideIndex];
      const card = warmup.cards.find((item) => item.id === warmup.selectedGuess);
      card.revealed = true;
      warmup.selectedGuess = null;
      if (!guide || card.role !== "c-use" || card.variable !== guide.variable || card.covered) {
        warmup.status = "Bug: wrong warm-up target. Agent may give the next warm-up clue.";
        warmup.phase = "agent";
      } else {
        card.covered = true;
        warmup.progress += 1;
        warmup.status = `${guide.explanation} Justification: ${text}`;
        warmup.guideIndex += 1;
        warmup.phase = warmup.progress >= 3 ? "done" : "agent";
        if (warmup.phase === "done") warmup.status = "Warm-up complete. Host can start the full game.";
      }
      warmup.clue = "";
    }
    if (action === "pass" && requireRole(socket, "player") && warmup.phase === "player") {
      warmup.phase = "agent";
      warmup.clue = "";
      warmup.selectedGuess = null;
      warmup.status = "Pass: agent may give the next warm-up clue.";
    }
    if (action === "fullGame" && room.hostId === socket.id) {
      room.state.mode = "game";
      room.state.warmup.active = false;
    }
    broadcastRoom(room);
  });

  socket.on("disconnect", () => {
    const meta = socketMeta.get(socket.id);
    const room = meta?.roomCode ? rooms.get(meta.roomCode) : null;
    if (room) {
      if (meta.role) delete room.rolesTaken[meta.role];
      room.clients.delete(socket.id);
      if (room.hostId === socket.id || room.clients.size === 0) {
        rooms.delete(room.code);
      } else {
        addLog(room.state, "system", "Room", "A player disconnected; their role is available.");
        broadcastRoom(room);
      }
    }
    socketMeta.delete(socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Data-Flow Codenames listening on http://localhost:${PORT}`);
});
