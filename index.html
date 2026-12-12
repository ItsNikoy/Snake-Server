<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>SNAKE</title>
  <script src="https://snake-server-wf2i.onrender.com/socket.io/socket.io.js"></script>
  <style>
    :root {
      --neon-cyan: #00f3ff;
      --neon-green: #00ff9d;
      --neon-yellow: #ffe66d;
      --bg-dark: #04101c;
      --panel-bg: rgba(6, 22, 36, 0.92);
      --border-glow: rgba(0, 243, 255, 0.38);
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      user-select: none;
      -webkit-user-select: none;
      font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    }

    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: linear-gradient(135deg, #041a2f 0%, #063846 48%, #0b4f3a 78%, #3c4d1e 100%);
      color: #ffffff;
    }

    canvas#gameCanvas {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      display: block;
      z-index: 1;
    }

    .top-bar-global {
      position: fixed;
      top: 12px;
      right: 14px;
      z-index: 50;
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .pill-badge {
      background: rgba(5, 20, 34, 0.9);
      border: 1px solid var(--border-glow);
      padding: 7px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      color: var(--neon-cyan);
      cursor: pointer;
    }

    #homeScreen {
      position: fixed;
      inset: 0;
      z-index: 20;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 52px 14px 18px;
      background: linear-gradient(135deg, rgba(4, 24, 44, 0.88), rgba(7, 62, 68, 0.84) 55%, rgba(65, 78, 26, 0.82) 100%);
      overflow-y: auto;
    }

    #homeScreen.hidden {
      display: none;
    }

    .home-layout {
      width: 100%;
      max-width: 1180px;
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 16px;
      align-items: start;
    }

    @media (max-width: 880px) {
      .home-layout {
        grid-template-columns: 1fr;
      }
    }

    .home-card, .side-card {
      background: var(--panel-bg);
      border: 1.5px solid var(--border-glow);
      border-radius: 18px;
      padding: 18px;
      box-shadow: 0 10px 34px rgba(0, 0, 0, 0.35);
    }

    .game-title {
      font-size: clamp(2.2rem, 5vw, 3rem);
      font-weight: 900;
      letter-spacing: 6px;
      text-align: center;
      margin-bottom: 12px;
      background: linear-gradient(90deg, #00f3ff, #00ff9d, #ffe66d);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .nick-row {
      display: flex;
      gap: 8px;
      margin-bottom: 10px;
    }

    .nickname-input {
      flex: 1;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1.5px solid rgba(0, 243, 255, 0.45);
      background: rgba(4, 15, 27, 0.92);
      color: #fff;
      font-size: 15px;
      font-weight: 700;
      text-align: center;
      outline: none;
    }

    .btn {
      width: 100%;
      padding: 12px 14px;
      border-radius: 11px;
      border: none;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.8px;
      cursor: pointer;
      text-transform: uppercase;
    }

    .btn-primary {
      background: linear-gradient(135deg, #00f3ff, #00ff9d);
      color: #03131d;
      font-size: 15px;
      margin-bottom: 8px;
    }

    .btn-row-2 {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }

    .btn-outline {
      background: rgba(9, 28, 45, 0.92);
      color: var(--neon-cyan);
      border: 1.5px solid rgba(0, 243, 255, 0.4);
      font-size: 12px;
      padding: 10px 8px;
    }

    .box-section {
      background: rgba(4, 16, 29, 0.85);
      border: 1px solid rgba(0, 243, 255, 0.22);
      border-radius: 12px;
      padding: 11px;
      margin-bottom: 10px;
    }

    .box-title {
      font-size: 12px;
      font-weight: 800;
      color: var(--neon-cyan);
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .tab-bar {
      display: flex;
      gap: 6px;
      margin-bottom: 8px;
      flex-wrap: wrap;
    }

    .tab-btn {
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid rgba(0, 243, 255, 0.35);
      background: rgba(8, 25, 42, 0.85);
      color: #b8d8eb;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
    }

    .tab-btn.active {
      background: rgba(0, 255, 157, 0.22);
      border-color: var(--neon-green);
      color: var(--neon-green);
    }

    .code-pill {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      letter-spacing: 1.5px;
      background: rgba(0, 243, 255, 0.12);
      border: 1px solid rgba(0, 243, 255, 0.4);
      color: var(--neon-cyan);
      padding: 5px 9px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 800;
    }

    select, input[type="text"] {
      background: rgba(7, 22, 38, 0.95);
      border: 1px solid rgba(0, 243, 255, 0.35);
      border-radius: 8px;
      color: #fff;
      font-size: 12px;
      padding: 7px 9px;
      outline: none;
    }

    .color-row {
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
      margin-top: 6px;
    }

    .color-swatch {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 2px solid rgba(255, 255, 255, 0.25);
      cursor: pointer;
      padding: 0;
    }

    .color-swatch.selected {
      border-color: #ffffff;
      box-shadow: 0 0 10px #ffffff;
      transform: scale(1.1);
    }

    .rainbow-swatch {
      background: linear-gradient(135deg, #ff0000, #ff7f00, #ffff00, #00ff00, #00e5ff, #0066ff, #9400d3);
    }

    .small-btn {
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid rgba(0, 243, 255, 0.45);
      background: rgba(0, 243, 255, 0.16);
      color: var(--neon-cyan);
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }

    .small-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .small-btn.active {
      background: rgba(0, 255, 157, 0.24);
      border-color: var(--neon-green);
      color: var(--neon-green);
    }

    .small-btn.danger {
      background: rgba(255, 65, 95, 0.22);
      border-color: #ff5c77;
      color: #ff99aa;
    }

    .small-btn.blurred-locked {
      filter: blur(1.2px);
      opacity: 0.42;
      pointer-events: none;
      cursor: not-allowed;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 7px;
      text-align: center;
    }

    .stat-box {
      background: rgba(10, 30, 48, 0.85);
      border: 1px solid rgba(0, 243, 255, 0.18);
      border-radius: 8px;
      padding: 8px 5px;
    }

    .stat-val {
      font-size: 15px;
      font-weight: 900;
      color: var(--neon-green);
    }

    .stat-lbl {
      font-size: 9.5px;
      color: #9ec0d6;
      text-transform: uppercase;
    }

    .rules-scroll-body {
      max-height: 58vh;
      overflow-y: auto;
      padding-right: 8px;
      font-size: 13px;
      line-height: 1.65;
      color: #e3f4fc;
    }

    .rules-scroll-body h4 {
      color: var(--neon-cyan);
      margin: 12px 0 5px;
      font-size: 14px;
    }

    .rules-scroll-body h4:first-child {
      margin-top: 0;
    }

    .rules-scroll-body ul {
      padding-left: 18px;
      margin-bottom: 8px;
    }

    .rules-scroll-body li {
      margin-bottom: 6px;
    }

    .user-search-card {
      background: rgba(8, 28, 46, 0.95);
      border: 1px solid rgba(0, 243, 255, 0.3);
      border-radius: 10px;
      padding: 9px 11px;
      margin-bottom: 8px;
      font-size: 12px;
      line-height: 1.55;
    }

    .list-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      padding: 6px 8px;
      border-radius: 8px;
      background: rgba(8, 25, 42, 0.85);
      margin-bottom: 5px;
      font-size: 11.5px;
    }

    .clickable-name {
      cursor: pointer;
      text-decoration: underline;
      text-decoration-color: rgba(0, 243, 255, 0.45);
    }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 70;
      background: rgba(3, 12, 22, 0.82);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 14px;
    }

    .modal-backdrop.active {
      display: flex;
    }

    .modal-box {
      width: 100%;
      max-width: 640px;
      max-height: 82vh;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      background: var(--panel-bg);
      border: 1.5px solid var(--neon-cyan);
      border-radius: 18px;
      padding: 18px;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      padding-bottom: 8px;
    }

    .close-btn {
      background: rgba(255, 255, 255, 0.12);
      border: none;
      color: #fff;
      width: 28px;
      height: 28px;
      border-radius: 8px;
      font-size: 15px;
      font-weight: 900;
      cursor: pointer;
    }

    .server-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      background: rgba(6, 20, 34, 0.92);
      border: 1px solid rgba(0, 243, 255, 0.25);
      border-radius: 11px;
      padding: 9px 12px;
      margin-bottom: 7px;
      font-size: 12px;
    }

    #gameHud {
      position: fixed;
      inset: 0;
      z-index: 15;
      pointer-events: none;
      display: none;
    }

    #gameHud.active {
      display: block;
    }

    .hud-top-left {
      position: absolute;
      top: 12px;
      left: 14px;
      background: rgba(5, 20, 34, 0.88);
      border: 1px solid rgba(0, 243, 255, 0.3);
      border-radius: 12px;
      padding: 9px 12px;
      pointer-events: auto;
      font-size: 12px;
      max-width: 390px;
    }

    .hud-timer-center {
      position: absolute;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(5, 20, 34, 0.9);
      border: 1px solid rgba(0, 243, 255, 0.35);
      border-radius: 999px;
      padding: 7px 18px;
      font-weight: 900;
      font-size: 13px;
      text-align: center;
    }

    .respawn-banner {
      position: absolute;
      top: 56px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(6, 24, 38, 0.94);
      border: 1.5px solid var(--neon-yellow);
      color: var(--neon-yellow);
      border-radius: 999px;
      padding: 7px 18px;
      font-size: 12.5px;
      font-weight: 800;
      display: none;
    }

    .respawn-banner.active {
      display: block;
    }

    .party-invite-banner {
      position: fixed;
      top: 98px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 95;
      background: rgba(6, 24, 40, 0.97);
      border: 1.5px solid var(--neon-green);
      border-radius: 14px;
      padding: 10px 14px;
      display: none;
      align-items: center;
      gap: 10px;
      box-shadow: 0 8px 26px rgba(0, 0, 0, 0.45);
      font-size: 12.5px;
    }

    .party-invite-banner.active {
      display: flex;
    }

    .hud-leaderboard {
      position: absolute;
      top: 56px;
      right: 14px;
      width: 255px;
      max-height: 290px;
      overflow-y: auto;
      background: rgba(5, 20, 34, 0.88);
      border: 1px solid rgba(0, 243, 255, 0.25);
      border-radius: 12px;
      padding: 9px 11px;
      font-size: 11.5px;
      pointer-events: auto;
    }

    .mic-riser-widget {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(8, 24, 40, 0.95);
      border: 1px solid rgba(0, 255, 157, 0.45);
      border-radius: 8px;
      padding: 3px 8px;
    }

    .mic-riser-track {
      position: relative;
      width: 8px;
      height: 22px;
      background: rgba(255, 255, 255, 0.16);
      border-radius: 999px;
      overflow: hidden;
    }

    .mic-riser-fill {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 12%;
      background: linear-gradient(180deg, #ffe66d, #00ff9d, #00f3ff);
      transition: height 55ms linear;
    }

    .chat-box {
      position: absolute;
      bottom: 14px;
      left: 14px;
      width: 380px;
      max-width: calc(100vw - 28px);
      background: rgba(5, 20, 34, 0.88);
      border: 1px solid rgba(0, 243, 255, 0.28);
      border-radius: 12px;
      padding: 10px;
      pointer-events: auto;
    }

    .chat-messages {
      height: 125px;
      overflow-y: auto;
      font-size: 12px;
      margin-bottom: 8px;
    }

    .vote-panel {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 360px;
      max-width: calc(100vw - 28px);
      background: var(--panel-bg);
      border: 1.5px solid var(--neon-cyan);
      border-radius: 16px;
      padding: 16px;
      z-index: 40;
      display: none;
      pointer-events: auto;
    }

    .vote-panel.active {
      display: block;
    }

    .vote-option {
      width: 100%;
      display: flex;
      justify-content: space-between;
      padding: 10px 12px;
      margin-top: 7px;
      border-radius: 10px;
      background: rgba(7, 22, 38, 0.92);
      border: 1.5px solid rgba(0, 243, 255, 0.35);
      color: #fff;
      font-weight: 800;
      cursor: pointer;
    }

    .toast-msg {
      position: fixed;
      top: 54px;
      left: 50%;
      transform: translateX(-50%);
      background: linear-gradient(135deg, #00f3ff, #00ff9d);
      color: #03131d;
      font-weight: 800;
      font-size: 12.5px;
      padding: 9px 16px;
      border-radius: 999px;
      z-index: 120;
      display: none;
    }
  </style>
</head>
<body>
  <canvas id="gameCanvas"></canvas>

  <div class="top-bar-global">
    <div class="pill-badge" id="fpsBadge">FPS: --</div>
    <div class="pill-badge" id="pingBadge">Ping: -- ms</div>
    <div class="pill-badge" id="regionBadge">Region: --</div>
    <button class="pill-badge" type="button" id="musicBtn">Music: On</button>
  </div>

  <div class="party-invite-banner" id="partyInviteBanner">
    <span id="partyInviteText">Invited to party</span>
    <button class="small-btn active" type="button" id="acceptPartyInviteBtn">Accept</button>
    <button class="small-btn danger" type="button" id="declinePartyInviteBtn">Decline</button>
  </div>

  <div id="homeScreen">
    <div class="home-layout">
      <div class="home-card">
        <div class="game-title">SNAKE</div>

        <div class="nick-row">
          <input id="nickInput" class="nickname-input" type="text" maxlength="16" placeholder="Enter your nickname..." />
          <button class="small-btn" type="button" id="saveNickBtn">Save</button>
        </div>

        <div class="btn-row-2">
          <button class="btn btn-primary" id="quickPlayBtn" style="margin-bottom:0;">&#9889; Quick Play</button>
          <button class="btn btn-outline" id="openServersBtn">Servers</button>
        </div>

        <div class="box-section">
          <div class="box-title">
            <span>Join Private Server Code</span>
            <span style="display:flex;gap:6px;">
              <input id="privateCodeInput" type="text" maxlength="12" placeholder="Room code..." style="width:125px;" />
              <button class="small-btn" type="button" id="joinCodeBtn">Join</button>
            </span>
          </div>
        </div>

        <div class="box-section">
          <div class="box-title">
            <span>Snake Colour &amp; Effect</span>
            <select id="effectSelect">
              <option value="rainbow">Rainbow Effect</option>
              <option value="fire">Fire Effect</option>
              <option value="frost">Frost Effect</option>
              <option value="none">No Effect</option>
            </select>
          </div>
          <div class="color-row" id="colorSwatches">
            <button type="button" class="color-swatch rainbow-swatch selected" data-color="rainbow" title="Rainbow"></button>
            <button type="button" class="color-swatch" data-color="#ff2a55" style="background:#ff2a55;" title="Red"></button>
            <button type="button" class="color-swatch" data-color="#ff7b00" style="background:#ff7b00;" title="Orange"></button>
            <button type="button" class="color-swatch" data-color="#ffe66d" style="background:#ffe66d;" title="Yellow"></button>
            <button type="button" class="color-swatch" data-color="#00ff9d" style="background:#00ff9d;" title="Green"></button>
            <button type="button" class="color-swatch" data-color="#00e5ff" style="background:#00e5ff;" title="Cyan"></button>
            <button type="button" class="color-swatch" data-color="#4d79ff" style="background:#4d79ff;" title="Blue"></button>
            <button type="button" class="color-swatch" data-color="#b829ff" style="background:#b829ff;" title="Purple"></button>
            <button type="button" class="color-swatch" data-color="#ff4dd2" style="background:#ff4dd2;" title="Pink"></button>
          </div>
        </div>

        <div class="box-section">
          <div class="box-title"><span>Your Stats</span><span id="profileIdLabel">STATS</span></div>
          <div class="stats-grid">
            <div class="stat-box"><div class="stat-val" id="statBest">0</div><div class="stat-lbl">Points</div></div>
            <div class="stat-box"><div class="stat-val" id="statKills">0</div><div class="stat-lbl">Kills</div></div>
            <div class="stat-box"><div class="stat-val" id="statFood">0</div><div class="stat-lbl">Food</div></div>
            <div class="stat-box"><div class="stat-val" id="statWins">0</div><div class="stat-lbl">Wins</div></div>
          </div>
        </div>

        <!-- Main Device Tab & 12-Character Device Transfer Code -->
        <div class="box-section">
          <div class="tab-bar">
            <button type="button" class="tab-btn active" id="tabMainDeviceBtn">Main Device</button>
            <button type="button" class="tab-btn" id="tabTransferCodeBtn">12-Char Transfer Code</button>
          </div>

          <div id="panelMainDevice">
            <div style="font-size:12px;color:#d6eef8;margin-bottom:8px;">
              <b>Current Device:</b> <span id="mainDeviceTypeLabel">Desktop</span> •
              <b>Status:</b> <span id="mainDeviceStatusLabel" style="color:#00ff9d;">Main Device</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <button class="small-btn active" type="button" id="setMainDeviceBtn">Set as Main Device</button>
              <span class="code-pill" id="mainDeviceCodePreview">------------</span>
              <button class="small-btn" type="button" id="copyTransferCodeBtn">Copy Code</button>
            </div>
          </div>

          <div id="panelTransferCode" style="display:none;">
            <div style="font-size:11.5px;color:#b8d8eb;margin-bottom:6px;">
              Your 12-character device transfer code:
            </div>
            <div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap;">
              <span class="code-pill" id="transferCodeDisplay">------------</span>
              <button class="small-btn" type="button" id="regenTransferCodeBtn">New 12-Char Code</button>
            </div>
            <div style="display:flex;gap:6px;">
              <input id="importTransferCodeInput" type="text" maxlength="12" placeholder="Enter 12-char code..." style="flex:1;text-transform:uppercase;" />
              <button class="small-btn active" type="button" id="applyTransferCodeBtn">Load Code</button>
            </div>
          </div>
        </div>

        <div class="box-section" style="margin-bottom:0;">
          <div class="box-title">
            <span>Rules, Controls &amp; How to Play</span>
            <button class="small-btn active" type="button" id="openRulesModalBtn">Open Scrollable Guide</button>
          </div>
          <div style="font-size:12px;color:#c2e2f2;">
            Click <b>Open Scrollable Guide</b> to open a scrollable window with full rules, controls, boosting mechanics, and round voting instructions.
          </div>
        </div>
      </div>

      <div class="side-card">
        <div class="box-section" id="nikoyAdminSection" style="display:none;">
          <div class="box-title">
            <span>Nikoy Ban &amp; Server Mods</span>
            <span style="color:#ffe66d;">Nikoy Only</span>
          </div>
          <div style="display:flex;gap:6px;margin-bottom:8px;">
            <input id="banTargetInput" type="text" maxlength="32" placeholder="Player name or ID..." style="flex:1;" />
            <button class="small-btn danger" type="button" id="banPlayerBtn">Ban</button>
            <button class="small-btn" type="button" id="unbanPlayerBtn">Unban</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            <button class="small-btn" type="button" id="modToggleTauntsBtn">Taunts: On</button>
            <button class="small-btn" type="button" id="modToggleNoKillBtn">No-Kill: Off</button>
          </div>
          <div id="bannedListDisplay" style="font-size:11px;color:#9ec0d6;">No active bans listed.</div>
        </div>

        <div class="box-section">
          <div class="box-title">
            <span>Friends</span>
            <span style="display:flex;gap:4px;">
              <input id="friendAddInput" type="text" maxlength="16" placeholder="Friend name..." style="width:115px;" />
              <button class="small-btn" type="button" id="addFriendBtn">Add</button>
            </span>
          </div>
          <div id="friendsListHome" style="max-height:130px;overflow-y:auto;"></div>
        </div>

        <div class="box-section">
          <div class="box-title">
            <span>Party (1 Party Limit)</span>
            <span id="partyRoleBadge" style="color:#ffe66d;">0 / 1 Party Created</span>
          </div>
          <div id="partyMembersHome" style="font-size:11.5px;color:#9ec0d6;margin-bottom:8px;">
            Create your single party first. Once created, Invite Friends to Party unlocks.
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="small-btn active" type="button" id="createPartyBtn">Create Party</button>
            <button class="small-btn" type="button" id="inviteFriendsToPartyBtn" disabled>Invite Friends to Party</button>
            <button class="small-btn danger" type="button" id="leavePartyHomeBtn" style="display:none;">Leave Party</button>
          </div>
        </div>

        <div class="box-section" style="margin-bottom:0;">
          <div class="box-title"><span>All-Time Leaderboard</span><span>Kills • Points • Food • Wins</span></div>
          <div style="display:flex;gap:6px;margin-bottom:8px;">
            <input id="leaderboardUserSearchInput" type="text" maxlength="20" placeholder="Search username..." style="flex:1;" />
            <button class="small-btn" type="button" id="leaderboardUserSearchBtn">Search</button>
            <button class="small-btn" type="button" id="leaderboardUserClearBtn">Clear</button>
          </div>
          <div id="searchedUserStatsBox" style="display:none;"></div>
          <div id="allTimeBoard" style="max-height:190px;overflow-y:auto;margin-top:6px;"></div>
        </div>
      </div>
    </div>
  </div>

  <div id="gameHud">
    <div class="hud-top-left">
      <div id="hudRoomInfo">Room: --</div>
      <div id="hudPlayerStats" style="margin-top:4px;color:#00f3ff;font-weight:800;">Points: 0 | Kills: 0</div>
      <div style="display:flex;gap:6px;margin-top:7px;flex-wrap:wrap;align-items:center;">
        <button class="small-btn" type="button" id="serverInfoBtn">Server Info</button>
        <button class="small-btn" type="button" id="leaveRoomBtn">Leave</button>
        <button class="small-btn danger" type="button" id="leavePartyHudBtn" style="display:none;">Leave Party</button>
        <div class="mic-riser-widget" title="Server Voice Chat & Mic Riser">
          <button class="small-btn" type="button" id="serverVcToggleBtn" style="padding:3px 7px;">VC: Off</button>
          <button class="small-btn" type="button" id="serverMuteToggleBtn" style="padding:3px 7px;">Unmuted</button>
          <div class="mic-riser-track">
            <div class="mic-riser-fill" id="hudMicRiserFill"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="hud-timer-center" id="hudTimer">PLAYING • 5:00</div>
    <div class="respawn-banner" id="respawnBanner">Respawning in 5s...</div>

    <div class="hud-leaderboard">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;margin-bottom:6px;">
        <span style="font-weight:800;color:#00f3ff;">Leaderboard • Points</span>
      </div>
      <div id="liveLeaderboard"></div>
    </div>

    <div class="chat-box">
      <div style="font-size:11px;font-weight:800;color:#00f3ff;margin-bottom:4px;">Server Chat</div>
      <div class="chat-messages" id="chatMessages"></div>
      <form id="chatForm" style="display:flex;gap:6px;">
        <input id="chatInput" type="text" maxlength="220" placeholder="Say something..." style="flex:1;" />
        <button class="small-btn" type="submit">Send</button>
      </form>
    </div>
  </div>

  <!-- Scrollable Rules, Controls & How to Play Modal -->
  <div class="modal-backdrop" id="rulesModal">
    <div class="modal-box" style="max-width:580px;">
      <div class="modal-header">
        <div style="font-weight:900;color:#00f3ff;font-size:16px;">Rules, Controls &amp; How to Play</div>
        <button class="close-btn" id="closeRulesModalBtn">&times;</button>
      </div>
      <div class="rules-scroll-body">
        <h4>1. How to Play &amp; Grow</h4>
        <ul>
          <li><b>Collect Food Pellets:</b> Guide your snake over glowing food orbs around the arena to earn points, increase your score, and grow your body longer.</li>
          <li><b>Hunt &amp; Cut Off Rivals:</b> Steer across the path of other snakes so they collide with your body segments. Eliminated snakes burst into high-value food orbs that you can eat for big point jumps.</li>
          <li><b>Stay Aware in Crowded Arenas:</b> Watch nearby snakes and arena hazards so you do not get boxed in near outer walls or map barriers.</li>
        </ul>

        <h4>2. Controls (Keyboard &amp; Touch)</h4>
        <ul>
          <li><b>Steer Left:</b> Press <b>A</b> or <b>Left Arrow</b> on a keyboard, or tap/hold the <b>left half</b> of the screen on a touch device.</li>
          <li><b>Steer Right:</b> Press <b>D</b> or <b>Right Arrow</b> on a keyboard, or tap/hold the <b>right half</b> of the screen on a touch device.</li>
          <li><b>Boost Speed:</b> Hold <b>Space</b> or <b>Shift</b> to accelerate faster and cut off opponents. Boosting requires at least <b>5 points</b> and slowly drains a small amount of points while active.</li>
        </ul>

        <h4>3. Elimination, Respawn &amp; Round Rules</h4>
        <ul>
          <li><b>Arena Walls &amp; Map Barriers:</b> Colliding with the outer neon border or the colored map barriers inside the arena eliminates your snake immediately.</li>
          <li><b>Elimination &amp; Respawn Timer:</b> When eliminated, your snake drops food orbs along its path, a short respawn countdown begins, and you can watch active snakes while waiting to re-enter.</li>
          <li><b>5-Minute Rounds &amp; Map Voting:</b> Each match runs for 5 minutes. When the timer reaches zero, gameplay freezes for a voting window where players vote for the next arena map before the next round starts.</li>
          <li><b>Party &amp; Server Rules:</b> You can create 1 party at a time and invite friends once your party is created. While inside an active party, leaving the server is locked until you leave the party first.</li>
        </ul>
      </div>
    </div>
  </div>

  <!-- Invite Friends to Party Modal -->
  <div class="modal-backdrop" id="invitePartyModal">
    <div class="modal-box" style="max-width:440px;">
      <div class="modal-header">
        <div style="font-weight:900;color:#00f3ff;font-size:16px;">Invite Friends to Party</div>
        <button class="close-btn" id="closeInvitePartyBtn">&times;</button>
      </div>
      <div id="invitePartyFriendList" style="font-size:12.5px;"></div>
    </div>
  </div>

  <div class="modal-backdrop" id="serverInfoModal">
    <div class="modal-box" style="max-width:440px;">
      <div class="modal-header">
        <div style="font-weight:900;color:#00f3ff;font-size:16px;">Server Info</div>
        <button class="close-btn" id="closeServerInfoBtn">&times;</button>
      </div>
      <div id="serverInfoBody" style="font-size:12.5px;line-height:1.6;"></div>
    </div>
  </div>

  <div class="modal-backdrop" id="playerProfileModal">
    <div class="modal-box" style="max-width:420px;">
      <div class="modal-header">
        <div style="font-weight:900;color:#00f3ff;font-size:16px;" id="profileModalTitle">Profile</div>
        <button class="close-btn" id="closePlayerProfileBtn">&times;</button>
      </div>
      <div id="profileModalBody" style="font-size:12.5px;line-height:1.6;"></div>
      <div id="profileModalActions" style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;"></div>
    </div>
  </div>

  <div class="modal-backdrop" id="serversModal">
    <div class="modal-box">
      <div class="modal-header">
        <div style="font-weight:900;color:#00f3ff;font-size:16px;">Servers</div>
        <button class="close-btn" id="closeServersBtn">&times;</button>
      </div>
      <div id="serversModalList"></div>
    </div>
  </div>

  <div class="vote-panel" id="votePanel">
    <div style="font-weight:900;color:#00f3ff;font-size:15px;">Round Ended — Vote Next Map</div>
    <div id="voteOptions"></div>
  </div>

  <div class="toast-msg" id="toastMsg"></div>

  <script>
    const SERVER_URL = 'https://snake-server-wf2i.onrender.com';
    const socket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800
    });

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    const RAINBOW = ['#ff0000', '#ff7f00', '#ffe66d', '#00ff9d', '#00e5ff', '#4d79ff', '#b829ff'];
    const FIRE_PALETTE = ['#ff2a00', '#ff7b00', '#ffbe0b', '#ff4500'];
    const FROST_PALETTE = ['#00e5ff', '#72efdd', '#48bfe3', '#caf0f8'];

    const homeScreen = document.getElementById('homeScreen');
    const gameHud = document.getElementById('gameHud');
    const nickInput = document.getElementById('nickInput');
    const effectSelect = document.getElementById('effectSelect');
    const privateCodeInput = document.getElementById('privateCodeInput');
    const fpsBadge = document.getElementById('fpsBadge');
    const pingBadge = document.getElementById('pingBadge');
    const regionBadge = document.getElementById('regionBadge');
    const toastMsg = document.getElementById('toastMsg');
    const votePanel = document.getElementById('votePanel');
    const voteOptions = document.getElementById('voteOptions');
    const respawnBanner = document.getElementById('respawnBanner');
    const partyInviteBanner = document.getElementById('partyInviteBanner');
    const chatMessages = document.getElementById('chatMessages');
    const chatForm = document.getElementById('chatForm');
    const chatInput = document.getElementById('chatInput');
    const serversModal = document.getElementById('serversModal');
    const serversModalList = document.getElementById('serversModalList');
    const serverInfoModal = document.getElementById('serverInfoModal');
    const playerProfileModal = document.getElementById('playerProfileModal');
    const rulesModal = document.getElementById('rulesModal');
    const invitePartyModal = document.getElementById('invitePartyModal');
    const leaderboardUserSearchInput = document.getElementById('leaderboardUserSearchInput');
    const searchedUserStatsBox = document.getElementById('searchedUserStatsBox');

    const STORAGE_KEYS = {
      profileId: 'snake_profile_id_v1',
      transferCode: 'snake_transfer_code_12_v1',
      isMainDevice: 'snake_is_main_device_v1',
      nick: 'snake_nick_v1',
      savedNames: 'snake_saved_names_v1',
      retiredNames: 'snake_retired_names_v1',
      color: 'snake_color_v1',
      effect: 'snake_effect_v1',
      friends: 'snake_friends_v1'
    };

    const isMobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    const clientDeviceType = isMobileUA ? 'Mobile' : 'Desktop';

    function generate12CharCode() {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let out = '';
      for (let i = 0; i < 12; i++) {
        out += chars[Math.floor(Math.random() * chars.length)];
      }
      return out;
    }

    let transferCode12 = (localStorage.getItem(STORAGE_KEYS.transferCode) || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (transferCode12.length !== 12) {
      transferCode12 = generate12CharCode();
      localStorage.setItem(STORAGE_KEYS.transferCode, transferCode12);
    }

    let isMainDevice = localStorage.getItem(STORAGE_KEYS.isMainDevice) !== '0';

    function updateDeviceTabUi() {
      document.getElementById('mainDeviceTypeLabel').textContent = clientDeviceType;
      const statusEl = document.getElementById('mainDeviceStatusLabel');
      statusEl.textContent = isMainDevice ? 'Main Device' : 'Secondary Device';
      statusEl.style.color = isMainDevice ? '#00ff9d' : '#ffe66d';
      document.getElementById('mainDeviceCodePreview').textContent = transferCode12;
      document.getElementById('transferCodeDisplay').textContent = transferCode12;
    }
    updateDeviceTabUi();

    document.getElementById('tabMainDeviceBtn').addEventListener('click', () => {
      document.getElementById('tabMainDeviceBtn').classList.add('active');
      document.getElementById('tabTransferCodeBtn').classList.remove('active');
      document.getElementById('panelMainDevice').style.display = 'block';
      document.getElementById('panelTransferCode').style.display = 'none';
    });

    document.getElementById('tabTransferCodeBtn').addEventListener('click', () => {
      document.getElementById('tabTransferCodeBtn').classList.add('active');
      document.getElementById('tabMainDeviceBtn').classList.remove('active');
      document.getElementById('panelTransferCode').style.display = 'block';
      document.getElementById('panelMainDevice').style.display = 'none';
    });

    document.getElementById('setMainDeviceBtn').addEventListener('click', () => {
      isMainDevice = true;
      localStorage.setItem(STORAGE_KEYS.isMainDevice, '1');
      updateDeviceTabUi();
      syncProfileToServer();
      showToast('This device is now set as your Main Device.');
    });

    document.getElementById('copyTransferCodeBtn').addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(transferCode12).catch(() => {});
      }
      showToast(`Copied 12-char code: ${transferCode12}`);
    });

    document.getElementById('regenTransferCodeBtn').addEventListener('click', () => {
      transferCode12 = generate12CharCode();
      localStorage.setItem(STORAGE_KEYS.transferCode, transferCode12);
      updateDeviceTabUi();
      syncProfileToServer();
      showToast('Generated a new 12-character device transfer code.');
    });

    document.getElementById('applyTransferCodeBtn').addEventListener('click', () => {
      const code = (document.getElementById('importTransferCodeInput').value || '')
        .replace(/[^A-Za-z0-9]/g, '')
        .toUpperCase();
      if (code.length !== 12) {
        return showToast('Enter a valid 12-character transfer code.');
      }
      transferCode12 = code;
      isMainDevice = false;
      localStorage.setItem(STORAGE_KEYS.transferCode, transferCode12);
      localStorage.setItem(STORAGE_KEYS.isMainDevice, '0');
      updateDeviceTabUi();
      if (socket.connected) {
        socket.emit('claim_device_code', { transferCode: transferCode12, deviceType: clientDeviceType });
      } else {
        wakeRenderServer(true);
      }
      showToast(`Linking code ${transferCode12}...`);
    });

    let state = {
      inGame: false,
      playerId: null,
      roomId: null,
      arenaSize: 3200,
      phase: 'PLAYING',
      timer: 300,
      map: { name: 'Cyber Laser Core', bg: '#051a2b', grid: '#0d3652', border: '#00ff9d', barrierColor: '#ff2a75', barriers: [] },
      maps: [],
      votes: [0, 0, 0, 0, 0],
      snakes: [],
      foods: [],
      servers: [],
      allTimeLeaderboard: [],
      searchedUserQuery: '',
      searchedUserRecord: null,
      friends: [],
      friendStatuses: {},
      bannedPlayers: [],
      party: null,
      pendingInvite: null,
      vcActive: false,
      vcMuted: false,
      localStream: null,
      audioCtx: null,
      analyser: null,
      peers: new Map(),
      steer: 0,
      boosting: false,
      mobileTouchTimer: 0,
      pendingJoin: null
    };

    function showToast(text) {
      toastMsg.textContent = text;
      toastMsg.style.display = 'block';
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => {
        toastMsg.style.display = 'none';
      }, 3200);
    }

    let isWakingRender = false;
    async function wakeRenderServer(notifyOnWake = false) {
      if (isWakingRender) return;
      isWakingRender = true;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);
      try {
        const res = await fetch(`${SERVER_URL}/health?_=${Date.now()}`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal
        });
        if (res.ok) {
          if (!socket.connected) socket.connect();
          socket.emit('get_servers', { friends: state.friends });
          if (notifyOnWake) showToast('Server is awake and connected!');
        }
      } catch (_) {
        if (notifyOnWake) showToast('Waking Render server (up to 60s on cold start)...');
        if (!socket.connected) socket.connect();
      } finally {
        clearTimeout(timeoutId);
        isWakingRender = false;
      }
    }

    wakeRenderServer(false);
    setInterval(() => {
      wakeRenderServer(false);
    }, 4 * 60 * 1000);

    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    let fpsFrames = 0;
    let fpsLastSample = performance.now();
    function updateFpsCounter(now) {
      fpsFrames += 1;
      const elapsed = now - fpsLastSample;
      if (elapsed >= 500) {
        fpsBadge.textContent = `FPS: ${Math.round((fpsFrames * 1000) / elapsed)}`;
        fpsFrames = 0;
        fpsLastSample = now;
      }
    }

    const ORIGINAL_SONG_SRC = './music/song1.mp3';
    let musicEnabled = true;
    const bgAudio = new Audio(ORIGINAL_SONG_SRC);
    bgAudio.volume = 0.45;
    bgAudio.loop = true;

    function playOriginalSongOnce() {
      bgAudio.src = ORIGINAL_SONG_SRC;
      if (musicEnabled) bgAudio.play().catch(() => {});
    }

    document.getElementById('musicBtn').addEventListener('click', () => {
      musicEnabled = !musicEnabled;
      document.getElementById('musicBtn').textContent = musicEnabled ? 'Music: On' : 'Music: Off';
      if (musicEnabled) playOriginalSongOnce();
      else bgAudio.pause();
    });

    document.addEventListener('pointerdown', () => {
      if (musicEnabled && bgAudio.paused) playOriginalSongOnce();
    }, { once: true });

    document.getElementById('openRulesModalBtn').addEventListener('click', () => {
      rulesModal.classList.add('active');
    });
    document.getElementById('closeRulesModalBtn').addEventListener('click', () => {
      rulesModal.classList.remove('active');
    });

    let savedNamesSet = new Set();
    let retiredNamesSet = new Set();

    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_KEYS.savedNames) || '[]');
      if (Array.isArray(arr)) arr.forEach((n) => savedNamesSet.add(String(n).toLowerCase()));
    } catch (_) {}

    try {
      const retArr = JSON.parse(localStorage.getItem(STORAGE_KEYS.retiredNames) || '[]');
      if (Array.isArray(retArr)) retArr.forEach((n) => retiredNamesSet.add(String(n).toLowerCase()));
    } catch (_) {}

    let lastActiveNickname = (localStorage.getItem(STORAGE_KEYS.nick) || '').trim();

    function persistNameSets() {
      localStorage.setItem(STORAGE_KEYS.savedNames, JSON.stringify(Array.from(savedNamesSet)));
      localStorage.setItem(STORAGE_KEYS.retiredNames, JSON.stringify(Array.from(retiredNamesSet)));
    }

    function applyNameChangeRetirement(nextNick) {
      const cleanNext = (nextNick || '').trim();
      if (lastActiveNickname && cleanNext && lastActiveNickname.toLowerCase() !== cleanNext.toLowerCase()) {
        retiredNamesSet.add(lastActiveNickname.toLowerCase());
        persistNameSets();
        socket.emit('retire_previous_name', { retiredName: lastActiveNickname, nextName: cleanNext });
      }
      if (cleanNext) {
        retiredNamesSet.delete(cleanNext.toLowerCase());
        lastActiveNickname = cleanNext;
        localStorage.setItem(STORAGE_KEYS.nick, cleanNext);
        persistNameSets();
      }
    }

    function saveNicknameWithRule() {
      let val = (nickInput.value || '').trim();
      if (!val) return;
      if (savedNamesSet.has(val.toLowerCase())) {
        const base = val.replace(/#\d+$/, '').slice(0, 11);
        val = `${base}#1234`;
      }
      nickInput.value = val;
      applyNameChangeRetirement(val);
      savedNamesSet.add(val.toLowerCase());
      persistNameSets();
      refreshNikoyAdminVisibility();
      syncProfileToServer();
      showToast(`Saved name: ${val}`);
    }

    document.getElementById('saveNickBtn').addEventListener('click', saveNicknameWithRule);

    function isStrictNikoy() {
      return (nickInput.value || '').trim() === 'Nikoy';
    }

    function refreshNikoyAdminVisibility() {
      const section = document.getElementById('nikoyAdminSection');
      section.style.display = isStrictNikoy() ? 'block' : 'none';
    }

    function renderBannedList() {
      const el = document.getElementById('bannedListDisplay');
      if (!state.bannedPlayers.length) {
        el.textContent = 'No active bans listed.';
        return;
      }
      el.textContent = `Banned: ${state.bannedPlayers.join(', ')}`;
    }

    document.getElementById('banPlayerBtn').addEventListener('click', () => {
      if (!isStrictNikoy()) return showToast('Only Nikoy can use ban tools.');
      const target = (document.getElementById('banTargetInput').value || '').trim();
      if (!target) return showToast('Enter a player name or ID');
      socket.emit('nikoy_ban_player', { target, actorName: nickInput.value.trim() });
      document.getElementById('banTargetInput').value = '';
    });

    document.getElementById('unbanPlayerBtn').addEventListener('click', () => {
      if (!isStrictNikoy()) return showToast('Only Nikoy can use ban tools.');
      const target = (document.getElementById('banTargetInput').value || '').trim();
      if (!target) return showToast('Enter a player name or ID');
      socket.emit('nikoy_unban_player', { target, actorName: nickInput.value.trim() });
      document.getElementById('banTargetInput').value = '';
    });

    let modTauntsOn = true;
    let modNoKillOn = false;

    document.getElementById('modToggleTauntsBtn').addEventListener('click', () => {
      if (!isStrictNikoy()) return showToast('Only Nikoy can change server mods.');
      modTauntsOn = !modTauntsOn;
      document.getElementById('modToggleTauntsBtn').textContent = `Taunts: ${modTauntsOn ? 'On' : 'Off'}`;
      socket.emit('nikoy_set_mod', { actorName: nickInput.value.trim(), roomId: state.roomId, mod: 'allowTaunts', value: modTauntsOn });
    });

    document.getElementById('modToggleNoKillBtn').addEventListener('click', () => {
      if (!isStrictNikoy()) return showToast('Only Nikoy can change server mods.');
      modNoKillOn = !modNoKillOn;
      document.getElementById('modToggleNoKillBtn').textContent = `No-Kill: ${modNoKillOn ? 'On' : 'Off'}`;
      socket.emit('nikoy_set_mod', { actorName: nickInput.value.trim(), roomId: state.roomId, mod: 'noKillSnakes', value: modNoKillOn });
    });

    socket.on('nikoy_ban_list', (list) => {
      if (Array.isArray(list)) {
        state.bannedPlayers = list;
        renderBannedList();
      }
    });

    function updateLeaveServerButtonState() {
      const inParty = Boolean(state.party && state.party.partyId);
      const leaveBtn = document.getElementById('leaveRoomBtn');
      const leavePartyHud = document.getElementById('leavePartyHudBtn');
      const leavePartyHome = document.getElementById('leavePartyHomeBtn');

      if (inParty) {
        leaveBtn.classList.add('blurred-locked');
        leaveBtn.disabled = true;
        leavePartyHud.style.display = 'inline-block';
        leavePartyHome.style.display = 'inline-block';
      } else {
        leaveBtn.classList.remove('blurred-locked');
        leaveBtn.disabled = false;
        leavePartyHud.style.display = 'none';
        leavePartyHome.style.display = 'none';
      }
    }

    function renderPartyBox() {
      const roleBadge = document.getElementById('partyRoleBadge');
      const membersEl = document.getElementById('partyMembersHome');
      const createBtn = document.getElementById('createPartyBtn');
      const inviteBtn = document.getElementById('inviteFriendsToPartyBtn');

      const hasParty = Boolean(state.party && state.party.partyId);
      if (!hasParty) {
        roleBadge.textContent = '0 / 1 Party Created';
        membersEl.textContent = 'Create your single party first. Once created, Invite Friends to Party unlocks.';
        createBtn.disabled = false;
        createBtn.textContent = 'Create Party';
        inviteBtn.disabled = true;
        renderFriends();
        updateLeaveServerButtonState();
        return;
      }

      const isHost = state.party.hostId === socket.id || state.party.hostName === (nickInput.value || '').trim();
      roleBadge.textContent = `1 / 1 Party • ${isHost ? 'Host' : 'Member'}`;
      const names = (state.party.members || []).map((m) => escapeHtml(m.name)).join(', ');
      membersEl.innerHTML = `<div><b>Party:</b> ${escapeHtml(state.party.partyId)} • <b>Host:</b> ${escapeHtml(state.party.hostName)}</div><div><b>Members:</b> ${names || escapeHtml(state.party.hostName)}</div>`;
      createBtn.disabled = true;
      createBtn.textContent = 'Party Created (1/1)';
      inviteBtn.disabled = false;
      renderFriends();
      updateLeaveServerButtonState();
    }

    document.getElementById('createPartyBtn').addEventListener('click', () => {
      if (state.party && state.party.partyId) {
        return showToast('You can only create 1 party at a time.');
      }
      const myName = (nickInput.value || '').trim() || 'Player';
      if (!socket.connected) {
        wakeRenderServer(true);
        return;
      }
      socket.emit('create_voice_party', { hostName: myName, roomId: state.roomId });
    });

    document.getElementById('inviteFriendsToPartyBtn').addEventListener('click', () => {
      if (!state.party || !state.party.partyId) {
        return showToast('Create your party first before inviting friends.');
      }
      const listEl = document.getElementById('invitePartyFriendList');
      listEl.innerHTML = '';
      if (!state.friends.length) {
        listEl.innerHTML = '<div style="color:#9ec0d6;">Add a friend in the Friends box first.</div>';
      } else {
        state.friends.forEach((fname) => {
          const safeName = escapeHtml(fname);
          const row = document.createElement('div');
          row.className = 'list-row';
          row.innerHTML = `<b>${safeName}</b><button class="small-btn active" type="button">Send Invite</button>`;
          row.querySelector('button').onclick = () => {
            inviteFriendToParty(fname);
            invitePartyModal.classList.remove('active');
          };
          listEl.appendChild(row);
        });
      }
      invitePartyModal.classList.add('active');
    });

    document.getElementById('closeInvitePartyBtn').addEventListener('click', () => {
      invitePartyModal.classList.remove('active');
    });

    function inviteFriendToParty(friendName) {
      const clean = (friendName || '').trim();
      if (!clean) return;
      if (!state.party || !state.party.partyId) {
        return showToast('Create your party first to invite friends.');
      }
      socket.emit('invite_friend_to_party', {
        targetName: clean,
        partyId: state.party.partyId,
        roomId: state.roomId
      });
      showToast(`Invited ${clean} to party`);
    }

    function handleLeavePartyClick() {
      state.party = null;
      renderPartyBox();
      socket.emit('leave_voice_party');
    }

    document.getElementById('leavePartyHomeBtn').addEventListener('click', handleLeavePartyClick);
    document.getElementById('leavePartyHudBtn').addEventListener('click', handleLeavePartyClick);

    socket.on('party_updated', (partyObj) => {
      state.party = partyObj || null;
      renderPartyBox();
    });

    socket.on('party_invite_received', ({ fromId, fromName, partyId, roomId }) => {
      state.pendingInvite = { fromId, fromName, partyId, roomId };
      document.getElementById('partyInviteText').textContent =
        `${fromName} invited you to join their party${roomId ? ` (${roomId})` : ''}!`;
      partyInviteBanner.classList.add('active');
    });

    document.getElementById('acceptPartyInviteBtn').addEventListener('click', () => {
      if (!state.pendingInvite) return;
      const inv = state.pendingInvite;
      state.pendingInvite = null;
      partyInviteBanner.classList.remove('active');
      socket.emit('accept_party_invite', {
        fromId: inv.fromId,
        partyId: inv.partyId,
        ...getJoinPayload()
      });
    });

    document.getElementById('declinePartyInviteBtn').addEventListener('click', () => {
      state.pendingInvite = null;
      partyInviteBanner.classList.remove('active');
      showToast('Declined party invite');
    });

    socket.on('party_force_join_room', ({ roomId }) => {
      if (!roomId) return;
      if (state.roomId !== roomId) {
        socket.emit('join_specific_room', { roomId, ...getJoinPayload(), fromPartyHost: true });
      }
    });

    function isAlreadyFriend(name) {
      const clean = String(name || '').trim().toLowerCase();
      return state.friends.some((f) => String(f).toLowerCase() === clean);
    }

    function addFriendLocalAndServer(name) {
      const clean = (name || '').trim();
      if (!clean || clean.toLowerCase() === 'bot') {
        return showToast('Bots cannot be added as friends');
      }
      if (!isAlreadyFriend(clean)) {
        state.friends.push(clean);
        localStorage.setItem(STORAGE_KEYS.friends, JSON.stringify(state.friends));
      }
      socket.emit('add_friend_by_name', { targetName: clean });
      syncProfileToServer();
      renderFriends();
    }

    function removeFriendLocalAndServer(name) {
      const clean = (name || '').trim().toLowerCase();
      state.friends = state.friends.filter((f) => String(f).toLowerCase() !== clean);
      localStorage.setItem(STORAGE_KEYS.friends, JSON.stringify(state.friends));
      socket.emit('remove_friend_by_name', { targetName: name });
      syncProfileToServer();
      renderFriends();
    }

    function renderFriends() {
      const container = document.getElementById('friendsListHome');
      container.innerHTML = '';
      if (!state.friends.length) {
        container.innerHTML = '<div style="color:#9ec0d6;font-size:11px;">No friends added yet.</div>';
        return;
      }
      state.friends.forEach((fname) => {
        const st = state.friendStatuses[fname.toLowerCase()] || {};
        const inPublicRoom = st.roomId && !st.isPrivate;
        const safeName = escapeHtml(fname);
        const safeRoom = escapeHtml(st.roomId || '');
        const canInvite = Boolean(state.party && state.party.partyId);
        const row = document.createElement('div');
        row.className = 'list-row';
        row.innerHTML = `
          <span>
            <b class="clickable-name" data-friend-profile="${safeName}">${safeName}</b>
            <span style="color:#9ec0d6;font-size:10.5px;">${inPublicRoom ? ` • ${safeRoom}` : ''}</span>
          </span>
          <span style="display:flex;gap:4px;">
            ${inPublicRoom ? `<button class="small-btn active" data-join-friend="${safeRoom}">Join</button>` : ''}
            <button class="small-btn" data-invite-party="${safeName}" ${canInvite ? '' : 'disabled'}>Party</button>
            <button class="small-btn" data-remove="${safeName}">Remove</button>
          </span>
        `;
        row.querySelector('[data-friend-profile]').onclick = () => openPlayerProfileModal(fname);
        const joinBtn = row.querySelector('[data-join-friend]');
        if (joinBtn) {
          joinBtn.onclick = () => {
            emitJoinAction('join_specific_room', { roomId: joinBtn.dataset.joinFriend, ...getJoinPayload() });
          };
        }
        row.querySelector('[data-invite-party]').onclick = () => inviteFriendToParty(fname);
        row.querySelector('[data-remove]').onclick = () => removeFriendLocalAndServer(fname);
        container.appendChild(row);
      });
    }
    renderFriends();

    document.getElementById('addFriendBtn').addEventListener('click', () => {
      const inp = document.getElementById('friendAddInput');
      const name = (inp.value || '').trim();
      if (!name) return;
      addFriendLocalAndServer(name);
      inp.value = '';
    });

    socket.on('friends_status_update', (statusMap) => {
      if (statusMap && typeof statusMap === 'object') {
        state.friendStatuses = statusMap;
        renderFriends();
      }
    });

    function isBotEntity(name, explicitIsBot) {
      if (explicitIsBot === true || String(name || '').trim().toLowerCase() === 'bot') return true;
      const liveSnake = state.snakes.find((s) => s.name.toLowerCase() === String(name || '').toLowerCase());
      return Boolean(liveSnake && liveSnake.isBot);
    }

    function resolveDeviceLabelForPlayer(name, explicitDevice, explicitIsBot) {
      if (isBotEntity(name, explicitIsBot)) return 'Bot';
      const liveSnake = state.snakes.find((s) => s.name.toLowerCase() === String(name || '').toLowerCase());
      if (explicitDevice) return explicitDevice;
      if (liveSnake && liveSnake.deviceType) return liveSnake.deviceType;
      return clientDeviceType;
    }

    function renderProfileModalActions(playerName, isBotPlayer) {
      const actionsEl = document.getElementById('profileModalActions');
      actionsEl.innerHTML = '';
      const myName = (nickInput.value || '').trim().toLowerCase();
      if (!playerName || playerName.toLowerCase() === myName) return;

      if (isBotPlayer) {
        const note = document.createElement('span');
        note.style.color = '#9ec0d6';
        note.style.fontSize = '11.5px';
        note.textContent = 'Bots cannot be added as friends.';
        actionsEl.appendChild(note);
        return;
      }

      const friendBtn = document.createElement('button');
      friendBtn.className = 'small-btn';
      friendBtn.textContent = isAlreadyFriend(playerName) ? 'Remove Friend' : 'Accept Friend';
      friendBtn.onclick = () => {
        if (isAlreadyFriend(playerName)) {
          removeFriendLocalAndServer(playerName);
          showToast(`Removed ${playerName}`);
        } else {
          addFriendLocalAndServer(playerName);
          showToast(`Friends with ${playerName}`);
        }
        renderProfileModalActions(playerName, false);
      };
      actionsEl.appendChild(friendBtn);

      if (isAlreadyFriend(playerName)) {
        const inviteBtn = document.createElement('button');
        inviteBtn.className = 'small-btn active';
        inviteBtn.textContent = 'Invite to Party';
        inviteBtn.disabled = !(state.party && state.party.partyId);
        inviteBtn.onclick = () => inviteFriendToParty(playerName);
        actionsEl.appendChild(inviteBtn);
      }
    }

    function openPlayerProfileModal(name, statsObj) {
      const clean = (name || '').trim();
      if (!clean) return;
      const found =
        statsObj ||
        state.allTimeLeaderboard.find((r) => r.name.toLowerCase() === clean.toLowerCase()) ||
        state.snakes.find((s) => s.name.toLowerCase() === clean.toLowerCase()) || {
          name: clean,
          bestScore: 0,
          allTimeKills: 0,
          allTimeFood: 0,
          wins: 0
        };

      const botFlag = isBotEntity(found.name || clean, found.isBot);
      const displayName = botFlag ? 'Bot' : (found.name || clean);
      const deviceLabel = resolveDeviceLabelForPlayer(displayName, found.deviceType, botFlag);
      const safeName = escapeHtml(displayName);
      const safeDevice = escapeHtml(deviceLabel);

      document.getElementById('profileModalTitle').textContent = `${displayName} (${deviceLabel})`;
      document.getElementById('profileModalBody').innerHTML = `
        <div><b>Name:</b> ${safeName}</div>
        <div><b>Device Type:</b> ${safeDevice}</div>
        <div><b>Points:</b> ${Number(found.bestScore ?? found.score ?? 0)}</div>
        <div><b>Kills:</b> ${Number(found.allTimeKills ?? found.kills ?? 0)}</div>
        <div><b>Food:</b> ${Number(found.allTimeFood ?? found.foodEaten ?? 0)}</div>
        <div><b>Wins:</b> ${Number(found.wins ?? found.roundWins ?? 0)}</div>
      `;
      renderProfileModalActions(displayName, botFlag);
      playerProfileModal.classList.add('active');
      if (!botFlag) {
        socket.emit('view_player_profile', { targetName: displayName });
      }
    }

    document.getElementById('closePlayerProfileBtn').addEventListener('click', () => {
      playerProfileModal.classList.remove('active');
    });

    socket.on('player_profile_data', (p) => {
      if (!p || !p.name || !playerProfileModal.classList.contains('active')) return;
      const botFlag = isBotEntity(p.name, p.isBot);
      const displayName = botFlag ? 'Bot' : p.name;
      const deviceLabel = resolveDeviceLabelForPlayer(displayName, p.deviceType, botFlag);
      const safeName = escapeHtml(displayName);
      const safeDevice = escapeHtml(deviceLabel);

      document.getElementById('profileModalTitle').textContent = `${displayName} (${deviceLabel})`;
      document.getElementById('profileModalBody').innerHTML = `
        <div><b>Name:</b> ${safeName}</div>
        <div><b>Device Type:</b> ${safeDevice}</div>
        <div><b>Points:</b> ${Number(p.bestScore || 0)}</div>
        <div><b>Kills:</b> ${Number(p.allTimeKills || 0)}</div>
        <div><b>Food:</b> ${Number(p.allTimeFood || 0)}</div>
        <div><b>Wins:</b> ${Number(p.wins || 0)}</div>
      `;
      renderProfileModalActions(displayName, botFlag);
    });

    document.getElementById('serverInfoBtn').addEventListener('click', () => {
      const srv = state.servers.find((s) => s.id === state.roomId);
      const activeHumans = state.snakes.filter((s) => !s.isBot).length;
      const activeBots = state.snakes.filter((s) => s.isBot).length;
      const regionVal = srv ? (srv.location || srv.region) : regionBadge.textContent.replace('Region: ', '');
      document.getElementById('serverInfoBody').innerHTML = `
        <div><b>Room ID:</b> ${escapeHtml(state.roomId || '--')}</div>
        <div><b>Region:</b> ${escapeHtml(regionVal)}</div>
        <div><b>Map:</b> ${escapeHtml(state.map && state.map.name ? state.map.name : 'Arena')}</div>
        <div><b>Phase:</b> ${escapeHtml(state.phase)} (${Number(state.timer)}s)</div>
        <div><b>Players:</b> ${activeHumans} • <b>Bots:</b> ${activeBots}</div>
        <div><b>Arena Size:</b> ${Number(state.arenaSize)}x${Number(state.arenaSize)}</div>
      `;
      serverInfoModal.classList.add('active');
    });

    document.getElementById('closeServerInfoBtn').addEventListener('click', () => {
      serverInfoModal.classList.remove('active');
    });

    const savedNick = localStorage.getItem(STORAGE_KEYS.nick) || '';
    const savedColor = localStorage.getItem(STORAGE_KEYS.color) || 'rainbow';
    const savedEffect = localStorage.getItem(STORAGE_KEYS.effect) || 'rainbow';
    const savedProfileId = localStorage.getItem(STORAGE_KEYS.profileId) || '';
    let localFriends = [];
    try {
      localFriends = JSON.parse(localStorage.getItem(STORAGE_KEYS.friends) || '[]');
    } catch (_) {}
    state.friends = Array.isArray(localFriends) ? localFriends : [];

    if (savedNick) {
      nickInput.value = savedNick;
      savedNamesSet.add(savedNick.toLowerCase());
      lastActiveNickname = savedNick;
    }
    effectSelect.value = savedEffect;
    refreshNikoyAdminVisibility();

    nickInput.addEventListener('input', refreshNikoyAdminVisibility);
    nickInput.addEventListener('change', () => {
      applyNameChangeRetirement(nickInput.value);
      refreshNikoyAdminVisibility();
      syncProfileToServer();
    });

    const swatchButtons = Array.from(document.querySelectorAll('.color-swatch'));
    function setSelectedColor(colorVal) {
      localStorage.setItem(STORAGE_KEYS.color, colorVal);
      swatchButtons.forEach((btn) => {
        btn.classList.toggle('selected', btn.dataset.color === colorVal);
      });
    }
    setSelectedColor(savedColor);

    swatchButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        setSelectedColor(btn.dataset.color);
        syncProfileToServer();
      });
    });

    effectSelect.addEventListener('change', () => {
      localStorage.setItem(STORAGE_KEYS.effect, effectSelect.value);
      syncProfileToServer();
    });

    function getSelectedColors() {
      const col = localStorage.getItem(STORAGE_KEYS.color) || 'rainbow';
      if (col === 'rainbow') return [...RAINBOW];
      return [col];
    }

    function syncProfileToServer() {
      const nickname = (nickInput.value || '').trim();
      const effect = effectSelect.value || 'rainbow';
      if (nickname) localStorage.setItem(STORAGE_KEYS.nick, nickname);
      localStorage.setItem(STORAGE_KEYS.effect, effect);
      if (!socket.connected) return;
      socket.emit('sync_profile', {
        profileId: localStorage.getItem(STORAGE_KEYS.profileId) || savedProfileId,
        transferCode: transferCode12,
        isMainDevice,
        nickname,
        deviceType: clientDeviceType,
        skinEffect: effect,
        friends: state.friends,
        retiredNames: Array.from(retiredNamesSet)
      });
    }

    function getJoinPayload() {
      const nickname = (nickInput.value || '').trim() || `Guest-${Math.floor(1000 + Math.random() * 9000)}`;
      const effect = effectSelect.value || 'rainbow';
      applyNameChangeRetirement(nickname);
      localStorage.setItem(STORAGE_KEYS.effect, effect);
      syncProfileToServer();
      return {
        nickname,
        deviceType: clientDeviceType,
        skin: {
          colors: getSelectedColors(),
          effect
        }
      };
    }

    function emitJoinAction(eventName, payload) {
      if (socket.connected) {
        socket.emit(eventName, payload);
      } else {
        state.pendingJoin = { eventName, payload };
        wakeRenderServer(true);
      }
    }

    function renderSearchedUserStats() {
      const query = (state.searchedUserQuery || '').trim();
      if (!query) {
        searchedUserStatsBox.style.display = 'none';
        searchedUserStatsBox.innerHTML = '';
        return;
      }

      const match =
        state.searchedUserRecord ||
        state.allTimeLeaderboard.find((r) => r.name.toLowerCase() === query.toLowerCase()) ||
        state.allTimeLeaderboard.find((r) => r.name.toLowerCase().includes(query.toLowerCase())) || {
          name: query,
          bestScore: 0,
          allTimeKills: 0,
          wins: 0,
          allTimeFood: 0
        };

      searchedUserStatsBox.style.display = 'block';
      searchedUserStatsBox.innerHTML = `
        <div class="user-search-card">
          <div>All time Points: <b>${Number(match.bestScore || 0)}</b></div>
          <div>All time Kills: <b>${Number(match.allTimeKills || 0)}</b></div>
          <div>All time Wins: <b>${Number(match.wins || 0)}</b></div>
          <div>All time Food: <b>${Number(match.allTimeFood || 0)}</b></div>
        </div>
      `;
    }

    function runLeaderboardUserSearch() {
      const q = (leaderboardUserSearchInput.value || '').trim();
      state.searchedUserQuery = q;
      state.searchedUserRecord = null;
      if (!q) {
        renderSearchedUserStats();
        return;
      }
      renderSearchedUserStats();
      if (socket.connected) {
        socket.emit('search_user_stats', { username: q });
      }
    }

    document.getElementById('leaderboardUserSearchBtn').addEventListener('click', runLeaderboardUserSearch);
    leaderboardUserSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runLeaderboardUserSearch();
      }
    });
    document.getElementById('leaderboardUserClearBtn').addEventListener('click', () => {
      leaderboardUserSearchInput.value = '';
      state.searchedUserQuery = '';
      state.searchedUserRecord = null;
      renderSearchedUserStats();
    });

    socket.on('user_stats_search_result', (res) => {
      if (!res || !state.searchedUserQuery) return;
      if (String(res.query || '').toLowerCase() !== state.searchedUserQuery.toLowerCase()) return;
      state.searchedUserRecord = res.found || {
        name: state.searchedUserQuery,
        bestScore: 0,
        allTimeKills: 0,
        wins: 0,
        allTimeFood: 0
      };
      renderSearchedUserStats();
    });

    socket.on('connect', () => {
      socket.emit('init_server_profile', {
        profileId: localStorage.getItem(STORAGE_KEYS.profileId) || savedProfileId,
        transferCode: transferCode12,
        isMainDevice,
        deviceLabel: clientDeviceType,
        retiredNames: Array.from(retiredNamesSet)
      });
      socket.emit('get_servers', { friends: state.friends });
      if (state.searchedUserQuery) {
        socket.emit('search_user_stats', { username: state.searchedUserQuery });
      }
      if (state.pendingJoin) {
        const queued = state.pendingJoin;
        state.pendingJoin = null;
        socket.emit(queued.eventName, queued.payload);
      }
    });

    socket.on('server_profile_loaded', (acc) => {
      if (!acc) return;
      localStorage.setItem(STORAGE_KEYS.profileId, acc.profileId);
      if (acc.transferCode && String(acc.transferCode).length === 12) {
        transferCode12 = String(acc.transferCode).toUpperCase();
        localStorage.setItem(STORAGE_KEYS.transferCode, transferCode12);
        updateDeviceTabUi();
      }
      document.getElementById('profileIdLabel').textContent = 'STATS';
      document.getElementById('statBest').textContent = acc.bestScore || 0;
      document.getElementById('statKills').textContent = acc.totalKills || 0;
      document.getElementById('statFood').textContent = acc.foodCollected || 0;
      document.getElementById('statWins').textContent = acc.roundWins || 0;
      const currentLocalNick = (localStorage.getItem(STORAGE_KEYS.nick) || '').trim();
      if (!currentLocalNick && acc.nickname) {
        nickInput.value = acc.nickname;
        lastActiveNickname = acc.nickname;
        localStorage.setItem(STORAGE_KEYS.nick, acc.nickname);
      }
      refreshNikoyAdminVisibility();
      if (acc.skinEffect) {
        effectSelect.value = acc.skinEffect;
        localStorage.setItem(STORAGE_KEYS.effect, acc.skinEffect);
      }
      if (!state.friends.length && Array.isArray(acc.friends) && acc.friends.length) {
        state.friends = [...acc.friends];
        localStorage.setItem(STORAGE_KEYS.friends, JSON.stringify(state.friends));
      }
      renderFriends();
    });

    function renderAllTime(list = []) {
      state.allTimeLeaderboard = Array.isArray(list) ? list : [];
      renderSearchedUserStats();
      const box = document.getElementById('allTimeBoard');
      box.innerHTML = '';
      if (!state.allTimeLeaderboard.length) {
        box.innerHTML = '<div style="color:#9ec0d6;font-size:12px;">No records yet.</div>';
        return;
      }
      state.allTimeLeaderboard.slice(0, 20).forEach((row, idx) => {
        const safeName = escapeHtml(row.name);
        const div = document.createElement('div');
        div.className = 'list-row';
        div.innerHTML = `
          <span>#${idx + 1} <b class="clickable-name" data-profile-name="${safeName}">${safeName}</b></span>
          <span>Kills: <b>${Number(row.allTimeKills || 0)}</b> • Points: <b>${Number(row.bestScore || 0)}</b> • Food: <b>${Number(row.allTimeFood || 0)}</b> • Wins: <b>${Number(row.wins || 0)}</b></span>
        `;
        div.querySelector('[data-profile-name]').onclick = () => openPlayerProfileModal(row.name, row);
        box.appendChild(div);
      });
    }

    function renderServersModal() {
      serversModalList.innerHTML = '';
      if (!state.servers.length) {
        serversModalList.innerHTML = '<div style="color:#9ec0d6;font-size:12px;">Loading servers from Render...</div>';
        return;
      }
      state.servers.forEach((srv) => {
        const isFull = srv.humans >= srv.maxHumans;
        const card = document.createElement('div');
        card.className = 'server-card';
        card.innerHTML = `
          <div>
            <div><b>${escapeHtml(srv.id)}</b> • ${escapeHtml(srv.location || srv.region)}</div>
            <div style="color:#9ec0d6;font-size:11px;">Map: ${escapeHtml(srv.mapName)} • Players: ${Number(srv.humans)}/${Number(srv.maxHumans)}</div>
          </div>
          <button class="small-btn" ${isFull ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''}>
            ${isFull ? 'Full' : 'Join'}
          </button>
        `;
        const btn = card.querySelector('button');
        if (!isFull) {
          btn.onclick = () => {
            serversModal.classList.remove('active');
            emitJoinAction('join_specific_room', { roomId: srv.id, ...getJoinPayload() });
          };
        }
        serversModalList.appendChild(card);
      });
    }

    socket.on('welcome_info', (info) => {
      regionBadge.textContent = `Region: ${info.region || 'Canada'}`;
      if (info.maps) state.maps = info.maps;
      if (info.servers) {
        state.servers = info.servers;
        renderServersModal();
      }
      renderAllTime(info.leaderboard || []);
    });

    socket.on('server_list', (data) => {
      if (data.region) regionBadge.textContent = `Region: ${data.region}`;
      if (data.servers) {
        state.servers = data.servers;
        renderServersModal();
      }
      renderAllTime(data.leaderboard || []);
    });

    socket.on('leaderboard_update', renderAllTime);
    socket.on('action_notice', (n) => n && n.message && showToast(n.message));
    socket.on('kicked_from_server', (d) => {
      showToast((d && d.message) || 'Disconnected from server');
      leaveToLobby(true);
    });

    document.getElementById('quickPlayBtn').addEventListener('click', () => {
      emitJoinAction('quick_play_closest', getJoinPayload());
    });

    document.getElementById('openServersBtn').addEventListener('click', () => {
      renderServersModal();
      serversModal.classList.add('active');
      if (socket.connected) {
        socket.emit('get_servers', { friends: state.friends });
      } else {
        wakeRenderServer(true);
      }
    });

    document.getElementById('closeServersBtn').addEventListener('click', () => {
      serversModal.classList.remove('active');
    });

    document.getElementById('joinCodeBtn').addEventListener('click', () => {
      const code = (privateCodeInput.value || '').trim();
      if (!code) return showToast('Enter a room code first');
      emitJoinAction('join_private_by_code', { code, ...getJoinPayload() });
    });

    let micMeterRaf = null;
    let micLevelSmoothed = 0;

    function updateVcButtonsUi() {
      const vcBtn = document.getElementById('serverVcToggleBtn');
      const muteBtn = document.getElementById('serverMuteToggleBtn');
      vcBtn.textContent = state.vcActive ? 'VC: On' : 'VC: Off';
      vcBtn.classList.toggle('active', state.vcActive);
      muteBtn.textContent = state.vcMuted ? 'Muted' : 'Unmuted';
      muteBtn.classList.toggle('danger', state.vcMuted);
    }

    function startMicRiserMeter(stream) {
      stopMicRiserMeter();
      if (!stream) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        state.audioCtx = audioCtx;
        state.analyser = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const fillEl = document.getElementById('hudMicRiserFill');

        const tickMeter = () => {
          if (!state.vcActive || !state.analyser) {
            if (fillEl) fillEl.style.height = '12%';
            return;
          }
          if (state.vcMuted) {
            if (fillEl) fillEl.style.height = '8%';
            micMeterRaf = requestAnimationFrame(tickMeter);
            return;
          }
          state.analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
          const avg = sum / dataArray.length;
          const targetPct = Math.min(100, Math.max(12, Math.round((avg / 135) * 100)));
          micLevelSmoothed = micLevelSmoothed * 0.65 + targetPct * 0.35;
          if (fillEl) fillEl.style.height = `${Math.round(micLevelSmoothed)}%`;
          micMeterRaf = requestAnimationFrame(tickMeter);
        };
        micMeterRaf = requestAnimationFrame(tickMeter);
      } catch (_) {}
    }

    function stopMicRiserMeter() {
      if (micMeterRaf) {
        cancelAnimationFrame(micMeterRaf);
        micMeterRaf = null;
      }
      if (state.audioCtx) {
        try { state.audioCtx.close(); } catch (_) {}
        state.audioCtx = null;
        state.analyser = null;
      }
      const fillEl = document.getElementById('hudMicRiserFill');
      if (fillEl) fillEl.style.height = '12%';
    }

    function clearPeerConnectionsOnly() {
      for (const pc of state.peers.values()) {
        try { pc.close(); } catch (_) {}
      }
      state.peers.clear();
      document.querySelectorAll('audio[id^="room_audio_"]').forEach((el) => el.remove());
    }

    async function createServerPeer(peerId, initiator) {
      try {
        if (!state.localStream && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          state.localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          state.localStream.getAudioTracks().forEach((t) => { t.enabled = !state.vcMuted; });
          startMicRiserMeter(state.localStream);
        }
        const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
        if (state.localStream) {
          state.localStream.getTracks().forEach((track) => pc.addTrack(track, state.localStream));
        }
        pc.onicecandidate = (ev) => {
          if (ev.candidate && state.roomId) {
            socket.emit('room_vc_signal', { to: peerId, roomId: state.roomId, signal: { candidate: ev.candidate } });
          }
        };
        pc.ontrack = (ev) => {
          let audio = document.getElementById(`room_audio_${peerId}`);
          if (!audio) {
            audio = document.createElement('audio');
            audio.id = `room_audio_${peerId}`;
            audio.autoplay = true;
            document.body.appendChild(audio);
          }
          audio.srcObject = ev.streams[0];
        };
        state.peers.set(peerId, pc);
        if (initiator) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('room_vc_signal', { to: peerId, roomId: state.roomId, signal: { sdp: pc.localDescription } });
        }
      } catch (_) {
        showToast('Microphone permission unavailable');
      }
    }

    function stopServerVc() {
      state.vcActive = false;
      stopMicRiserMeter();
      clearPeerConnectionsOnly();
      if (state.localStream) {
        state.localStream.getTracks().forEach((t) => t.stop());
        state.localStream = null;
      }
      if (state.roomId) {
        socket.emit('room_vc_leave', { roomId: state.roomId });
      }
      updateVcButtonsUi();
    }

    document.getElementById('serverVcToggleBtn').addEventListener('click', async () => {
      if (!state.roomId) return showToast('Join a server first');
      if (state.vcActive) {
        stopServerVc();
        showToast('Server VC turned off');
        return;
      }
      state.vcActive = true;
      updateVcButtonsUi();
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          state.localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          state.localStream.getAudioTracks().forEach((t) => { t.enabled = !state.vcMuted; });
          startMicRiserMeter(state.localStream);
        }
      } catch (_) {}
      socket.emit('room_vc_join', { roomId: state.roomId });
      showToast('Server VC turned on');
    });

    document.getElementById('serverMuteToggleBtn').addEventListener('click', () => {
      state.vcMuted = !state.vcMuted;
      if (state.localStream) {
        state.localStream.getAudioTracks().forEach((t) => { t.enabled = !state.vcMuted; });
      }
      updateVcButtonsUi();
      showToast(state.vcMuted ? 'Microphone muted' : 'Microphone unmuted');
    });

    socket.on('room_vc_peer_joined', async ({ peerId }) => {
      if (state.vcActive && peerId !== socket.id) {
        await createServerPeer(peerId, true);
      }
    });

    socket.on('room_vc_signal', async ({ from, signal }) => {
      if (!state.vcActive) return;
      let pc = state.peers.get(from);
      if (!pc) {
        await createServerPeer(from, false);
        pc = state.peers.get(from);
      }
      if (!pc) return;
      if (signal.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        if (signal.sdp.type === 'offer') {
          const ans = await pc.createAnswer();
          await pc.setLocalDescription(ans);
          socket.emit('room_vc_signal', { to: from, roomId: state.roomId, signal: { sdp: pc.localDescription } });
        }
      } else if (signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
      }
    });

    socket.on('room_vc_peer_left', ({ peerId }) => {
      const pc = state.peers.get(peerId);
      if (pc) {
        try { pc.close(); } catch (_) {}
        state.peers.delete(peerId);
      }
      const el = document.getElementById(`room_audio_${peerId}`);
      if (el) el.remove();
    });

    function clearRoomChat() {
      chatMessages.innerHTML = '';
    }

    function leaveToLobby(force = false) {
      if (!force && state.party && state.party.partyId) {
        return showToast('Leave your party before leaving the server.');
      }
      stopServerVc();
      state.inGame = false;
      state.steer = 0;
      state.boosting = false;
      state.mobileTouchTimer = 0;
      respawnBanner.classList.remove('active');
      clearRoomChat();
      votePanel.classList.remove('active');
      gameHud.classList.remove('active');
      homeScreen.classList.remove('hidden');
      socket.emit('leave_room');
    }

    document.getElementById('leaveRoomBtn').addEventListener('click', () => leaveToLobby(false));

    socket.on('joined_room', (info) => {
      const wasVcActive = state.vcActive;
      clearPeerConnectionsOnly();
      clearRoomChat();
      state.inGame = true;
      state.playerId = info.playerId;
      state.roomId = info.roomId;
      state.arenaSize = info.arenaSize || 3200;
      if (info.maps) state.maps = info.maps;
      if (info.map) state.map = info.map;
      homeScreen.classList.add('hidden');
      gameHud.classList.add('active');
      document.getElementById('hudRoomInfo').textContent = `Room: ${info.roomId} (${info.location || info.region})`;
      updateLeaveServerButtonState();
      if (wasVcActive) {
        socket.emit('room_vc_join', { roomId: info.roomId });
      }
    });

    socket.on('round_started', (d) => {
      votePanel.classList.remove('active');
      if (d && d.map) state.map = d.map;
      showToast(`Round started: ${d && d.map ? d.map.name : 'Arena'}`);
    });

    socket.on('vote_confirmed', () => showToast('Vote recorded'));

    function renderVotePanel() {
      if (state.phase !== 'VOTING' || !state.maps.length) {
        votePanel.classList.remove('active');
        return;
      }
      votePanel.classList.add('active');
      voteOptions.innerHTML = '';
      state.maps.forEach((m, idx) => {
        const btn = document.createElement('button');
        btn.className = 'vote-option';
        btn.innerHTML = `<span>${escapeHtml(m.name)}</span><span>${Number(state.votes[idx] || 0)}</span>`;
        btn.onclick = () => socket.emit('cast_vote', { mapIndex: idx });
        voteOptions.appendChild(btn);
      });
    }

    socket.on('game_state', (gs) => {
      state.arenaSize = gs.arenaSize || 3200;
      state.phase = gs.phase || 'PLAYING';
      state.timer = gs.timer ?? 0;
      state.votes = gs.votes || [0, 0, 0, 0, 0];
      if (gs.map) state.map = gs.map;

      const chosenColors = getSelectedColors();
      const chosenEffect = effectSelect.value || 'rainbow';
      state.snakes = (gs.snakes || []).map((s) => {
        if (s.id === state.playerId) {
          return {
            ...s,
            deviceType: clientDeviceType,
            skin: { ...s.skin, colors: chosenColors, effect: chosenEffect }
          };
        }
        return {
          ...s,
          name: s.isBot ? 'Bot' : s.name,
          deviceType: s.isBot ? 'Bot' : (s.deviceType || 'Desktop')
        };
      });
      state.foods = gs.foods || [];

      const mins = String(Math.floor(Math.max(0, state.timer) / 60));
      const secs = String(Math.max(0, state.timer) % 60).padStart(2, '0');
      document.getElementById('hudTimer').textContent =
        state.phase === 'VOTING' ? `ROUND FROZEN • VOTE ${mins}:${secs}` : `PLAYING • ${mins}:${secs}`;

      const me = state.snakes.find((s) => s.id === state.playerId);
      if (me) {
        document.getElementById('hudPlayerStats').textContent =
          `Points: ${me.score} | Kills: ${me.kills} | ${me.alive ? 'Alive' : `Respawn ${me.respawnTimer}s`}`;
        if (!me.alive && state.phase === 'PLAYING') {
          respawnBanner.textContent = `Respawning in ${Math.max(1, me.respawnTimer)}s...`;
          respawnBanner.classList.add('active');
        } else {
          respawnBanner.classList.remove('active');
        }
      } else {
        respawnBanner.classList.remove('active');
      }

      const sorted = [...state.snakes].sort((a, b) => b.score - a.score).slice(0, 10);
      const lbEl = document.getElementById('liveLeaderboard');
      lbEl.innerHTML = sorted
        .map((s, i) => {
          const labelName = s.isBot ? 'Bot' : s.name;
          const safeName = escapeHtml(labelName);
          return `<div class="list-row"><span>#${i + 1} <b class="clickable-name" data-lb-name="${safeName}" data-lb-bot="${s.isBot ? '1' : '0'}">${safeName}</b></span><b>${Number(s.score)} pts</b></div>`;
        })
        .join('');
      lbEl.querySelectorAll('[data-lb-name]').forEach((el) => {
        el.onclick = () => openPlayerProfileModal(el.dataset.lbName, { isBot: el.dataset.lbBot === '1' });
      });

      renderVotePanel();
    });

    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      socket.emit('send_chat', { text });
      chatInput.value = '';
    });

    socket.on('chat_message', (msg) => {
      const line = document.createElement('div');
      line.style.marginBottom = '4px';
      line.innerHTML = `<span style="color:#9ec0d6">[${escapeHtml(msg.time || '')}]</span> <b>${escapeHtml(msg.from)}:</b> ${escapeHtml(msg.text)}`;
      chatMessages.appendChild(line);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    });

    const keysDown = new Set();
    function updateInputs() {
      if (!state.inGame) return;
      let steer = 0;
      if (keysDown.has('ArrowLeft') || keysDown.has('KeyA')) steer -= 1;
      if (keysDown.has('ArrowRight') || keysDown.has('KeyD')) steer += 1;
      const boosting = keysDown.has('Space') || keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');
      if (steer !== state.steer || boosting !== state.boosting) {
        state.steer = steer;
        state.boosting = boosting;
        socket.emit('player_input', { steer, boosting });
      }
    }

    window.addEventListener('keydown', (e) => {
      const isTextField =
        document.activeElement &&
        ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName);
      if ((e.code === 'Space' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') && !isTextField) {
        e.preventDefault();
        if (document.activeElement && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
      }
      if (isTextField) return;
      keysDown.add(e.code);
      updateInputs();
    });

    window.addEventListener('keyup', (e) => {
      keysDown.delete(e.code);
      updateInputs();
    });

    window.addEventListener('blur', () => {
      keysDown.clear();
      if (state.inGame && (state.steer !== 0 || state.boosting)) {
        state.steer = 0;
        state.boosting = false;
        socket.emit('player_input', { steer: 0, boosting: false });
      }
    });

    window.addEventListener('touchstart', (e) => {
      if (!state.inGame || !e.touches || !e.touches.length) return;
      const touchX = e.touches[0].clientX;
      state.steer = touchX < window.innerWidth * 0.5 ? -1 : 1;
      state.mobileTouchTimer = 0.25;
      socket.emit('player_input', { steer: state.steer, boosting: state.boosting });
    }, { passive: true });

    window.addEventListener('touchend', () => {
      if (!state.inGame) return;
      state.mobileTouchTimer = 0.05;
    }, { passive: true });

    setInterval(() => {
      if (!state.inGame) return;
      if (state.mobileTouchTimer > 0) {
        state.mobileTouchTimer = Math.max(0, state.mobileTouchTimer - 0.1);
        if (
          state.mobileTouchTimer === 0 &&
          !keysDown.has('ArrowLeft') &&
          !keysDown.has('KeyA') &&
          !keysDown.has('ArrowRight') &&
          !keysDown.has('KeyD')
        ) {
          state.steer = 0;
          socket.emit('player_input', { steer: 0, boosting: state.boosting });
        }
      }
    }, 100);

    setInterval(() => {
      if (socket.connected) {
        socket.emit('ping_check', Date.now());
      }
    }, 3000);

    socket.on('pong_check', ({ clientTime }) => {
      if (typeof clientTime === 'number') {
        pingBadge.textContent = `Ping: ${Math.max(1, Date.now() - clientTime)} ms`;
      }
    });

    function getSegmentColor(snake, segIndex, now) {
      const skin = snake.skin || {};
      const effect = skin.effect || 'rainbow';
      const baseColors = Array.isArray(skin.colors) && skin.colors.length ? skin.colors : RAINBOW;

      if (effect === 'fire') {
        return FIRE_PALETTE[(segIndex + Math.floor(now / 110)) % FIRE_PALETTE.length];
      }
      if (effect === 'frost') {
        return FROST_PALETTE[(segIndex + Math.floor(now / 150)) % FROST_PALETTE.length];
      }
      if (effect === 'rainbow') {
        const shift = Math.floor(now / 120);
        return RAINBOW[(segIndex + shift) % RAINBOW.length];
      }
      return baseColors.length === 1 ? baseColors[0] : baseColors[segIndex % baseColors.length];
    }

    function draw(now = performance.now()) {
      updateFpsCounter(now);

      const bgGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      bgGrad.addColorStop(0, '#041a2f');
      bgGrad.addColorStop(0.55, '#07444a');
      bgGrad.addColorStop(1, '#2b471c');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const me = state.snakes.find((s) => s.id === state.playerId);
      const spectated = me && !me.alive ? state.snakes.find((s) => s.id === me.spectateTargetId) : null;
      const focus = (me && me.alive ? me : spectated) || state.snakes.find((s) => s.alive) || {
        x: state.arenaSize / 2,
        y: state.arenaSize / 2
      };

      const camX = canvas.width / 2 - focus.x;
      const camY = canvas.height / 2 - focus.y;

      ctx.save();
      ctx.translate(camX, camY);

      const gridSize = 80;
      ctx.strokeStyle = 'rgba(0, 243, 255, 0.14)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= state.arenaSize; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, state.arenaSize);
        ctx.stroke();
      }
      for (let y = 0; y <= state.arenaSize; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(state.arenaSize, y);
        ctx.stroke();
      }

      ctx.strokeStyle = '#00ff9d';
      ctx.lineWidth = 5;
      ctx.strokeRect(0, 0, state.arenaSize, state.arenaSize);

      ctx.fillStyle = state.map.barrierColor || '#ff2a75';
      for (const b of state.map.barriers || []) {
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }

      for (const f of state.foods) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius || 6, 0, Math.PI * 2);
        ctx.fillStyle = f.color || '#ffe66d';
        ctx.fill();
      }

      for (const s of state.snakes) {
        if (!s.alive || !s.segments || !s.segments.length) continue;
        const effect = (s.skin && s.skin.effect) || 'rainbow';

        for (let i = s.segments.length - 1; i >= 0; i--) {
          const seg = s.segments[i];
          const r = i === 0 ? 14 : Math.max(7, 13 - i * 0.12);
          const col = getSegmentColor(s, i, now);

          ctx.beginPath();
          ctx.arc(seg.x, seg.y, r, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();

          if (effect === 'fire' && i % 3 === 0) {
            ctx.beginPath();
            ctx.arc(seg.x + Math.sin(now / 70 + i) * 6, seg.y - r - 4, 3.2, 0, Math.PI * 2);
            ctx.fillStyle = '#ffbe0b';
            ctx.fill();
          } else if (effect === 'frost' && i % 4 === 0) {
            ctx.strokeStyle = '#caf0f8';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(s.isBot ? 'Bot' : s.name, s.x, s.y - 20);
      }

      ctx.restore();
      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  </script>
</body>
</html>
