const socket = io();

const roles = {
  "red-agent": { label: "Red Agent", team: "red", type: "agent" },
  "blue-agent": { label: "Blue Agent", team: "blue", type: "agent" },
  "red-player": { label: "Red Player", team: "red", type: "player" },
  "blue-player": { label: "Blue Player", team: "blue", type: "player" },
  "solo-agent": { label: "Agent", team: "red", type: "agent", mode: "solo" },
  "solo-player-1": { label: "Player 1", team: "red", type: "player", mode: "solo" },
  "solo-player-2": { label: "Player 2", team: "red", type: "player", mode: "solo" },
  "solo-player-3": { label: "Player 3", team: "red", type: "player", mode: "solo" },
  "solo-player": { label: "Player", team: "red", type: "player", mode: "solo" },
};

const roleSets = {
  teams: ["red-agent", "blue-agent", "red-player", "blue-player"],
  solo: ["solo-agent", "solo-player"],
};

const soloPlayerRoles = ["solo-player-1", "solo-player-2", "solo-player-3"];

let snapshot = null;
let screen = "start";
let lastError = "";
let setupMode = "choice";

const els = {
  startScreen: document.querySelector("#startScreen"),
  roleScreen: document.querySelector("#roleScreen"),
  gameScreen: document.querySelector("#gameScreen"),
  warmupPanel: document.querySelector("#warmupPanel"),
  commandBar: document.querySelector(".command-bar"),
  connectionStatus: document.querySelector("#connectionStatus"),
  createRoomBtn: document.querySelector("#createRoomBtn"),
  showJoinBtn: document.querySelector("#showJoinBtn"),
  joinPanel: document.querySelector("#joinPanel"),
  modePicker: document.querySelector("#modePicker"),
  roomCodeInput: document.querySelector("#roomCodeInput"),
  joinRoomBtn: document.querySelector("#joinRoomBtn"),
  roomCodeDisplay: document.querySelector("#roomCodeDisplay"),
  roomCodeText: document.querySelector("#roomCodeText"),
  setupMessage: document.querySelector("#setupMessage"),
  gameModeInputs: document.querySelectorAll("[name='gameMode']"),
  roleMessage: document.querySelector("#roleMessage"),
  roleButtons: document.querySelectorAll("[data-role]"),
  board: document.querySelector("#board"),
  blueScore: document.querySelector(".blue-score"),
  redScore: document.querySelector(".red-score"),
  blueScoreLabel: document.querySelector(".blue-score .team-pill"),
  redScoreLabel: document.querySelector(".red-score .team-pill"),
  blueRemaining: document.querySelector("#blueRemaining"),
  redRemaining: document.querySelector("#redRemaining"),
  gameRoomCode: document.querySelector("#gameRoomCode"),
  yourRoleInfo: document.querySelector("#yourRoleInfo"),
  gameRoomBanner: document.querySelector("#gameRoomBanner"),
  gameRoomCodeBig: document.querySelector("#gameRoomCodeBig"),
  currentClue: document.querySelector("#currentClue"),
  activeTeam: document.querySelector("#activeTeam"),
  guessInfo: document.querySelector("#guessInfo"),
  roleIndicator: document.querySelector("#roleIndicator"),
  phaseLabel: document.querySelector("#phaseLabel"),
  phaseHelp: document.querySelector("#phaseHelp"),
  cluePanel: document.querySelector("#cluePanel"),
  commandInput: document.querySelector("#commandInput"),
  clueNumber: document.querySelector("#clueNumber"),
  primaryAction: document.querySelector("#primaryAction"),
  guidedClueBtn: document.querySelector("#guidedClueBtn"),
  guessControls: document.querySelector("#guessControls"),
  justificationInput: document.querySelector("#justificationInput"),
  submitGuessBtn: document.querySelector("#submitGuessBtn"),
  passBtn: document.querySelector("#passBtn"),
  newGameBtn: document.querySelector("#newGameBtn"),
  changeRoleBtn: document.querySelector("#changeRoleBtn"),
  warmupStartBtn: document.querySelector("#warmupStartBtn"),
  gameLog: document.querySelector("#gameLog"),
  coverageTracker: document.querySelector("#coverageTracker"),
  gameOverBanner: document.querySelector("#gameOverBanner"),
  winnerText: document.querySelector("#winnerText"),
  warmupBoard: document.querySelector("#warmupBoard"),
  warmupClue: document.querySelector("#warmupClue"),
  warmupPhase: document.querySelector("#warmupPhase"),
  warmupStatus: document.querySelector("#warmupStatus"),
  warmupProgress: document.querySelector("#warmupProgress"),
  warmupCluePanel: document.querySelector("#warmupCluePanel"),
  warmupClueInput: document.querySelector("#warmupClueInput"),
  warmupClueNumber: document.querySelector("#warmupClueNumber"),
  warmupSubmitClueBtn: document.querySelector("#warmupSubmitClueBtn"),
  warmupGuidedClueBtn: document.querySelector("#warmupGuidedClueBtn"),
  warmupGuessControls: document.querySelector("#warmupGuessControls"),
  warmupJustificationInput: document.querySelector("#warmupJustificationInput"),
  warmupSubmitGuessBtn: document.querySelector("#warmupSubmitGuessBtn"),
  warmupPassBtn: document.querySelector("#warmupPassBtn"),
  restartWarmupBtn: document.querySelector("#restartWarmupBtn"),
  startAfterWarmupBtn: document.querySelector("#startAfterWarmupBtn"),
  helpBtn: document.querySelector("#helpBtn"),
  rulesModal: document.querySelector("#rulesModal"),
  closeRulesBtn: document.querySelector("#closeRulesBtn"),
};

