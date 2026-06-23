/* ═══════════════════════════════════════════════
   QUEUE CURE — CORE ENGINE
   Shared state via localStorage + storage events
   for real-time cross-tab sync
═══════════════════════════════════════════════ */

const QueueCore = (() => {
  const STORAGE_KEY = 'queuecure_state';

  const defaultState = () => ({
    patients: [],
    currentToken: null,
    nextTokenNum: 1,
    consultTime: 10,
    createdAt: new Date().toDateString(),
  });

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const state = JSON.parse(raw);
      // Reset if it's a new day
      if (state.createdAt !== new Date().toDateString()) {
        return defaultState();
      }
      return state;
    } catch {
      return defaultState();
    }
  }

  function save(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function getState() {
    return load();
  }

  function addPatient(name, age, gender, complaint) {
    const state = load();
    const token = state.nextTokenNum;
    const patient = {
      id: Date.now(),
      token,
      tokenDisplay: String(token).padStart(3, '0'),
      name: name.trim(),
      age: age || null,
      gender: gender || null,
      complaint: complaint.trim() || 'General',
      status: 'waiting', // waiting | serving | seen
      addedAt: Date.now(),
    };
    state.patients.push(patient);
    state.nextTokenNum++;
    save(state);
    return patient;
  }

  function callNext() {
    const state = load();
    // Mark current serving as seen
    state.patients = state.patients.map(p =>
      p.status === 'serving' ? { ...p, status: 'seen', seenAt: Date.now() } : p
    );
    // Find next waiting
    const next = state.patients.find(p => p.status === 'waiting');
    if (!next) {
      state.currentToken = null;
      save(state);
      return null;
    }
    state.patients = state.patients.map(p =>
      p.id === next.id ? { ...p, status: 'serving', calledAt: Date.now() } : p
    );
    state.currentToken = next.id;
    save(state);
    return next;
  }

  function setConsultTime(mins) {
    const state = load();
    state.consultTime = Math.max(1, Math.min(120, mins));
    save(state);
    return state.consultTime;
  }

  function resetDay() {
    const fresh = defaultState();
    save(fresh);
    return fresh;
  }

  function getWaitingPatients() {
    return load().patients.filter(p => p.status === 'waiting');
  }

  function getServingPatient() {
    return load().patients.find(p => p.status === 'serving') || null;
  }

  function getEstimatedWait(patientId) {
    const state = load();
    const waiting = state.patients.filter(p => p.status === 'waiting');
    const idx = waiting.findIndex(p => p.id === patientId);
    if (idx === -1) return null;
    // +1 because current serving patient also takes time
    return (idx + 1) * state.consultTime;
  }

  function getWaitAheadOf(patientId) {
    const state = load();
    const waiting = state.patients.filter(p => p.status === 'waiting');
    const idx = waiting.findIndex(p => p.id === patientId);
    return idx === -1 ? 0 : idx;
  }

  function onStateChange(callback) {
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        callback(load());
      }
    });
  }

  return {
    getState,
    addPatient,
    callNext,
    setConsultTime,
    resetDay,
    getWaitingPatients,
    getServingPatient,
    getEstimatedWait,
    getWaitAheadOf,
    onStateChange,
    load,
  };
})();

/* ── SHARED UTILITIES ── */

function formatTime(mins) {
  if (!mins || mins <= 0) return '—';
  if (mins < 60) return `~${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `~${h}h ${m}m` : `~${h}h`;
}

function animateValue(el, newVal) {
  if (!el) return;
  el.classList.remove('num-update');
  void el.offsetWidth;
  el.textContent = newVal;
  el.classList.add('num-update');
}

function showToast(msg, type = 'success', duration = 3000) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast toast-${type} show`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.className = 'toast';
  }, duration);
}

/* ── ANIMATED BACKGROUND CANVAS ── */
function initBgCanvas() {
  const canvas = document.getElementById('bgCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, nodes;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function makeNode() {
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.8 + 0.5,
      alpha: Math.random() * 0.5 + 0.2,
    };
  }

  resize();
  nodes = Array.from({ length: 60 }, makeNode);
  window.addEventListener('resize', resize);

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // Draw connections
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 130) {
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(0,210,180,${0.06 * (1 - dist / 130)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }
    // Draw nodes
    for (const n of nodes) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,210,180,${n.alpha * 0.5})`;
      ctx.fill();
      // Update position
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
    }
    requestAnimationFrame(draw);
  }

  draw();
}

/* ── CLOCK ── */
function initClock() {
  const el = document.getElementById('headerTime');
  if (!el) return;
  function tick() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    el.textContent = `${h}:${m}:${s}`;
  }
  tick();
  setInterval(tick, 1000);
}

// Run shared inits
document.addEventListener('DOMContentLoaded', () => {
  initBgCanvas();
  initClock();
});
