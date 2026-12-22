// js/party-lobby.js
// Kafana Tak! - "Tek Oda – Bütün Gece" Kalıcı Parti Lobisi (Host Yöneticisi)
// Oyuncular gece başında tek bir QR kodla lobiye katılır; Host hangi oyuna geçerse
// tüm bağlı telefonlar otomatik olarak o oyunun kumandasına yönlendirilir.

import QRCode from './qrcode.esm.js';
import { firebaseNetwork } from './firebase-network.js';
import { HostModerationPanel } from './host-moderation-panel.js';
import { sounds } from './audio.js';

const GAME_TITLES = {
  'passaparola': "A'dan Z'ye Passaparola",
  'carkifelek': 'Klasik Çarkıfelek',
  'isimsehir': 'İsim Şehir Partisi',
  'isim-sehir': 'İsim Şehir Partisi',
  'isim_sehir': 'İsim Şehir Partisi',
  'kelimeislem': 'Bir Kelime Bir İşlem',
  'kelime-islem': 'Bir Kelime Bir İşlem',
  'kelime_islem': 'Bir Kelime Bir İşlem',
  'aileler': 'Aileler Yarışıyor',
  'aileler-yarisiyor': 'Aileler Yarışıyor',
  'aileler_yarisiyor': 'Aileler Yarışıyor',
  'vampire': 'Vampir - Köylü',
  'koy': 'Vampir - Köylü',
  'kelimebombasi': 'Kelime Bombası',
  'kelime-bombasi': 'Kelime Bombası',
  'bomb': 'Saatli Bomba',
  'bomba': 'Saatli Bomba',
  'bottle': 'Doğruluk mu Cesaret mi?',
  'sise': 'Doğruluk mu Cesaret mi?',
  'tersses': 'Ters Ses (Geri Vites)',
  'ters-ses': 'Ters Ses (Geri Vites)',
  'sarki': 'Şarkı Düello',
  'sarki-duello': 'Şarkı Düello',
  'sarki_duello': 'Şarkı Düello',
  'spectator': 'Seyirci Ekranı',
  'seyirci': 'Seyirci Ekranı',
  'blof': 'Blöf / Sahte Cevap',
  'kimdahacok': 'Kim Daha Çok...?',
  'kim-daha-cok': 'Kim Daha Çok...?'
};

const QUICK_LAUNCH_GAMES = [
  { label: '🏙️ İsim Şehir', btnId: 'btn-open-isim-game' },
  { label: '🧛 Vampir Köylü', btnId: 'btn-open-vampire-game' },
  { label: '💣 Kelime Bombası', btnId: 'btn-open-kelime-game' },
  { label: '🧨 Saatli Bomba', btnId: 'btn-open-bomb-game' },
  { label: '🍾 Şişe Çevir', btnId: 'btn-open-bottle-game' },
  { label: '🎯 Passaparola', btnId: 'btn-open-passaparola-game' },
  { label: '🎡 Çarkıfelek', btnId: 'btn-open-carkifelek-game' },
  { label: '🧠 Kelime İşlem', btnId: 'btn-open-kelime-islem-game' },
  { label: '👨‍👩‍👧 Aileler Yarışıyor', btnId: 'btn-open-aileler-yarisiyor-game' },
  { label: '🔄 Ters Ses', btnId: 'btn-open-ters-ses-game' },
  { label: '🤥 Blöf / Yalan', btnId: 'btn-open-blof-game' },
  { label: '🗳️ Kim Daha Çok?', btnId: 'btn-open-kim-daha-cok-game' }
];