function showScreen(next) {
  screen = next;
  els.startScreen.classList.toggle("hidden", next !== "start");
  els.roleScreen.classList.toggle("hidden", next !== "role");
  els.gameScreen.classList.toggle("hidden", next !== "game");
  els.warmupPanel.classList.toggle("hidden", next !== "warmup");
  els.commandBar.classList.toggle("hidden", next !== "game");
}

function setSetupMode(mode) {
  setupMode = mode;
  const creating = mode === "create";
  const joining = mode === "join";
  els.joinPanel.classList.toggle("hidden", !joining);
  els.modePicker.classList.toggle("hidden", !creating);
  els.createRoomBtn.classList.toggle("selected-action", creating);
  els.showJoinBtn.classList.toggle("selected-action", joining);
  els.createRoomBtn.textContent = "Create Room";
}

function createSelectedRoom() {
  const selectedMode = [...els.gameModeInputs].find((input) => input.checked)?.value || "teams";
  socket.emit("createRoom", { gameMode: selectedMode });
}

function currentRoleInfo() {
  return roles[snapshot?.role] || null;
}

function isHost() {
  return Boolean(snapshot?.isHost);
}

function isCurrentTeamAgent() {
  const role = currentRoleInfo();
  if (snapshot?.gameMode === "solo") return role?.type === "agent";
  return role?.type === "agent" && role.team === snapshot?.state.currentTeam;
}

function isCurrentTeamPlayer() {
  const role = currentRoleInfo();
  if (snapshot?.gameMode === "solo") return role?.type === "player";
  return role?.type === "player" && role.team === snapshot?.state.currentTeam;
}

function render() {
  if (!snapshot) return;
  const state = snapshot.state;
  els.roomCodeText.textContent = snapshot.roomCode;
  els.gameRoomCode.textContent = `Room Code: ${snapshot.roomCode}`;
  els.gameRoomCodeBig.textContent = snapshot.roomCode;
  els.gameRoomBanner.classList.toggle("hidden", !isHost());
  els.roomCodeDisplay.classList.toggle("hidden", !isHost());
  els.setupMessage.textContent = lastError;
  els.roleMessage.textContent = lastError || `Room Code: ${snapshot.roomCode}`;
  if (state.mode === "warmup" && state.warmup.active) {
    showScreen("warmup");
    renderWarmup();
  } else if (snapshot.role) {
    showScreen("game");
  } else if (screen !== "role") {
    showScreen("role");
  }
  renderRoles();
  renderGame();
}

function renderRoles() {
  const mode = snapshot?.gameMode === "solo" ? "solo" : "teams";
  const availableRoles = roleSets[mode];
  els.roleButtons.forEach((button, index) => {
    const role = availableRoles[index];
    button.classList.toggle("hidden", !role);
    if (!role) return;
    const takenBy = snapshot?.rolesTaken?.[role];
    const taken = role === "solo-player"
      ? soloPlayerRoles.every((item) => snapshot?.rolesTaken?.[item]) && !soloPlayerRoles.includes(snapshot.role)
      : Boolean(takenBy && role !== snapshot.role);
    button.dataset.role = role;
    button.disabled = taken;
    button.classList.toggle("taken", taken);
    button.classList.toggle("red-role", role.includes("red") || role.includes("solo"));
    button.classList.toggle("blue-role", role.includes("blue"));
    button.classList.toggle("player-role", roles[role].type === "player");
    button.textContent = `${roles[role].label}${taken ? " (taken)" : ""}`;
  });
}

