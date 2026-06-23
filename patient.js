/* ═══════════════════════════════════════════════
   QUEUE CURE — PATIENT VIEW SCRIPT
═══════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  const heroTokenEl      = document.getElementById('heroCurrentToken');
  const heroPatientName  = document.getElementById('heroPatientName');
  const tokensAheadEl    = document.getElementById('tokensAhead');
  const estWaitEl        = document.getElementById('estWait');
  const totalWaitingEl   = document.getElementById('totalWaiting');
  const patientQueueList = document.getElementById('patientQueueList');
  const patientEmptyState= document.getElementById('patientEmptyState');
  const yourTurnAlert    = document.getElementById('yourTurnAlert');
  const alertSub         = document.getElementById('alertSub');
  const ringProgress     = document.getElementById('ringProgress');

  const RING_CIRC = 2 * Math.PI * 88; // 553

  let prevServingId = null;
  let hasNotified   = false;

  /* ── RENDER ── */
  function render() {
    const state = QueueCore.getState();
    const { patients, consultTime } = state;

    const serving  = patients.find(p => p.status === 'serving');
    const waiting  = patients.filter(p => p.status === 'waiting');
    const total    = patients.filter(p => p.status !== 'seen');

    // Hero token
    if (serving) {
      if (heroTokenEl.textContent !== serving.tokenDisplay) {
        animateValue(heroTokenEl, serving.tokenDisplay);
        heroPatientName.textContent = serving.name;
      }
      // Check if it's a new call
      if (prevServingId !== serving.id) {
        prevServingId = serving.id;
        hasNotified   = false;
        pulseHero();
      }
    } else {
      heroTokenEl.textContent  = '—';
      heroPatientName.textContent = waiting.length > 0
        ? 'Waiting to begin…'
        : 'Queue is empty';
      prevServingId = null;
    }

    // Ring progress: proportion seen / total
    const seen  = patients.filter(p => p.status === 'seen').length;
    const grand = patients.length;
    const frac  = grand > 0 ? (seen + (serving ? 1 : 0)) / grand : 0;
    ringProgress.style.strokeDashoffset = RING_CIRC * (1 - frac);

    // Info cards
    animateValue(tokensAheadEl, waiting.length);
    const estTotal = waiting.length * consultTime + (serving ? Math.round(consultTime * 0.5) : 0);
    estWaitEl.textContent = waiting.length === 0 ? '0 min' : formatTime(estTotal);
    animateValue(totalWaitingEl, waiting.length + (serving ? 1 : 0));

    // Queue visual list
    renderPatientList(patients, consultTime);

    // Your Turn alert (token #1 just got called, first in waiting who is now serving)
    // We don't track individual patient identity in this shared view,
    // so we show alert when queue goes from ≥1 waiting to a new serving
    yourTurnAlert.style.display = 'none';
  }

  function renderPatientList(patients, consultTime) {
    const visible = patients.filter(p => p.status !== 'seen' || patients.filter(x=>x.status!=='seen').length === 0);
    const all     = patients; // show all for context

    if (all.length === 0) {
      patientEmptyState.style.display = 'flex';
      patientQueueList.querySelectorAll('.patient-queue-item').forEach(el => el.remove());
      return;
    }

    patientEmptyState.style.display = 'none';

    let waitIdx = 0;
    const html = all.map(p => {
      let badge = '';
      if (p.status === 'serving') badge = '<span class="p-badge">In Room</span>';
      else if (p.status === 'waiting') { badge = '<span class="p-badge">Waiting</span>'; waitIdx++; }
      else badge = '<span class="p-badge">Seen</span>';

      return `
        <div class="patient-queue-item p-${p.status}">
          <div class="p-token">${p.tokenDisplay}</div>
          <div class="p-name">${escHtml(p.name)}${p.complaint ? ` <span style="font-size:11px;color:var(--text-muted)">· ${escHtml(p.complaint)}</span>` : ''}</div>
          ${badge}
        </div>
      `;
    }).join('');

    patientQueueList.innerHTML = html;
  }

  function pulseHero() {
    heroTokenEl.style.transform = 'scale(1.2)';
    heroTokenEl.style.textShadow = '0 0 60px rgba(0,255,222,0.9)';
    setTimeout(() => {
      heroTokenEl.style.transform = '';
      heroTokenEl.style.textShadow = '';
    }, 600);
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /* ── CROSS-TAB LIVE SYNC ── */
  QueueCore.onStateChange((newState) => {
    render();

    // Flash notification on call
    const serving = newState.patients.find(p => p.status === 'serving');
    if (serving && serving.id !== prevServingId) {
      flashUpdate();
    }
  });

  function flashUpdate() {
    document.body.style.transition = 'background 0.3s';
    document.body.style.background = 'rgba(0,210,180,0.05)';
    setTimeout(() => {
      document.body.style.background = '';
    }, 400);
  }

  /* ── COUNTDOWN TIMER for estimated wait ── */
  // Update the est wait display every 30 seconds live
  setInterval(() => render(), 30000);

  /* ── INIT ── */
  render();
});
