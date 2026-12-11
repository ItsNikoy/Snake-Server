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
      --neon-pink: #ff007f;
      --neon-green: #00ff88;
      --neon-amber: #ffbe0b;
      --bg-dark: #050811;
      --panel-bg: rgba(10, 16, 32, 0.95);
      --border-glow: rgba(0, 243, 255, 0.35);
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
      background: var(--bg-dark);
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
      background: rgba(8, 14, 28, 0.92);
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
      align-items: center;
      justify-content: center;
      padding: 14px;
      background: radial-gradient(circle at top, rgba(0, 243, 255, 0.14), rgba(4, 7, 15, 0.96) 75%);
      backdrop-filter: blur(6px);
      overflow-y: auto;
    }

    #homeScreen.hidden {
      display: none;
    }

    .home-layout {
      width: 100%;
      max-width: 1120px;
      display: grid;
      grid-template-columns: 1.2fr 1fr;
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
      box-shadow: 0 0 32px rgba(0, 243, 255, 0.14);
    }

    .game-title {
      font-size: clamp(2.2rem, 5vw, 3rem);
      font-weight: 900;
      letter-spacing: 6px;
      text-align: center;
      margin-bottom: 12px;
      background: linear-gradient(90deg, #ff0000, #ff7f00, #ffff00, #00ff00, #00e5ff, #0066ff, #9400d3);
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
      background: rgba(5, 10, 22, 0.92);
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
      background: linear-gradient(135deg, var(--neon-cyan), #0088ff);
      color: #030914;
      font-size: 15px;
      margin-bottom: 8px;
      box-shadow: 0 0 20px rgba(0, 243, 255, 0.35);
    }

    .btn-row-2 {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }

    .btn-outline {
      background: rgba(15, 25, 48, 0.92);
      color: var(--neon-cyan);
      border: 1.5px solid rgba(0, 243, 255, 0.4);
      font-size: 12px;
      padding: 10px 8px;
    }

    .box-section {
      background: rgba(5, 10, 22, 0.86);
      border: 1px solid rgba(0, 243, 255, 0.2);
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

    select, input[type="text"] {
      background: rgba(10, 18, 36, 0.95);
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

    .small-btn.active {
      background: rgba(0, 255, 136, 0.24);
      border-color: var(--neon-green);
      color: var(--neon-green);
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      text-align: center;
    }

    .stat-box {
      background: rgba(14, 24, 46, 0.85);
      border: 1px solid rgba(0, 243, 255, 0.18);
      border-radius: 8px;
      padding: 8px 6px;
    }

    .stat-val {
      font-size: 16px;
      font-weight: 900;
      color: var(--neon-cyan);
    }

    .stat-lbl {
      font-size: 9.5px;
      color: #8ea8c3;
      text-transform: uppercase;
    }

    .list-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      padding: 6px 8px;
      border-radius: 8px;
      background: rgba(10, 18, 36, 0.85);
      margin-bottom: 5px;
      font-size: 11.5px;
    }

    .clickable-name {
      cursor: pointer;
      text-decoration: underline;
      text-decoration-color: rgba(0, 243, 255, 0.45);
    }

    .social-chat-log {
      height: 110px;
      overflow-y: auto;
      background: rgba(6, 11, 24, 0.9);
      border: 1px solid rgba(0, 243, 255, 0.15);
      border-radius: 8px;
      padding: 7px;
      font-size: 11.5px;
      margin-top: 6px;
      margin-bottom: 6px;
    }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 70;
      background: rgba(3, 6, 14, 0.86);
      backdrop-filter: blur(6px);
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
      max-height: 80vh;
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
      background: rgba(8, 15, 32, 0.92);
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
      background: rgba(8, 14, 28, 0.88);
      border: 1px solid rgba(0, 243, 255, 0.28);
      border-radius: 12px;
      padding: 9px 12px;
      pointer-events: auto;
      font-size: 12px;
      max-width: 310px;
    }

    .hud-timer-center {
      position: absolute;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(8, 14, 28, 0.9);
      border: 1px solid rgba(0, 243, 255, 0.35);
      border-radius: 999px;
      padding: 7px 18px;
      font-weight: 900;
      font-size: 13px;
      text-align: center;
    }

    .hud-right-column {
      position: absolute;
      top: 56px;
      right: 14px;
      width: 265px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      pointer-events: auto;
    }

    .hud-private-join {
      background: rgba(8, 14, 28, 0.92);
      border: 1px solid rgba(0, 243, 255, 0.35);
      border-radius: 12px;
      padding: 9px 11px;
      font-size: 11.5px;
    }

    .hud-leaderboard {
      max-height: 300px;
      overflow-y: auto;
      background: rgba(8, 14, 28, 0.88);
      border: 1px solid rgba(0, 243, 255, 0.25);
      border-radius: 12px;
      padding: 9px 11px;
      font-size: 11.5px;
    }

    .hud-social-dock {
      position: absolute;
      bottom: 14px;
      right: 14px;
      width: 320px;
      max-width: calc(100vw - 28px);
      background: rgba(8, 14, 28, 0.92);
      border: 1px solid rgba(0, 243, 255, 0.3);
      border-radius: 12px;
      padding: 10px;
      pointer-events: auto;
      font-size: 11.5px;
    }

    .mic-riser-widget {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(10, 20, 42, 0.95);
      border: 1px solid rgba(0, 255, 136, 0.45);
      border-radius: 8px;
      padding: 3px 7px;
    }

    .mic-riser-track {
      position: relative;
      width: 8px;
      height: 22px;
      background: rgba(255, 255, 255, 0.14);
      border-radius: 999px;
      overflow: hidden;
    }

    .mic-riser-fill {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 15%;
      background: linear-gradient(180deg, #00f3ff, #00ff88);
      transition: height 60ms linear;
    }

    .chat-box {
      position: absolute;
      bottom: 14px;
      left: 14px;
      width: 380px;
      max-width: calc(100vw - 28px);
      background: rgba(8, 14, 28, 0.88);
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
      background: rgba(10, 18, 36, 0.92);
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
      background: rgba(0, 243, 255, 0.96);
      color: #030914;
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
    <div class="pill-badge" id="pingBadge">Ping: -- ms</div>
    <div class="pill-badge" id="distanceBadge">Distance: --</div>
    <div class="pill-badge" id="regionBadge">Region: --</div>
    <button class="pill-badge" type="button" id="musicBtn">Music: On</button>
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
            <span>Snake Colour</span>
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
            <button type="button" class="color-swatch" data-color="#ffbe0b" style="background:#ffbe0b;" title="Yellow"></button>
            <button type="button" class="color-swatch" data-color="#00ff88" style="background:#00ff88;" title="Green"></button>
            <button type="button" class="color-swatch" data-color="#00e5ff" style="background:#00e5ff;" title="Cyan"></button>
            <button type="button" class="color-swatch" data-color="#4d79ff" style="background:#4d79ff;" title="Blue"></button>
            <button type="button" class="color-swatch" data-color="#b829ff" style="background:#b829ff;" title="Purple"></button>
            <button type="button" class="color-swatch" data-color="#ff4dd2" style="background:#ff4dd2;" title="Pink"></button>
          </div>
        </div>

        <div class="box-section">
          <div class="box-title">
            <span>Song</span>
            <span id="nowPlayingLabel" style="color:#9bb5d1;">./music/song1.mp3</span>
          </div>
        </div>

        <div class="box-section" style="margin-bottom:0;">
          <div class="box-title"><span>Your Stats</span><span id="profileIdLabel">ACC-...</span></div>
          <div class="stats-grid">
            <div class="stat-box"><div class="stat-val" id="statBest">0</div><div class="stat-lbl">Points</div></div>
            <div class="stat-box"><div class="stat-val" id="statKills">0</div><div class="stat-lbl">Kills</div></div>
            <div class="stat-box"><div class="stat-val" id="statFood">0</div><div class="stat-lbl">Food</div></div>
          </div>
        </div>
      </div>

      <div class="side-card">
        <div class="box-section">
          <div class="box-title">
            <span>Friends</span>
            <span style="display:flex;gap:4px;">
              <input id="friendAddInput" type="text" maxlength="16" placeholder="Friend name..." style="width:110px;" />
              <button class="small-btn" id="addFriendBtn">Add</button>
            </span>
          </div>
          <div id="friendsListHome" style="max-height:110px;overflow-y:auto;"></div>
        </div>

        <div class="box-section">
          <div class="box-title">
            <span>Party (Friends Chat & VC)</span>
            <span style="display:flex;gap:4px;">
              <button class="small-btn" id="createPartyBtn">Start Party</button>
              <button class="small-btn" id="vcToggleBtn">VC</button>
            </span>
          </div>
          <div id="partyStatusHome" style="font-size:11.5px;color:#9bb5d1;">Not in a party</div>
          <div class="social-chat-log" id="socialChatHome"></div>
          <form id="socialChatFormHome" style="display:flex;gap:5px;">
            <input id="socialChatInputHome" type="text" maxlength="220" placeholder="Chat with friends or party..." style="flex:1;" />
            <button class="small-btn" type="submit">Send</button>
          </form>
        </div>

        <div class="box-section" style="margin-bottom:0;">
          <div class="box-title"><span>All-Time Leaderboard</span><span>Kills • Points • Food</span></div>
          <div id="allTimeBoard" style="max-height:165px;overflow-y:auto;margin-top:6px;"></div>
        </div>
      </div>
    </div>
  </div>

  <div id="gameHud">
    <div class="hud-top-left">
      <div id="hudRoomInfo">Room: --</div>
      <div id="hudPlayerStats" style="margin-top:4px;color:#00f3ff;font-weight:800;">Points: 0 | Kills: 0</div>
      <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;align-items:center;">
        <button class="small-btn" type="button" id="serverInfoBtn">Server Info</button>
        <button class="small-btn" type="button" id="leaveRoomBtn">Leave</button>
        <div class="mic-riser-widget" title="In-Game Voice Riser">
          <button class="small-btn" type="button" id="hudMicBtn" style="padding:3px 7px;">&#127908; VC</button>
          <div class="mic-riser-track">
            <div class="mic-riser-fill" id="hudMicRiserFill"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="hud-timer-center" id="hudTimer">PLAYING • 5:00</div>

    <div class="hud-right-column">
      <div class="hud-private-join">
        <div style="font-weight:800;color:#00f3ff;margin-bottom:5px;">Join Private Server Code</div>
        <div style="display:flex;gap:5px;">
          <input id="hudPrivateCodeInput" type="text" maxlength="12" placeholder="Room code..." style="flex:1;min-width:0;" />
          <button class="small-btn" type="button" id="hudJoinCodeBtn">Join</button>
        </div>
      </div>

      <div class="hud-leaderboard">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;margin-bottom:6px;">
          <span style="font-weight:800;color:#00f3ff;">Leaderboard • Points</span>
        </div>
        <div id="liveLeaderboard"></div>
      </div>
    </div>

    <div class="chat-box">
      <div style="font-size:11px;font-weight:800;color:#00f3ff;margin-bottom:4px;">Room Chat</div>
      <div class="chat-messages" id="chatMessages"></div>
      <form id="chatForm" style="display:flex;gap:6px;">
        <input id="chatInput" type="text" maxlength="220" placeholder="Room chat or @name msg..." style="flex:1;" />
        <button class="small-btn" type="submit">Send</button>
      </form>
    </div>

    <div class="hud-social-dock">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b style="color:#00ff88;">Friends & Party</b>
        <span style="display:flex;gap:4px;">
          <button class="small-btn" id="inGamePartyBtn">Start Party</button>
          <button class="small-btn" id="inGameVcBtn">VC</button>
        </span>
      </div>
      <div id="partyStatusGame" style="color:#9bb5d1;margin-bottom:4px;">Not in a party</div>
      <div class="social-chat-log" id="socialChatGame" style="height:82px;margin-top:0;"></div>
      <form id="socialChatFormGame" style="display:flex;gap:5px;">
        <input id="socialChatInputGame" type="text" maxlength="220" placeholder="Message friends/party..." style="flex:1;" />
        <button class="small-btn" type="submit">Send</button>
      </form>
    </div>
  </div>

  <!-- In-Game Server Info Modal -->
  <div class="modal-backdrop" id="serverInfoModal">
    <div class="modal-box" style="max-width:440px;">
      <div class="modal-header">
        <div style="font-weight:900;color:#00f3ff;font-size:16px;">Server Info</div>
        <button class="close-btn" id="closeServerInfoBtn">&times;</button>
      </div>
      <div id="serverInfoBody" style="font-size:12.5px;line-height:1.6;"></div>
    </div>
  </div>

  <!-- Player Profile Modal -->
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

  <!-- Servers List Modal -->
  <div class="modal-backdrop" id="serversModal">
    <div class="modal-box">
      <div class="modal-header">
        <div style="font-weight:900;color:#00f3ff;font-size:16px;">Servers</div>
        <button class="close-btn" id="closeServersBtn">&times;</button>
      </div>
      <div id="serversModalList"></div>
    </div>
  </div>

  <!-- 13+ VC Confirmation Modal (shown only on the 1st of the month) -->
  <div class="modal-backdrop" id="ageGateModal">
    <div class="modal-box" style="max-width:400px;">
      <div class="modal-header">
        <div style="font-weight:900;color:#00ff88;font-size:16px;">Voice Chat</div>
        <button class="close-btn" id="closeAgeGateBtn">&times;</button>
      </div>
      <p style="font-size:13.5px;margin-bottom:14px;line-height:1.45;">Are you 13+?</p>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button class="small-btn" id="declineAgeBtn">No</button>
        <button class="small-btn active" id="confirmAgeBtn">Yes, I am 13+</button>
      </div>
    </div>
  </div>

  <!-- Map Voting Panel -->
  <div class="vote-panel" id="votePanel">
    <div style="font-weight:900;color:#00f3ff;font-size:15px;">Vote Next Map</div>
    <div id="voteOptions"></div>
  </div>

  <div class="toast-msg" id="toastMsg"></div>

  <script>
    const SERVER_URL = 'https://snake-server-wf2i.onrender.com';
    const socket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000
    });

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    const RAINBOW = ['#ff0000', '#ff7f00', '#ffff00', '#00ff00', '#00e5ff', '#0066ff', '#9400d3'];

    const homeScreen = document.getElementById('homeScreen');
    const gameHud = document.getElementById('gameHud');
    const nickInput = document.getElementById('nickInput');
    const effectSelect = document.getElementById('effectSelect');
    const hudPrivateCodeInput = document.getElementById('hudPrivateCodeInput');
    const pingBadge = document.getElementById('pingBadge');
    const distanceBadge = document.getElementById('distanceBadge');
    const regionBadge = document.getElementById('regionBadge');
    const toastMsg = document.getElementById('toastMsg');
    const votePanel = document.getElementById('votePanel');
    const voteOptions = document.getElementById('voteOptions');
    const chatMessages = document.getElementById('chatMessages');
    const chatForm = document.getElementById('chatForm');
    const chatInput = document.getElementById('chatInput');
    const serversModal = document.getElementById('serversModal');
    const serversModalList = document.getElementById('serversModalList');
    const serverInfoModal = document.getElementById('serverInfoModal');
    const playerProfileModal = document.getElementById('playerProfileModal');
    const ageGateModal = document.getElementById('ageGateModal');

    const STORAGE_KEYS = {
      profileId: 'snake_profile_id_v1',
      nick: 'snake_nick_v1',
      savedNames: 'snake_saved_names_v1',
      color: 'snake_color_v1',
      effect: 'snake_effect_v1',
      friends: 'snake_friends_v1',
      vcConfirmedMonth: 'snake_vc_13plus_month_v1'
    };

    const isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    const clientDeviceType = isMobileDevice ? 'Mobile' : 'Desktop';

    let state = {
      inGame: false,
      playerId: null,
      roomId: null,
      arenaSize: 3200,
      phase: 'PLAYING',
      timer: 300,
      map: { bg: '#070b14', grid: '#10203a', border: '#00f3ff', barrierColor: '#ff0055', barriers: [] },
      maps: [],
      votes: [0, 0, 0, 0, 0],
      snakes: [],
      foods: [],
      servers: [],
      allTimeLeaderboard: [],
      friends: [],
      partyId: null,
      vcActive: false,
      localStream: null,
      audioCtx: null,
      analyser: null,
      peers: new Map(),
      steer: 0,
      boosting: false,
      userCoords: null,
      roomCoords: null,
      pendingJoin: null,
      mobileTouchTimer: 0
    };

    function showToast(text) {
      toastMsg.textContent = text;
      toastMsg.style.display = 'block';
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => {
        toastMsg.style.display = 'none';
      }, 3000);
    }

    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // ==========================================
    // SINGLE ORIGINAL SONG ONLY (NO CYCLING)
    // ==========================================
    const ORIGINAL_SONG_SRC = './music/song1.mp3';
    let musicEnabled = true;
    const bgAudio = new Audio(ORIGINAL_SONG_SRC);
    bgAudio.volume = 0.45;
    bgAudio.loop = true;

    function startOriginalSong() {
      bgAudio.src = ORIGINAL_SONG_SRC;
      document.getElementById('nowPlayingLabel').textContent = ORIGINAL_SONG_SRC;
      if (musicEnabled) {
        bgAudio.play().catch(() => {});
      }
    }

    document.getElementById('musicBtn').addEventListener('click', () => {
      musicEnabled = !musicEnabled;
      document.getElementById('musicBtn').textContent = musicEnabled ? 'Music: On' : 'Music: Off';
      if (musicEnabled) {
        startOriginalSong();
      } else {
        bgAudio.pause();
      }
    });

    document.addEventListener('pointerdown', () => {
      if (musicEnabled && bgAudio.paused) {
        startOriginalSong();
      }
    }, { once: true });

    // ==========================================
    // SAVE BUTTON APPENDS #1234 WHEN ALREADY SAVED
    // ==========================================
    let savedNamesSet = new Set();
    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_KEYS.savedNames) || '[]');
      if (Array.isArray(arr)) arr.forEach((n) => savedNamesSet.add(String(n).toLowerCase()));
    } catch (_) {
      savedNamesSet = new Set();
    }

    function saveNicknameWithRule() {
      let val = (nickInput.value || '').trim();
      if (!val) return;
      const lower = val.toLowerCase();
      if (savedNamesSet.has(lower)) {
        const base = val.replace(/#\d+$/, '').slice(0, 11);
        val = `${base}#1234`;
      }
      nickInput.value = val;
      savedNamesSet.add(val.toLowerCase());
      localStorage.setItem(STORAGE_KEYS.savedNames, JSON.stringify(Array.from(savedNamesSet)));
      localStorage.setItem(STORAGE_KEYS.nick, val);
      syncProfileToServer();
      showToast(`Saved name: ${val}`);
    }

    document.getElementById('saveNickBtn').addEventListener('click', saveNicknameWithRule);

    // ==========================================
    // SERVER DISTANCE CALCULATION
    // ==========================================
    function haversineKm(lat1, lon1, lat2, lon2) {
      const toRad = (v) => (v * Math.PI) / 180;
      const R = 6371;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function getDistanceToServerKm(srv) {
      if (!state.userCoords || typeof srv.lat !== 'number' || typeof srv.lon !== 'number') return null;
      return haversineKm(state.userCoords.lat, state.userCoords.lon, srv.lat, srv.lon);
    }

    function updateDistanceDisplay() {
      const target = state.roomCoords || (state.servers && state.servers[0]);
      if (!state.userCoords || !target || typeof target.lat !== 'number' || typeof target.lon !== 'number') {
        distanceBadge.textContent = 'Distance: --';
        return;
      }
      const km = haversineKm(state.userCoords.lat, state.userCoords.lon, target.lat, target.lon);
      distanceBadge.textContent = `Distance: ${Math.round(km).toLocaleString()} km`;
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          state.userCoords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
          updateDistanceDisplay();
          renderServersModal();
        },
        () => {}
      );
    }

    // ==========================================
    // PLAYER PROFILE MODAL (DEVICE TYPE, BOT RULE, ACCEPT/REMOVE FRIEND, INVITE PARTY)
    // ==========================================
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

    function isAlreadyFriend(name) {
      const clean = String(name || '').trim().toLowerCase();
      return state.friends.some((f) => String(f).toLowerCase() === clean);
    }

    function addFriendLocalAndServer(name) {
      const clean = (name || '').trim();
      if (!clean || isBotEntity(clean)) {
        showToast('Bots cannot be added as friends');
        return;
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

    function renderProfileModalActions(playerName, isBotPlayer) {
      const actionsEl = document.getElementById('profileModalActions');
      actionsEl.innerHTML = '';
      const myName = (nickInput.value || '').trim().toLowerCase();
      if (!playerName || playerName.toLowerCase() === myName) return;

      if (isBotPlayer) {
        const note = document.createElement('span');
        note.style.color = '#9bb5d1';
        note.style.fontSize = '11.5px';
        note.textContent = 'Bots cannot be added as friends.';
        actionsEl.appendChild(note);
        return;
      }

      const friendBtn = document.createElement('button');
      friendBtn.className = 'small-btn';
      const already = isAlreadyFriend(playerName);
      friendBtn.textContent = already ? 'Remove Friend' : 'Accept Friend';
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
        inviteBtn.onclick = () => {
          if (!state.partyId) {
            socket.emit('create_voice_party', { partySize: 30 });
          }
          socket.emit('invite_friend_to_party', { targetName: playerName, partyId: state.partyId });
          showToast(`Invited ${playerName} to party`);
        };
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
          allTimeFood: 0
        };

      const botFlag = isBotEntity(found.name || clean, found.isBot);
      const displayName = botFlag ? 'Bot' : (found.name || clean);
      const deviceLabel = resolveDeviceLabelForPlayer(displayName, found.deviceType, botFlag);

      document.getElementById('profileModalTitle').textContent = `${displayName} (${deviceLabel})`;
      document.getElementById('profileModalBody').innerHTML = `
        <div><b>Name:</b> ${displayName}</div>
        <div><b>Device Type:</b> ${deviceLabel}</div>
        <div><b>Points:</b> ${found.bestScore ?? found.score ?? 0}</div>
        <div><b>Kills:</b> ${found.allTimeKills ?? found.kills ?? 0}</div>
        <div><b>Food:</b> ${found.allTimeFood ?? found.foodEaten ?? 0}</div>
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
      document.getElementById('profileModalTitle').textContent = `${displayName} (${deviceLabel})`;
      document.getElementById('profileModalBody').innerHTML = `
        <div><b>Name:</b> ${displayName}</div>
        <div><b>Device Type:</b> ${deviceLabel}</div>
        <div><b>Points:</b> ${p.bestScore || 0}</div>
        <div><b>Kills:</b> ${p.allTimeKills || 0}</div>
        <div><b>Food:</b> ${p.allTimeFood || 0}</div>
      `;
      renderProfileModalActions(displayName, botFlag);
    });

    // ==========================================
    // IN-GAME SERVER INFO PANEL (NO CHROME ALERT)
    // ==========================================
    document.getElementById('serverInfoBtn').addEventListener('click', () => {
      const srv = state.servers.find((s) => s.id === state.roomId);
      const distKm = srv ? getDistanceToServerKm(srv) : null;
      const distText = distKm !== null ? `${Math.round(distKm).toLocaleString()} km` : 'Unavailable';
      const activeHumans = state.snakes.filter((s) => !s.isBot).length;
      const activeBots = state.snakes.filter((s) => s.isBot).length;

      document.getElementById('serverInfoBody').innerHTML = `
        <div><b>Room ID:</b> ${state.roomId || '--'}</div>
        <div><b>Region:</b> ${srv ? (srv.location || srv.region) : regionBadge.textContent.replace('Region: ', '')}</div>
        <div><b>Distance:</b> ${distText}</div>
        <div><b>Map:</b> ${state.map && state.map.name ? state.map.name : 'Arena'}</div>
        <div><b>Phase:</b> ${state.phase} (${state.timer}s)</div>
        <div><b>Players:</b> ${activeHumans} • <b>Bots:</b> ${activeBots}</div>
        <div><b>Arena Size:</b> ${state.arenaSize}x${state.arenaSize}</div>
      `;
      serverInfoModal.classList.add('active');
      socket.emit('view_server_profile', { roomId: state.roomId });
    });

    document.getElementById('closeServerInfoBtn').addEventListener('click', () => {
      serverInfoModal.classList.remove('active');
    });

    // ==========================================
    // PROFILE & SERVER JOINING
    // ==========================================
    const savedNick = localStorage.getItem(STORAGE_KEYS.nick) || '';
    const savedColor = localStorage.getItem(STORAGE_KEYS.color) || 'rainbow';
    const savedEffect = localStorage.getItem(STORAGE_KEYS.effect) || 'rainbow';
    const savedProfileId = localStorage.getItem(STORAGE_KEYS.profileId) || '';
    let localFriends = [];
    try {
      localFriends = JSON.parse(localStorage.getItem(STORAGE_KEYS.friends) || '[]');
    } catch (_) {
      localFriends = [];
    }
    state.friends = Array.isArray(localFriends) ? localFriends : [];

    if (savedNick) {
      nickInput.value = savedNick;
      savedNamesSet.add(savedNick.toLowerCase());
    }
    effectSelect.value = savedEffect;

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
        nickname,
        deviceType: clientDeviceType,
        skinEffect: effect,
        friends: state.friends
      });
    }

    function getJoinPayload() {
      const nickname = (nickInput.value || '').trim() || `Guest-${Math.floor(1000 + Math.random() * 9000)}`;
      const effect = effectSelect.value || 'rainbow';
      localStorage.setItem(STORAGE_KEYS.nick, nickname);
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
        socket.connect();
        showToast('Connecting to server...');
      }
    }

    socket.on('connect', () => {
      socket.emit('init_server_profile', {
        profileId: localStorage.getItem(STORAGE_KEYS.profileId) || savedProfileId,
        deviceLabel: clientDeviceType
      });
      socket.emit('get_servers', { friends: state.friends });
      if (state.pendingJoin) {
        const queued = state.pendingJoin;
        state.pendingJoin = null;
        socket.emit(queued.eventName, queued.payload);
      }
    });

    socket.on('connect_error', () => {
      showToast('Unable to reach server, retrying...');
    });

    socket.on('server_profile_loaded', (acc) => {
      if (!acc) return;
      localStorage.setItem(STORAGE_KEYS.profileId, acc.profileId);
      document.getElementById('profileIdLabel').textContent = acc.profileId;
      document.getElementById('statBest').textContent = acc.bestScore || 0;
      document.getElementById('statKills').textContent = acc.totalKills || 0;
      document.getElementById('statFood').textContent = acc.foodCollected || 0;
      const currentLocalNick = (localStorage.getItem(STORAGE_KEYS.nick) || '').trim();
      if (!currentLocalNick && acc.nickname) {
        nickInput.value = acc.nickname;
        localStorage.setItem(STORAGE_KEYS.nick, acc.nickname);
      }
      if (acc.skinEffect) {
        effectSelect.value = acc.skinEffect;
        localStorage.setItem(STORAGE_KEYS.effect, acc.skinEffect);
      }
      if (Array.isArray(acc.friends) && acc.friends.length) {
        state.friends = Array.from(new Set([...state.friends, ...acc.friends]));
        localStorage.setItem(STORAGE_KEYS.friends, JSON.stringify(state.friends));
      }
      renderFriends();
    });

    function renderAllTime(list = []) {
      state.allTimeLeaderboard = Array.isArray(list) ? list : [];
      const box = document.getElementById('allTimeBoard');
      box.innerHTML = '';
      if (!state.allTimeLeaderboard.length) {
        box.innerHTML = '<div style="color:#8ea8c3;font-size:12px;">No records yet.</div>';
        return;
      }
      state.allTimeLeaderboard.slice(0, 20).forEach((row, idx) => {
        const div = document.createElement('div');
        div.className = 'list-row';
        div.innerHTML = `
          <span>#${idx + 1} <b class="clickable-name" data-profile-name="${row.name}">${row.name}</b></span>
          <span>Kills: <b>${row.allTimeKills || 0}</b> • Points: <b>${row.bestScore || 0}</b> • Food: <b>${row.allTimeFood || 0}</b></span>
        `;
        div.querySelector('[data-profile-name]').onclick = () => openPlayerProfileModal(row.name, row);
        box.appendChild(div);
      });
    }

    function renderServersModal() {
      serversModalList.innerHTML = '';
      if (!state.servers.length) {
        serversModalList.innerHTML = '<div style="color:#8ea8c3;font-size:12px;">No public servers found.</div>';
        return;
      }
      state.servers.forEach((srv) => {
        const isFull = srv.humans >= srv.maxHumans;
        const distKm = getDistanceToServerKm(srv);
        const distText = distKm !== null ? `${Math.round(distKm).toLocaleString()} km` : 'Distance --';
        const card = document.createElement('div');
        card.className = 'server-card';
        card.innerHTML = `
          <div>
            <div><b>${srv.id}</b> • ${srv.location || srv.region}</div>
            <div style="color:#9bb5d1;font-size:11px;">Map: ${srv.mapName} • Players: ${srv.humans}/${srv.maxHumans} • ${distText}</div>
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
      if (!state.userCoords && typeof info.lat === 'number' && typeof info.lon === 'number') {
        state.userCoords = { lat: info.lat, lon: info.lon };
      }
      if (info.maps) state.maps = info.maps;
      if (info.servers) {
        state.servers = info.servers;
        updateDistanceDisplay();
        renderServersModal();
      }
      renderAllTime(info.leaderboard || []);
    });

    socket.on('server_list', (data) => {
      if (data.region) regionBadge.textContent = `Region: ${data.region}`;
      if (data.servers) {
        state.servers = data.servers;
        updateDistanceDisplay();
        renderServersModal();
      }
      renderAllTime(data.leaderboard || []);
    });

    socket.on('leaderboard_update', renderAllTime);
    socket.on('action_notice', (n) => n && n.message && showToast(n.message));
    socket.on('kicked_from_server', (d) => {
      showToast((d && d.message) || 'Disconnected from server');
      leaveToLobby();
    });

    document.getElementById('quickPlayBtn').addEventListener('click', () => {
      emitJoinAction('quick_play_closest', getJoinPayload());
    });

    document.getElementById('openServersBtn').addEventListener('click', () => {
      socket.emit('get_servers', { friends: state.friends });
      renderServersModal();
      serversModal.classList.add('active');
    });

    document.getElementById('closeServersBtn').addEventListener('click', () => {
      serversModal.classList.remove('active');
    });

    document.getElementById('hudJoinCodeBtn').addEventListener('click', () => {
      const code = (hudPrivateCodeInput.value || '').trim();
      if (!code) return showToast('Enter a room code first');
      emitJoinAction('join_private_by_code', { code, ...getJoinPayload() });
    });

    // Friends UI
    function renderFriends() {
      const container = document.getElementById('friendsListHome');
      container.innerHTML = '';
      if (!state.friends.length) {
        container.innerHTML = '<div style="color:#8ea8c3;font-size:11px;">No friends added yet.</div>';
        return;
      }
      state.friends.forEach((fname) => {
        const row = document.createElement('div');
        row.className = 'list-row';
        row.innerHTML = `
          <span><b class="clickable-name" data-friend-profile="${fname}">${fname}</b></span>
          <span style="display:flex;gap:4px;">
            <button class="small-btn" data-dm="${fname}">Chat</button>
            <button class="small-btn" data-vc="${fname}">VC</button>
          </span>
        `;
        row.querySelector('[data-friend-profile]').onclick = () => openPlayerProfileModal(fname);
        row.querySelector('[data-dm]').onclick = () => {
          const inp = state.inGame ? document.getElementById('socialChatInputGame') : document.getElementById('socialChatInputHome');
          inp.value = `@${fname} `;
          inp.focus();
        };
        row.querySelector('[data-vc]').onclick = () => {
          triggerVcWithAgeCheck(() => {
            socket.emit('request_private_vc', { targetName: fname });
            showToast(`Calling ${fname}...`);
          });
        };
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

    // Party & Voice Chat with Mic Riser
    let micMeterRaf = null;
    let micLevelSmoothed = 0;

    function startMicRiserMeter(stream) {
      stopMicRiserMeter();
      if (!stream) return;
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        const audioCtx = new AudioContextClass();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        state.audioCtx = audioCtx;
        state.analyser = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const fillEl = document.getElementById('hudMicRiserFill');

        const stepMeter = () => {
          if (!state.vcActive || !state.analyser) {
            if (fillEl) fillEl.style.height = '12%';
            return;
          }
          state.analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
          const avg = sum / dataArray.length;
          const targetPct = Math.min(100, Math.max(12, Math.round((avg / 140) * 100)));
          micLevelSmoothed = micLevelSmoothed * 0.65 + targetPct * 0.35;
          if (fillEl) {
            fillEl.style.height = `${Math.round(micLevelSmoothed)}%`;
          }
          micMeterRaf = requestAnimationFrame(stepMeter);
        };
        micMeterRaf = requestAnimationFrame(stepMeter);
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

    function updatePartyStatusText() {
      const label = state.partyId
        ? `Party: ${state.partyId} (${state.vcActive ? 'VC On' : 'Chat'})`
        : 'Not in a party';
      document.getElementById('partyStatusHome').textContent = label;
      document.getElementById('partyStatusGame').textContent = label;
      document.querySelectorAll('#vcToggleBtn, #inGameVcBtn, #hudMicBtn').forEach((b) => {
        b.classList.toggle('active', state.vcActive);
      });
    }

    function startOrJoinParty() {
      if (!state.partyId) {
        socket.emit('create_voice_party', { partySize: 30 });
      } else {
        socket.emit('leave_voice_party');
      }
    }

    document.getElementById('createPartyBtn').addEventListener('click', startOrJoinParty);
    document.getElementById('inGamePartyBtn').addEventListener('click', startOrJoinParty);

    socket.on('voice_party_joined', ({ partyId }) => {
      state.partyId = partyId;
      updatePartyStatusText();
      showToast(`Joined party ${partyId}`);
    });

    socket.on('voice_party_left', () => {
      state.partyId = null;
      stopLocalVc();
      updatePartyStatusText();
    });

    socket.on('party_invite_received', ({ fromName, partyId }) => {
      showToast(`${fromName} invited you to party ${partyId || ''}`);
    });

    let pendingVcAction = null;
    function getCurrentMonthKey() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      return `${y}-${m}`;
    }

    function isFirstDayOfMonth() {
      return new Date().getDate() === 1;
    }

    function triggerVcWithAgeCheck(actionFn) {
      const monthKey = getCurrentMonthKey();
      const confirmedMonth = localStorage.getItem(STORAGE_KEYS.vcConfirmedMonth);
      if (isFirstDayOfMonth() && confirmedMonth !== monthKey) {
        pendingVcAction = actionFn;
        ageGateModal.classList.add('active');
        return;
      }
      actionFn();
    }

    document.getElementById('confirmAgeBtn').addEventListener('click', () => {
      localStorage.setItem(STORAGE_KEYS.vcConfirmedMonth, getCurrentMonthKey());
      ageGateModal.classList.remove('active');
      if (typeof pendingVcAction === 'function') {
        const fn = pendingVcAction;
        pendingVcAction = null;
        fn();
      }
    });

    document.getElementById('declineAgeBtn').addEventListener('click', () => {
      pendingVcAction = null;
      ageGateModal.classList.remove('active');
      showToast('Voice chat requires 13+');
    });

    document.getElementById('closeAgeGateBtn').addEventListener('click', () => {
      pendingVcAction = null;
      ageGateModal.classList.remove('active');
    });

    async function enableMicAndPeer(peerId, initiator) {
      try {
        if (!state.localStream && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          state.localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          startMicRiserMeter(state.localStream);
        }
        const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
        if (state.localStream) {
          state.localStream.getTracks().forEach((track) => pc.addTrack(track, state.localStream));
        }
        pc.onicecandidate = (ev) => {
          if (ev.candidate) {
            socket.emit('voice_signal', { to: peerId, signal: { candidate: ev.candidate }, channel: 'party' });
          }
        };
        pc.ontrack = (ev) => {
          let audio = document.getElementById(`audio_${peerId}`);
          if (!audio) {
            audio = document.createElement('audio');
            audio.id = `audio_${peerId}`;
            audio.autoplay = true;
            document.body.appendChild(audio);
          }
          audio.srcObject = ev.streams[0];
        };
        state.peers.set(peerId, pc);

        if (initiator) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('voice_signal', { to: peerId, signal: { sdp: pc.localDescription }, channel: 'party' });
        }
      } catch (_) {
        showToast('Microphone access denied or unavailable');
      }
    }

    function stopLocalVc() {
      state.vcActive = false;
      stopMicRiserMeter();
      for (const pc of state.peers.values()) {
        try { pc.close(); } catch (_) {}
      }
      state.peers.clear();
      document.querySelectorAll('audio[id^="audio_"]').forEach((el) => el.remove());
      if (state.localStream) {
        state.localStream.getTracks().forEach((t) => t.stop());
        state.localStream = null;
      }
      updatePartyStatusText();
    }

    function handleVcButtonPress() {
      if (state.vcActive) {
        stopLocalVc();
        showToast('Voice chat off');
        return;
      }
      triggerVcWithAgeCheck(async () => {
        if (!state.partyId) {
          socket.emit('create_voice_party', { partySize: 30 });
        }
        state.vcActive = true;
        updatePartyStatusText();
        try {
          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            state.localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            startMicRiserMeter(state.localStream);
          }
        } catch (_) {}
        showToast('Voice chat on');
      });
    }

    document.getElementById('vcToggleBtn').addEventListener('click', handleVcButtonPress);
    document.getElementById('inGameVcBtn').addEventListener('click', handleVcButtonPress);
    document.getElementById('hudMicBtn').addEventListener('click', handleVcButtonPress);

    socket.on('voice_peer_joined', async ({ peerId }) => {
      if (state.vcActive) {
        await enableMicAndPeer(peerId, true);
      }
    });

    socket.on('voice_signal', async ({ from, signal }) => {
      let pc = state.peers.get(from);
      if (!pc) {
        await enableMicAndPeer(from, false);
        pc = state.peers.get(from);
      }
      if (!pc) return;
      if (signal.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        if (signal.sdp.type === 'offer') {
          const ans = await pc.createAnswer();
          await pc.setLocalDescription(ans);
          socket.emit('voice_signal', { to: from, signal: { sdp: pc.localDescription }, channel: 'party' });
        }
      } else if (signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
      }
    });

    socket.on('voice_peer_left', ({ peerId }) => {
      const pc = state.peers.get(peerId);
      if (pc) {
        try { pc.close(); } catch (_) {}
        state.peers.delete(peerId);
      }
      const el = document.getElementById(`audio_${peerId}`);
      if (el) el.remove();
    });

    socket.on('private_vc_invite', ({ fromId, fromName }) => {
      const accept = window.confirm(`${fromName} wants to start a private voice call. Accept?`);
      socket.emit('respond_private_vc', { fromId, accepted: accept });
      if (accept) {
        state.vcActive = true;
        enableMicAndPeer(fromId, false);
        updatePartyStatusText();
      }
    });

    socket.on('private_vc_accepted', ({ peerId, initiator }) => {
      state.vcActive = true;
      enableMicAndPeer(peerId, Boolean(initiator));
      updatePartyStatusText();
      showToast('Private VC connected');
    });

    // Social chat
    function appendSocialMessage(msg) {
      const html = `<div><span style="color:#8ea8c3">[${msg.time || ''}]</span> <b>${msg.from}:</b> ${msg.text}</div>`;
      ['socialChatHome', 'socialChatGame'].forEach((id) => {
        const box = document.getElementById(id);
        if (!box) return;
        const div = document.createElement('div');
        div.innerHTML = html;
        div.style.marginBottom = '3px';
        box.appendChild(div);
        box.scrollTop = box.scrollHeight;
      });
    }

    function sendSocialChatText(rawText) {
      const text = (rawText || '').trim();
      if (!text) return;
      if (text.startsWith('@')) {
        socket.emit('send_chat', { text });
      } else if (state.partyId) {
        socket.emit('send_chat', { text, partyOnly: true });
      } else {
        socket.emit('send_chat', { text, friendsOnly: true });
      }
    }

    document.getElementById('socialChatFormHome').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('socialChatInputHome');
      sendSocialChatText(inp.value);
      inp.value = '';
    });

    document.getElementById('socialChatFormGame').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('socialChatInputGame');
      sendSocialChatText(inp.value);
      inp.value = '';
    });

    // Room lifecycle & game state
    function clearRoomChat() {
      chatMessages.innerHTML = '';
    }

    function leaveToLobby() {
      state.inGame = false;
      state.roomCoords = null;
      state.steer = 0;
      state.boosting = false;
      state.mobileTouchTimer = 0;
      clearRoomChat();
      votePanel.classList.remove('active');
      gameHud.classList.remove('active');
      homeScreen.classList.remove('hidden');
      updateDistanceDisplay();
      socket.emit('leave_room');
    }

    document.getElementById('leaveRoomBtn').addEventListener('click', leaveToLobby);

    socket.on('joined_room', (info) => {
      clearRoomChat();
      state.inGame = true;
      state.playerId = info.playerId;
      state.roomId = info.roomId;
      state.arenaSize = info.arenaSize || 3200;
      if (typeof info.lat === 'number' && typeof info.lon === 'number') {
        state.roomCoords = { lat: info.lat, lon: info.lon };
      }
      if (info.maps) state.maps = info.maps;
      if (info.map) state.map = info.map;
      updateDistanceDisplay();
      homeScreen.classList.add('hidden');
      gameHud.classList.add('active');
      document.getElementById('hudRoomInfo').textContent = `Room: ${info.roomId} (${info.location || info.region})`;
    });

    socket.on('round_started', (d) => {
      votePanel.classList.remove('active');
      if (d && d.map) state.map = d.map;
      showToast(`Round: ${d && d.map ? d.map.name : 'Arena'}`);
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
        btn.innerHTML = `<span>${m.name}</span><span>${state.votes[idx] || 0}</span>`;
        btn.onclick = () => socket.emit('cast_vote', { mapIndex: idx });
        voteOptions.appendChild(btn);
      });
    }

    socket.on('game_state', (gs) => {
      state.arenaSize = gs.arenaSize || 3200;
      state.phase = gs.phase || 'PLAYING';
      state.timer = gs.timer ?? 0;
      state.votes = gs.votes || [0, 0, 0, 0, 0];
      if (typeof gs.lat === 'number' && typeof gs.lon === 'number') {
        state.roomCoords = { lat: gs.lat, lon: gs.lon };
        updateDistanceDisplay();
      }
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

      const mins = String(Math.floor(state.timer / 60));
      const secs = String(state.timer % 60).padStart(2, '0');
      document.getElementById('hudTimer').textContent = `${state.phase} • ${mins}:${secs}`;

      const me = state.snakes.find((s) => s.id === state.playerId);
      if (me) {
        document.getElementById('hudPlayerStats').textContent =
          `Points: ${me.score} | Kills: ${me.kills} | ${me.alive ? 'Alive' : `Respawn ${me.respawnTimer}s`}`;
      }

      const sorted = [...state.snakes].sort((a, b) => b.score - a.score).slice(0, 10);
      const lbEl = document.getElementById('liveLeaderboard');
      lbEl.innerHTML = sorted
        .map((s, i) => {
          const labelName = s.isBot ? 'Bot' : s.name;
          return `<div class="list-row"><span>#${i + 1} <b class="clickable-name" data-lb-name="${labelName}" data-lb-bot="${s.isBot ? '1' : '0'}">${labelName}</b></span><b>${s.score} pts</b></div>`;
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
      if (msg.privateMsg || msg.friendMsg || msg.partyMsg) {
        appendSocialMessage(msg);
        return;
      }
      const line = document.createElement('div');
      line.style.marginBottom = '4px';
      line.innerHTML = `<span style="color:#8ea8c3">[${msg.time || ''}]</span> <b>${msg.from}:</b> ${msg.text}`;
      chatMessages.appendChild(line);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    });

    // ==========================================
    // MOVEMENT CONTROLS (HOLD SPACE TO BOOST + TEMPORARY MOBILE TOUCH)
    // ==========================================
    const keysDown = new Set();
    function updateInputs() {
      if (!state.inGame) return;
      let steer = 0;
      if (keysDown.has('ArrowLeft') || keysDown.has('KeyA')) steer -= 1;
      if (keysDown.has('ArrowRight') || keysDown.has('KeyD')) steer += 1;
      const boosting = keysDown.has('Space') || keysDown.has('ShiftLeft');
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
      if (e.code === 'Space' && !isTextField) {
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

    // Touch input is temporary and decays back to normal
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

    // Ping & distance monitor
    setInterval(() => {
      if (socket.connected) {
        socket.emit('ping_check', Date.now());
      }
    }, 3000);

    socket.on('pong_check', ({ clientTime, roomLat, roomLon }) => {
      if (typeof clientTime === 'number') {
        pingBadge.textContent = `Ping: ${Math.max(1, Date.now() - clientTime)} ms`;
      }
      if (typeof roomLat === 'number' && typeof roomLon === 'number') {
        state.roomCoords = { lat: roomLat, lon: roomLon };
        updateDistanceDisplay();
      }
    });

    // Canvas renderer
    function draw() {
      ctx.fillStyle = state.map.bg || '#070b14';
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
      ctx.strokeStyle = state.map.grid || '#10203a';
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

      ctx.strokeStyle = state.map.border || '#00f3ff';
      ctx.lineWidth = 5;
      ctx.strokeRect(0, 0, state.arenaSize, state.arenaSize);

      ctx.fillStyle = state.map.barrierColor || '#ff0055';
      for (const b of state.map.barriers || []) {
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }

      for (const f of state.foods) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius || 6, 0, Math.PI * 2);
        ctx.fillStyle = f.color || '#00f3ff';
        ctx.fill();
      }

      for (const s of state.snakes) {
        if (!s.alive || !s.segments || !s.segments.length) continue;
        const colors = (s.skin && s.skin.colors) || RAINBOW;
        for (let i = s.segments.length - 1; i >= 0; i--) {
          const seg = s.segments[i];
          const r = i === 0 ? 14 : Math.max(7, 13 - i * 0.12);
          ctx.beginPath();
          ctx.arc(seg.x, seg.y, r, 0, Math.PI * 2);
          ctx.fillStyle = colors.length === 1 ? colors[0] : colors[i % colors.length];
          ctx.fill();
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
