// js/party-lobby-bridge.js
// Kalıcı Parti Lobisi ("Tek Oda – Bütün Gece") İstemci Köprüsü
// Yalnızca URL'de ?lobby=XXXX varsa (veya aktif lobi bağlamı mevcutsa) devreye girer.
// Bağımsız (standalone) QR kod ile katılan oyunculara %100 dokunmaz.

import { firebaseNetwork } from './firebase-network.js';

const CTX_KEY = 'kafanatak_lobby_ctx';

(function initPartyLobbyBridge() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const params = new URLSearchParams(window.location.search);
  const urlLobby = (params.get('lobby') || '').trim().toUpperCase();
  const urlRoom = (params.get('room') || '').trim().toUpperCase();
  const urlName = (params.get('name') || '').trim();
  const urlAvatar = (params.get('avatar') || '').trim();
  const urlAutojoin = params.get('autojoin') === '1';
  const urlSeq = Number(params.get('seq') || 0);

  let savedCtx = null;
  try {
    savedCtx = JSON.parse(sessionStorage.getItem(CTX_KEY) || 'null');
  } catch (e) {}

  let ctx = null;
  if (urlLobby) {
    ctx = {
      lobby: urlLobby,
      room: urlRoom,
      name: urlName || (savedCtx?.name || ''),
      avatar: urlAvatar || (savedCtx?.avatar || '🦁'),
      seq: urlSeq || (savedCtx?.seq || 0)
    };
    try { sessionStorage.setItem(CTX_KEY, JSON.stringify(ctx)); } catch (e) {}
  } else if (savedCtx && savedCtx.lobby && savedCtx.room && savedCtx.room === urlRoom) {
    ctx = savedCtx;
  }

  // Lobi bağlamı yoksa hiçbir şey yapma (standalone QR modu)
  if (!ctx || !ctx.lobby) return;

  const lobbyCode = ctx.lobby;
  const seqStorageKey = `kafanatak_lobby_seq_${lobbyCode}`;
  const currentSeq = Math.max(Number(ctx.seq || 0), Number(sessionStorage.getItem(seqStorageKey) || 0));
  if (currentSeq > 0) {
    try { sessionStorage.setItem(seqStorageKey, String(currentSeq)); } catch (e) {}
  }

  const returnToLobbyUrl = (seqVal = currentSeq) =>
    `lobby.html?room=${encodeURIComponent(lobbyCode)}&cloud=1&name=${encodeURIComponent(ctx.name || '')}&avatar=${encodeURIComponent(ctx.avatar || '🦁')}&return=1&seq=${encodeURIComponent(String(seqVal || 0))}`;

  function showSwitchOverlay(emoji, label, title) {
    let overlay = document.getElementById('plb-switch-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'plb-switch-overlay';
      overlay.style.cssText = `
        position: fixed; inset: 0; z-index: 999999;
        background: rgba(11, 14, 20, 0.94); backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        padding: 24px; text-align: center; color: #FFF;
        font-family: system-ui, -apple-system, sans-serif;
      `;
      document.body.appendChild(overlay);
    }
    overlay.innerHTML = '';
    const icon = document.createElement('div');
    icon.style.cssText = 'font-size:3.2rem; margin-bottom:10px;';
    icon.textContent = emoji;

    const lbl = document.createElement('div');
    lbl.style.cssText = 'font-size:0.82rem; font-weight:900; color:#00F5D4; letter-spacing:2px; text-transform:uppercase;';
    lbl.textContent = label;

    const h = document.createElement('h2');
    h.style.cssText = 'font-size:1.65rem; font-weight:900; margin:8px 0; color:#FFF;';
    h.textContent = title;

    const p = document.createElement('p');
    p.style.cssText = 'font-size:0.88rem; color:#CBD5E1; margin:0;';
    p.textContent = 'Otomatik geçiş yapılıyor...';

    overlay.append(icon, lbl, h, p);
  }

  function injectReturnPill() {
    if (document.getElementById('plb-return-pill')) return;
    const pill = document.createElement('button');
    pill.id = 'plb-return-pill';
    pill.type = 'button';
    pill.textContent = `🏠 Lobi: ${lobbyCode}`;
    pill.style.cssText = `
      position: fixed;
      right: max(12px, env(safe-area-inset-right, 12px));
      bottom: max(14px, env(safe-area-inset-bottom, 14px));
      z-index: 99990;
      padding: 8px 14px;
      border-radius: 999px;
      border: 1.5px solid rgba(0, 245, 212, 0.7);
      background: rgba(15, 23, 42, 0.88);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #00F5D4;
      font-size: 0.78rem;
      font-weight: 900;
      letter-spacing: 0.5px;
      cursor: pointer;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55);
      font-family: system-ui, -apple-system, sans-serif;
    `;
    pill.addEventListener('click', () => {
      window.location.href = returnToLobbyUrl(Number(sessionStorage.getItem(seqStorageKey) || currentSeq));
    });
    document.body.appendChild(pill);
  }

  function showClosedBanner() {
    if (document.getElementById('plb-closed-banner')) return;
    const banner = document.createElement('div');
    banner.id = 'plb-closed-banner';
    banner.textContent = '🛑 Parti odası Host tarafından kapatıldı.';
    banner.style.cssText = `
      position: fixed; top: 0; left: 0; right: 0; z-index: 99995;
      background: rgba(185, 28, 28, 0.94); color: #FFF;
      padding: 10px 14px; text-align: center; font-size: 0.82rem; font-weight: 800;
      font-family: system-ui, -apple-system, sans-serif;
    `;
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 6000);
  }

  function prefillAndAutoJoin(attempt = 1) {
    const nameInput = document.querySelector('#inp-player-name, #input-player-name, #input-spectator-name');
    const roomInput = document.querySelector('#inp-room-code, #input-room-code, #inp-room-id');

    if (nameInput && ctx.name && !nameInput.value.trim()) {
      nameInput.value = ctx.name;
      nameInput.dispatchEvent(new Event('input', { bubbles: true }));
      nameInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (roomInput && urlRoom && !roomInput.value.trim()) {
      roomInput.value = urlRoom;
      roomInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    if (!urlAutojoin) return;

    const autoKey = `kafanatak_autojoined_${lobbyCode}_${urlRoom}_${urlSeq}`;
    if (sessionStorage.getItem(autoKey) === '1') return;

    const joinBtn = document.querySelector('#btn-join-room, #btn-join, #btn-submit-connect');
    const isVisible = joinBtn && joinBtn.offsetParent !== null && !joinBtn.disabled;
    const hasName = nameInput && nameInput.value.trim().length > 0;

    if (isVisible && hasName) {
      try { sessionStorage.setItem(autoKey, '1'); } catch (e) {}
      joinBtn.click();
    } else if (attempt < 4) {
      setTimeout(() => prefillAndAutoJoin(attempt + 1), 450);
    }
  }

  function startLobbyListener() {
    let isSwitching = false;
    let hasSeenClosed = false;

    firebaseNetwork.listenRoom('party_lobby', lobbyCode, (room) => {
      if (!room || isSwitching) return;

      if (room.isClosed) {
        if (!hasSeenClosed) {
          hasSeenClosed = true;
          showClosedBanner();
          try { sessionStorage.removeItem(CTX_KEY); } catch (e) {}
        }
        return;
      }

      const roomSeq = Number(room.switchSeq || 0);
      const lastHandled = Math.max(currentSeq, Number(sessionStorage.getItem(seqStorageKey) || 0));
      if (roomSeq <= lastHandled) return;

      try { sessionStorage.setItem(seqStorageKey, String(roomSeq)); } catch (e) {}

      if (room.activeGame === 'lobby') {
        isSwitching = true;
        showSwitchOverlay('🏠', 'Parti Lobisi', 'Host herkesi Parti Lobisine çağırdı!');
        setTimeout(() => {
          window.location.href = returnToLobbyUrl(roomSeq);
        }, 800);
      } else if (room.activeGameUrl) {
        isSwitching = true;
        const nextUrl = room.activeGameUrl;
        const sep = nextUrl.includes('?') ? '&' : '?';
        const fullTarget = `${nextUrl}${sep}lobby=${encodeURIComponent(lobbyCode)}&name=${encodeURIComponent(ctx.name || '')}&avatar=${encodeURIComponent(ctx.avatar || '🦁')}&autojoin=1&seq=${encodeURIComponent(String(roomSeq))}`;

        try {
          sessionStorage.setItem(CTX_KEY, JSON.stringify({
            lobby: lobbyCode,
            room: room.activeGameRoomId || '',
            name: ctx.name || '',
            avatar: ctx.avatar || '🦁',
            seq: roomSeq
          }));
        } catch (e) {}

        showSwitchOverlay('🚀', 'Sıradaki Oyun', room.activeGameTitle || 'Parti Oyunu');
        setTimeout(() => {
          window.location.href = fullTarget;
        }, 900);
      }
    });
  }

  function boot() {
    injectReturnPill();
    setTimeout(() => prefillAndAutoJoin(1), 550);
    startLobbyListener();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
