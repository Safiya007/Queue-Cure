/* ═══════════════════════════════════════════════
   QUEUE CURE — RECEPTIONIST SCRIPT
═══════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  /* ── DOM REFS ── */
  const patientNameEl   = document.getElementById('patientName');
  const patientAgeEl    = document.getElementById('patientAge');
  const patientGenderEl = document.getElementById('patientGender');
  const chiefComplaintEl= document.getElementById('chiefComplaint');
  const addPatientBtn   = document.getElementById('addPatientBtn');
  const callNextBtn     = document.getElementById('callNextBtn');
  const clearAllBtn     = document.getElementById('clearAllBtn');
  const queueList       = document.getElementById('queueList');
  const emptyState      = document.getElementById('emptyState');
  const totalCountEl    = document.getElementById('totalCount');
  const waitingCountEl  = document.getElementById('waitingCount');
  const seenCountEl     = document.getElementById('seenCount');
  const consultTimeEl   = document.getElementById('consultTime');
  const timeUpBtn       = document.getElementById('timeUp');
  const timeDownBtn     = document.getElementById('timeDown');
  const currentTokenNum = document.getElementById('currentTokenNum');
  const nowServingBanner= document.getElementById('nowServingBanner');
  const servingTokenEl  = document.getElementById('servingToken');
  const servingNameEl   = document.getElementById('servingName');
  const modalOverlay    = document.getElementById('modalOverlay');
  const modalCancel     = document.getElementById('modalCancel');
  const modalConfirm    = document.getElementById('modalConfirm');

  let pendingAction = null;

  /* ── RENDER ── */
  function render() {
    const state = QueueCore.getState();
    const { patients, consultTime } = state;

    // Stats
    const total   = patients.length;
    const waiting = patients.filter(p => p.status === 'waiting').length;
    const seen    = patients.filter(p => p.status === 'seen').length;
    const serving = patients.find(p => p.status === 'serving');

    animateValue(totalCountEl, total);
    animateValue(waitingCountEl, waiting);
    animateValue(seenCountEl, seen);
    animateValue(consultTimeEl, consultTime);

    // Current token display
    if (serving) {
      currentTokenNum.textContent = serving.tokenDisplay;
      nowServingBanner.style.display = 'flex';
      servingTokenEl.textContent = serving.tokenDisplay;
      servingNameEl.textContent = serving.name;
    } else {
      currentTokenNum.textContent = '—';
      nowServingBanner.style.display = 'none';
    }

    // Queue list
    if (patients.length === 0) {
      emptyState.style.display = 'flex';
      queueList.innerHTML = '';
    } else {
      emptyState.style.display = 'none';
      renderQueueList(patients, consultTime);
    }
  }

  function renderQueueList(patients, consultTime) {
    // Compute per-patient wait
    let waitCounter = 0;
    const currentServing = patients.find(p => p.status === 'serving');

    const html = patients.map((p) => {
      let waitText = '';
      let aheadText = '';
      if (p.status === 'waiting') {
        const waitMins = (waitCounter + (currentServing ? 1 : 0)) * consultTime;
        waitText = formatTime(waitMins > 0 ? waitMins : consultTime);
        aheadText = `${waitCounter} ahead`;
        waitCounter++;
      } else if (p.status === 'serving') {
        waitText = 'In consultation';
        aheadText = '';
      } else {
        waitText = 'Done';
        aheadText = '';
      }

      const badgeClass = p.status === 'waiting' ? 'badge-waiting'
                       : p.status === 'serving' ? 'badge-serving'
                       : 'badge-seen';
      const badgeText  = p.status === 'waiting' ? 'Waiting'
                       : p.status === 'serving' ? 'In Room'
                       : 'Seen';

      const meta = [
        p.age ? `${p.age}y` : null,
        p.gender || null,
        p.complaint || null,
      ].filter(Boolean).join(' · ');

      return `
        <div class="queue-item status-${p.status}" data-id="${p.id}">
          <div class="token-badge">${p.tokenDisplay}</div>
          <div class="patient-info">
            <div class="patient-name-text">${escHtml(p.name)}</div>
            <div class="patient-meta-text">${escHtml(meta)}</div>
          </div>
          <div class="wait-estimate">${waitText}</div>
          <div class="item-status-badge ${badgeClass}">${badgeText}</div>
        </div>
      `;
    }).join('');

    queueList.innerHTML = html;
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /* ── ADD PATIENT ── */
  addPatientBtn.addEventListener('click', () => {
    const name = patientNameEl.value.trim();
    if (!name) {
      patientNameEl.focus();
      patientNameEl.style.borderColor = 'var(--rose)';
      setTimeout(() => patientNameEl.style.borderColor = '', 1200);
      showToast('Please enter the patient\'s name', 'error');
      return;
    }

    const patient = QueueCore.addPatient(
      name,
      patientAgeEl.value,
      patientGenderEl.value,
      chiefComplaintEl.value
    );

    // Ripple effect on button
    ripple(addPatientBtn);

    showToast(`✓ Token #${patient.tokenDisplay} — ${patient.name} added`, 'success');

    // Clear form
    patientNameEl.value = '';
    patientAgeEl.value = '';
    patientGenderEl.value = '';
    chiefComplaintEl.value = '';
    patientNameEl.focus();

    render();
  });

  // Allow Enter key in name field
  patientNameEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addPatientBtn.click();
  });
  chiefComplaintEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addPatientBtn.click();
  });

  /* ── CALL NEXT ── */
  callNextBtn.addEventListener('click', () => {
    const state = QueueCore.getState();
    const waiting = state.patients.filter(p => p.status === 'waiting');

    if (waiting.length === 0) {
      showToast('No patients waiting in queue', 'info');
      shakeEl(callNextBtn);
      return;
    }

    const next = QueueCore.callNext();
    if (next) {
      ripple(callNextBtn);
      showToast(`📣 Calling Token #${next.tokenDisplay} — ${next.name}`, 'success');
      render();
    }
  });

  /* ── CONSULT TIME ── */
  timeUpBtn.addEventListener('click', () => {
    const state = QueueCore.getState();
    QueueCore.setConsultTime(state.consultTime + 5);
    render();
  });

  timeDownBtn.addEventListener('click', () => {
    const state = QueueCore.getState();
    QueueCore.setConsultTime(state.consultTime - 5);
    render();
  });

  /* ── CLEAR / RESET ── */
  clearAllBtn.addEventListener('click', () => {
    pendingAction = 'reset';
    modalOverlay.classList.add('open');
  });

  modalCancel.addEventListener('click', () => {
    modalOverlay.classList.remove('open');
    pendingAction = null;
  });

  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
      modalOverlay.classList.remove('open');
      pendingAction = null;
    }
  });

  modalConfirm.addEventListener('click', () => {
    modalOverlay.classList.remove('open');
    if (pendingAction === 'reset') {
      QueueCore.resetDay();
      showToast('Queue reset. New day started.', 'info');
      render();
    }
    pendingAction = null;
  });

  /* ── CROSS-TAB SYNC ── */
  QueueCore.onStateChange(() => render());

  /* ── MICRO-INTERACTIONS ── */
  function ripple(btn) {
    const r = document.createElement('span');
    r.style.cssText = `
      position:absolute; border-radius:50%;
      width:60px; height:60px;
      background:rgba(0,210,180,0.25);
      transform:scale(0); pointer-events:none;
      left:50%; top:50%; margin:-30px 0 0 -30px;
      animation: rippleAnim 0.6s ease-out forwards;
    `;
    if (!document.getElementById('rippleStyle')) {
      const s = document.createElement('style');
      s.id = 'rippleStyle';
      s.textContent = '@keyframes rippleAnim { to { transform:scale(4); opacity:0; } }';
      document.head.appendChild(s);
    }
    btn.style.position = 'relative';
    btn.appendChild(r);
    setTimeout(() => r.remove(), 700);
  }

  function shakeEl(el) {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = 'shakeIt 0.4s ease';
    if (!document.getElementById('shakeStyle')) {
      const s = document.createElement('style');
      s.id = 'shakeStyle';
      s.textContent = '@keyframes shakeIt { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-6px)} 40%{transform:translateX(6px)} 60%{transform:translateX(-4px)} 80%{transform:translateX(4px)} }';
      document.head.appendChild(s);
    }
    setTimeout(() => el.style.animation = '', 500);
  }

  /* ── AUTO-REFRESH every 10s for robustness ── */
  setInterval(render, 10000);

  /* ── INIT ── */
  render();
  patientNameEl.focus();
});
