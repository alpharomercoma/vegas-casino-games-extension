// ========================================
// LAS VEGAS GAMES - DRAGON TIGER
// Simple high-card casino game
// ========================================

(function() {
  'use strict';

  // Card values: Ace=1 (lowest) through King=13 (highest)
  const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUIT_SYMBOLS = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };

  let deck = [];
  let bets = { dragon: 0, tiger: 0, tie: 0 };
  let chipValue = 5;
  let dealing = false;

  function buildDeck() {
    deck = [];
    for (const suit of SUITS) {
      for (let i = 0; i < RANKS.length; i++) {
        deck.push({ suit, rank: RANKS[i], value: i + 1 });
      }
    }
    // Use 8 decks like real casinos
    const full = [];
    for (let d = 0; d < 8; d++) {
      full.push(...deck.map(c => ({ ...c })));
    }
    deck = full;
    shuffle();
  }

  function shuffle() {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  }

  function drawCard() {
    if (deck.length < 10) buildDeck();
    return deck.pop();
  }

  function renderCard(card, faceDown) {
    if (faceDown) {
      return '<div class="dt-card dt-card-back">?</div>';
    }
    const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
    const color = isRed ? 'card-red' : 'card-black';
    return `<div class="dt-card ${color}">
      <span class="dt-card-rank">${card.rank}</span>
      <span class="dt-card-suit">${SUIT_SYMBOLS[card.suit]}</span>
    </div>`;
  }

  function totalBets() {
    return bets.dragon + bets.tiger + bets.tie;
  }

  function addBet(type) {
    if (dealing) return;
    if (chipValue > window.VegasMain.getBalance()) return;
    bets[type] += chipValue;
    window.VegasMain.adjustBalance(-chipValue);
    VegasAudio.SFX.chipPlace();
    renderBets();
  }

  function clearBets() {
    if (dealing) return;
    const refund = totalBets();
    if (refund > 0) {
      window.VegasMain.adjustBalance(refund);
    }
    bets = { dragon: 0, tiger: 0, tie: 0 };
    renderBets();
  }

  function renderBets() {
    for (const type of ['dragon', 'tiger', 'tie']) {
      const el = document.getElementById('dt-bet-' + type);
      if (el) {
        el.textContent = bets[type] > 0 ? '$' + bets[type] : '';
      }
    }
    window.VegasMain.updateBalanceDisplay();
  }

  async function deal() {
    if (dealing) return;
    if (totalBets() === 0) {
      setStatus('Place a bet on Dragon, Tiger, or Tie!');
      return;
    }

    dealing = true;
    updateButtons();
    setStatus('');

    const dragonEl = document.getElementById('dt-dragon-card');
    const tigerEl = document.getElementById('dt-tiger-card');

    // Show face-down cards first
    dragonEl.innerHTML = renderCard(null, true);
    tigerEl.innerHTML = renderCard(null, true);
    VegasAudio.SFX.cardDeal();
    await delay(400);

    // Reveal dragon card
    const dragonCard = drawCard();
    dragonEl.innerHTML = renderCard(dragonCard);
    dragonEl.querySelector('.dt-card').classList.add('dt-card-reveal');
    VegasAudio.SFX.cardFlip();
    await delay(600);

    // Reveal tiger card
    const tigerCard = drawCard();
    tigerEl.innerHTML = renderCard(tigerCard);
    tigerEl.querySelector('.dt-card').classList.add('dt-card-reveal');
    VegasAudio.SFX.cardFlip();
    await delay(600);

    // Determine winner
    let result;
    let totalWin = 0;

    if (dragonCard.value > tigerCard.value) {
      result = 'dragon';
    } else if (tigerCard.value > dragonCard.value) {
      result = 'tiger';
    } else {
      result = 'tie';
    }

    // Highlight winner
    if (result === 'dragon') {
      dragonEl.querySelector('.dt-card').classList.add('dt-winner');
    } else if (result === 'tiger') {
      tigerEl.querySelector('.dt-card').classList.add('dt-winner');
    } else {
      dragonEl.querySelector('.dt-card').classList.add('dt-winner');
      tigerEl.querySelector('.dt-card').classList.add('dt-winner');
    }

    // Calculate payouts
    if (result === 'tie') {
      // Tie pays 8:1
      if (bets.tie > 0) {
        totalWin += bets.tie + bets.tie * 8;
      }
      // Dragon and Tiger bets: lose half on tie
      if (bets.dragon > 0) {
        totalWin += Math.floor(bets.dragon / 2);
      }
      if (bets.tiger > 0) {
        totalWin += Math.floor(bets.tiger / 2);
      }
    } else {
      // Winner pays 1:1
      if (bets[result] > 0) {
        totalWin += bets[result] * 2;
      }
      // Tie bet loses
    }

    if (totalWin > 0) {
      window.VegasMain.adjustBalance(totalWin);
      const profit = totalWin - totalBets();
      if (profit > 0) {
        setStatus(`${result === 'tie' ? 'Tie' : result.charAt(0).toUpperCase() + result.slice(1)} wins! +$${profit}`);
        if (profit >= 500) {
          VegasAudio.SFX.bigWin();
        } else {
          VegasAudio.SFX.win();
        }
      } else {
        setStatus(`${result === 'tie' ? 'Tie' : result.charAt(0).toUpperCase() + result.slice(1)} wins. -$${Math.abs(profit)}`);
        VegasAudio.SFX.lose();
      }
    } else {
      setStatus(`${result === 'tie' ? 'Tie' : result.charAt(0).toUpperCase() + result.slice(1)} wins. You lose -$${totalBets()}`);
      VegasAudio.SFX.lose();
    }

    bets = { dragon: 0, tiger: 0, tie: 0 };
    renderBets();
    window.VegasMain.updateBalanceDisplay();

    dealing = false;
    updateButtons();
  }

  function setStatus(msg) {
    document.getElementById('dt-status').textContent = msg;
  }

  function updateButtons() {
    document.getElementById('dt-deal').disabled = dealing;
    document.getElementById('dt-clear').disabled = dealing;
  }

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function init() {
    dealing = false;
    bets = { dragon: 0, tiger: 0, tie: 0 };
    chipValue = 5;

    buildDeck();

    document.getElementById('dt-dragon-card').innerHTML = '';
    document.getElementById('dt-tiger-card').innerHTML = '';
    document.getElementById('dt-status').textContent = '';

    // Chip selector
    document.querySelectorAll('#screen-dragontiger .chip-btn').forEach(btn => {
      btn.onclick = () => {
        chipValue = parseInt(btn.dataset.value);
        document.querySelectorAll('#screen-dragontiger .chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        VegasAudio.SFX.chipPlace();
      };
    });

    // Bet zones
    document.querySelectorAll('.dt-zone').forEach(zone => {
      zone.onclick = () => {
        const type = zone.dataset.bet;
        if (type) addBet(type);
      };
    });

    document.getElementById('dt-deal').onclick = deal;
    document.getElementById('dt-clear').onclick = clearBets;

    renderBets();
    updateButtons();
  }

  window.VegasDragonTiger = { init };
})();