function renderGame() {
  const state = snapshot.state;
  const role = currentRoleInfo();
  const soloMode = snapshot.gameMode === "solo";
  els.gameScreen.classList.toggle("solo-mode", soloMode);
  els.blueScore.classList.toggle("hidden", soloMode);
  els.redScoreLabel.textContent = soloMode ? "Targets" : "Red Team";
  els.blueScoreLabel.textContent = "Blue Team";
  els.blueRemaining.textContent = state.blueRemaining;
  els.redRemaining.textContent = state.redRemaining;
  els.yourRoleInfo.textContent = role ? role.label : "No role selected";
  els.currentClue.textContent = state.currentClue ? `${state.currentClue.toUpperCase()} ${state.clueNumber}` : "Waiting for clue";
  els.activeTeam.textContent = snapshot.gameMode === "solo" ? `Players (${state.phase})` : `${teamName(state.currentTeam)} (${state.phase})`;
  els.guessInfo.textContent = state.phase === "player" ? `${state.guessesRemaining} remaining` : `Waiting for ${snapshot.requiredRole || "game over"}`;
  els.roleIndicator.textContent = role
    ? `${isHost() ? "Host" : "Current Role"}: ${role.label}`
    : isHost()
      ? `Host Setup - Room Code: ${snapshot.roomCode}`
      : "Choose a role";
  els.newGameBtn.disabled = !isHost();
  els.warmupStartBtn.disabled = !isHost();
  els.changeRoleBtn.classList.toggle("hidden", !snapshot.role);
  els.gameOverBanner.classList.toggle("hidden", !state.gameOver);
  els.winnerText.textContent = state.winner || "";

  const agent = role?.type === "agent";
  const player = role?.type === "player";
  els.board.className = `card-grid ${agent ? "agent-view" : "player-view"}`;
  els.board.innerHTML = "";
  state.cards.forEach((card) => {
    const showOwner = Boolean(card.owner);
    const ownerClass = showOwner ? `owner-${card.owner}` : "owner-hidden";
    const stateClass = card.revealed ? "revealed" : "unrevealed";
    const button = document.createElement("button");
    button.type = "button";
    button.className = `code-card ${ownerClass} ${stateClass} ${card.selected ? "selected" : ""}`;
    button.disabled = state.gameOver || card.revealed || !isCurrentTeamPlayer() || state.phase !== "player";
    button.innerHTML = card.revealed
      ? `
        <span class="revealed-stamp">SENG-436</span>
        ${showOwner ? `<span class="owner-label">${ownerName(card.owner)}</span>` : ""}
      `
      : `
        <span class="card-id">${card.id}</span>
        <pre>${escapeHtml(card.code)}</pre>
        ${showOwner ? `<span class="owner-label">${ownerName(card.owner)}</span>` : ""}
      `;
    button.addEventListener("click", () => socket.emit("selectGuess", { cardId: card.id }));
    els.board.appendChild(button);
  });

  const canClue = isCurrentTeamAgent() && state.phase === "agent" && !state.gameOver;
  els.cluePanel.style.display = agent ? "flex" : "none";
  els.commandInput.disabled = !canClue;
  els.clueNumber.disabled = !canClue;
  els.primaryAction.disabled = !canClue;
  els.guidedClueBtn.disabled = !canClue;
  if (state.activeGuide?.clue && document.activeElement !== els.commandInput) {
    els.commandInput.value = state.activeGuide.clue.split(",")[0] || state.activeGuide.clue;
    els.clueNumber.value = String(state.activeGuide.total || 1);
  }

  const canGuess = isCurrentTeamPlayer() && state.phase === "player" && !state.gameOver;
  els.guessControls.style.display = player ? "flex" : "none";
  els.justificationInput.disabled = !canGuess;
  els.submitGuessBtn.disabled = !canGuess || !state.selectedGuess || !els.justificationInput.value.trim();
  els.passBtn.disabled = !canGuess;
  renderStatus();
  renderCoverage();
  renderLog();
}

function renderStatus() {
  const state = snapshot.state;
  const role = currentRoleInfo();
  if (!role) {
    els.phaseLabel.textContent = "Role Select";
    els.phaseHelp.textContent = "Choose one available role.";
    return;
  }
  els.phaseLabel.textContent = state.phase === "agent" ? "Agent Turn" : state.phase === "player" ? "Player Turn" : "Game Over";
  if (isCurrentTeamAgent() && state.phase === "agent") els.phaseHelp.textContent = `${role.label} may submit a clue.`;
  else if (isCurrentTeamPlayer() && state.phase === "player") els.phaseHelp.textContent = `${role.label} may select a card and justify it.`;
  else els.phaseHelp.textContent = `Waiting for ${snapshot.requiredRole || "game over"}.`;
}

