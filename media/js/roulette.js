// ========================================
// LAS VEGAS GAMES - ROULETTE
// Shared wheel model for UI + logic sync
// ========================================

(function() {
  'use strict';

  const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const TOP_ANGLE_OFFSET = -90;
  const MAX_HISTORY = 15;

  const ROULETTE_MODELS = {
    european: {
      wheelOrder: [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26],
      hasDoubleZero: false
    },
    american: {
      wheelOrder: [0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, 37, 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2],
      hasDoubleZero: true
    }
  };

  let rouletteType = 'european';
  let bets = {};
  let chipValue = 5;
  let spinning = false;
  let history = [];
  let currentWheelRotation = 0;
  let currentBallRotation = 0;

  function getModel() {
    return ROULETTE_MODELS[rouletteType] || ROULETTE_MODELS.european;
  }

  function getPocketStep() {
    return 360 / getModel().wheelOrder.length;
  }

  function normalizeDegrees(angle) {
    const normalized = angle % 360;
    return normalized < 0 ? normalized + 360 : normalized;
  }

  function isRed(number) {
    return RED_NUMBERS.has(number);
  }

  function getColor(number) {
    if (number === 0 || number === 37) return 'green';
    return isRed(number) ? 'red' : 'black';
  }

  function formatNumber(number) {
    return number === 37 ? '00' : String(number);
  }

  function totalBet() {
    return Object.values(bets).reduce((sum, amount) => sum + amount, 0);
  }

  function renderWheel() {
    const wheel = document.getElementById('roulette-wheel');
    const { wheelOrder } = getModel();
    const pocketStep = 360 / wheelOrder.length;

    const pocketsHTML = wheelOrder.map((number, index) => {
      const color = getColor(number);
      const angle = TOP_ANGLE_OFFSET + (index * pocketStep);
      return `<div class="wheel-pocket pocket-${color}" style="transform: rotate(${angle}deg);">
        <span class="pocket-number" style="transform: rotate(${-angle}deg);">${formatNumber(number)}</span>
      </div>`;
    }).join('');

    wheel.innerHTML = `
      <div class="wheel-outer-ring" id="wheel-rotor" style="transform: rotate(${currentWheelRotation}deg);">
        <div class="wheel-pockets">${pocketsHTML}</div>
      </div>
      <div class="wheel-center-hub">
        <div class="wheel-center-cap"></div>
      </div>
      <div class="wheel-ball-track" id="wheel-ball-track" style="transform: rotate(${currentBallRotation}deg);">
        <div class="wheel-ball"></div>
      </div>
      <div class="wheel-result-display" id="wheel-result-display"></div>
    `;
  }

  function renderBoard() {
    const board = document.getElementById('roulette-board');
    const { hasDoubleZero } = getModel();
    board.innerHTML = '';

    const zeroCell = createCell('0', 'rb-cell rb-green rb-zero', 'straight_0');
    board.appendChild(zeroCell);

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 12; col++) {
        const number = (col * 3) + (3 - row);
        const color = getColor(number);
        board.appendChild(createCell(
          String(number),
          `rb-cell ${color === 'red' ? 'rb-red' : 'rb-black'}`,
          `straight_${number}`
        ));
      }
    }

    if (hasDoubleZero) {
      board.appendChild(createCell('00', 'rb-cell rb-green', 'straight_37'));
    }

    for (let i = 0; i < 3; i++) {
      board.appendChild(createCell('2:1', 'rb-cell rb-outside rb-col', `column_${3 - i}`));
    }

    const dozens = [
      { label: '1st 12', key: 'dozen_1' },
      { label: '2nd 12', key: 'dozen_2' },
      { label: '3rd 12', key: 'dozen_3' }
    ];
    dozens.forEach((dozen) => {
      board.appendChild(createCell(dozen.label, 'rb-cell rb-outside rb-wide', dozen.key));
    });

    const outsideBets = [
      { label: '1-18', key: 'low' },
      { label: 'EVEN', key: 'even' },
      { label: 'RED', key: 'red', cls: 'rb-red' },
      { label: 'BLK', key: 'black', cls: 'rb-black' },
      { label: 'ODD', key: 'odd' },
      { label: '19-36', key: 'high' }
    ];
    outsideBets.forEach((outside) => {
      const cell = createCell(outside.label, `rb-cell rb-outside ${outside.cls || ''}`.trim(), outside.key);
      cell.style.gridColumn = 'span 2';
      board.appendChild(cell);
    });

    board.style.gridTemplateColumns = 'minmax(20px, 0.7fr) repeat(12, 1fr) auto';
    board.style.gridTemplateRows = 'repeat(3, 1fr) auto auto';

    const zeroEl = board.querySelector('[data-bet="straight_0"]');
    if (zeroEl) {
      zeroEl.style.gridRow = '1 / 4';
      zeroEl.style.gridColumn = '1';
    }

    board.querySelectorAll('[data-bet^="straight_"]').forEach((cell) => {
      const betKey = cell.dataset.bet;
      if (betKey === 'straight_0' || betKey === 'straight_37') return;
      const number = parseInt(betKey.split('_')[1], 10);
      const column = Math.floor((number - 1) / 3) + 2;
      const row = 3 - ((number - 1) % 3);
      cell.style.gridColumn = String(column);
      cell.style.gridRow = String(row);
    });

    board.querySelectorAll('[data-bet^="column_"]').forEach((cell, index) => {
      cell.style.gridColumn = '14';
      cell.style.gridRow = String(index + 1);
    });

    board.querySelectorAll('[data-bet^="dozen_"]').forEach((cell, index) => {
      cell.style.gridRow = '4';
      cell.style.gridColumn = `${2 + index * 4} / ${6 + index * 4}`;
    });

    ['low', 'even', 'red', 'black', 'odd', 'high'].forEach((betKey, index) => {
      const cell = board.querySelector(`[data-bet="${betKey}"]`);
      if (!cell) return;
      cell.style.gridRow = '5';
      cell.style.gridColumn = `${2 + index * 2} / ${4 + index * 2}`;
    });

    if (hasDoubleZero) {
      const doubleZeroEl = board.querySelector('[data-bet="straight_37"]');
      if (doubleZeroEl) {
        doubleZeroEl.style.gridRow = '4';
        doubleZeroEl.style.gridColumn = '1';
      }
    }
  }

  function createCell(label, className, betKey) {
    const cell = document.createElement('div');
    cell.className = className;
    cell.dataset.bet = betKey;
    cell.textContent = label;
    cell.onclick = () => placeBet(betKey);
    return cell;
  }

  function placeBet(betKey) {
    if (spinning) return;
    if ((totalBet() + chipValue) > window.VegasMain.getBalance()) return;

    bets[betKey] = (bets[betKey] || 0) + chipValue;
    updateBetChips();
    VegasAudio.SFX.chipPlace();
  }

  function updateBetChips() {
    document.querySelectorAll('.cell-bet').forEach((chip) => chip.remove());
    document.querySelectorAll('.rb-cell').forEach((cell) => cell.classList.remove('has-bet'));

    Object.entries(bets).forEach(([betKey, amount]) => {
      const cell = document.querySelector(`[data-bet="${betKey}"]`);
      if (!cell || amount <= 0) return;

      cell.classList.add('has-bet');
      const chipEl = document.createElement('span');
      chipEl.className = 'cell-bet';
      chipEl.textContent = `$${amount}`;
      cell.appendChild(chipEl);
    });

    document.getElementById('roulette-total-bet').textContent = String(totalBet());
  }

  function getWinningBets(number) {
    const winningBets = new Set([`straight_${number}`]);

    if (number === 0 || number === 37) return winningBets;

    winningBets.add(isRed(number) ? 'red' : 'black');
    winningBets.add(number % 2 === 0 ? 'even' : 'odd');
    winningBets.add(number >= 1 && number <= 18 ? 'low' : 'high');

    if (number <= 12) winningBets.add('dozen_1');
    else if (number <= 24) winningBets.add('dozen_2');
    else winningBets.add('dozen_3');

    const columnNumber = ((number - 1) % 3) + 1;
    winningBets.add(`column_${columnNumber}`);

    return winningBets;
  }

  function getPayoutMultiplier(betKey) {
    if (betKey.startsWith('straight_')) return 35;
    if (betKey.startsWith('dozen_') || betKey.startsWith('column_')) return 2;
    return 1;
  }

  function animateWheelSpin(winningIndex, winningNumber) {
    return new Promise((resolve) => {
      const rotor = document.getElementById('wheel-rotor');
      const ballTrack = document.getElementById('wheel-ball-track');
      const ball = ballTrack?.querySelector('.wheel-ball');
      const resultDisplay = document.getElementById('wheel-result-display');

      if (!rotor || !ballTrack || !ball || !resultDisplay) {
        resolve();
        return;
      }

      resultDisplay.textContent = '';
      resultDisplay.className = 'wheel-result-display';

      const pocketStep = getPocketStep();
      const wheelTurns = 4 + Math.floor(Math.random() * 3);
      const ballTurns = 7 + Math.floor(Math.random() * 4);
      const wheelDrift = Math.random() * 360;

      const wheelEndAngle = currentWheelRotation + (wheelTurns * 360) + wheelDrift;
      const requiredBallModulo = normalizeDegrees((winningIndex * pocketStep) + wheelEndAngle);
      const moduloDelta = normalizeDegrees(requiredBallModulo - currentBallRotation);
      const ballEndAngle = currentBallRotation - (ballTurns * 360) + moduloDelta;

      const spinDurationMs = 4200 + (Math.random() * 1300);
      const easing = 'cubic-bezier(0.17, 0.67, 0.12, 0.99)';

      rotor.style.transition = `transform ${spinDurationMs}ms ${easing}`;
      ballTrack.style.transition = `transform ${spinDurationMs}ms ${easing}`;

      rotor.style.transform = `rotate(${wheelEndAngle}deg)`;
      ballTrack.style.transform = `rotate(${ballEndAngle}deg)`;
      ball.classList.add('ball-spinning');

      setTimeout(() => {
        ball.classList.remove('ball-spinning');
        ball.classList.add('ball-landed');

        currentWheelRotation = normalizeDegrees(wheelEndAngle);
        currentBallRotation = normalizeDegrees(ballEndAngle);

        resultDisplay.textContent = formatNumber(winningNumber);
        resultDisplay.className = `wheel-result-display result-show result-${getColor(winningNumber)}`;

        setTimeout(() => {
          rotor.style.transition = 'none';
          ballTrack.style.transition = 'none';
          rotor.style.transform = `rotate(${currentWheelRotation}deg)`;
          ballTrack.style.transform = `rotate(${currentBallRotation}deg)`;
          ball.classList.remove('ball-landed');

          setTimeout(() => {
            rotor.style.transition = '';
            ballTrack.style.transition = '';
          }, 40);
        }, 400);

        resolve();
      }, spinDurationMs + 180);
    });
  }

  function renderHistory() {
    const historyEl = document.getElementById('roulette-history');
    const recent = history.slice(-MAX_HISTORY);
    historyEl.innerHTML = recent.map((number) => (
      `<span class="history-num h-${getColor(number)}">${formatNumber(number)}</span>`
    )).join('');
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
    document.querySelectorAll('.rb-cell').forEach((cell) => cell.classList.remove('winning-cell'));

    VegasAudio.SFX.rouletteSpin();

    const { wheelOrder } = getModel();
    const winningIndex = Math.floor(Math.random() * wheelOrder.length);
    const winningNumber = wheelOrder[winningIndex];

    await animateWheelSpin(winningIndex, winningNumber);
    VegasAudio.SFX.rouletteBall();

    const winningBetKeys = getWinningBets(winningNumber);
    let totalWin = 0;

    Object.entries(bets).forEach(([betKey, amount]) => {
      if (!winningBetKeys.has(betKey)) return;
      totalWin += amount * (getPayoutMultiplier(betKey) + 1);
    });

    winningBetKeys.forEach((betKey) => {
      const winningCell = document.querySelector(`[data-bet="${betKey}"]`);
      if (winningCell) winningCell.classList.add('winning-cell');
    });

    history.push(winningNumber);
    renderHistory();

    const resultEl = document.getElementById('roulette-result');
    const winColor = getColor(winningNumber).toUpperCase();
    const netResult = totalWin - totalBet();

    if (totalWin > 0) {
      resultEl.textContent = `${formatNumber(winningNumber)} ${winColor} — Win +$${netResult}`;
      resultEl.style.color = '#d4af37';
      window.VegasMain.adjustBalance(totalWin);
      VegasAudio.SFX.win();
    } else {
      resultEl.textContent = `${formatNumber(winningNumber)} ${winColor} — No win`;
      resultEl.style.color = '#ff6b6b';
      VegasAudio.SFX.lose();
    }

    window.VegasMain.updateBalanceDisplay();
    bets = {};
    updateBetChips();

    spinning = false;
    document.getElementById('roulette-spin').disabled = false;
  }

  function init(settings) {
    rouletteType = settings.rouletteType === 'american' ? 'american' : 'european';
    bets = {};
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

    document.querySelectorAll('#screen-roulette .chip-btn').forEach((btn) => {
      btn.onclick = () => {
        chipValue = parseInt(btn.dataset.value, 10);
        document.querySelectorAll('#screen-roulette .chip-btn').forEach((chipBtn) => chipBtn.classList.remove('active'));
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
      document.querySelectorAll('.rb-cell').forEach((cell) => cell.classList.remove('winning-cell'));
    };

    document.getElementById('roulette-spin').onclick = spinWheel;
  }

  window.VegasRoulette = { init };
})();
