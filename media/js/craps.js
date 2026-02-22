// ========================================
// LAS VEGAS GAMES - CRAPS
// Casino Dice Game
// ========================================

(function() {
  'use strict';

  // --- Constants ---
  const POINT_NUMBERS = [4, 5, 6, 8, 9, 10];
  const FIELD_NUMBERS = [2, 3, 4, 9, 10, 11, 12];

  // --- State ---
  let phase = 'betting'; // 'betting', 'comeout', 'point'
  let point = null;
  let bets = {};
  let chipValue = 5;
  let rolling = false;
  let dice = [1, 1];

  // Bet types and payouts
  const BET_TYPES = {
    pass:       { label: 'Pass Line',    min: 5 },
    dontpass:   { label: "Don't Pass",   min: 5 },
    field:      { label: 'Field',        min: 5 },
    come:       { label: 'Come',         min: 5 },
    dontcome:   { label: "Don't Come",   min: 5 },
    any7:       { label: 'Any 7',        min: 5 },
    anycraps:   { label: 'Any Craps',    min: 5 },
    place4:     { label: 'Place 4',      min: 5 },
    place5:     { label: 'Place 5',      min: 5 },
    place6:     { label: 'Place 6',      min: 5 },
    place8:     { label: 'Place 8',      min: 5 },
    place9:     { label: 'Place 9',      min: 5 },
    place10:    { label: 'Place 10',     min: 5 },
  };

  function totalBets() {
    return Object.values(bets).reduce((s, v) => s + v, 0);
  }

  function addBet(type) {
    if (rolling) return;
    // Pass/Don't Pass only during betting/comeout, Come/Don't Come only during point
    if ((type === 'pass' || type === 'dontpass') && phase === 'point') return;
    if ((type === 'come' || type === 'dontcome') && phase !== 'point') return;
    // Place bets only during point phase
    if (type.startsWith('place') && phase !== 'point') return;

    if (chipValue > window.VegasMain.getBalance()) return;

    bets[type] = (bets[type] || 0) + chipValue;
    window.VegasMain.adjustBalance(-chipValue);
    VegasAudio.SFX.chipPlace();
    renderBets();
    updateUI();
  }

  function clearBets() {
    if (rolling) return;
    if (phase === 'point') return; // Can't clear bets during point phase
    const refund = totalBets();
    if (refund > 0) {
      window.VegasMain.adjustBalance(refund);
    }
    bets = {};
    renderBets();
    updateUI();
  }

  function rollDice() {
    return [
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1
    ];
  }

  function diceTotal(d) {
    return d[0] + d[1];
  }

  function getDiceFace(val) {
    const faces = ['', '\u2680', '\u2681', '\u2682', '\u2683', '\u2684', '\u2685'];
    return faces[val] || '';
  }

  async function roll() {
    if (rolling) return;

    // Need at least a pass or don't pass bet to start come-out
    if (phase === 'betting') {
      if (!bets.pass && !bets.dontpass) {
        setStatus('Place a Pass or Don\'t Pass bet to start!');
        return;
      }
      phase = 'comeout';
    }

    rolling = true;
    updateUI();

    // Animate dice
    const diceEl1 = document.getElementById('craps-die-1');
    const diceEl2 = document.getElementById('craps-die-2');
    diceEl1.classList.add('dice-rolling');
    diceEl2.classList.add('dice-rolling');

    VegasAudio.SFX.rouletteSpin();

    // Quick animation
    for (let i = 0; i < 10; i++) {
      const temp = rollDice();
      diceEl1.textContent = getDiceFace(temp[0]);
      diceEl2.textContent = getDiceFace(temp[1]);
      await delay(80);
    }

    dice = rollDice();
    diceEl1.textContent = getDiceFace(dice[0]);
    diceEl2.textContent = getDiceFace(dice[1]);
    diceEl1.classList.remove('dice-rolling');
    diceEl2.classList.remove('dice-rolling');

    VegasAudio.SFX.rouletteBall();
    await delay(400);

    const total = diceTotal(dice);
    resolveBets(total);
    rolling = false;
    updateUI();
  }

  function resolveBets(total) {
    let totalWin = 0;
    let totalLoss = 0;
    const results = [];

    if (phase === 'comeout') {
      // --- COME-OUT ROLL ---
      if (total === 7 || total === 11) {
        // Natural
        if (bets.pass) {
          const win = bets.pass * 2;
          totalWin += win;
          results.push(`Pass Line wins! +$${bets.pass}`);
          delete bets.pass;
        }
        if (bets.dontpass) {
          totalLoss += bets.dontpass;
          results.push(`Don't Pass loses -$${bets.dontpass}`);
          delete bets.dontpass;
        }
        phase = 'betting';
      } else if (total === 2 || total === 3 || total === 12) {
        // Craps
        if (bets.pass) {
          totalLoss += bets.pass;
          results.push(`Pass Line craps out -$${bets.pass}`);
          delete bets.pass;
        }
        if (bets.dontpass) {
          if (total === 12) {
            // Push on 12 for don't pass
            totalWin += bets.dontpass;
            results.push(`Don't Pass pushes (12)`);
            delete bets.dontpass;
          } else {
            const win = bets.dontpass * 2;
            totalWin += win;
            results.push(`Don't Pass wins! +$${bets.dontpass}`);
            delete bets.dontpass;
          }
        }
        phase = 'betting';
      } else {
        // Point established
        point = total;
        phase = 'point';
        results.push(`Point is ${point}!`);
      }
    } else if (phase === 'point') {
      // --- POINT PHASE ---
      if (total === point) {
        // Point hit!
        if (bets.pass) {
          const win = bets.pass * 2;
          totalWin += win;
          results.push(`Point hit! Pass Line wins +$${bets.pass}`);
          delete bets.pass;
        }
        if (bets.dontpass) {
          totalLoss += bets.dontpass;
          results.push(`Don't Pass loses -$${bets.dontpass}`);
          delete bets.dontpass;
        }
        point = null;
        phase = 'betting';
      } else if (total === 7) {
        // Seven-out
        if (bets.pass) {
          totalLoss += bets.pass;
          results.push(`Seven out! Pass Line loses -$${bets.pass}`);
          delete bets.pass;
        }
        if (bets.dontpass) {
          const win = bets.dontpass * 2;
          totalWin += win;
          results.push(`Seven out! Don't Pass wins +$${bets.dontpass}`);
          delete bets.dontpass;
        }
        // Place bets lose on 7
        for (const num of POINT_NUMBERS) {
          const key = 'place' + num;
          if (bets[key]) {
            totalLoss += bets[key];
            results.push(`Place ${num} loses -$${bets[key]}`);
            delete bets[key];
          }
        }
        point = null;
        phase = 'betting';
      }

      // Resolve Come/Don't Come (simplified: one-roll resolution)
      if (bets.come) {
        if (total === 7 || total === 11) {
          totalWin += bets.come * 2;
          results.push(`Come wins! +$${bets.come}`);
        } else if (total === 2 || total === 3 || total === 12) {
          totalLoss += bets.come;
          results.push(`Come loses -$${bets.come}`);
        } else {
          // Moves to number - simplified: pays if hit before 7
          totalWin += bets.come; // return bet, it stays for next roll conceptually
          results.push(`Come moves to ${total}`);
        }
        delete bets.come;
      }

      if (bets.dontcome) {
        if (total === 2 || total === 3) {
          totalWin += bets.dontcome * 2;
          results.push(`Don't Come wins! +$${bets.dontcome}`);
        } else if (total === 7 || total === 11) {
          totalLoss += bets.dontcome;
          results.push(`Don't Come loses -$${bets.dontcome}`);
        } else if (total === 12) {
          totalWin += bets.dontcome;
          results.push(`Don't Come pushes (12)`);
        } else {
          totalWin += bets.dontcome;
          results.push(`Don't Come moves to ${total}`);
        }
        delete bets.dontcome;
      }

      // Place bets resolve on their number
      for (const num of POINT_NUMBERS) {
        const key = 'place' + num;
        if (bets[key] && total === num && total !== 7) {
          const payout = getPlacePayout(num, bets[key]);
          totalWin += bets[key] + payout;
          results.push(`Place ${num} hits! +$${payout}`);
          delete bets[key];
        }
      }
    }

    // --- ONE-ROLL BETS (resolve every roll) ---
    if (bets.field) {
      if (FIELD_NUMBERS.includes(total)) {
        let mult = 1;
        if (total === 2) mult = 2;
        if (total === 12) mult = 3;
        const payout = bets.field * mult;
        totalWin += bets.field + payout;
        results.push(`Field wins! +$${payout}`);
      } else {
        totalLoss += bets.field;
        results.push(`Field loses -$${bets.field}`);
      }
      delete bets.field;
    }

    if (bets.any7) {
      if (total === 7) {
        const payout = bets.any7 * 4;
        totalWin += bets.any7 + payout;
        results.push(`Any 7 wins! +$${payout}`);
      } else {
        totalLoss += bets.any7;
        results.push(`Any 7 loses -$${bets.any7}`);
      }
      delete bets.any7;
    }

    if (bets.anycraps) {
      if (total === 2 || total === 3 || total === 12) {
        const payout = bets.anycraps * 7;
        totalWin += bets.anycraps + payout;
        results.push(`Any Craps wins! +$${payout}`);
      } else {
        totalLoss += bets.anycraps;
        results.push(`Any Craps loses -$${bets.anycraps}`);
      }
      delete bets.anycraps;
    }

    // Apply winnings
    if (totalWin > 0) {
      window.VegasMain.adjustBalance(totalWin);
      if (totalWin >= 500) {
        VegasAudio.SFX.bigWin();
      } else {
        VegasAudio.SFX.win();
      }
    } else if (totalLoss > 0 && totalWin === 0) {
      VegasAudio.SFX.lose();
    }

    // Status message
    const rollMsg = `Rolled ${total} (${getDiceFace(dice[0])} ${getDiceFace(dice[1])})`;
    if (results.length > 0) {
      setStatus(rollMsg + ' — ' + results.join('. '));
    } else {
      setStatus(rollMsg + (point ? ` — Point is ${point}` : ''));
    }

    renderBets();
    window.VegasMain.updateBalanceDisplay();
  }

  function getPlacePayout(num, bet) {
    // Place bet payouts
    switch (num) {
      case 4: case 10: return Math.floor(bet * 9 / 5);  // 9:5
      case 5: case 9:  return Math.floor(bet * 7 / 5);  // 7:5
      case 6: case 8:  return Math.floor(bet * 7 / 6);  // 7:6
      default: return bet;
    }
  }

  function setStatus(msg) {
    document.getElementById('craps-status').textContent = msg;
  }

  function renderBets() {
    // Update bet amounts on the board
    for (const type of Object.keys(BET_TYPES)) {
      const el = document.getElementById('craps-bet-' + type);
      if (el) {
        const amt = bets[type] || 0;
        const badge = el.querySelector('.craps-bet-amt');
        if (badge) {
          badge.textContent = amt > 0 ? '$' + amt : '';
          badge.style.display = amt > 0 ? 'block' : 'none';
        }
      }
    }
  }

  function updateUI() {
    const rollBtn = document.getElementById('craps-roll');
    const clearBtn = document.getElementById('craps-clear');

    rollBtn.disabled = rolling;
    clearBtn.disabled = rolling || phase === 'point';

    // Update point display
    const pointEl = document.getElementById('craps-point');
    if (point) {
      pointEl.textContent = 'POINT: ' + point;
      pointEl.classList.add('point-on');
    } else {
      pointEl.textContent = phase === 'comeout' ? 'COME OUT ROLL' : 'OFF';
      pointEl.classList.remove('point-on');
    }

    // Update phase display
    const phaseEl = document.getElementById('craps-phase');
    if (phaseEl) {
      if (phase === 'betting') phaseEl.textContent = 'Place your bets';
      else if (phase === 'comeout') phaseEl.textContent = 'Come-out roll';
      else phaseEl.textContent = 'Point: ' + point;
    }

    // Enable/disable bet zones based on phase
    document.querySelectorAll('.craps-zone').forEach(zone => {
      const type = zone.dataset.bet;
      if (!type) return;
      let enabled = true;
      if ((type === 'pass' || type === 'dontpass') && phase === 'point') enabled = false;
      if ((type === 'come' || type === 'dontcome') && phase !== 'point') enabled = false;
      if (type.startsWith('place') && phase !== 'point') enabled = false;
      zone.classList.toggle('zone-disabled', !enabled);
    });

    window.VegasMain.updateBalanceDisplay();
  }

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function init() {
    phase = 'betting';
    point = null;
    bets = {};
    chipValue = 5;
    dice = [1, 1];
    rolling = false;

    const diceEl1 = document.getElementById('craps-die-1');
    const diceEl2 = document.getElementById('craps-die-2');
    diceEl1.textContent = getDiceFace(1);
    diceEl2.textContent = getDiceFace(1);

    document.getElementById('craps-status').textContent = '';

    // Chip selector
    document.querySelectorAll('#screen-craps .chip-btn').forEach(btn => {
      btn.onclick = () => {
        chipValue = parseInt(btn.dataset.value);
        document.querySelectorAll('#screen-craps .chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        VegasAudio.SFX.chipPlace();
      };
    });

    // Bet zones
    document.querySelectorAll('.craps-zone').forEach(zone => {
      zone.onclick = () => {
        const type = zone.dataset.bet;
        if (type) addBet(type);
      };
    });

    document.getElementById('craps-roll').onclick = roll;
    document.getElementById('craps-clear').onclick = clearBets;

    renderBets();
    updateUI();
  }

  window.VegasCraps = { init };
})();