function renderCoverage() {
  els.coverageTracker.innerHTML = "";
  snapshot.state.coverage.forEach((item) => {
    const row = document.createElement("div");
    row.className = "coverage-item";
    const pct = item.total ? Math.min(100, Math.round((item.covered / item.total) * 100)) : 0;
    row.innerHTML = `
      <div class="coverage-top"><span>${escapeHtml(item.criterion)}</span><strong>${item.covered}/${item.total}</strong></div>
      <div class="bar"><span style="width:${pct}%"></span></div>
      <span class="coverage-variable">${escapeHtml(item.variable)}</span>
    `;
    els.coverageTracker.appendChild(row);
  });
}

function renderLog() {
  els.gameLog.innerHTML = "";
  snapshot.state.log.filter((entry) => entry.label !== "Guided Clue").forEach((entry) => {
    const item = document.createElement("div");
    item.className = `log-entry ${entry.type}`;
    item.innerHTML = `
      <div class="log-time"><span>${escapeHtml(entry.time)}</span><span>${escapeHtml(entry.label)}</span></div>
      <strong>${escapeHtml(entry.label)}</strong>
      <span>${escapeHtml(entry.message)}</span>
    `;
    els.gameLog.appendChild(item);
  });
}

function renderWarmup() {
  const warmup = snapshot.state.warmup;
  const role = currentRoleInfo();
  const isAgent = role?.type === "agent";
  const isPlayer = role?.type === "player";
  const isDone = warmup.phase === "done";
  els.warmupPhase.textContent = isDone ? "Warm-up Complete" : isAgent ? "Warm-up Agent View" : isPlayer ? "Warm-up Player View" : "Warm-up Public View";
  els.warmupClue.textContent = warmup.clue ? `${warmup.clue.toUpperCase()} ${warmup.clueNumber}` : "Waiting for warm-up clue";
  els.warmupStatus.textContent = warmup.status;
  els.warmupProgress.textContent = `${warmup.progress}/3`;
  els.warmupCluePanel.style.display = isAgent && warmup.phase === "agent" ? "flex" : "none";
  els.warmupGuessControls.style.display = isPlayer && warmup.phase === "player" ? "flex" : "none";
  els.restartWarmupBtn.disabled = !isHost();
  els.startAfterWarmupBtn.disabled = !isHost();
  els.warmupSubmitGuessBtn.disabled = !warmup.selectedGuess || !els.warmupJustificationInput.value.trim();
  els.warmupBoard.innerHTML = "";
  els.warmupBoard.className = `card-grid warmup-board ${isAgent ? "agent-view" : "player-view"}`;
  warmup.cards.forEach((card) => {
    const owner = card.owner || "hidden";
    const button = document.createElement("button");
    button.type = "button";
    button.className = `code-card owner-${owner} ${card.selected ? "selected" : ""} ${card.revealed ? "revealed" : ""}`;
    button.disabled = !isPlayer || warmup.phase !== "player" || card.revealed;
    button.innerHTML = card.revealed
      ? `
        <span class="revealed-stamp">SENG-436</span>
        ${card.variable ? `<span class="owner-label">${escapeHtml(card.variable)}</span>` : ""}
      `
      : `
        <span class="card-id">${card.id}</span>
        <pre>${escapeHtml(card.code)}</pre>
        ${card.variable ? `<span class="owner-label">${escapeHtml(card.variable)}</span>` : ""}
      `;
    button.addEventListener("click", () => socket.emit("warmupAction", { action: "select", cardId: card.id }));
    els.warmupBoard.appendChild(button);
  });
}

function teamName(team) {
  return team === "red" ? "Red Team" : "Blue Team";
}

