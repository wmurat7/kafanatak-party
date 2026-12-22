// js/kim-daha-cok-game.js
// Kafana Tak! & Parti Arenası - 12. Oyun: "Kim Daha Çok...?" (Most Likely To)
// Herkes telefonundan gizlice bir kişiye oy verir, sonuçlar yüzdeli bar grafiklerle patlar!
// Tek Cihaz (3-2-1 Göster!) ve Çoklu Telefon (Firebase RTDB + Kalıcı Parti Lobisi) tam destekli.

import { PartyMultiDeviceHelper } from './party-multi-device.js';
import { sounds } from './audio.js';
import { confetti } from './confetti.js';

const escHtml = (s) => String(s || '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

export const KIM_DAHA_COK_PROMPTS = [
  // 🔥 Arkadaş Grubu (24)
  { pack: 'arkadas', text: '🧟 Zombi kıyametinde ilk 5 dakikada kim elenir?' },
  { pack: 'arkadas', text: '📱 Mesajlara "yazdım sandım" deyip 3 gün sonra kim döner?' },
  { pack: 'arkadas', text: '💸 Ayın 10\'unda "kanka bana 200 lira atsana" diyecek kişi kim?' },
  { pack: 'arkadas', text: '🚗 Navigasyon açıkken bile ters yöne kim girer?' },
  { pack: 'arkadas', text: '🎤 Karaoke gecesinde mikrofonu elinden zorla alacağımız kişi kim?' },
  { pack: 'arkadas', text: '⏰ Buluşmaya "5 dakikaya oradayım" deyip evden yeni çıkan kim?' },
  { pack: 'arkadas', text: '🕵️ Birinin eski sevgilisinin profilini 2016 yılına kadar kim stalklar?' },
  { pack: 'arkadas', text: '🍕 Diyete Pazartesi başlayıp Pazartesi öğlen bozan kim?' },
  { pack: 'arkadas', text: '🎭 Yalan söylerken gülme krizine girip kendini ele veren kim?' },
  { pack: 'arkadas', text: '✈️ Uçağı/otobüsü son dakikada koşturarak kaçıran kim?' },
  { pack: 'arkadas', text: '🏆 Bir anda ünlü olup eski arkadaşlarını "çok yoğunum" diye eken kim?' },
  { pack: 'arkadas', text: '📸 Çekilen 50 fotoğraftan hiçbirini beğenmeyip tekrar çektiren kim?' },
  { pack: 'arkadas', text: '🔋 Telefonu sürekli %3 şarjla gezen kim?' },
  { pack: 'arkadas', text: '🎬 Korku filminde en çok bağırıp "ben korkmadım ki" diyen kim?' },
  { pack: 'arkadas', text: '🗣️ "Sadece 10 dakika oturup kalkacağım" deyip sabah 4\'e kadar kalan kim?' },
  { pack: 'arkadas', text: '☕ Garsonun getirdiği yanlış siparişi çekindiği için ses çıkarmadan yiyen kim?' },
  { pack: 'arkadas', text: '🛒 İndirimde hiç ihtiyacı olmayan bir şeyi "çok ucuzdu" diye alan kim?' },
  { pack: 'arkadas', text: '📺 Bir dizinin yeni sezonunu tek gecede bitirip herkese spoiler veren kim?' },
  { pack: 'arkadas', text: '🎧 Toplum içinde kulaklıkla yürürken farkında olmadan yüksek sesle şarkı söyleyen kim?' },
  { pack: 'arkadas', text: '🤣 En ciddi ortamda bile göz göze gelince kahkaha atan kim?' },
  { pack: 'arkadas', text: '🧩 Issız bir adada herkese emir verip liderlik taslayan kim?' },
  { pack: 'arkadas', text: '💬 Grup sohbetinde 12 dakikalık sesli mesaj atan kim?' },
  { pack: 'arkadas', text: '🎲 Oyunu kaybedince "kuralları baştan söylemediniz" diye itiraz eden kim?' },
  { pack: 'arkadas', text: '🚨 Yanlışlıkla eski bir fotoğrafı beğenip panikten telefonunu uçak moduna alan kim?' },

  // 👨‍👩‍👧 Aile / Temiz (18)
  { pack: 'aile', text: '📺 Kumandayı ele geçirip kimseye kaptırmayan kim?' },
  { pack: 'aile', text: '🍳 Mutfaktan en lezzetli sürpriz yemekleri çıkaran kim?' },
  { pack: 'aile', text: '😴 Televizyonun karşısında "uyumuyorum, dinliyorum" deyip horlayan kim?' },
  { pack: 'aile', text: '🧹 Temizlik günü geldiğinde en yaratıcı bahaneyi bulan kim?' },
  { pack: 'aile', text: '🤣 Aile sofrasında en komik anıları anlatan kim?' },
  { pack: 'aile', text: '🎁 En güzel ve en düşünceli hediyeleri seçen kim?' },
  { pack: 'aile', text: '📱 Wi-Fi kesildiğinde en çok panikleyen kim?' },
  { pack: 'aile', text: '🌦️ Her yere giderken "ne olur ne olmaz" diye ekstra eşya taşıyan kim?' },
  { pack: 'aile', text: '💰 Fiyat performans araştırması yapıp en ucuzunu bulan kim?' },
  { pack: 'aile', text: '🐱 Sokakta gördüğü her kedi/köpeği sevmek için duran kim?' },
  { pack: 'aile', text: '🧠 Herkesin unuttuğu doğum günlerini ve tarihleri hatırlayan kim?' },
  { pack: 'aile', text: '🏃 Sabah alarmını 7 kez erteleyip sonra roket gibi fırlayan kim?' },
  { pack: 'aile', text: '🍰 Tatlı tabağından "sadece bir çatal alacağım" deyip yarısını yiyen kim?' },
  { pack: 'aile', text: '🔧 Evde bozulan her şeyi "ben tamir ederim" deyip kurcalayan kim?' },
  { pack: 'aile', text: '🎮 Oyunlarda en çok hırs yapan kim?' },
  { pack: 'aile', text: '✈️ Tatil planını 6 ay önceden Excel tablosuyla hazırlayan kim?' },
  { pack: 'aile', text: '📚 En çok gereksiz ama ilginç bilgi bilen kim?' },
  { pack: 'aile', text: '🤗 Herkese en zor anında destek olup moral veren kim?' },

  // 🌶️ Çılgın / Cesur (18)
  { pack: 'cesur', text: '💍 İlk buluşmadan sonra "galiba ruh eşimi buldum" diyen kim?' },
  { pack: 'cesur', text: '🏖️ Bir günlüğüne her şeyi bırakıp tek yön bilet alıp kaçacak kişi kim?' },
  { pack: 'cesur', text: '📲 Yanlış kişiye mesaj atıp sonra "telefonum hacklendi" diyen kim?' },
  { pack: 'cesur', text: '🤫 "Kimseye söyleme" denen sırrı 10 dakika içinde masaya yayan kim?' },
  { pack: 'cesur', text: '🪩 Masanın üstüne çıkıp dans etme ihtimali en yüksek kişi kim?' },
  { pack: 'cesur', text: '😈 Masada en masum görünüp en büyük çapkınlığı yapan kim?' },
  { pack: 'cesur', text: '🤑 Piyangodan büyük ikramiye çıksa 1 ayda bitirecek kişi kim?' },
  { pack: 'cesur', text: '🎭 Bir reality show\'a katılsa finale kadar entrikayla gidecek kişi kim?' },
  { pack: 'cesur', text: '👻 Gece yarısı mezarlıkta selfie çekmeye en çok cesaret eden kim?' },
  { pack: 'cesur', text: '💘 Bir mesajı göndermeden önce 15 dakika yazıp silen kim?' },
  { pack: 'cesur', text: '🔥 Eski sevgilisinden "nasılsın?" mesajı gelse anında cevap yazacak kim?' },
  { pack: 'cesur', text: '🤡 İddiaya girip kaybettiği için saçma bir saç modeli yaptıracak kim?' },
  { pack: 'cesur', text: '🚓 Bir gün yanlışlıkla komik bir olaydan polise ifade vermek zorunda kalacak kim?' },
  { pack: 'cesur', text: '🎤 Bir ünlüyü görünce soğukkanlılığını kaybedip koşarak sarılacak kim?' },
  { pack: 'cesur', text: '🌙 "Bu gece erken yatacağım" deyip ertesi gün güneşi doğuracak kim?' },
  { pack: 'cesur', text: '💸 Kredi kartı ekstresine bakmaya cesaret edemeyen kim?' },
  { pack: 'cesur', text: '🍿 Bir kavgada mısır patlatıp kenardan izleyecek kişi kim?' },
  { pack: 'cesur', text: '💋 Gizli hayranı olma ihtimali en yüksek kişi kim?' }
];

export class KimDahaCokEngine {
  constructor(game) {
    this.game = game;
    this.stage = 'setup'; // setup | voting | result | summary
    this.selectedPack = 'hepsi'; // arkadas | aile | cesur | hepsi
    this.totalRounds = 8;
    this.currentRound = 0;
    this.deck = [];
    this.currentPrompt = null;

    this.players = [
      { id: 'local_1', name: 'Ali' },
      { id: 'local_2', name: 'Ayşe' },
      { id: 'local_3', name: 'Mehmet' }
    ];

    this.votes = {}; // voterId -> targetName
    this.history = []; // [{ prompt, winnerName, winnerCount, totalVotes }]
    this.totalWins = {}; // name -> count

    this.multiHelper = new PartyMultiDeviceHelper({
      namespace: 'kimdahacok',
      title: 'Kim Daha Çok...? Masası',
      subtitle: '☁️ Herkes telefonundan gizlice oy verir, sonuçlar yüzdeli grafikle patlar!',
      prefix: 'kdc',
      onPlayerCountChange: (count, list) => this.handlePlayersUpdate(count, list),
      onAction: (act) => this.handlePlayerAction(act),
      onRoomRefresh: () => this.syncWithCloud()
    });
  }

  init() {
    this.stage = 'setup';
    this.currentRound = 0;
    this.votes = {};
    this.history = [];
    this.totalWins = {};
    this.render();
  }

  shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  getCandidateNames() {
    if (this.multiHelper.mode === 'wifi' && this.multiHelper.connectedPlayers.length > 0) {
      const wifiNames = this.multiHelper.connectedPlayers.map(p => (p.name || 'Oyuncu').trim()).filter(Boolean);
      return Array.from(new Set(wifiNames));
    }
    return this.players.map(p => p.name.trim()).filter(Boolean);
  }

  handlePlayersUpdate(count, list) {
    if (this.multiHelper.mode === 'wifi' && this.stage === 'voting') {
      this.updateVoteProgressUI();
      this.syncWithCloud();
    }
  }

  handlePlayerAction(act) {
    if (!act || act.type !== 'cast_vote' || this.stage !== 'voting') return;
    const voterId = act.playerId || act.id;
    const targetName = String(act.targetName || '').trim();
    if (!voterId || !targetName) return;

    this.votes[voterId] = targetName;
    sounds.playClick();
    this.updateVoteProgressUI();
    this.syncWithCloud();

    const voterCount = this.multiHelper.connectedPlayers.length;
    if (voterCount > 0 && Object.keys(this.votes).length >= voterCount) {
      setTimeout(() => {
        if (this.stage === 'voting') this.showResult();
      }, 650);
    }
  }

  syncWithCloud() {
    if (!this.multiHelper || this.multiHelper.mode !== 'wifi') return;
    const tally = this.computeTally();
    this.multiHelper.updateRoomState({
      stage: this.stage,
      round: this.currentRound,
      totalRounds: this.totalRounds,
      prompt: this.currentPrompt ? this.currentPrompt.text : '',
      candidates: this.getCandidateNames(),
      votedIds: Object.keys(this.votes),
      results: this.stage === 'result' ? tally : [],
      lastActive: Date.now()
    }).catch(() => {});
  }

  computeTally() {
    const counts = {};
    this.getCandidateNames().forEach(n => { counts[n] = 0; });
    Object.values(this.votes).forEach(target => {
      counts[target] = (counts[target] || 0) + 1;
    });
    const total = Math.max(1, Object.values(this.votes).length);
    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        pct: Math.round((count / total) * 100)
      }))
      .sort((a, b) => b.count - a.count);
  }

  updateVoteProgressUI() {
    const el = document.getElementById('kdc-vote-progress');
    if (!el) return;
    const total = this.multiHelper.connectedPlayers.length || this.players.length;
    el.textContent = `${Object.keys(this.votes).length} / ${total} kişi gizli oyunu verdi`;
  }

  startGame() {
    const candidates = this.getCandidateNames();
    if (candidates.length < 2) {
      this.game?.showToast?.('⚠️ En az 2 oyuncu gerekiyor!');
      return;
    }

    const pool = this.selectedPack === 'hepsi'
      ? KIM_DAHA_COK_PROMPTS
      : KIM_DAHA_COK_PROMPTS.filter(p => p.pack === this.selectedPack);

    this.deck = this.shuffle(pool).slice(0, this.totalRounds);
    this.currentRound = 0;
    this.history = [];
    this.totalWins = {};
    this.nextPrompt();
  }

  nextPrompt() {
    if (this.currentRound >= this.deck.length) {
      this.stage = 'summary';
      sounds.playFanfare?.();
      confetti.launch({ duration: 4000, particleCount: 130 });
      this.render();
      this.syncWithCloud();
      return;
    }
    this.currentPrompt = this.deck[this.currentRound];
    this.currentRound++;
    this.votes = {};
    this.stage = 'voting';
    sounds.playClick();
    this.render();
    this.syncWithCloud();
  }

  showResult(forcedWinner = null) {
    if (forcedWinner) {
      this.votes = { __host__: forcedWinner };
    }
    const tally = this.computeTally();
    const top = tally[0];
    if (top && top.count > 0) {
      this.totalWins[top.name] = (this.totalWins[top.name] || 0) + 1;
      this.history.push({
        prompt: this.currentPrompt.text,
        winnerName: top.name,
        winnerCount: top.count,
        winnerPct: top.pct
      });
    }
    this.stage = 'result';
    sounds.playCorrect?.();
    this.render();
    this.syncWithCloud();
  }

  render() {
    const container = document.getElementById('screen-kim-daha-cok-content');
    if (!container) return;

    const header = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <button type="button" id="btn-kdc-back" class="btn-round-abort" style="margin:0; position:static;">
          <span>${this.stage === 'setup' ? '← Parti Arenası' : '← Kurulum'}</span>
        </button>
        <span style="font-size:0.75rem; font-weight:900; background:rgba(59,130,246,0.22); color:#BFDBFE; border:1px solid rgba(59,130,246,0.5); padding:4px 12px; border-radius:999px;">
          ${this.stage === 'setup' ? '🗳️ Kim Daha Çok...?' : `SORU ${this.currentRound} / ${this.totalRounds}`}
        </span>
      </div>
    `;

    if (this.stage === 'setup') {
      container.innerHTML = header + this.renderSetup();
      this.bindSetupEvents();
    } else if (this.stage === 'voting') {
      container.innerHTML = header + this.renderVoting();
      this.bindVotingEvents();
    } else if (this.stage === 'result') {
      container.innerHTML = header + this.renderResult();
      this.bindResultEvents();
    } else if (this.stage === 'summary') {
      container.innerHTML = header + this.renderSummary();
      this.bindSummaryEvents();
    }

    document.getElementById('btn-kdc-back')?.addEventListener('click', () => {
      sounds.playClick();
      if (this.stage !== 'setup') {
        this.stage = 'setup';
        this.render();
      } else {
        this.game?.showScreen('partyGames');
      }
    });
  }

  renderSetup() {
    const packs = [
      { id: 'hepsi', label: '🎲 Tümü' },
      { id: 'arkadas', label: '🔥 Arkadaş' },
      { id: 'aile', label: '👨‍👩‍👧 Aile' },
      { id: 'cesur', label: '🌶️ Çılgın' }
    ];

    return `
      <div style="background:linear-gradient(145deg, rgba(30,58,138,0.55), rgba(15,23,42,0.95)); border:2px solid rgba(59,130,246,0.6); border-radius:22px; padding:18px; margin-bottom:14px; text-align:center;">
        <div style="font-size:2.6rem; margin-bottom:4px;">🗳️</div>
        <h2 style="font-size:1.5rem; font-weight:900; color:#FFF; margin:0 0 6px;">Kim Daha Çok...?</h2>
        <p style="font-size:0.84rem; color:#CBD5E1; margin:0;">En komik soruları sor, gizlice oy verin ve yüzdeli sonuçlar patlayınca masada kahkaha kopsun!</p>
      </div>

      ${this.multiHelper.renderSetupHTML()}

      <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); border-radius:16px; padding:14px; margin-bottom:12px;">
        <div style="font-size:0.78rem; font-weight:800; color:#94A3B8; margin-bottom:8px;">SORU PAKETİ</div>
        <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:8px;">
          ${packs.map(pk => `
            <button type="button" class="kdc-pack-opt" data-pack="${pk.id}" style="padding:10px; border-radius:12px; font-weight:900; font-size:0.86rem; cursor:pointer; border:1.5px solid ${this.selectedPack === pk.id ? '#3B82F6' : 'rgba(255,255,255,0.15)'}; background:${this.selectedPack === pk.id ? 'rgba(59,130,246,0.28)' : 'rgba(255,255,255,0.05)'}; color:#FFF;">${pk.label}</button>
          `).join('')}
        </div>
      </div>

      <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); border-radius:16px; padding:14px; margin-bottom:12px;">
        <div style="font-size:0.78rem; font-weight:800; color:#94A3B8; margin-bottom:8px;">TUR SAYISI</div>
        <div style="display:flex; gap:8px;">
          ${[5, 8, 12].map(n => `
            <button type="button" class="kdc-round-opt" data-rounds="${n}" style="flex:1; padding:10px; border-radius:12px; font-weight:900; font-size:0.88rem; cursor:pointer; border:1.5px solid ${this.totalRounds === n ? '#00F5D4' : 'rgba(255,255,255,0.15)'}; background:${this.totalRounds === n ? 'rgba(0,245,212,0.22)' : 'rgba(255,255,255,0.05)'}; color:#FFF;">${n} Soru</button>
          `).join('')}
        </div>
      </div>

      <div id="kdc-local-players-box" style="display:${this.multiHelper.mode === 'wifi' ? 'none' : 'block'}; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); border-radius:16px; padding:14px; margin-bottom:14px;">
        <div style="font-size:0.78rem; font-weight:800; color:#94A3B8; margin-bottom:8px;">ADAY OYUNCULAR (Tek Cihaz)</div>
        <div style="display:flex; gap:8px; margin-bottom:10px;">
          <input id="inp-kdc-add-player" type="text" maxlength="16" placeholder="İsim ekle..." style="flex:1; padding:10px 12px; border-radius:12px; border:1px solid rgba(255,255,255,0.2); background:rgba(0,0,0,0.4); color:#FFF; font-weight:700;" />
          <button type="button" id="btn-kdc-add-player" style="padding:10px 14px; border-radius:12px; border:none; background:#3B82F6; color:#FFF; font-weight:900; cursor:pointer;">+ Ekle</button>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          ${this.players.map((p, idx) => `
            <span style="display:inline-flex; align-items:center; gap:6px; background:rgba(59,130,246,0.22); border:1px solid rgba(59,130,246,0.5); color:#FFF; padding:5px 10px; border-radius:999px; font-size:0.82rem; font-weight:800;">
              ${escHtml(p.name)}
              <button type="button" class="btn-kdc-del-player" data-idx="${idx}" style="background:none; border:none; color:#FCA5A5; font-weight:900; cursor:pointer; padding:0;">✕</button>
            </span>
          `).join('')}
        </div>
      </div>

      <button type="button" id="btn-kdc-start" class="btn-main primary" style="width:100%; padding:15px; font-size:1.1rem; font-weight:900; border-radius:16px; background:linear-gradient(135deg, #3B82F6, #00F5D4); border:none; color:#0B0E14; cursor:pointer;">
        🗳️ Oylamayı Başlat!
      </button>
    `;
  }

  bindSetupEvents() {
    this.multiHelper.bindEvents((newMode) => {
      const box = document.getElementById('kdc-local-players-box');
      if (box) box.style.display = newMode === 'wifi' ? 'none' : 'block';
      if (newMode === 'wifi') this.syncWithCloud();
    });

    document.querySelectorAll('.kdc-pack-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        sounds.playClick();
        this.selectedPack = btn.dataset.pack;
        this.render();
      });
    });

    document.querySelectorAll('.kdc-round-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        sounds.playClick();
        this.totalRounds = Number(btn.dataset.rounds || 8);
        this.render();
      });
    });

    const addPlayer = () => {
      const inp = document.getElementById('inp-kdc-add-player');
      const name = (inp?.value || '').trim();
      if (!name) return;
      this.players.push({ id: `local_${Date.now()}_${Math.floor(Math.random() * 999)}`, name });
      sounds.playClick();
      this.render();
    };
    document.getElementById('btn-kdc-add-player')?.addEventListener('click', addPlayer);
    document.getElementById('inp-kdc-add-player')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') addPlayer(); });

    document.querySelectorAll('.btn-kdc-del-player').forEach(btn => {
      btn.addEventListener('click', () => {
        this.players.splice(Number(btn.dataset.idx), 1);
        sounds.playClick();
        this.render();
      });
    });

    document.getElementById('btn-kdc-start')?.addEventListener('click', () => this.startGame());
  }

  renderVoting() {
    const candidates = this.getCandidateNames();

    const card = `
      <div style="background:linear-gradient(145deg, #1e3a8a, #0f172a); border:2px solid #00F5D4; border-radius:22px; padding:26px 18px; text-align:center; margin-bottom:14px; box-shadow:0 12px 35px rgba(0,245,212,0.18);">
        <div style="font-size:0.78rem; font-weight:900; color:#FBBF24; letter-spacing:1.5px; margin-bottom:8px;">KİM DAHA ÇOK...?</div>
        <div style="font-size:1.38rem; font-weight:900; color:#FFF; line-height:1.4;">${escHtml(this.currentPrompt.text)}</div>
      </div>
    `;

    if (this.multiHelper.mode === 'wifi') {
      return `
        ${card}
        <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.14); border-radius:16px; padding:16px; text-align:center; margin-bottom:14px;">
          <div style="font-size:0.95rem; font-weight:900; color:#FFF;">📱 Herkes telefonundan gizlice oy veriyor...</div>
          <div id="kdc-vote-progress" style="font-size:0.9rem; font-weight:800; color:#FBBF24; margin-top:8px;">0 / ${candidates.length} kişi gizli oyunu verdi</div>
        </div>
        <button type="button" id="btn-kdc-show-results" style="width:100%; padding:15px; border-radius:16px; border:none; background:linear-gradient(135deg, #FBBF24, #D97706); color:#0B0E14; font-size:1.05rem; font-weight:900; cursor:pointer;">
          📊 Sonuçları Açıkla!
        </button>
      `;
    }

    return `
      ${card}
      <button type="button" id="btn-kdc-countdown" style="width:100%; padding:13px; border-radius:14px; border:1.5px solid #FBBF24; background:rgba(251,191,36,0.18); color:#FDE047; font-size:0.95rem; font-weight:900; cursor:pointer; margin-bottom:12px;">
        📢 3 - 2 - 1 GÖSTER! (Geri Sayım Sesi)
      </button>
      <div style="font-size:0.8rem; font-weight:800; color:#CBD5E1; text-align:center; margin-bottom:8px;">Masada en çok parmak gösterilen kişiyi seç:</div>
      <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px;">
        ${candidates.map(name => `
          <button type="button" class="btn-kdc-pick-winner" data-name="${escHtml(name)}" style="padding:14px 10px; border-radius:14px; border:1.5px solid rgba(59,130,246,0.55); background:rgba(59,130,246,0.18); color:#FFF; font-size:0.98rem; font-weight:900; cursor:pointer;">
            👉 ${escHtml(name)}
          </button>
        `).join('')}
      </div>
    `;
  }

  bindVotingEvents() {
    this.updateVoteProgressUI();
    document.getElementById('btn-kdc-show-results')?.addEventListener('click', () => this.showResult());
    document.getElementById('btn-kdc-countdown')?.addEventListener('click', () => {
      sounds.playCountdown?.();
      this.game?.showToast?.('3... 2... 1... ŞİMDİ GÖSTERİN! 👉');
    });
    document.querySelectorAll('.btn-kdc-pick-winner').forEach(btn => {
      btn.addEventListener('click', () => this.showResult(btn.dataset.name));
    });
  }

  renderResult() {
    const tally = this.computeTally();
    const top = tally[0];
    const isLast = this.currentRound >= this.deck.length;

    return `
      <div style="text-align:center; margin-bottom:12px;">
        <div style="font-size:0.78rem; font-weight:900; color:#FBBF24;">👑 SONUÇ AÇIKLANDI</div>
        <div style="font-size:1.12rem; font-weight:900; color:#FFF; margin-top:4px;">${escHtml(this.currentPrompt.text)}</div>
      </div>

      ${top && top.count > 0 ? `
        <div style="background:linear-gradient(135deg, rgba(251,191,36,0.28), rgba(217,119,6,0.2)); border:2px solid #FBBF24; border-radius:20px; padding:18px; text-align:center; margin-bottom:14px;">
          <div style="font-size:2.4rem;">👑</div>
          <div style="font-size:1.5rem; font-weight:900; color:#FFF;">${escHtml(top.name)}</div>
          <div style="font-size:0.9rem; font-weight:900; color:#FDE047;">%${top.pct} oy (${top.count} oy)</div>
        </div>
      ` : ''}

      <div style="background:rgba(15,23,42,0.88); border:1px solid rgba(255,255,255,0.12); border-radius:18px; padding:14px; margin-bottom:14px;">
        ${tally.map((row, idx) => `
          <div style="margin-bottom:${idx < tally.length - 1 ? '10px' : '0'};">
            <div style="display:flex; justify-content:space-between; font-size:0.86rem; font-weight:800; color:#FFF; margin-bottom:4px;">
              <span>${idx === 0 && row.count > 0 ? '👑 ' : ''}${escHtml(row.name)}</span>
              <span style="color:#00F5D4;">%${row.pct} (${row.count})</span>
            </div>
            <div style="height:10px; border-radius:999px; background:rgba(255,255,255,0.08); overflow:hidden;">
              <div style="height:100%; width:${row.pct}%; border-radius:999px; background:${idx === 0 ? 'linear-gradient(90deg, #FBBF24, #F59E0B)' : 'linear-gradient(90deg, #3B82F6, #00F5D4)'}; transition:width 0.5s ease;"></div>
            </div>
          </div>
        `).join('')}
      </div>

      <button type="button" id="btn-kdc-next" style="width:100%; padding:15px; border-radius:16px; border:none; background:linear-gradient(135deg, #00F5D4, #00BBF9); color:#0B0E14; font-size:1.05rem; font-weight:900; cursor:pointer;">
        ${isLast ? '🏆 Gecenin Ödüllerine Geç ➔' : '➡️ Sonraki Soru ➔'}
      </button>
    `;
  }

  bindResultEvents() {
    document.getElementById('btn-kdc-next')?.addEventListener('click', () => this.nextPrompt());
  }

  renderSummary() {
    const leaders = Object.entries(this.totalWins).sort((a, b) => b[1] - a[1]);
    return `
      <div style="background:linear-gradient(145deg, #1e3a8a, #0f172a); border:2.5px solid #FBBF24; border-radius:24px; padding:22px 16px; text-align:center;">
        <div style="font-size:3rem;">🏆</div>
        <div style="font-size:0.8rem; font-weight:900; color:#FBBF24; letter-spacing:1.5px;">GECENİN EN POPÜLER İSMİ</div>
        <h2 style="font-size:1.65rem; font-weight:900; color:#FFF; margin:6px 0 14px;">${escHtml(leaders[0]?.[0] || 'Herkes!')}</h2>

        <div style="background:rgba(255,255,255,0.06); border-radius:16px; padding:12px; margin-bottom:14px; text-align:left;">
          <div style="font-size:0.74rem; font-weight:900; color:#94A3B8; margin-bottom:6px;">TAÇ SIRALAMASI</div>
          ${leaders.length > 0 ? leaders.map(([name, cnt], i) => `
            <div style="display:flex; justify-content:space-between; padding:5px 6px; font-weight:800; color:#FFF;">
              <span>${i === 0 ? '👑' : i + 1 + '.'} ${escHtml(name)}</span>
              <span style="color:#FBBF24;">${cnt} kez seçildi</span>
            </div>
          `).join('') : '<div style="color:#CBD5E1; font-size:0.84rem;">Henüz oy kaydedilmedi.</div>'}
        </div>

        <button type="button" id="btn-kdc-replay" style="width:100%; padding:14px; border-radius:14px; border:none; background:linear-gradient(135deg, #FBBF24, #D97706); color:#0B0E14; font-size:1rem; font-weight:900; cursor:pointer; margin-bottom:8px;">
          🔄 Tekrar Oyna
        </button>
        <button type="button" id="btn-kdc-home" style="width:100%; padding:12px; border-radius:14px; border:1px solid rgba(255,255,255,0.2); background:rgba(255,255,255,0.06); color:#FFF; font-size:0.9rem; font-weight:800; cursor:pointer;">
          ← Parti Arenasına Dön
        </button>
      </div>
    `;
  }

  bindSummaryEvents() {
    document.getElementById('btn-kdc-replay')?.addEventListener('click', () => this.init());
    document.getElementById('btn-kdc-home')?.addEventListener('click', () => this.game?.showScreen('partyGames'));
  }
}
