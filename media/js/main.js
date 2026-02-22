// ========================================
// LAS VEGAS GAMES - MAIN CONTROLLER
// Navigation, State Management, Settings
// ========================================

(function() {
  'use strict';

  const vscode = acquireVsCodeApi();
  let balance = 1000;
  let settings = {};
  let currentGame = null;

  // --- State Persistence ---
  function saveState() {
    vscode.setState({ balance, currentGame });
    vscode.postMessage({ type: 'saveBalance', data: balance });
  }

  function restoreState() {
    const state = vscode.getState();
    if (state) {
      balance = state.balance || 1000;
      currentGame = state.currentGame || null;
    }
  }

  // --- Balance Management ---
  function getBalance() { return balance; }

  function setBalance(val) {
    balance = Math.max(0, Math.round(val));
    updateBalanceDisplay();
    saveState();
  }

  function adjustBalance(amount) {
    balance = Math.max(0, Math.round(balance + amount));
    updateBalanceDisplay();
    saveState();
  }

  function updateBalanceDisplay() {
    const formatted = '$' + balance.toLocaleString();
    const lobbyAmount = document.getElementById('balance-amount');
    if (lobbyAmount) lobbyAmount.textContent = formatted;

    document.querySelectorAll('.hb-amount').forEach(el => {
      el.textContent = balance.toLocaleString();
    });
  }

  // --- Navigation ---
  function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const screen = document.getElementById('screen-' + screenId);
    if (screen) {
      screen.classList.add('active');
    }
    currentGame = screenId === 'lobby' ? null : screenId;
    saveState();
  }

  function initGame(gameId) {
    updateBalanceDisplay();
    switch(gameId) {
      case 'blackjack':
        window.VegasBlackjack.init(settings);
        break;
      case 'poker':
        window.VegasPoker.init(settings);
        break;
      case 'baccarat':
        window.VegasBaccarat.init(settings);
        break;
      case 'slots':
        window.VegasSlots.init(settings);
        break;
      case 'roulette':
        window.VegasRoulette.init(settings);
        break;
      case 'paigow':
        window.VegasPaiGow.init(settings);
        break;
      case 'craps':
        window.VegasCraps.init(settings);
        break;
      case 'dragontiger':
        window.VegasDragonTiger.init(settings);
        break;
    }
  }

  // --- Theme ---
  function applyTheme(theme) {
    document.body.className = '';
    if (theme && theme !== 'classic') {
      document.body.classList.add('theme-' + theme);
    }
  }

  // --- Daily Credit Notification ---
  function showDailyCredit(amount) {
    const overlay = document.createElement('div');
    overlay.className = 'daily-credit-overlay';
    overlay.innerHTML = `
      <div class="daily-credit-content">
        <div class="daily-credit-icon">&#127183;</div>
        <div class="daily-credit-title">Daily Bonus!</div>
        <div class="daily-credit-amount">+$${amount.toLocaleString()}</div>
        <div class="daily-credit-msg">Come back tomorrow for more!</div>
        <button class="btn-action btn-deal daily-credit-btn">Collect</button>
      </div>
    `;
    document.body.appendChild(overlay);
    VegasAudio.SFX.bigWin();

    overlay.querySelector('.daily-credit-btn').onclick = () => {
      overlay.classList.add('daily-credit-dismiss');
      setTimeout(() => overlay.remove(), 300);
    };
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      if (overlay.parentNode) {
        overlay.classList.add('daily-credit-dismiss');
        setTimeout(() => overlay.remove(), 300);
      }
    }, 5000);
  }

  // --- Game Guides ---
  const GAME_GUIDES = {
    blackjack: {
      title: 'How to Play Blackjack',
      rules: [
        'Goal: Get a hand value closer to 21 than the dealer without going over.',
        'Number cards are worth their face value. Face cards (J, Q, K) are worth 10. Aces are worth 1 or 11.',
        'Place your bet, then click Deal to receive 2 cards. The dealer also gets 2 cards (one face down).',
        '<b>Hit</b> — Draw another card.',
        '<b>Stand</b> — Keep your current hand.',
        '<b>Double Down</b> — Double your bet, receive exactly one more card.',
        '<b>Split</b> — If you have two cards of the same value, split them into two separate hands.',
        'Blackjack (Ace + 10-value card) pays 3:2. Dealer must hit on soft 17.'
      ]
    },
    poker: {
      title: 'How to Play Texas Hold\'em',
      rules: [
        'Goal: Make the best 5-card hand using your 2 hole cards and 5 community cards.',
        'Each hand starts with blinds ($5/$10). You and 3 AI opponents receive 2 cards each.',
        'Betting rounds: <b>Preflop</b> → <b>Flop</b> (3 cards) → <b>Turn</b> (1 card) → <b>River</b> (1 card).',
        '<b>Fold</b> — Give up your hand. <b>Check</b> — Pass (if no bet to call). <b>Call</b> — Match the current bet.',
        '<b>Raise</b> — Increase the bet. <b>All In</b> — Bet all your chips.',
        'Hand rankings (highest to lowest): Royal Flush, Straight Flush, Four of a Kind, Full House, Flush, Straight, Three of a Kind, Two Pair, One Pair, High Card.',
        'Best hand at showdown wins the pot. Buy-in is $500 per session.'
      ]
    },
    baccarat: {
      title: 'How to Play Baccarat',
      rules: [
        'Goal: Bet on which hand (Player or Banker) will have a total closest to 9.',
        'Card values: Face cards and 10s = 0, Aces = 1, all others = face value. Only the last digit of the total counts (e.g., 15 = 5).',
        'Place bets on <b>Player</b> (1:1), <b>Banker</b> (0.95:1, 5% commission), or <b>Tie</b> (8:1).',
        'Two cards are dealt to each side. A third card may be drawn automatically per standard Tableau rules.',
        'A "Natural" (8 or 9) on the first two cards means no more cards are drawn.',
        'On a Tie, Player and Banker bets push (returned). Tie bets win 8:1.'
      ]
    },
    slots: {
      title: 'How to Play Slots',
      rules: [
        'Goal: Match symbols on the center payline to win.',
        'Set your bet amount with the +/- buttons, then press SPIN.',
        'The center row (payline) determines wins. Match 3, 4, or 5 symbols from left to right.',
        'The <b>WILD</b> symbol substitutes for any other symbol.',
        'All 5 reels matching = <b>JACKPOT</b> (up to 1000x your bet)!',
        'Higher value symbols: 7 (500x), Diamond (250x), Star (150x).',
        'Check the paytable below the reels for all payout values.'
      ]
    },
    roulette: {
      title: 'How to Play Roulette',
      rules: [
        'Goal: Predict where the ball will land on the spinning wheel.',
        'Select a chip value, then click on the betting board to place bets.',
        '<b>Straight bet</b> (single number) — pays 35:1.',
        '<b>Dozens</b> (1-12, 13-24, 25-36) and <b>Columns</b> — pay 2:1.',
        '<b>Red/Black</b>, <b>Odd/Even</b>, <b>1-18/19-36</b> — pay 1:1.',
        'You can place multiple bets on different positions before spinning.',
        'European wheel has one zero (0). American wheel has two (0, 00) — slightly lower odds.'
      ]
    },
    paigow: {
      title: 'How to Play Pai Gow Poker',
      rules: [
        'Goal: Beat the dealer by splitting 7 cards into a 5-card "High" hand and a 2-card "Low" hand.',
        'Both your High and Low hands must beat the dealer\'s respective hands to win.',
        'If you win one and lose one, it\'s a push (bet returned). Dealer wins ties.',
        'The Joker can complete a straight, flush, or straight flush. Otherwise, it\'s an Ace.',
        'Your High hand must always outrank your Low hand.',
        'Use the <b>House Way</b> button for an automatic optimal split.',
        'If the dealer has Ace-High (no pair) in their best hand, it\'s an automatic push.'
      ]
    },
    craps: {
      title: 'How to Play Craps',
      rules: [
        'Goal: Bet on the outcome of dice rolls. The shooter rolls two dice.',
        '<b>Pass Line</b> — Wins on 7 or 11 (come-out), loses on 2, 3, or 12 (craps). Any other number sets the Point.',
        '<b>Don\'t Pass</b> — Opposite of Pass Line. Wins on 2 or 3, pushes on 12, loses on 7 or 11.',
        'Once a Point is set, Pass Line wins if the Point is rolled again before a 7. Seven-out loses.',
        '<b>Come / Don\'t Come</b> — Like Pass/Don\'t Pass but placed after the Point is established.',
        '<b>Place Bets</b> (4,5,6,8,9,10) — Wins when that number is rolled before a 7. Available during Point phase.',
        '<b>Field</b> — One-roll bet. Wins on 2,3,4,9,10,11,12. The 2 pays 2:1, 12 pays 3:1.',
        '<b>Any 7</b> — One-roll bet paying 4:1. <b>Any Craps</b> — One-roll bet on 2,3,12 paying 7:1.'
      ]
    },
    dragontiger: {
      title: 'How to Play Dragon Tiger',
      rules: [
        'Goal: Bet on which side — Dragon or Tiger — receives the higher card.',
        'One card is dealt to each side. The higher card wins. Aces are low (value 1), Kings are high (value 13).',
        '<b>Dragon / Tiger</b> — Pays 1:1. On a tie, you lose half your bet.',
        '<b>Tie</b> — Both cards are the same rank. Pays 8:1.',
        'Cards are dealt from an 8-deck shoe, shuffled when running low.',
        'Dragon Tiger is one of the simplest and fastest casino card games!'
      ]
    }
  };

  function showGuide(gameId) {
    const guide = GAME_GUIDES[gameId];
    if (!guide) return;

    const overlay = document.createElement('div');
    overlay.className = 'guide-overlay';
    overlay.innerHTML = `
      <div class="guide-content">
        <div class="guide-header">
          <h3 class="guide-title">${guide.title}</h3>
          <button class="guide-close">&times;</button>
        </div>
        <div class="guide-body">
          ${guide.rules.map(r => `<div class="guide-rule">${r}</div>`).join('')}
        </div>
        <button class="btn-action btn-deal guide-got-it">Got It</button>
      </div>
    `;
    document.body.appendChild(overlay);
    VegasAudio.SFX.buttonClick();

    const dismiss = () => {
      overlay.classList.add('guide-dismiss');
      setTimeout(() => overlay.remove(), 300);
    };
    overlay.querySelector('.guide-close').onclick = dismiss;
    overlay.querySelector('.guide-got-it').onclick = dismiss;
    overlay.onclick = (e) => { if (e.target === overlay) dismiss(); };
  }

  // --- Event Listeners ---
  function setupEventListeners() {
    // Game cards
    document.querySelectorAll('.game-card').forEach(card => {
      card.addEventListener('click', () => {
        const game = card.dataset.game;
        VegasAudio.SFX.buttonClick();
        showScreen(game);
        initGame(game);
      });
    });

    // Help/Guide buttons
    document.querySelectorAll('.btn-help').forEach(btn => {
      btn.addEventListener('click', () => {
        showGuide(btn.dataset.game);
      });
    });

    // Back buttons
    document.querySelectorAll('.btn-back').forEach(btn => {
      btn.addEventListener('click', () => {
        // Cash out of poker if leaving poker screen
        if (currentGame === 'poker' && window.VegasPoker && window.VegasPoker.cashOut) {
          window.VegasPoker.cashOut();
        }
        VegasAudio.SFX.buttonClick();
        showScreen(btn.dataset.target);
        updateBalanceDisplay();
      });
    });

    // Settings button
    document.getElementById('btn-settings').addEventListener('click', () => {
      VegasAudio.SFX.buttonClick();
      showScreen('settings');
    });

    // Reset balance
    document.getElementById('btn-reset-balance').addEventListener('click', () => {
      vscode.postMessage({ type: 'resetBalance' });
    });

    // Settings controls
    document.getElementById('setting-sound').addEventListener('change', function() {
      settings.soundEnabled = this.checked;
      VegasAudio.updateSettings({ soundEnabled: this.checked });
    });

    document.getElementById('setting-music').addEventListener('change', function() {
      settings.musicEnabled = this.checked;
      VegasAudio.updateSettings({ musicEnabled: this.checked });
    });

    document.getElementById('setting-volume').addEventListener('input', function() {
      const vol = parseInt(this.value);
      document.getElementById('volume-value').textContent = vol;
      settings.volume = vol;
      VegasAudio.updateSettings({ volume: vol / 100 });
    });

    document.getElementById('setting-theme').addEventListener('change', function() {
      settings.theme = this.value;
      applyTheme(this.value);
    });

    document.getElementById('setting-roulette-type').addEventListener('change', function() {
      settings.rouletteType = this.value;
    });

    document.getElementById('setting-bj-decks').addEventListener('change', function() {
      settings.blackjackDecks = parseInt(this.value);
    });

    document.getElementById('setting-poker-diff').addEventListener('change', function() {
      settings.pokerDifficulty = this.value;
    });

    document.getElementById('setting-slots-mode').addEventListener('change', function() {
      settings.slotsDisplayMode = this.value;
    });
  }

  // --- Message Handler ---
  window.addEventListener('message', (event) => {
    const message = event.data;
    switch(message.type) {
      case 'settings':
        settings = message.data;
        applyTheme(settings.theme);
        VegasAudio.updateSettings({
          soundEnabled: settings.soundEnabled,
          musicEnabled: settings.musicEnabled,
          volume: settings.volume / 100
        });

        // Update settings UI
        document.getElementById('setting-sound').checked = settings.soundEnabled;
        document.getElementById('setting-music').checked = settings.musicEnabled;
        document.getElementById('setting-volume').value = settings.volume;
        document.getElementById('volume-value').textContent = settings.volume;
        document.getElementById('setting-theme').value = settings.theme;
        document.getElementById('setting-roulette-type').value = settings.rouletteType;
        document.getElementById('setting-bj-decks').value = settings.blackjackDecks;
        document.getElementById('setting-poker-diff').value = settings.pokerDifficulty;
        if (settings.slotsDisplayMode) {
          document.getElementById('setting-slots-mode').value = settings.slotsDisplayMode;
        }
        break;

      case 'balance':
        balance = message.data;
        updateBalanceDisplay();
        break;

      case 'dailyCredit':
        showDailyCredit(message.data);
        break;
    }
  });

  // --- Init ---
  function init() {
    restoreState();
    VegasAudio.init();
    setupEventListeners();
    updateBalanceDisplay();

    // Request settings and balance from extension
    vscode.postMessage({ type: 'getSettings' });
    vscode.postMessage({ type: 'getBalance' });

    // Show lobby or restore last game
    if (currentGame) {
      showScreen(currentGame);
      initGame(currentGame);
    } else {
      showScreen('lobby');
    }
  }

  // --- Public API ---
  window.VegasMain = {
    getBalance,
    setBalance,
    adjustBalance,
    updateBalanceDisplay
  };

  // Start
  init();
})();