function ownerName(owner) {
  if (snapshot?.gameMode === "solo" && owner === "red") return "Target";
  if (owner === "red") return "Red";
  if (owner === "blue") return "Blue";
  if (owner === "black") return "Assassin";
  if (owner === "target") return "Target";
  return "Neutral";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function openPreamble() {
  els.closeRulesBtn.textContent = "Continue to Game Setup";
  els.closeRulesBtn.dataset.action = "setup";
  els.rulesModal.classList.remove("hidden");
}

function openReferenceOnly() {
  els.closeRulesBtn.textContent = "Continue";
  els.closeRulesBtn.dataset.action = "close";
  els.rulesModal.classList.remove("hidden");
}

socket.on("connect", () => {
  els.connectionStatus.textContent = "Connected. Create a host room or join with a room code.";
});

socket.on("disconnect", () => {
  els.connectionStatus.textContent = "Disconnected from server.";
});

socket.on("roomCreated", ({ roomCode }) => {
  lastError = "";
  els.roomCodeText.textContent = roomCode;
});

socket.on("roomJoined", () => {
  lastError = "";
  showScreen("role");
});

socket.on("roleSelected", () => {
  lastError = "";
  showScreen("game");
});

socket.on("stateUpdate", (data) => {
  snapshot = data;
  render();
});

socket.on("roomNotFound", () => {
  lastError = "Room not found.";
  els.setupMessage.textContent = lastError;
});

socket.on("roleTaken", () => {
  lastError = "Role already taken";
  els.roleMessage.textContent = lastError;
});

socket.on("errorMessage", (message) => {
  lastError = message;
  if (screen === "role") els.roleMessage.textContent = message;
  else els.setupMessage.textContent = message;
});

els.createRoomBtn.addEventListener("click", () => {
  if (setupMode !== "create") {
    setSetupMode("create");
    return;
  }
  createSelectedRoom();
});
els.gameModeInputs.forEach((input) => {
  input.addEventListener("change", () => {
    if (setupMode === "create") createSelectedRoom();
  });
  input.closest("label")?.addEventListener("click", () => {
    if (setupMode === "create" && input.checked) createSelectedRoom();
  });
});
els.showJoinBtn.addEventListener("click", () => {
  setSetupMode("join");
});
els.joinRoomBtn.addEventListener("click", () => socket.emit("joinRoom", { roomCode: els.roomCodeInput.value.trim() }));
els.roomCodeInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") socket.emit("joinRoom", { roomCode: els.roomCodeInput.value.trim() });
});
els.roleButtons.forEach((button) => button.addEventListener("click", () => socket.emit("selectRole", { role: button.dataset.role })));
els.changeRoleBtn.addEventListener("click", () => {
  socket.emit("leaveRole");
  showScreen("role");
});
els.primaryAction.addEventListener("click", () => {
  socket.emit("submitClue", { clue: els.commandInput.value.trim(), number: Number(els.clueNumber.value) });
  els.commandInput.value = "";
});
els.guidedClueBtn.addEventListener("click", () => socket.emit("useGuidedClue"));
els.submitGuessBtn.addEventListener("click", () => {
  const justification = els.justificationInput.value.trim();
  if (!justification) {
    lastError = "Please write a short data-flow justification before submitting.";
    render();
    return;
  }
  socket.emit("submitGuess", { justification });
  els.justificationInput.value = "";
});
els.passBtn.addEventListener("click", () => socket.emit("passTurn"));
els.newGameBtn.addEventListener("click", () => socket.emit("newGame"));
els.warmupStartBtn.addEventListener("click", () => socket.emit("newGame", { warmup: true }));
els.restartWarmupBtn.addEventListener("click", () => socket.emit("newGame", { warmup: true }));
els.startAfterWarmupBtn.addEventListener("click", () => socket.emit("warmupAction", { action: "fullGame" }));
els.warmupGuidedClueBtn.addEventListener("click", () => socket.emit("warmupAction", { action: "guided" }));
els.warmupSubmitClueBtn.addEventListener("click", () => socket.emit("warmupAction", { action: "submitClue", clue: els.warmupClueInput.value.trim(), number: Number(els.warmupClueNumber.value) }));
els.warmupSubmitGuessBtn.addEventListener("click", () => {
  const justification = els.warmupJustificationInput.value.trim();
  if (!justification) {
    lastError = "Please write a short data-flow justification before submitting.";
    render();
    return;
  }
  socket.emit("warmupAction", { action: "guess", justification });
  els.warmupJustificationInput.value = "";
});
els.warmupPassBtn.addEventListener("click", () => socket.emit("warmupAction", { action: "pass" }));
els.commandInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") els.primaryAction.click();
});
els.justificationInput.addEventListener("input", render);
els.warmupJustificationInput.addEventListener("input", render);
els.helpBtn.addEventListener("click", openReferenceOnly);
els.closeRulesBtn.addEventListener("click", () => {
  els.rulesModal.classList.add("hidden");
  if (els.closeRulesBtn.dataset.action === "setup") {
    setSetupMode("choice");
    showScreen("start");
  }
});

for (let i = 1; i <= 9; i += 1) {
  const option = document.createElement("option");
  option.value = String(i);
  option.textContent = String(i);
  els.clueNumber.appendChild(option);
  const warmupOption = document.createElement("option");
  warmupOption.value = String(i);
  warmupOption.textContent = String(i);
  els.warmupClueNumber.appendChild(warmupOption);
}

openPreamble();
