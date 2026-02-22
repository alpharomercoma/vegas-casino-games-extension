// ========================================
// LAS VEGAS GAMES - ROULETTE
// European & American Roulette
// Realistic spinning wheel with ball physics
// ========================================

(function() {
  'use strict';

  const RED_NUMBERS = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];

  // European wheel order (single zero)
  const EUROPEAN_WHEEL = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  // American wheel order (double zero)
  const AMERICAN_WHEEL = [0,28,9,26,30,11,7,20,32,17,5,22,34,15,3,24,36,13,1,37,27,10,25,29,12,8,19,31,18,6,21,33,16,4,23,35,14,2];

  let rouletteType = 'european';
  let bets = {};
  let lastBets = {};
  let chipValue = 5;
  let spinning = false;
  let history = [];
  let lastWinNumber = null;
  let currentWheelRotation = 0;
  let currentBallRotation = 0;

  function getWheelOrder() {
    return rouletteType === 'american' ? AMERICAN_WHEEL : EUROPEAN_WHEEL;
  }

  function getNumbers() {
    if (rouletteType === 'american') {
      return [0, 37, ...Array.from({length: 36}, (_, i) => i + 1)];
    }
    return [0, ...Array.from({length: 36}, (_, i) => i + 1)];
  }

  function isRed(n) {
    return RED_NUMBERS.includes(n);
  }

  function getColor(n) {
    if (n === 0 || n === 37) return 'green';
    return isRed(n) ? 'red' : 'black';
  }

  function displayNumber(n) {
    if (n === 37) return '00';
    return String(n);
  }

  function totalBet() {
    return Object.values(bets).reduce((a, b) => a + b, 0);
  }

  // --- Wheel Rendering ---
  function renderWheel() {
    const wheel = document.getElementById('roulette-wheel');
    const wheelOrder = getWheelOrder();
    const numPockets = wheelOrder.length;
    const pocketAngle = 360 / numPockets;

    // Build wheel pockets SVG-style using divs
    let pocketsHTML = '';
    for (let i = 0; i < numPockets; i++) {
      const num = wheelOrder[i];
      const color = getColor(num);
      const angle = i * pocketAngle;
      const label = displayNumber(num);
      pocketsHTML += `<div class="wheel-pocket pocket-${color}" style="transform: rotate(${angle}deg);">
        <span class="pocket-number" style="transform: rotate(${90}deg);">${label}</span>
      </div>`;
    }

    wheel.innerHTML = `
      <div class="wheel-outer-ring" id="wheel-rotor" style="transform: rotate(${currentWheelRotation}deg);">
        <div class="wheel-pockets">${pocketsHTML}</div>
      </div>
      <div class="wheel-center-hub">
        <div class="wheel-center-cap"></div>
      </div>
      <div class="wheel-ball-track">
        <div class="wheel-ball" id="wheel-ball" style="transform: rotate(${currentBallRotation}deg);"></div>
      </div>
      <div class="wheel-result-display" id="wheel-result-display"></div>
    `;
  }

  function getAngleForNumber(num) {
    const wheelOrder = getWheelOrder();
    const idx = wheelOrder.indexOf(num);
    if (idx === -1) return 0;
    return (idx / wheelOrder.length) * 360;
  }

  // --- Board Rendering ---
  function renderBoard() {
    const board = document.getElementById('roulette-board');
    board.innerHTML = '';
    const isAmerican = rouletteType === 'american';

    const zeroCell = createCell('0', 'rb-green rb-zero', 'straight_0');
    board.appendChild(zeroCell);

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 12; col++) {
        const num = col * 3 + (3 - row);
        const color = getColor(num);
        const cls = color === 'red' ? 'rb-red' : (color === 'black' ? 'rb-black' : 'rb-green');
        const cell = createCell(String(num), cls, 'straight_' + num);
        board.appendChild(cell);
      }
    }

    if (isAmerican) {
      const ooCell = createCell('00', 'rb-green', 'straight_37');
      board.appendChild(ooCell);
    }

    const colLabels = ['2:1', '2:1', '2:1'];
    for (let i = 0; i < 3; i++) {
      const cell = createCell(colLabels[i], 'rb-outside rb-col', 'column_' + (3 - i));
      board.appendChild(cell);
    }

    const dozens = [
      { label: '1st 12', key: 'dozen_1' },
      { label: '2nd 12', key: 'dozen_2' },
      { label: '3rd 12', key: 'dozen_3' }
    ];
    for (const d of dozens) {
      const cell = createCell(d.label, 'rb-outside rb-wide', d.key);
      board.appendChild(cell);
    }

    const outsides = [
      { label: '1-18', key: 'low' },
      { label: 'EVEN', key: 'even' },
      { label: 'RED', key: 'red', cls: 'rb-red' },
      { label: 'BLK', key: 'black', cls: 'rb-black' },
      { label: 'ODD', key: 'odd' },
      { label: '19-36', key: 'high' }
    ];
    for (const o of outsides) {
      const cell = createCell(o.label, 'rb-outside ' + (o.cls || ''), o.key);
      cell.style.cssText = 'grid-column: span 2';
      board.appendChild(cell);
    }

    board.style.gridTemplateColumns = `minmax(20px, 0.7fr) repeat(12, 1fr) auto`;
    board.style.gridTemplateRows = 'repeat(3, 1fr) auto auto';

    const zeroEl = board.querySelector('[data-bet="straight_0"]');
    if (zeroEl) {
      zeroEl.style.gridRow = '1 / 4';
      zeroEl.style.gridColumn = '1';
    }

    const numberCells = board.querySelectorAll('[data-bet^="straight_"]');
    numberCells.forEach(cell => {
      const key = cell.dataset.bet;
      if (key === 'straight_0' || key === 'straight_37') return;
      const num = parseInt(key.split('_')[1]);
      const col = Math.floor((num - 1) / 3) + 2;
      const row = 3 - ((num - 1) % 3);
      cell.style.gridRow = String(row);
      cell.style.gridColumn = String(col);
    });

    const colCells = board.querySelectorAll('[data-bet^="column_"]');
    colCells.forEach((cell, i) => {
      cell.style.gridRow = String(i + 1);
      cell.style.gridColumn = '14';
    });

    const dozenCells = board.querySelectorAll('[data-bet^="dozen_"]');
    dozenCells.forEach((cell, i) => {
      cell.style.gridRow = '4';
      cell.style.gridColumn = `${2 + i * 4} / ${6 + i * 4}`;
    });

    const outsideBetKeys = ['low', 'even', 'red', 'black', 'odd', 'high'];
    outsideBetKeys.forEach((key, i) => {
      const cell = board.querySelector(`[data-bet="${key}"]`);
      if (cell) {
        cell.style.gridRow = '5';
        cell.style.gridColumn = `${2 + i * 2} / ${4 + i * 2}`;
      }
    });

    if (isAmerican) {
      const ooEl = board.querySelector('[data-bet="straight_37"]');
      if (ooEl) {
        ooEl.style.gridRow = '4';
        ooEl.style.gridColumn = '1';
      }
      if (zeroEl) {
        zeroEl.style.gridRow = '1 / 4';
      }
    }
  }

  function createCell(label, cls, betKey) {
    const cell = document.createElement('div');
    cell.className = 'rb-cell ' + cls;
    cell.textContent = label;
    cell.dataset.bet = betKey;
    cell.onclick = () => placeBet(betKey, cell);
    return cell;
  }

  function placeBet(betKey, cell) {
    if (spinning) return;
    const balance = window.VegasMain.getBalance();
    if (totalBet() + chipValue > balance) return;

    bets[betKey] = (bets[betKey] || 0) + chipValue;
    updateBetChips();
    VegasAudio.SFX.chipPlace();
  }

  function updateBetChips() {
    document.querySelectorAll('.cell-bet').forEach(el => el.remove());
    document.querySelectorAll('.rb-cell').forEach(el => el.classList.remove('has-bet'));

    for (const [key, amount] of Object.entries(bets)) {
      const cell = document.querySelector(`[data-bet="${key}"]`);
      if (cell && amount > 0) {
        cell.classList.add('has-bet');
        const chipEl = document.createElement('span');
        chipEl.className = 'cell-bet';
        chipEl.textContent = '$' + amount;
        cell.appendChild(chipEl);
      }
    }

    document.getElementById('roulette-total-bet').textContent = totalBet();
  }

  // --- Bet Resolution ---
  function getWinningBets(number) {
    const winning = new Set();
    winning.add('straight_' + number);

    if (number === 0 || number === 37) return winning;

    if (isRed(number)) winning.add('red');
    else winning.add('black');

    if (number % 2 === 0) winning.add('even');
    else winning.add('odd');

    if (number >= 1 && number <= 18) winning.add('low');
    else winning.add('high');

    if (number >= 1 && number <= 12) winning.add('dozen_1');
    else if (number >= 13 && number <= 24) winning.add('dozen_2');
    else winning.add('dozen_3');

    const colNum = ((number - 1) % 3) + 1;
    winning.add('column_' + colNum);

    return winning;
  }

  function getPayoutMultiplier(betKey) {
    if (betKey.startsWith('straight_')) return 35;
    if (betKey.startsWith('dozen_') || betKey.startsWith('column_')) return 2;
    return 1;
  }

  // --- Realistic Spin Animation ---
  function animateWheelSpin(winNumber) {
    return new Promise(resolve => {
      const rotor = document.getElementById('wheel-rotor');
      const ball = document.getElementById('wheel-ball');
      const resultDisplay = document.getElementById('wheel-result-display');

      if (!rotor || !ball) { resolve(); return; }

      resultDisplay.textContent = '';
      resultDisplay.className = 'wheel-result-display';

      // Calculate target angle for the winning number
      const targetNumberAngle = getAngleForNumber(winNumber);

      // Wheel spins clockwise, ball spins counter-clockwise (relative)
      // Total spin: several full rotations + land on the correct pocket
      const wheelFullRotations = 3 + Math.floor(Math.random() * 3); // 3-5 full rotations
      const ballFullRotations = 5 + Math.floor(Math.random() * 4); // 5-8 full rotations (opposite)

      // Wheel target: spin CW, end so that the target pocket aligns with the ball at top
      const wheelEndAngle = currentWheelRotation + (wheelFullRotations * 360) + (360 - targetNumberAngle);
      // Ball target: spin CCW relative, land at the top (0deg)
      const ballEndAngle = currentBallRotation - (ballFullRotations * 360);

      const spinDuration = 4000 + Math.random() * 1500; // 4-5.5 seconds

      // Apply CSS transition for smooth easing
      rotor.style.transition = `transform ${spinDuration}ms cubic-bezier(0.17, 0.67, 0.12, 0.99)`;
      ball.style.transition = `transform ${spinDuration}ms cubic-bezier(0.17, 0.67, 0.12, 0.99)`;

      // Start the spin
      rotor.style.transform = `rotate(${wheelEndAngle}deg)`;
      ball.style.transform = `rotate(${ballEndAngle}deg)`;

      // Ball bouncing effect near the end
      ball.classList.add('ball-spinning');

      setTimeout(() => {
        ball.classList.remove('ball-spinning');
        ball.classList.add('ball-landed');

        // Update stored rotations (normalized)
        currentWheelRotation = wheelEndAngle % 360;
        currentBallRotation = ballEndAngle % 360;

        // Show result on wheel
        const winColor = getColor(winNumber);
        resultDisplay.textContent = displayNumber(winNumber);
        resultDisplay.className = 'wheel-result-display result-show result-' + winColor;

        // Remove transitions so next spin starts cleanly
        setTimeout(() => {
          rotor.style.transition = 'none';
          ball.style.transition = 'none';
          rotor.style.transform = `rotate(${currentWheelRotation}deg)`;
          ball.style.transform = `rotate(${currentBallRotation}deg)`;
          ball.classList.remove('ball-landed');
          // Re-enable transition after reset
          setTimeout(() => {
            rotor.style.transition = '';
            ball.style.transition = '';
          }, 50);
        }, 500);

        resolve();
      }, spinDuration + 200);
    });
  }

  async function spinWheel() {
    if (spinning) return;
    if (totalBet() === 0) return;
    if (totalBet() > window.VegasMain.getBalance()) return;

    spinning = true;
    window.VegasMain.adjustBalance(-totalBet());
    window.VegasMain.updateBalanceDisplay();

    document.getElementById('roulette-spin').disabled = true;
    document.getElementById('roulette-result').textContent = '';
    document.querySelectorAll('.rb-cell').forEach(el => el.classList.remove('winning-cell'));

    VegasAudio.SFX.rouletteSpin();

    // Determine result
    const numbers = getNumbers();
    const winNumber = numbers[Math.floor(Math.random() * numbers.length)];
    const winColor = getColor(winNumber);

    // Animate the realistic wheel spin
    await animateWheelSpin(winNumber);

    VegasAudio.SFX.rouletteBall();

    // Calculate winnings
    const winningBetKeys = getWinningBets(winNumber);
    let totalWin = 0;

    for (const [key, amount] of Object.entries(bets)) {
      if (winningBetKeys.has(key)) {
        const multiplier = getPayoutMultiplier(key);
        totalWin += amount * (multiplier + 1);
      }
    }

    // Highlight winning cells
    for (const key of winningBetKeys) {
      const cell = document.querySelector(`[data-bet="${key}"]`);
      if (cell) cell.classList.add('winning-cell');
    }

    // Update history
    history.push(winNumber);
    renderHistory();

    // Show result
    const resultEl = document.getElementById('roulette-result');
    const net = totalWin - totalBet();
    if (totalWin > 0) {
      resultEl.textContent = displayNumber(winNumber) + ' ' + winColor.toUpperCase() + ' — Win +$' + net;
      resultEl.style.color = '#d4af37';
      window.VegasMain.adjustBalance(totalWin);
      VegasAudio.SFX.win();
    } else {
      resultEl.textContent = displayNumber(winNumber) + ' ' + winColor.toUpperCase() + ' — No win';
      resultEl.style.color = '#ff6b6b';
      VegasAudio.SFX.lose();
    }

    window.VegasMain.updateBalanceDisplay();
    lastWinNumber = winNumber;

    lastBets = { ...bets };
    bets = {};
    updateBetChips();

    spinning = false;
    document.getElementById('roulette-spin').disabled = false;
  }

  function renderHistory() {
    const el = document.getElementById('roulette-history');
    el.innerHTML = history.slice(-15).map(n => {
      const color = getColor(n);
      return `<span class="history-num h-${color}">${displayNumber(n)}</span>`;
    }).join('');
  }

  function init(settings) {
    rouletteType = settings.rouletteType || 'european';
    bets = {};
    lastBets = {};
    history = [];
    spinning = false;
    chipValue = 5;
    currentWheelRotation = Math.random() * 360;
    currentBallRotation = Math.random() * 360;

    renderWheel();
    renderBoard();
    renderHistory();
    updateBetChips();

    document.getElementById('roulette-result').textContent = '';

    // Chip selector
    document.querySelectorAll('#screen-roulette .chip-btn').forEach(btn => {
      btn.onclick = () => {
        chipValue = parseInt(btn.dataset.value);
        document.querySelectorAll('#screen-roulette .chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    const defaultChip = document.querySelector('#screen-roulette .chip-btn[data-value="5"]');
    if (defaultChip) defaultChip.classList.add('active');

    document.getElementById('roulette-clear').onclick = () => {
      if (spinning) return;
      bets = {};
      updateBetChips();
      document.getElementById('roulette-result').textContent = '';
      document.querySelectorAll('.rb-cell').forEach(el => el.classList.remove('winning-cell'));
    };

    document.getElementById('roulette-spin').onclick = spinWheel;
  }

  window.VegasRoulette = { init };
})();
