# Data-Flow Codenames Multiplayer

Vanilla JS + Node.js + Express + Socket.IO multiplayer version of the Data-Flow Codenames teaching prototype.

## Install and Run

```bash
npm install
npm start
```

Open the game in a browser:

```text
http://localhost:3000
```

For local testing, open `http://localhost:3000` in multiple browser tabs on the same computer.

## Four-PC Flow

Use this flow when four computers are used and the room creator is also one of the players.

1. PC 1 opens the site, chooses a mode, and clicks `Create Room`.
2. PC 1 sees the room code and then chooses one of the four roles.
3. PCs 2, 3, and 4 open the site, click `Join Room`, enter the same room code, and choose the remaining roles.
4. In `2 vs 2`, the four roles are:
   - Red Agent
   - Red Player
   - Blue Agent
   - Blue Player
5. In `1 Agent + 3 Players`, the four roles are:
   - Agent
   - Player 1
   - Player 2
   - Player 3

The room creator keeps host controls such as `New Game` and warm-up start, but their board visibility follows the role they selected. If the creator chooses an Agent role, they see owner colors. If the creator chooses a Player role, unrevealed owner colors remain hidden.

## Game Modes

`2 vs 2` is the classic team mode. Red and Blue each have one Agent and one Player. The team with 9 cards starts.

`1 Agent + 3 Players` is a cooperative mode. One Agent gives clues and three Players guess. The target cards use the red owner internally; blue, neutral, and Assassin cards are distractors. Revealing all target cards wins. Revealing the Assassin loses.

## Player Flow

1. Players open the same site from another tab, phone, or computer.
2. Click `Join Room`.
3. Enter the room code.
4. If the room does not exist, the app shows `Room not found.`
5. Choose one available role:
   - Red Agent
   - Red Player
   - Blue Agent
   - Blue Player

Each role can be held by only one connected client. If a player disconnects or changes role, the role becomes available again.

## Views

Agent view shows hidden owner information for all cards, so agents can give clues. Agent cards still show only card id and code snippet on the card face; D / c-use / p-use badges are intentionally hidden.

Player views hide unrevealed owners. Agent views show owner colors. The room creator follows their selected role.

D / c-use / p-use data remains in server state for feedback and teaching logs, but it is not printed on cards because visible role tags would make the Codenames deduction too direct.

## Gameplay

The server is authoritative. Clients send action events, and the server mutates room state and broadcasts updates to every client in the room.

The board is distributed as:

- Starting team: 9 cards
- Other team: 8 cards
- Neutral: 7 cards
- Assassin: 1 card

The team with 9 cards always starts. The first required role is `${startingTeam}-agent`.

Players must write a short data-flow justification before submitting a guess. Empty justification is rejected with:

```text
Please write a short data-flow justification before submitting.
```

## Guided Clue Logic

Guided clues are generated only from the active team's unrevealed cards. Opponent, neutral, and Assassin cards are never selected as targets. Assassin card code, variable, category, and role are not used as a target source.

The generator groups active-team cards by semantic category:

- output
- calculation
- condition
- setup
- entry
- update
- decision
- repeat
- finish

It removes categories that overlap with the Assassin, avoids exact board code tokens and banned clue tokens, reduces clue count when opponent or neutral overlap is high, and chooses the safest highest-count clue. If no safe clue exists, it reports:

```text
No safe guided clue available for this team.
```

## Socket Events

Client to server:

- `createRoom`
- `joinRoom`
- `selectRole`
- `submitClue`
- `useGuidedClue`
- `selectGuess`
- `submitGuess`
- `passTurn`
- `newGame`
- `leaveRole`
- `warmupAction`

Server to client:

- `roomCreated`
- `roomJoined`
- `roleSelected`
- `stateUpdate`
- `errorMessage`
- `roleTaken`
- `roomNotFound`

## Deployment Notes

This app can run on any Node host that supports WebSockets. Expose the configured port, set `PORT` if needed, and make sure reverse proxies support Socket.IO/WebSocket upgrades.

For deployment beyond localhost, use a host or tunnel that supports WebSocket upgrades, then share that URL with the players.