const escHtml = (s) => String(s || '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

export class PartyLobbyManager {
  constructor(game) {
    this.game = game;
    this.isActive = false;
    this.roomId = null;
    this.players = [];
    this.unsub = null;
    this.processedActionIds = new Set();
    this.activeGameTitle = 'Bekleme Lobisi';
    this.lastSwitchSeq = 0;
    this.modal = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    this.createModalDOM();
    this.bindBannerEvents();
    this.updateBannerUI();
    window.partyLobby = this;
    this.initialized = true;
  }

  bindBannerEvents() {
    document.getElementById('btn-open-party-lobby')?.addEventListener('click', () => {
      sounds.playClick();
      this.openOrShowLobby();
    });
    document.getElementById('btn-party-lobby-show-qr')?.addEventListener('click', () => {
      sounds.playClick();
      this.openOrShowLobby();
    });
    document.getElementById('btn-party-lobby-recall')?.addEventListener('click', () => {
      sounds.playClick();
      this.recallAllToLobby();
    });
    document.getElementById('btn-party-lobby-refresh')?.addEventListener('click', () => {
      sounds.playClick();
      this.refreshLobbyRoom();
    });
    document.getElementById('btn-party-lobby-close')?.addEventListener('click', () => {
      sounds.playClick();
      this.closeLobby();
    });
  }

  createModalDOM() {
    if (document.getElementById('modal-party-lobby')) {
      this.modal = document.getElementById('modal-party-lobby');
      return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'modal-party-lobby';
    overlay.className = 'modal-overlay party-lobby-modal-overlay';
    overlay.innerHTML = `
      <div class="party-lobby-modal-card">
        <div class="party-lobby-modal-header">
          <div>
            <h3>🌐 Kalıcı Parti Odası</h3>
            <div class="party-lobby-room-pill">
              <span class="lobby-live-dot"></span>
              <span>ODA: <strong id="plm-room-code">----</strong></span>
            </div>
          </div>
          <button type="button" id="btn-plm-close" class="party-lobby-close-x" aria-label="Kapat">✕</button>
        </div>

        <p style="font-size:0.8rem; color:#CBD5E1; margin:0 0 10px; line-height:1.35;">
          Arkadaşların bu QR kodu <strong>bir kez</strong> okutsun. Hangi oyuna geçersen tüm telefonlar otomatik açılır!
        </p>

        <div id="plm-qr-box" class="party-lobby-qr-box"></div>

        <div class="party-lobby-actions">
          <button type="button" id="btn-plm-copy" class="plm-btn plm-btn-cyan">📋 Kopyala</button>
          <button type="button" id="btn-plm-refresh" class="plm-btn plm-btn-red">🔄 Yenile</button>
          <button type="button" id="btn-plm-mod" class="plm-btn plm-btn-gold">🛡️ Hakem</button>
          <button type="button" id="btn-plm-recall" class="plm-btn plm-btn-purple">🏠 Lobiye Çek</button>
        </div>

        <div class="party-lobby-players-box">
          <div class="party-lobby-players-title">👥 Bağlı Oyuncular (<span id="plm-player-count">0</span>)</div>
          <div id="plm-players-list" class="party-lobby-players-list">
            <span style="font-size:0.78rem; color:#64748B;">QR okutulması bekleniyor...</span>
          </div>
        </div>

        <div class="party-lobby-quick-wrap">
          <div class="party-lobby-players-title" style="margin-bottom:6px;">🚀 Bağlı Herkesle Hızlı Oyun Başlat</div>
          <div id="plm-quick-grid" class="party-lobby-quick-grid">
            ${QUICK_LAUNCH_GAMES.map(g =>
              `<button type="button" class="plm-quick-btn" data-launch-btn="${g.btnId}">${g.label}</button>`
            ).join('')}
          </div>
        </div>

        <button type="button" id="btn-plm-close-room" class="plm-btn-danger-full">🛑 Parti Odasını Kapat</button>
      </div>
    `;
    document.body.appendChild(overlay);
    this.modal = overlay;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.hideModal();
    });
    overlay.querySelector('#btn-plm-close')?.addEventListener('click', () => {
      sounds.playClick();
      this.hideModal();
    });
    overlay.querySelector('#btn-plm-copy')?.addEventListener('click', () => {
      if (!this.roomId) return;
      const url = firebaseNetwork.getPartyLobbyUrl(this.roomId);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).catch(() => {});
        this.game?.showToast?.('📋 Parti Lobisi bağlantısı kopyalandı!');
      } else {
        prompt('Parti Lobisi Bağlantısı:', url);
      }
    });
    overlay.querySelector('#btn-plm-refresh')?.addEventListener('click', () => {
      sounds.playClick();
      this.refreshLobbyRoom();
    });
    overlay.querySelector('#btn-plm-mod')?.addEventListener('click', () => {
      if (!this.roomId) return;
      sounds.playClick();
      HostModerationPanel.open('party_lobby', this.roomId, 'Kalıcı Parti Lobisi');
    });
    overlay.querySelector('#btn-plm-recall')?.addEventListener('click', () => {
      sounds.playClick();
      this.recallAllToLobby();
    });
    overlay.querySelector('#btn-plm-close-room')?.addEventListener('click', () => {
      sounds.playClick();
      this.closeLobby();
    });
    overlay.querySelectorAll('.plm-quick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.launchBtn;
        this.hideModal();
        const trigger = document.getElementById(targetId);
        if (trigger) trigger.click();
      });
    });
  }

  async openOrShowLobby() {
    if (!this.isActive || !this.roomId) {
      await this.createLobbyRoom();
    }
    this.showModal();
    this.renderQR();
    this.renderPlayersUI();
  }

  async createLobbyRoom() {
    this.roomId = firebaseNetwork.generateRoomCode();
    this.isActive = true;
    this.players = [];
    this.processedActionIds.clear();
    this.activeGameTitle = 'Bekleme Lobisi';
    this.lastSwitchSeq = Date.now();

    const payload = {
      roomId: this.roomId,
      activeGame: 'lobby',
      activeGameTitle: 'Bekleme Lobisi',
      activeGameRoomId: '',
      activeGameUrl: '',
      switchSeq: this.lastSwitchSeq,
      players: {}
    };

    await firebaseNetwork.createRoom('party_lobby', payload);
    this.startListener();
    this.updateBannerUI();
    this.game?.showToast?.(`🌐 Kalıcı Parti Odası açıldı: ${this.roomId}`);
  }

  startListener() {
    if (this.unsub) {
      try { this.unsub(); } catch (e) {}
      this.unsub = null;
    }
    if (!this.roomId) return;

    this.unsub = firebaseNetwork.listenRoom('party_lobby', this.roomId, (room) => {
      if (!room) return;
      this.players = room.players ? Object.values(room.players).filter(Boolean) : [];
      this.renderPlayersUI();
      this.updateBannerUI();

      if (room.actions) {
        const now = Date.now();
        Object.values(room.actions).forEach(act => {
          if (!act || act.type !== 'lobby_reaction') return;
          const actId = act.id || `${act.timestamp}_${act.playerId}`;
          if (this.processedActionIds.has(actId)) return;
          this.processedActionIds.add(actId);
          if (!act.timestamp || (now - act.timestamp) < 5000) {
            this.game?.showToast?.(`${act.emoji || '🎉'} ${act.playerName || 'Oyuncu'}`);
          }
        });
      }
    });
  }

  async refreshLobbyRoom() {
    const oldId = this.roomId;
    if (oldId) {
      try { await firebaseNetwork.closeRoom('party_lobby', oldId); } catch (e) {}
    }
    await this.createLobbyRoom();
    this.renderQR();
    this.renderPlayersUI();
    this.game?.showToast?.(`🔄 Yeni Parti Odası: ${this.roomId}`);
  }

  async recallAllToLobby() {
    if (!this.isActive || !this.roomId) return;
    this.activeGameTitle = 'Bekleme Lobisi';
    this.lastSwitchSeq = Date.now();
    await firebaseNetwork.updateRoom('party_lobby', this.roomId, {
      activeGame: 'lobby',
      activeGameTitle: 'Bekleme Lobisi',
      activeGameRoomId: '',
      activeGameUrl: '',
      switchSeq: this.lastSwitchSeq,
      lastActive: Date.now()
    });
    this.game?.showToast?.('🏠 Bağlı tüm telefonlar Parti Lobisine geri çağrıldı!');
  }

  async closeLobby() {
    if (this.unsub) {
      try { this.unsub(); } catch (e) {}
      this.unsub = null;
    }
    if (this.roomId) {
      try { await firebaseNetwork.closeRoom('party_lobby', this.roomId); } catch (e) {}
    }
    this.isActive = false;
    this.roomId = null;
    this.players = [];
    this.processedActionIds.clear();
    this.hideModal();
    this.updateBannerUI();
    this.game?.showToast?.('🛑 Kalıcı Parti Odası kapatıldı.');
  }

  /**
   * Herhangi bir oyun firebaseNetwork.createRoom(...) çağırdığında otomatik tetiklenir.
   * Lobi aktifse tüm misafir telefonları bu yeni oyun odasına yönlendirir.
   */
  async notifyGameRoomCreated(namespace, gameRoomId) {
    if (!this.isActive || !this.roomId) return;
    const cleanNs = String(namespace || '').trim().toLowerCase();
    if (!cleanNs || cleanNs === 'party_lobby' || cleanNs === 'lobby') return;

    const title = GAME_TITLES[cleanNs] || 'Parti Oyunu';
    const gameUrl = firebaseNetwork.getGameUrl(cleanNs, gameRoomId);
    if (!gameUrl) return;

    this.activeGameTitle = title;
    this.lastSwitchSeq = Date.now();

    try {
      await firebaseNetwork.updateRoom('party_lobby', this.roomId, {
        activeGame: cleanNs,
        activeGameTitle: title,
        activeGameRoomId: gameRoomId,
        activeGameUrl: gameUrl,
        switchSeq: this.lastSwitchSeq,
        lastActive: Date.now()
      });
      if (this.players.length > 0) {
        this.game?.showToast?.(`📡 ${this.players.length} telefon otomatik olarak ${title} oyununa yönlendirildi!`);
      }
    } catch (e) {
      console.warn('[PartyLobby] notifyGameRoomCreated error:', e);
    }
  }

  /**
   * Host bir oyun ekranını açtığında (Parti Arenası, Hızlı Başlat veya Turnuva Modu)
   * kalıcı lobi aktifse ilgili oyunun çoklu cihaz modunu otomatik başlatır.
   */
  autoActivateGameMultiDevice(screenKey) {
    if (!this.isActive || !this.roomId) return;

    setTimeout(() => {
      try {
        if (screenKey === 'isim-sehir' && this.game?.isimSehirEngine?.networkMode !== 'wifi') {
          document.getElementById('btn-isim-mode-wifi')?.click();
        } else if (screenKey === 'passaparola' && this.game?.passaparolaEngine?.networkMode !== 'wifi') {
          document.getElementById('btn-passa-mode-wifi')?.click();
        } else if (screenKey === 'carkifelek' && this.game?.carkifelekEngine?.mode !== 'wifi') {
          document.getElementById('btn-cark-mode-wifi')?.click();
        } else if (screenKey === 'bomb' && this.game?.bombEngine?.multiHelper?.mode !== 'wifi') {
          document.getElementById('btn-bomb-mode-wifi')?.click();
        } else if (screenKey === 'kelime-bombasi' && this.game?.kelimeBombasiEngine?.multiHelper?.mode !== 'wifi') {
          document.getElementById('btn-kelime-mode-wifi')?.click();
        } else if (screenKey === 'bottle' && this.game?.bottleEngine?.multiHelper?.mode !== 'wifi') {
          document.getElementById('btn-bottle-mode-wifi')?.click();
        } else if (screenKey === 'tersSes' && this.game?.tersSesEngine?.multiHelper?.mode !== 'wifi') {
          document.getElementById('btn-ters-mode-wifi')?.click();
        } else if (screenKey === 'kelimeIslem' && this.game?.kelimeIslemEngine && !this.game.kelimeIslemEngine.isMultiDevice) {
          this.game.kelimeIslemEngine.toggleMultiDevice();
        } else if (screenKey === 'ailelerYarisiyor' && this.game?.ailelerYarisiyorEngine && !this.game.ailelerYarisiyorEngine.isMultiDevice) {
          this.game.ailelerYarisiyorEngine.toggleMultiDevice();
        } else if (screenKey === 'vampire' && this.game?.vampireEngine && this.game.vampireEngine.mode !== 'multi') {
          this.game.vampireEngine.renderMultiLobbyScreen();
        } else if (screenKey === 'blof' && this.game?.blofEngine?.multiHelper?.mode !== 'wifi') {
          document.getElementById('btn-blof-mode-wifi')?.click();
        } else if ((screenKey === 'kimDahaCok' || screenKey === 'kim-daha-cok') && this.game?.kimDahaCokEngine?.multiHelper?.mode !== 'wifi') {
          document.getElementById('btn-kdc-mode-wifi')?.click();
        }
      } catch (e) {
        console.warn('[PartyLobby] autoActivateGameMultiDevice error:', e);
      }
    }, 280);
  }

  renderQR() {
    const box = document.getElementById('plm-qr-box');
    const codeLbl = document.getElementById('plm-room-code');
    if (codeLbl) codeLbl.textContent = this.roomId || '----';
    if (!box || !this.roomId) return;

    const url = firebaseNetwork.getPartyLobbyUrl(this.roomId);
    box.innerHTML = '';
    const canvas = document.createElement('canvas');
    box.appendChild(canvas);

    try {
      QRCode.toCanvas(canvas, url, { width: 170, margin: 1 }, (err) => {
        if (err) {
          box.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${encodeURIComponent(url)}" width="170" height="170" alt="Parti Lobisi QR" style="display:block;border-radius:8px;" />`;
        }
      });
    } catch (e) {
      box.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${encodeURIComponent(url)}" width="170" height="170" alt="Parti Lobisi QR" style="display:block;border-radius:8px;" />`;
    }
  }

  renderPlayersUI() {
    const countEl = document.getElementById('plm-player-count');
    const listEl = document.getElementById('plm-players-list');
    if (countEl) countEl.textContent = String(this.players.length);
    if (!listEl) return;

    if (this.players.length === 0) {
      listEl.innerHTML = '<span style="font-size:0.78rem; color:#64748B;">QR okutulması bekleniyor...</span>';
      return;
    }
    listEl.innerHTML = this.players.map(p =>
      `<span class="party-lobby-player-chip">${escHtml(p.avatar || '🎮')} ${escHtml(p.name || 'Oyuncu')}</span>`
    ).join('');
  }

  updateBannerUI() {
    const inactiveView = document.getElementById('party-lobby-inactive-view');
    const activeView = document.getElementById('party-lobby-active-view');
    if (inactiveView) inactiveView.style.display = this.isActive ? 'none' : 'flex';
    if (activeView) activeView.style.display = this.isActive ? 'flex' : 'none';

    const codeEl = document.getElementById('party-lobby-banner-code');
    const countEl = document.getElementById('party-lobby-banner-count');
    if (codeEl) codeEl.textContent = this.roomId || '----';
    if (countEl) countEl.textContent = `${this.players.length} Oyuncu`;
  }

  showModal() {
    if (!this.modal) this.createModalDOM();
    this.modal?.classList.add('active');
    if (this.modal) this.modal.style.display = 'flex';
  }

  hideModal() {
    this.modal?.classList.remove('active');
    if (this.modal) this.modal.style.display = 'none';
  }
}
