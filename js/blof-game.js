// js/blof-game.js
// Kafana Tak! & Parti Arenası - 11. Oyun: "Blöf / Sahte Cevap" (Fibbage Tarzı)
// Herkes boşluklu tuhaf ama gerçek bir bilgi için inandırıcı yalan yazar, ardından gerçeği tahmin eder!
// Tek Cihaz (el ele) ve Çoklu Telefon (Firebase RTDB + Kalıcı Parti Lobisi) tam destekli.

import { PartyMultiDeviceHelper } from './party-multi-device.js';
import { sounds } from './audio.js';
import { confetti } from './confetti.js';

const escHtml = (s) => String(s || '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const normText = (s) => String(s || '')
  .toLocaleLowerCase('tr-TR')
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .trim();

export const BLOF_QUESTIONS = [
  { q: 'Osmanlı döneminde kahvehanelerde ilk kez _____ yasaklandığında büyük tartışma çıkmıştı.', answer: 'Kahve içmek', decoys: ['Tavla oynamak', 'Şiir okumak'], category: 'Tarih' },
  { q: 'İsviçre\'de tek bir _____ beslemek yasalara aykırıdır; çünkü yalnız kalınca mutsuz olur.', answer: 'Gine domuzu', decoys: ['Muhabbet kuşu', 'Japon balığı'], category: 'Dünya' },
  { q: 'Ahtapotların toplam _____ adet kalbi vardır.', answer: '3', decoys: ['2', '5'], category: 'Doğa' },
  { q: 'Antik Roma\'da diş macunu yerine ezilmiş _____ kullanılırdı.', answer: 'Fare beyni', decoys: ['Volkan külü', 'Deniz yosunu'], category: 'Tarih' },
  { q: 'Uzayda astronotların boyu yer çekimsiz ortamda yaklaşık _____ cm kadar uzar.', answer: '5', decoys: ['12', '1'], category: 'Bilim' },
  { q: 'Japonya\'da bir kişinin tren raylarına atlaması halinde ailesine _____ cezası kesilebilir.', answer: 'Gecikme faturası', decoys: ['Bilet iptali', 'Temizlik vergisi'], category: 'Dünya' },
  { q: 'Muzlar botanik açıdan bir meyveden ziyade aslında bir _____ sayılır.', answer: 'Çilek/üzümsü bitki (berry)', decoys: ['Kök sebze', 'Fındıkgiller'], category: 'Bilim' },
  { q: 'Orta Çağ\'da bazı Avrupa şehirlerinde _____ giymek yalnızca soylulara serbestti.', answer: 'Uzun burunlu ayakkabı', decoys: ['Mavi gömlek', 'Yün çorap'], category: 'Tarih' },
  { q: 'Bal, uygun koşullarda saklandığında _____ yıl bozulmadan yenebilir.', answer: '3000', decoys: ['120', '500'], category: 'Bilim' },
  { q: 'Eskiden ketçap, 1830\'larda _____ olarak satılırdı.', answer: 'İlaç', decoys: ['Boya', 'Parfüm'], category: 'Yemek' },
  { q: 'Bir ineğin merdiven çıkabildiği ama _____ yapamadığı söylenir.', answer: 'Merdiven inemediği', decoys: ['Geri geri yürüyemediği', 'Koşamadığı'], category: 'Doğa' },
  { q: 'Kuzey Kore\'de sadece _____ farklı saç modeline izin verilir.', answer: '28', decoys: ['7', '54'], category: 'Dünya' },
  { q: 'İnsan beyninin yaklaşık %_____ kadarı sudan oluşur.', answer: '75', decoys: ['40', '92'], category: 'Bilim' },
  { q: 'Vikingler miğferlerine aslında _____ hiç takmamıştır.', answer: 'Boynuz', decoys: ['Demir vizör', 'Deri kayış'], category: 'Tarih' },
  { q: 'Flamingoların pembe rengi, yedikleri _____ sayesinde oluşur.', answer: 'Karides ve algler', decoys: ['Kırmızı meyveler', 'Tuz kristalleri'], category: 'Doğa' },
  { q: 'Singapur\'da 1992 yılından beri _____ çiğnemek ve satmak yasaktır.', answer: 'Sakız', decoys: ['Karanfil', 'Şekerleme'], category: 'Dünya' },
  { q: 'Venüs gezegeninde bir _____ bir yıldan daha uzun sürer.', answer: 'Gün', decoys: ['Mevsim', 'Ay tutulması'], category: 'Uzay' },
  { q: 'Köpük baloncuklarının içine bakıldığında aslında her baloncuk _____ rengindedir.', answer: 'Gökkuşağı', decoys: ['Turkuaz', 'Gümüş'], category: 'Bilim' },
  { q: 'Tarihteki en kısa savaş İngiltere ve Zanzibar arasında sadece _____ dakika sürdü.', answer: '38', decoys: ['120', '14'], category: 'Tarih' },
  { q: 'Eyfel Kulesi yazın sıcak havalarda genleşme nedeniyle yaklaşık _____ cm uzar.', answer: '15', decoys: ['2', '48'], category: 'Bilim' },
  { q: 'Bir salyangoz kesintisiz _____ yıl uyuyabilir.', answer: '3', decoys: ['1', '7'], category: 'Doğa' },
  { q: 'Köpeklerin burun izi, tıpkı insanların _____ gibi benzersizdir.', answer: 'Parmak izi', decoys: ['Göz rengi', 'Ses tonu'], category: 'Doğa' },
  { q: 'Alaska\'da bir _____ sarhoş etmek yasa dışıdır.', answer: 'Geyiği', decoys: ['Ayıyı', 'Foku'], category: 'Dünya' },
  { q: 'İlk bilgisayar faresi (mouse) 1964\'te _____ malzemesinden yapılmıştı.', answer: 'Ahşap', decoys: ['Alüminyum', 'Bakalit'], category: 'Teknoloji' },
  { q: 'Dünyanın en pahalı kahvesi, _____ tarafından sindirilip çıkarılan çekirdeklerden yapılır.', answer: 'Misk kedisi', decoys: ['Dağ keçisi', 'Papağan'], category: 'Yemek' },
  { q: 'Kaju fıstığı aslında bir _____ sapından sarkan tohumdur.', answer: 'Elma benzeri meyve', decoys: ['Kaktüs', 'Sarmaşık'], category: 'Yemek' },
  { q: 'İnsanlar hapşırdığında hava burundan saatte yaklaşık _____ km hızla çıkar.', answer: '160', decoys: ['45', '320'], category: 'Bilim' },
  { q: 'Avustralya 1932 yılında _____ kuşlarına karşı resmi savaş ilan edip kaybetti.', answer: 'Emu', decoys: ['Devekuşu', 'Flamingo'], category: 'Tarih' },
  { q: 'İngilizce\'de "OK" kısaltmasının ilk çıktığı dönemde _____ için şaka olarak yazıldığı bilinir.', answer: 'Oll Korrect (Hepsi doğru)', decoys: ['Open Kitchen', 'Old King'], category: 'Dünya' },
  { q: 'Ay\'da rüzgâr olmadığı için astronotların _____ milyonlarca yıl silinmez.', answer: 'Ayak izleri', decoys: ['İmzaları', 'Bayrak gölgeleri'], category: 'Uzay' },
  { q: 'Yunuslar uyurken beyinlerinin sadece _____ tarafını kapatırlar.', answer: 'Yarısını', decoys: ['Ön kısmını', 'Hiçbirini'], category: 'Doğa' },
  { q: 'Norveç\'teki Longyearbyen kasabasında yasal olarak _____ yasaktır.', answer: 'Ölmek / gömülmek', decoys: ['Araba yıkamak', 'Müzik açmak'], category: 'Dünya' },
  { q: 'Bir zürafanın dili yaklaşık _____ cm uzunluğundadır.', answer: '45-50', decoys: ['18-20', '85-90'], category: 'Doğa' },
  { q: 'Satürn gezegenini sığdırabilecek kadar büyük bir havuz olsa suyun üzerinde _____ .', answer: 'Yüzerdi', decoys: ['Buharlaşırdı', 'Dibe çökerdi'], category: 'Uzay' },
  { q: 'İlk video oyunu olan "Pong" 1972\'de çıktığında test için konulduğu barda _____ yüzünden bozuldu.', answer: 'Bozuk para dolup taşması', decoys: ['Bira dökülmesi', 'Elektrik kesintisi'], category: 'Teknoloji' },
  { q: 'Deniz samurları uyurken akıntıda birbirinden kopmamak için _____ uyurlar.', answer: 'El ele tutuşarak', decoys: ['Burun buruna', 'Daire çizerek'], category: 'Doğa' },
  { q: 'İtalya\'nın Milano şehrinde cenaze ve hastane dışında _____ yasal bir zorunluluktur.', answer: 'Gülümsemek', decoys: ['Şapka takmak', 'Sessiz yürümek'], category: 'Dünya' },
  { q: 'Dünyadaki karıncaların toplam ağırlığı, tüm _____ toplam ağırlığına yakındır.', answer: 'İnsanların', decoys: ['Balinaların', 'Kuşların'], category: 'Doğa' },
  { q: 'Fransa\'da bir domuz yavrusuna _____ ismini vermek kanunen yasaktır.', answer: 'Napoleon', decoys: ['Louis', 'Sezar'], category: 'Dünya' },
  { q: 'Mona Lisa tablosunun aslında hiç _____ yoktur.', answer: 'Kaşı ve kirpiği', decoys: ['Arka planı', 'Sol eli'], category: 'Sanat' },
  { q: 'Meksika\'nın başkenti Mexico City her yıl yaklaşık _____ cm kadar batmaktadır.', answer: '50', decoys: ['2', '5'], category: 'Dünya' },
  { q: 'Koalaların parmak izleri o kadar benzer ki _____ bile karıştırabilir.', answer: 'İnsan parmak iziyle', decoys: ['Şempanze iziyle', 'Çocuk iziyle'], category: 'Doğa' },
  { q: 'Bir yılda yaklaşık _____ adet telefon tuvalete düşmektedir (yalnızca ABD tahmini).', answer: 'Milyonlarca', decoys: ['Sadece 5000', '12 bin'], category: 'İlginç' },
  { q: 'Antarktika\'da _____ için özel bir bar ve hatta bir ATM bulunmaktadır.', answer: 'Araştırmacılar', decoys: ['Turist gemileri', 'Pilotlar'], category: 'Dünya' },
  { q: 'Kelebekler tat alma işlemini ağızlarıyla değil _____ ile yaparlar.', answer: 'Ayaklarıyla', decoys: ['Kanatlarıyla', 'Antenleriyle'], category: 'Doğa' }
];

export class BlofGameEngine {
  constructor(game) {
    this.game = game;
    this.stage = 'setup'; // setup | write | vote | reveal | podium
    this.totalRounds = 5;
    this.currentRound = 0;
    this.deck = [];
    this.currentQ = null;

    // Oyuncular: [{ id, name, score, truthHits, foolsCount }]
    this.players = [
      { id: 'local_1', name: 'Oyuncu 1', score: 0, truthHits: 0, foolsCount: 0 },
      { id: 'local_2', name: 'Oyuncu 2', score: 0, truthHits: 0, foolsCount: 0 },
      { id: 'local_3', name: 'Oyuncu 3', score: 0, truthHits: 0, foolsCount: 0 }
    ];

    this.bluffs = {}; // playerId -> { playerId, playerName, text }
    this.options = []; // [{ id, text, isReal, authors: [{playerId, playerName}], voters: [] }]
    this.votes = {}; // voterId -> optionId

    // Tek cihaz sıra indeksi
    this.localTurnIndex = 0;
    this.localTurnRevealed = false;

    this.timerInterval = null;
    this.remainingSeconds = 0;

    this.multiHelper = new PartyMultiDeviceHelper({
      namespace: 'blof',
      title: 'Blöf / Sahte Cevap Masası',
      subtitle: '☁️ Herkes telefonundan inandırıcı bir yalan yazar, sonra gerçeği tahmin eder!',
      prefix: 'blof',
      onPlayerCountChange: (count, list) => this.handlePlayersUpdate(count, list),
      onAction: (act) => this.handlePlayerAction(act),
      onRoomRefresh: () => this.syncWithCloud()
    });
  }

  init() {
    this.stopTimer();
    this.stage = 'setup';
    this.currentRound = 0;
    this.bluffs = {};
    this.options = [];
    this.votes = {};
    this.render();
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  destroy() {
    this.stopTimer();
  }

  shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  getActivePlayers() {
    if (this.multiHelper.mode === 'wifi' && this.multiHelper.connectedPlayers.length > 0) {
      return this.multiHelper.connectedPlayers.map(cp => {
        const existing = this.players.find(p => p.id === cp.id);
        return existing || { id: cp.id, name: cp.name || 'Oyuncu', score: 0, truthHits: 0, foolsCount: 0 };
      });
    }
    return this.players;
  }

  handlePlayersUpdate(count, list) {
    if (this.multiHelper.mode !== 'wifi') return;
    if (this.stage === 'setup') {
      this.players = list.map(cp => {
        const prev = this.players.find(p => p.id === cp.id);
        return prev ? { ...prev, name: cp.name || prev.name } : { id: cp.id, name: cp.name || 'Oyuncu', score: 0, truthHits: 0, foolsCount: 0 };
      });
    } else {
      // Oyun esnasında yeni katılan olursa mevcut listeye ekle
      list.forEach(cp => {
        if (!this.players.find(p => p.id === cp.id)) {
          this.players.push({ id: cp.id, name: cp.name || 'Oyuncu', score: 0, truthHits: 0, foolsCount: 0 });
        }
      });
    }
  }

  handlePlayerAction(act) {
    if (!act) return;
    if (act.type === 'submit_bluff' && this.stage === 'write') {
      const pid = act.playerId || act.id;
      const pName = act.playerName || 'Oyuncu';
      const text = String(act.text || '').trim().slice(0, 60);
      if (!pid || !text) return;

      if (normText(text) === normText(this.currentQ?.answer || '')) return;

      this.bluffs[pid] = { playerId: pid, playerName: pName, text };
      sounds.playClick();
      this.updateWriteProgressUI();
      this.syncWithCloud();

      const active = this.getActivePlayers();
      if (active.length > 0 && active.every(p => !!this.bluffs[p.id])) {
        setTimeout(() => {
          if (this.stage === 'write') this.startVotePhase();
        }, 700);
      }
    } else if (act.type === 'submit_vote' && this.stage === 'vote') {
      const pid = act.playerId || act.id;
      const optId = act.optionId;
      if (!pid || !optId) return;
      const chosen = this.options.find(o => o.id === optId);
      if (!chosen) return;
      if (chosen.authors.some(a => a.playerId === pid)) return;

      this.votes[pid] = optId;
      sounds.playClick();
      this.updateVoteProgressUI();
      this.syncWithCloud();

      const active = this.getActivePlayers();
      if (active.length > 0 && active.every(p => !!this.votes[p.id])) {
        setTimeout(() => {
          if (this.stage === 'vote') this.startRevealPhase();
        }, 700);
      }
    }
  }

  syncWithCloud() {
    if (!this.multiHelper || this.multiHelper.mode !== 'wifi') return;
    const scoreMap = {};
    this.players.forEach(p => { scoreMap[p.id] = { name: p.name, score: p.score, truthHits: p.truthHits, foolsCount: p.foolsCount }; });

    this.multiHelper.updateRoomState({
      stage: this.stage,
      round: this.currentRound,
      totalRounds: this.totalRounds,
      question: this.currentQ ? this.currentQ.q : '',
      category: this.currentQ ? this.currentQ.category : '',
      realAnswer: this.stage === 'write' || this.stage === 'reveal' ? (this.currentQ?.answer || '') : '',
      remainingSeconds: this.remainingSeconds,
      options: this.options.map(o => ({
        id: o.id,
        text: o.text,
        isReal: this.stage === 'reveal' ? o.isReal : false,
        authorIds: o.authors.map(a => a.playerId),
        authorNames: this.stage === 'reveal' ? o.authors.map(a => a.playerName) : [],
        voterCount: this.stage === 'reveal' ? o.voters.length : 0
      })),
      submittedBluffIds: Object.keys(this.bluffs),
      submittedVoteIds: Object.keys(this.votes),
      scores: scoreMap,
      lastActive: Date.now()
    }).catch(() => {});
  }

  startTimer(seconds, onEnd) {
    this.stopTimer();
    this.remainingSeconds = seconds;
    this.updateTimerUI();
    this.timerInterval = setInterval(() => {
      this.remainingSeconds--;
      this.updateTimerUI();
      if (this.remainingSeconds <= 5 && this.remainingSeconds > 0) {
        sounds.playTick?.(true);
      }
      if (this.remainingSeconds <= 0) {
        this.stopTimer();
        if (onEnd) onEnd();
      }
    }, 1000);
  }

  updateTimerUI() {
    const el = document.getElementById('blof-timer-badge');
    if (el) {
      el.textContent = `⏱️ ${this.remainingSeconds}s`;
      el.style.color = this.remainingSeconds <= 10 ? '#F87171' : '#00F5D4';
    }
  }

  updateWriteProgressUI() {
    const box = document.getElementById('blof-write-status');
    if (!box) return;
    const list = this.getActivePlayers();
    box.innerHTML = list.map(p => {
      const done = !!this.bluffs[p.id];
      return `<span style="padding:5px 11px; border-radius:999px; font-size:0.78rem; font-weight:800; background:${done ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.08)'}; border:1px solid ${done ? '#22C55E' : 'rgba(255,255,255,0.18)'}; color:${done ? '#86EFAC' : '#CBD5E1'};">${done ? '✅' : '⏳'} ${escHtml(p.name)}</span>`;
    }).join('');
  }

  updateVoteProgressUI() {
    const el = document.getElementById('blof-vote-progress');
    if (!el) return;
    const list = this.getActivePlayers();
    const voted = list.filter(p => !!this.votes[p.id]).length;
    el.textContent = `${voted} / ${list.length} oyuncu oy verdi`;
  }

  startGame() {
    if (this.multiHelper.mode === 'wifi') {
      if (this.multiHelper.connectedPlayers.length < 2) {
        this.game?.showToast?.('⚠️ Çoklu cihaz için en az 2 oyuncu bağlanmalı!');
        return;
      }
      this.players = this.multiHelper.connectedPlayers.map(cp => ({
        id: cp.id, name: cp.name || 'Oyuncu', score: 0, truthHits: 0, foolsCount: 0
      }));
    } else {
      if (this.players.length < 2) {
        this.game?.showToast?.('⚠️ En az 2 oyuncu ekleyin!');
        return;
      }
      this.players.forEach(p => { p.score = 0; p.truthHits = 0; p.foolsCount = 0; });
    }

    this.deck = this.shuffle(BLOF_QUESTIONS).slice(0, this.totalRounds);
    this.currentRound = 0;
    this.nextQuestion();
  }

  nextQuestion() {
    if (this.currentRound >= this.deck.length) {
      this.startPodiumPhase();
      return;
    }
    this.currentQ = this.deck[this.currentRound];
    this.currentRound++;
    this.bluffs = {};
    this.options = [];
    this.votes = {};
    this.localTurnIndex = 0;
    this.localTurnRevealed = false;
    this.stage = 'write';
    sounds.playClick();
    this.render();
    if (this.multiHelper.mode === 'wifi') {
      this.syncWithCloud();
      this.startTimer(45, () => {
        if (this.stage === 'write') this.startVotePhase();
      });
    }
  }

  startVotePhase() {
    this.stopTimer();
    const realText = this.currentQ.answer;
    const realNorm = normText(realText);

    // Aynı metinli yalanları birleştir
    const mergedMap = new Map();
    Object.values(this.bluffs).forEach(b => {
      const key = normText(b.text);
      if (!key || key === realNorm) return;
      if (!mergedMap.has(key)) {
        mergedMap.set(key, { text: b.text, authors: [] });
      }
      mergedMap.get(key).authors.push({ playerId: b.playerId, playerName: b.playerName });
    });

    const bluffOpts = Array.from(mergedMap.values()).map((m, idx) => ({
      id: `opt_b_${idx}`,
      text: m.text,
      isReal: false,
      authors: m.authors,
      voters: []
    }));

    // Yeterli blöf yoksa hazır yem ekle
    const decoys = this.currentQ.decoys || [];
    let decoyIdx = 0;
    while (bluffOpts.length < 2 && decoyIdx < decoys.length) {
      const d = decoys[decoyIdx++];
      if (normText(d) !== realNorm && !mergedMap.has(normText(d))) {
        bluffOpts.push({
          id: `opt_d_${decoyIdx}`,
          text: d,
          isReal: false,
          authors: [{ playerId: '__bot__', playerName: 'Sistem Yemi' }],
          voters: []
        });
      }
    }

    const allOpts = [
      { id: 'opt_real', text: realText, isReal: true, authors: [], voters: [] },
      ...bluffOpts
    ];

    this.options = this.shuffle(allOpts);
    this.votes = {};
    this.localTurnIndex = 0;
    this.stage = 'vote';
    sounds.playClick();
    this.render();

    if (this.multiHelper.mode === 'wifi') {
      this.syncWithCloud();
      this.startTimer(30, () => {
        if (this.stage === 'vote') this.startRevealPhase();
      });
    }
  }

  startRevealPhase() {
    this.stopTimer();
    this.stage = 'reveal';

    // Oyları seçeneklere bağla ve puanları dağıt
    this.options.forEach(o => { o.voters = []; });
    const playerMap = new Map(this.players.map(p => [p.id, p]));

    Object.entries(this.votes).forEach(([voterId, optId]) => {
      const opt = this.options.find(o => o.id === optId);
      const voter = playerMap.get(voterId);
      if (!opt || !voter) return;
      opt.voters.push(voter.name);

      if (opt.isReal) {
        voter.score += 1000;
        voter.truthHits += 1;
      } else {
        opt.authors.forEach(a => {
          const author = playerMap.get(a.playerId);
          if (author && author.id !== voter.id) {
            author.score += 500;
            author.foolsCount += 1;
          }
        });
      }
    });

    sounds.playCorrect?.();
    this.render();
    this.syncWithCloud();
  }

  startPodiumPhase() {
    this.stopTimer();
    this.stage = 'podium';
    sounds.playFanfare?.();
    confetti.launch({ duration: 4000, particleCount: 120 });
    this.render();
    this.syncWithCloud();
  }

  render() {
    const container = document.getElementById('screen-blof-content');
    if (!container) return;

    const header = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <button type="button" id="btn-blof-back" class="btn-round-abort" style="margin:0; position:static;">
          <span>${this.stage === 'setup' ? '← Parti Arenası' : '← Kurulum'}</span>
        </button>
        <span style="font-size:0.75rem; font-weight:900; background:rgba(168,85,247,0.22); color:#E9D5FF; border:1px solid rgba(168,85,247,0.5); padding:4px 12px; border-radius:999px;">
          ${this.stage === 'setup' ? '🤥 Blöf / Sahte Cevap' : `TUR ${this.currentRound} / ${this.totalRounds}`}
        </span>
      </div>
    `;

    if (this.stage === 'setup') {
      container.innerHTML = header + this.renderSetup();
      this.bindSetupEvents();
    } else if (this.stage === 'write') {
      container.innerHTML = header + this.renderWrite();
      this.bindWriteEvents();
    } else if (this.stage === 'vote') {
      container.innerHTML = header + this.renderVote();
      this.bindVoteEvents();
    } else if (this.stage === 'reveal') {
      container.innerHTML = header + this.renderReveal();
      this.bindRevealEvents();
    } else if (this.stage === 'podium') {
      container.innerHTML = header + this.renderPodium();
      this.bindPodiumEvents();
    }

    document.getElementById('btn-blof-back')?.addEventListener('click', () => {
      sounds.playClick();
      this.stopTimer();
      if (this.stage !== 'setup') {
        this.stage = 'setup';
        this.render();
      } else {
        this.game?.showScreen('partyGames');
      }
    });
  }

  renderSetup() {
    return `
      <div style="background:linear-gradient(145deg, rgba(88,28,135,0.45), rgba(15,23,42,0.95)); border:2px solid rgba(168,85,247,0.55); border-radius:22px; padding:18px; margin-bottom:14px; text-align:center;">
        <div style="font-size:2.6rem; margin-bottom:4px;">🤥</div>
        <h2 style="font-size:1.5rem; font-weight:900; color:#FFF; margin:0 0 6px;">Blöf / Sahte Cevap</h2>
        <p style="font-size:0.84rem; color:#CBD5E1; margin:0;">Tuhaf ama gerçek bir bilgiye en inandırıcı yalanı yaz. Gerçeği bilen <strong>+1000</strong>, başkasını kandıran <strong>+500</strong> puan kapar!</p>
      </div>

      ${this.multiHelper.renderSetupHTML()}

      <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); border-radius:16px; padding:14px; margin-bottom:14px;">
        <div style="font-size:0.8rem; font-weight:800; color:#94A3B8; margin-bottom:8px;">TUR SAYISI</div>
        <div style="display:flex; gap:8px;">
          ${[3, 5, 7].map(n => `
            <button type="button" class="blof-round-opt" data-rounds="${n}" style="flex:1; padding:10px; border-radius:12px; font-weight:900; font-size:0.88rem; cursor:pointer; border:1.5px solid ${this.totalRounds === n ? '#A855F7' : 'rgba(255,255,255,0.15)'}; background:${this.totalRounds === n ? 'rgba(168,85,247,0.28)' : 'rgba(255,255,255,0.05)'}; color:#FFF;">${n} Tur</button>
          `).join('')}
        </div>
      </div>

      <div id="blof-local-players-box" style="display:${this.multiHelper.mode === 'wifi' ? 'none' : 'block'}; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); border-radius:16px; padding:14px; margin-bottom:14px;">
        <div style="font-size:0.8rem; font-weight:800; color:#94A3B8; margin-bottom:8px;">OYUNCULAR (Tek Cihaz - El Ele)</div>
        <div style="display:flex; gap:8px; margin-bottom:10px;">
          <input id="inp-blof-add-player" type="text" maxlength="16" placeholder="Oyuncu adı ekle..." style="flex:1; padding:10px 12px; border-radius:12px; border:1px solid rgba(255,255,255,0.2); background:rgba(0,0,0,0.4); color:#FFF; font-weight:700;" />
          <button type="button" id="btn-blof-add-player" style="padding:10px 14px; border-radius:12px; border:none; background:#A855F7; color:#FFF; font-weight:900; cursor:pointer;">+ Ekle</button>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          ${this.players.map((p, idx) => `
            <span style="display:inline-flex; align-items:center; gap:6px; background:rgba(168,85,247,0.2); border:1px solid rgba(168,85,247,0.45); color:#FFF; padding:5px 10px; border-radius:999px; font-size:0.82rem; font-weight:800;">
              ${escHtml(p.name)}
              <button type="button" class="btn-blof-del-player" data-idx="${idx}" style="background:none; border:none; color:#FCA5A5; font-weight:900; cursor:pointer; padding:0;">✕</button>
            </span>
          `).join('')}
        </div>
      </div>

      <button type="button" id="btn-blof-start" class="btn-main primary" style="width:100%; padding:15px; font-size:1.1rem; font-weight:900; border-radius:16px; background:linear-gradient(135deg, #A855F7, #EC4899); border:none; color:#FFF; cursor:pointer;">
        🤥 Blöf Gecesini Başlat!
      </button>
    `;
  }

  bindSetupEvents() {
    this.multiHelper.bindEvents((newMode) => {
      const localBox = document.getElementById('blof-local-players-box');
      if (localBox) localBox.style.display = newMode === 'wifi' ? 'none' : 'block';
      if (newMode === 'wifi') {
        this.syncWithCloud();
      }
    });

    document.querySelectorAll('.blof-round-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        sounds.playClick();
        this.totalRounds = Number(btn.dataset.rounds || 5);
        this.render();
      });
    });

    const addPlayer = () => {
      const inp = document.getElementById('inp-blof-add-player');
      const name = (inp?.value || '').trim();
      if (!name) return;
      this.players.push({ id: `local_${Date.now()}_${Math.floor(Math.random() * 999)}`, name, score: 0, truthHits: 0, foolsCount: 0 });
      sounds.playClick();
      this.render();
    };
    document.getElementById('btn-blof-add-player')?.addEventListener('click', addPlayer);
    document.getElementById('inp-blof-add-player')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') addPlayer(); });

    document.querySelectorAll('.btn-blof-del-player').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        this.players.splice(idx, 1);
        sounds.playClick();
        this.render();
      });
    });

    document.getElementById('btn-blof-start')?.addEventListener('click', () => this.startGame());
  }

  renderWrite() {
    const qHtml = `
      <div style="background:linear-gradient(145deg, #1e1b4b, #0f172a); border:2px solid #A855F7; border-radius:20px; padding:18px; margin-bottom:14px; text-align:center;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span style="font-size:0.74rem; font-weight:900; color:#E9D5FF; background:rgba(168,85,247,0.25); padding:3px 10px; border-radius:999px;">${escHtml(this.currentQ.category)}</span>
          ${this.multiHelper.mode === 'wifi' ? `<span id="blof-timer-badge" style="font-size:0.95rem; font-weight:900; color:#00F5D4;">⏱️ ${this.remainingSeconds}s</span>` : ''}
        </div>
        <div style="font-size:1.22rem; font-weight:900; color:#FFF; line-height:1.45;">
          ${escHtml(this.currentQ.q)}
        </div>
      </div>
    `;

    if (this.multiHelper.mode === 'wifi') {
      return `
        ${qHtml}
        <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.14); border-radius:18px; padding:16px; text-align:center; margin-bottom:14px;">
          <div style="font-size:0.92rem; font-weight:900; color:#FFF; margin-bottom:10px;">📱 Oyuncular telefonlarından yalanlarını yazıyor...</div>
          <div id="blof-write-status" style="display:flex; flex-wrap:wrap; justify-content:center; gap:6px;"></div>
        </div>
        <button type="button" id="btn-blof-force-vote" class="btn-main primary" style="width:100%; padding:14px; border-radius:14px; font-weight:900; background:linear-gradient(135deg, #00F5D4, #00BBF9); color:#0B0E14; border:none; cursor:pointer;">
          🗳️ Oylamaya Geç ➔
        </button>
      `;
    }

    const p = this.players[this.localTurnIndex];
    if (!this.localTurnRevealed) {
      return `
        ${qHtml}
        <div style="background:rgba(168,85,247,0.18); border:2px dashed #A855F7; border-radius:20px; padding:26px 18px; text-align:center;">
          <div style="font-size:2.6rem; margin-bottom:8px;">🙈</div>
          <div style="font-size:1.2rem; font-weight:900; color:#FFF; margin-bottom:6px;">Telefonu ${escHtml(p.name)}'e ver!</div>
          <p style="font-size:0.84rem; color:#CBD5E1; margin:0 0 18px;">Diğerleri ekrana bakmasın. Sıradaki oyuncu gizlice blöfünü yazacak.</p>
          <button type="button" id="btn-blof-reveal-turn" style="width:100%; padding:14px; border-radius:14px; border:none; background:linear-gradient(135deg, #A855F7, #EC4899); color:#FFF; font-size:1rem; font-weight:900; cursor:pointer;">
            ✋ Hazırım, Blöfümü Yazacağım
          </button>
        </div>
      `;
    }

    return `
      ${qHtml}
      <div style="background:rgba(15,23,42,0.9); border:1.5px solid #A855F7; border-radius:20px; padding:18px; text-align:center;">
        <div style="font-size:1rem; font-weight:900; color:#E9D5FF; margin-bottom:10px;">✍️ ${escHtml(p.name)}, inandırıcı bir yalan yaz:</div>
        <input id="inp-blof-local" type="text" maxlength="60" placeholder="Sahte cevabın..." style="width:100%; padding:13px; border-radius:12px; border:1.5px solid rgba(255,255,255,0.25); background:rgba(0,0,0,0.45); color:#FFF; font-size:1rem; font-weight:800; box-sizing:border-box; margin-bottom:12px;" />
        <button type="button" id="btn-blof-save-local" style="width:100%; padding:14px; border-radius:14px; border:none; background:linear-gradient(135deg, #00F5D4, #00BBF9); color:#0B0E14; font-size:1rem; font-weight:900; cursor:pointer;">
          ✅ Kaydet ve Sıradakine Geç
        </button>
      </div>
    `;
  }

  bindWriteEvents() {
    this.updateWriteProgressUI();
    document.getElementById('btn-blof-force-vote')?.addEventListener('click', () => this.startVotePhase());
    document.getElementById('btn-blof-reveal-turn')?.addEventListener('click', () => {
      sounds.playClick();
      this.localTurnRevealed = true;
      this.render();
    });
    const saveLocal = () => {
      const inp = document.getElementById('inp-blof-local');
      const val = (inp?.value || '').trim();
      if (!val) {
        this.game?.showToast?.('Lütfen bir blöf yazın!');
        return;
      }
      if (normText(val) === normText(this.currentQ.answer)) {
        this.game?.showToast?.('🤯 Gerçeği buldun! Ama şimdi sahte bir cevap yaz!');
        return;
      }
      const p = this.players[this.localTurnIndex];
      this.bluffs[p.id] = { playerId: p.id, playerName: p.name, text: val };
      sounds.playClick();
      this.localTurnIndex++;
      this.localTurnRevealed = false;
      if (this.localTurnIndex >= this.players.length) {
        this.startVotePhase();
      } else {
        this.render();
      }
    };
    document.getElementById('btn-blof-save-local')?.addEventListener('click', saveLocal);
    document.getElementById('inp-blof-local')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveLocal(); });
  }

  renderVote() {
    const letters = 'ABCDEFGHIJK';
    const optsHtml = this.options.map((o, i) => `
      <div class="blof-opt-row" data-opt-id="${o.id}" style="display:flex; align-items:center; gap:10px; background:rgba(255,255,255,0.07); border:1.5px solid rgba(255,255,255,0.18); border-radius:14px; padding:12px 14px; margin-bottom:8px; cursor:${this.multiHelper.mode === 'wifi' ? 'default' : 'pointer'};">
        <span style="width:28px; height:28px; border-radius:50%; background:#A855F7; color:#FFF; font-weight:900; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">${letters[i] || i + 1}</span>
        <span style="font-size:1rem; font-weight:800; color:#FFF; text-align:left;">${escHtml(o.text)}</span>
      </div>
    `).join('');

    if (this.multiHelper.mode === 'wifi') {
      return `
        <div style="background:linear-gradient(145deg, #1e1b4b, #0f172a); border:2px solid #00F5D4; border-radius:20px; padding:16px; margin-bottom:12px; text-align:center;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span style="font-size:0.78rem; font-weight:900; color:#00F5D4;">🗳️ GERÇEK CEVABI BUL</span>
            <span id="blof-timer-badge" style="font-size:0.95rem; font-weight:900; color:#00F5D4;">⏱️ ${this.remainingSeconds}s</span>
          </div>
          <div style="font-size:1.1rem; font-weight:900; color:#FFF; line-height:1.4;">${escHtml(this.currentQ.q)}</div>
        </div>
        ${optsHtml}
        <div id="blof-vote-progress" style="text-align:center; font-size:0.86rem; font-weight:800; color:#FBBF24; margin:10px 0;">0 / ${this.getActivePlayers().length} oyuncu oy verdi</div>
        <button type="button" id="btn-blof-force-reveal" style="width:100%; padding:14px; border-radius:14px; border:none; background:linear-gradient(135deg, #FBBF24, #D97706); color:#0B0E14; font-size:1rem; font-weight:900; cursor:pointer;">
          🎭 Gerçeği Açıkla!
        </button>
      `;
    }

    const voter = this.players[this.localTurnIndex];
    return `
      <div style="background:linear-gradient(145deg, #1e1b4b, #0f172a); border:2px solid #00F5D4; border-radius:20px; padding:16px; margin-bottom:12px; text-align:center;">
        <div style="font-size:0.82rem; font-weight:900; color:#FBBF24; margin-bottom:6px;">SIRA: ${escHtml(voter.name)} — Hangisi gerçek cevap?</div>
        <div style="font-size:1.08rem; font-weight:900; color:#FFF; line-height:1.4;">${escHtml(this.currentQ.q)}</div>
      </div>
      ${this.options.map((o, i) => {
        const isOwn = o.authors.some(a => a.playerId === voter.id);
        return `
          <button type="button" class="btn-blof-local-vote" data-opt-id="${o.id}" ${isOwn ? 'disabled' : ''} style="width:100%; display:flex; align-items:center; gap:10px; background:${isOwn ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.09)'}; border:1.5px solid ${isOwn ? 'rgba(255,255,255,0.1)' : 'rgba(0,245,212,0.45)'}; border-radius:14px; padding:12px 14px; margin-bottom:8px; cursor:${isOwn ? 'not-allowed' : 'pointer'}; opacity:${isOwn ? '0.5' : '1'};">
            <span style="width:28px; height:28px; border-radius:50%; background:${isOwn ? '#475569' : '#00F5D4'}; color:#0B0E14; font-weight:900; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">${letters[i] || i + 1}</span>
            <span style="font-size:0.98rem; font-weight:800; color:#FFF; text-align:left; flex:1;">${escHtml(o.text)}</span>
            ${isOwn ? '<span style="font-size:0.7rem; color:#FCA5A5; font-weight:800;">Senin</span>' : ''}
          </button>
        `;
      }).join('')}
      <button type="button" id="btn-blof-force-reveal" style="width:100%; margin-top:6px; padding:12px; border-radius:12px; border:1px solid rgba(251,191,36,0.5); background:rgba(251,191,36,0.15); color:#FDE047; font-size:0.88rem; font-weight:900; cursor:pointer;">
        🎭 Doğrudan Gerçeği Açıkla
      </button>
    `;
  }

  bindVoteEvents() {
    this.updateVoteProgressUI();
    document.getElementById('btn-blof-force-reveal')?.addEventListener('click', () => this.startRevealPhase());
    document.querySelectorAll('.btn-blof-local-vote').forEach(btn => {
      btn.addEventListener('click', () => {
        const voter = this.players[this.localTurnIndex];
        this.votes[voter.id] = btn.dataset.optId;
        sounds.playClick();
        this.localTurnIndex++;
        if (this.localTurnIndex >= this.players.length) {
          this.startRevealPhase();
        } else {
          this.render();
        }
      });
    });
  }

  renderReveal() {
    const sorted = [...this.players].sort((a, b) => b.score - a.score);
    const isLast = this.currentRound >= this.deck.length;

    return `
      <div style="text-align:center; margin-bottom:12px;">
        <div style="font-size:0.82rem; font-weight:900; color:#FBBF24; letter-spacing:1px;">🎭 BÜYÜK İFŞA</div>
        <div style="font-size:1.05rem; font-weight:800; color:#E2E8F0; margin-top:4px;">${escHtml(this.currentQ.q)}</div>
      </div>

      ${this.options.map(o => {
        const authorTxt = o.isReal
          ? '✅ GERÇEK CEVAP'
          : `🤥 ${o.authors.map(a => escHtml(a.playerName)).join(' & ')} blöfü!`;
        const fooledTxt = o.voters.length > 0
          ? (o.isReal ? `🧠 Bilenler (+1000): ${o.voters.map(escHtml).join(', ')}` : `😂 Kananlar (+500): ${o.voters.map(escHtml).join(', ')}`)
          : 'Kimse seçmedi';
        return `
          <div style="background:${o.isReal ? 'linear-gradient(135deg, rgba(16,185,129,0.28), rgba(6,78,59,0.45))' : 'rgba(255,255,255,0.06)'}; border:2px solid ${o.isReal ? '#10B981' : 'rgba(255,255,255,0.14)'}; border-radius:16px; padding:12px 14px; margin-bottom:8px;">
            <div style="font-size:1.05rem; font-weight:900; color:#FFF;">${escHtml(o.text)}</div>
            <div style="font-size:0.8rem; font-weight:900; color:${o.isReal ? '#6EE7B7' : '#F472B6'}; margin-top:3px;">${authorTxt}</div>
            <div style="font-size:0.76rem; color:#CBD5E1; margin-top:2px;">${fooledTxt}</div>
          </div>
        `;
      }).join('')}

      <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(255,255,255,0.12); border-radius:16px; padding:12px; margin:12px 0;">
        <div style="font-size:0.74rem; font-weight:900; color:#94A3B8; margin-bottom:6px;">CANLI SKORLAR</div>
        ${sorted.map((p, i) => `
          <div style="display:flex; justify-content:space-between; padding:4px 6px; font-weight:800; color:#FFF; font-size:0.9rem;">
            <span>${i === 0 ? '👑' : i + 1 + '.'} ${escHtml(p.name)}</span>
            <span style="color:#00F5D4;">${p.score} P</span>
          </div>
        `).join('')}
      </div>

      <button type="button" id="btn-blof-next" style="width:100%; padding:15px; border-radius:16px; border:none; background:linear-gradient(135deg, #00F5D4, #00BBF9); color:#0B0E14; font-size:1.05rem; font-weight:900; cursor:pointer;">
        ${isLast ? '🏆 Podyuma Geç ➔' : '➡️ Sonraki Soru ➔'}
      </button>
    `;
  }

  bindRevealEvents() {
    document.getElementById('btn-blof-next')?.addEventListener('click', () => this.nextQuestion());
  }

  renderPodium() {
    const sorted = [...this.players].sort((a, b) => b.score - a.score);
    const bestBluffer = [...this.players].sort((a, b) => b.foolsCount - a.foolsCount)[0];
    const bestDetective = [...this.players].sort((a, b) => b.truthHits - a.truthHits)[0];

    return `
      <div style="background:linear-gradient(145deg, #2e1065, #0f172a); border:2.5px solid #FBBF24; border-radius:24px; padding:22px 16px; text-align:center;">
        <div style="font-size:3.2rem;">🏆</div>
        <div style="font-size:0.8rem; font-weight:900; color:#FBBF24; letter-spacing:1.5px;">BLÖF ŞAMPİYONU</div>
        <h2 style="font-size:1.7rem; font-weight:900; color:#FFF; margin:6px 0 14px;">${escHtml(sorted[0]?.name || '-')}</h2>

        <div style="background:rgba(255,255,255,0.06); border-radius:16px; padding:12px; margin-bottom:14px; text-align:left;">
          ${sorted.map((p, i) => `
            <div style="display:flex; justify-content:space-between; padding:6px 8px; border-bottom:${i < sorted.length - 1 ? '1px solid rgba(255,255,255,0.08)' : 'none'}; font-weight:900; color:#FFF;">
              <span>${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1 + '.'} ${escHtml(p.name)}</span>
              <span style="color:#FBBF24;">${p.score} P</span>
            </div>
          `).join('')}
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:16px;">
          <div style="background:rgba(236,72,153,0.16); border:1px solid rgba(236,72,153,0.45); border-radius:14px; padding:10px;">
            <div style="font-size:0.72rem; color:#F9A8D4; font-weight:900;">🤥 EN BÜYÜK BLÖFÇÜ</div>
            <div style="font-size:0.95rem; font-weight:900; color:#FFF; margin-top:2px;">${escHtml(bestBluffer?.name || '-')}</div>
            <div style="font-size:0.72rem; color:#CBD5E1;">${bestBluffer?.foolsCount || 0} kişiyi kandırdı</div>
          </div>
          <div style="background:rgba(0,245,212,0.14); border:1px solid rgba(0,245,212,0.45); border-radius:14px; padding:10px;">
            <div style="font-size:0.72rem; color:#5EEAD4; font-weight:900;">🧠 KESKİN DEDEKTİF</div>
            <div style="font-size:0.95rem; font-weight:900; color:#FFF; margin-top:2px;">${escHtml(bestDetective?.name || '-')}</div>
            <div style="font-size:0.72rem; color:#CBD5E1;">${bestDetective?.truthHits || 0} gerçeği buldu</div>
          </div>
        </div>

        <button type="button" id="btn-blof-replay" style="width:100%; padding:14px; border-radius:14px; border:none; background:linear-gradient(135deg, #FBBF24, #D97706); color:#0B0E14; font-size:1rem; font-weight:900; cursor:pointer; margin-bottom:8px;">
          🔄 Tekrar Oyna
        </button>
        <button type="button" id="btn-blof-home" style="width:100%; padding:12px; border-radius:14px; border:1px solid rgba(255,255,255,0.2); background:rgba(255,255,255,0.06); color:#FFF; font-size:0.9rem; font-weight:800; cursor:pointer;">
          ← Parti Arenasına Dön
        </button>
      </div>
    `;
  }

  bindPodiumEvents() {
    document.getElementById('btn-blof-replay')?.addEventListener('click', () => this.init());
    document.getElementById('btn-blof-home')?.addEventListener('click', () => this.game?.showScreen('partyGames'));
  }
}
