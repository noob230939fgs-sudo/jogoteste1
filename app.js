// ============================================
// NOCTURNA - Vanilla JS Game Logic
// ============================================

import { DEFAULT_QUESTIONS, getDefaultQuestions } from './src/database/DefaultQuestions.js';

// ----- CONSTANTS -----
const STORAGE_KEY = 'nocturna_questions';
const DECK_VERSION_KEY = 'nocturna_deck_version';
const DECK_VERSION = 2; // v2: 111 default questions from src/database/DefaultQuestions.js
const SETTINGS_KEY = 'nocturna_settings';

const HOLD_TIME = 600;
const FLIP_DURATION = 450;
const COUNTDOWN_DURATION = 1000;

// ----- STATE -----
let questions = [];
let settings = { shuffleOnStart: true, vibrationEnabled: true };
let gameState = {
  sessionId: null,
  shuffledQuestions: [],
  currentIndex: 0,
  round: 1,
  state: 'READY', // READY, COUNTDOWN, WAITING_REVEAL, REVEALING, QUESTION_REVEALED, TRANSITIONING, FINISHED
  cardState: 'CLOSED'
};

let holdRafId = null;
let holdStartTime = 0;
let countdownTimer = null;
let revealTimer = null;
let transitionTimer = null;
let toastTimer = null;
let currentEditId = null;
let confirmCleanup = null;

// ----- DOM ELEMENTS -----
const screens = {
  menu: document.getElementById('screen-menu'),
  questions: document.getElementById('screen-questions'),
  addQuestion: document.getElementById('screen-add-question'),
  editQuestion: document.getElementById('screen-edit-question'),
  countdown: document.getElementById('screen-countdown'),
  game: document.getElementById('screen-game'),
  gameover: document.getElementById('screen-gameover')
};

const modals = {
  settings: document.getElementById('modal-settings'),
  confirm: document.getElementById('modal-confirm')
};

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

// ----- UTILITIES -----
function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return 'q-' + crypto.randomUUID().slice(0, 8);
  }
  return 'q-' + Math.random().toString(36).slice(2, 11);
}

function fisherYatesShuffle(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showToast(message, duration = 2600) {
  const toastEl = document.getElementById('toast');
  if (!toastEl) return;

  clearTimeout(toastTimer);
  toastEl.textContent = message;
  toastEl.hidden = false;

  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, duration);
}

function showScreen(screenName) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[screenName]?.classList.add('active');
  screens[screenName]?.scrollTo(0, 0);

  if (screenName === 'menu') {
    updateMenuCount();
  }
}

function showModal(modalName) {
  modals[modalName].hidden = false;
  modals[modalName]?.querySelector('button')?.focus();
}

function hideModal(modalName) {
  modals[modalName].hidden = true;
}

function openConfirmModal({ title, message, confirmLabel = 'Confirmar', onConfirm }) {
  if (confirmCleanup) {
    confirmCleanup();
  }

  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;

  const okBtn = document.getElementById('btn-confirm-ok');
  const cancelBtn = document.getElementById('btn-confirm-cancel');
  okBtn.textContent = confirmLabel;

  const cleanup = () => {
    hideModal('confirm');
    okBtn.removeEventListener('click', handleOk);
    cancelBtn.removeEventListener('click', cleanup);
    confirmCleanup = null;
  };

  const handleOk = () => {
    cleanup();
    onConfirm();
  };

  confirmCleanup = cleanup;
  okBtn.addEventListener('click', handleOk);
  cancelBtn.addEventListener('click', cleanup);
  showModal('confirm');
}

// ----- STORAGE -----
function loadQuestions() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const storedVersion = Number(localStorage.getItem(DECK_VERSION_KEY) || '0');

    if (stored && storedVersion === DECK_VERSION) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        questions = parsed;
        let dirty = false;

        // Add any newly introduced defaults without resurrecting soft-deleted ones (active: false)
        DEFAULT_QUESTIONS.forEach(dq => {
          if (!questions.some(q => q.id === dq.id)) {
            questions.push({ ...dq });
            dirty = true;
          }
        });

        if (dirty) {
          saveQuestions();
        }
        return;
      }
    }

    // First run or migration from legacy 26-question v1 deck -> preserve custom questions & seed exact 111 defaults
    let customQuestions = [];
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        customQuestions = parsed.filter(q => q && q.source === 'custom' && q.active !== false);
      }
    }

    questions = [...getDefaultQuestions(), ...customQuestions];
    saveQuestions();
    localStorage.setItem(DECK_VERSION_KEY, String(DECK_VERSION));
  } catch (e) {
    console.error('Failed to load questions:', e);
    questions = getDefaultQuestions();
  }
}

function saveQuestions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
    localStorage.setItem(DECK_VERSION_KEY, String(DECK_VERSION));
  } catch (e) {
    console.error('Failed to save questions:', e);
  }
}

function loadSettings() {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (stored) {
      settings = { ...settings, ...JSON.parse(stored) };
    }
    document.getElementById('setting-shuffle').checked = settings.shuffleOnStart;
    document.getElementById('setting-vibration').checked = settings.vibrationEnabled;
  } catch (e) {
    console.error('Failed to load settings:', e);
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings:', e);
  }
}

// ----- QUESTION MANAGEMENT -----
function getActiveQuestions() {
  return questions.filter(q => q.active !== false);
}

function updateMenuCount() {
  const activeCount = getActiveQuestions().length;
  const label = activeCount === 1 ? '1 CARTA PRONTA' : `${activeCount} CARTAS PRONTAS`;
  document.getElementById('menu-question-count').textContent = label;
}

function addQuestion(text) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('O texto da pergunta não pode estar vazio.');

  const newQuestion = {
    id: generateId(),
    text: trimmed,
    source: 'custom',
    active: true,
    modified: false,
    createdAt: new Date().toISOString()
  };

  questions.push(newQuestion);
  saveQuestions();
  updateMenuCount();
  return newQuestion;
}

function updateQuestion(id, text) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('O texto da pergunta não pode estar vazio.');

  const index = questions.findIndex(q => q.id === id);
  if (index === -1) throw new Error('Pergunta não encontrada.');

  questions[index] = {
    ...questions[index],
    text: trimmed,
    modified: true
  };
  saveQuestions();
  return questions[index];
}

function deleteQuestion(id) {
  const index = questions.findIndex(q => q.id === id);
  if (index === -1) return;

  if (questions[index].source === 'default') {
    // Soft-delete default questions so they stay removed across page reloads
    questions[index] = { ...questions[index], active: false };
  } else {
    questions.splice(index, 1);
  }

  saveQuestions();
  updateMenuCount();
}

function restoreDefaultQuestions() {
  questions = getDefaultQuestions();
  saveQuestions();
  updateMenuCount();
}

function renderQuestionsList() {
  const list = document.getElementById('questions-list');
  const countEl = document.getElementById('deck-count');
  const activeQuestions = getActiveQuestions();

  countEl.textContent = `${activeQuestions.length} pergunta${activeQuestions.length !== 1 ? 's' : ''}`;

  if (activeQuestions.length === 0) {
    list.innerHTML = `
      <div class="rounded-lg bg-surface-container border border-outline p-gutter-xl text-center flex flex-col items-center gap-gutter-md my-auto">
        <span class="material-symbols-outlined text-display-lg-mobile text-accent-pink" aria-hidden="true">style</span>
        <p class="font-body text-body-md text-on-surface-muted">Seu baralho está vazio. Adicione uma nova pergunta ou restaure as ${DEFAULT_QUESTIONS.length} cartas originais.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = activeQuestions.map(q => `
    <article class="rounded-md bg-surface-container border border-outline p-gutter-lg flex flex-col gap-gutter-md" data-id="${escapeHtml(q.id)}">
      <header class="flex items-center justify-between gap-gutter-sm">
        <span class="inline-flex items-center gap-gutter-xs font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full ${q.source === 'default' ? 'bg-primary-dark text-on-primary-dark border border-outline' : 'bg-primary/20 text-accent-pink border border-accent-pink/40'}">
          <span class="material-symbols-outlined text-label-sm" aria-hidden="true">${q.source === 'default' ? 'auto_awesome' : 'edit_note'}</span>
          ${q.source === 'default' ? 'Original' : 'Criada por você'}
        </span>
        <div class="flex items-center gap-gutter-xs">
          <button type="button" class="btn-edit inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-elevated text-on-surface active:scale-90 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-luminous" aria-label="Editar pergunta">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">edit</span>
          </button>
          <button type="button" class="btn-delete inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-elevated text-on-surface-muted active:scale-90 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error" aria-label="Excluir pergunta">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
          </button>
        </div>
      </header>
      <p class="font-body text-body-md text-on-surface">${escapeHtml(q.text)}</p>
    </article>
  `).join('');
}

// ----- GAME LOGIC -----
function clearGameTimers() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
  if (revealTimer) {
    clearTimeout(revealTimer);
    revealTimer = null;
  }
  if (transitionTimer) {
    clearTimeout(transitionTimer);
    transitionTimer = null;
  }
  cancelHold();
}

function startGame() {
  if (gameState.state === 'COUNTDOWN') return false;

  const activeQuestions = getActiveQuestions();
  if (activeQuestions.length === 0) {
    showToast('Nenhuma pergunta disponível. Adicione ou restaure perguntas primeiro.');
    return false;
  }

  clearGameTimers();

  gameState.sessionId = `session-${Date.now()}`;
  gameState.shuffledQuestions = settings.shuffleOnStart
    ? fisherYatesShuffle(activeQuestions)
    : [...activeQuestions];
  gameState.currentIndex = 0;
  gameState.round = 1;
  gameState.state = 'COUNTDOWN';
  gameState.cardState = 'CLOSED';

  showScreen('countdown');
  startCountdown();
  return true;
}

function startCountdown() {
  const numberEl = document.getElementById('countdown-number');
  let count = 3;

  function showNumber(n) {
    numberEl.textContent = n;
    numberEl.classList.remove('animate-pop');
    void numberEl.offsetWidth; // force reflow
    numberEl.classList.add('animate-pop');
  }

  showNumber(3);

  countdownTimer = setInterval(() => {
    count--;
    if (count > 0) {
      showNumber(count);
    } else {
      clearInterval(countdownTimer);
      countdownTimer = null;
      numberEl.classList.remove('animate-pop');
      enterGameScreen();
    }
  }, COUNTDOWN_DURATION);
}

function enterGameScreen() {
  gameState.state = 'WAITING_REVEAL';
  gameState.cardState = 'CLOSED';

  showScreen('game');
  updateGameUI();
  renderCurrentQuestion();
}

function updateGameUI() {
  const session = getSessionData();
  document.getElementById('round-label').textContent = `PERGUNTA #${session.round}`;
  document.getElementById('progress-label').textContent = `${session.round} de ${session.totalQuestions}`;

  const nextLabel = document.getElementById('btn-next-label');
  if (nextLabel) {
    nextLabel.textContent = session.round >= session.totalQuestions
      ? 'FINALIZAR PARTIDA'
      : 'PRÓXIMA PERGUNTA';
  }
}

function getSessionData() {
  const total = gameState.shuffledQuestions.length;
  const revealedBonus = gameState.state === 'QUESTION_REVEALED' ? 1 : 0;
  return {
    sessionId: gameState.sessionId,
    round: gameState.round,
    totalQuestions: total,
    answeredCount: Math.min(gameState.currentIndex + revealedBonus, total)
  };
}

function getCurrentQuestion() {
  if (gameState.currentIndex >= gameState.shuffledQuestions.length) return null;
  return gameState.shuffledQuestions[gameState.currentIndex];
}

function resetHoldVisuals() {
  const holdIndicator = document.getElementById('hold-indicator');
  const holdRing = document.getElementById('hold-ring');
  holdIndicator.classList.remove('active');
  holdRing.classList.remove('active');
  holdRing.style.setProperty('--progress', '0');
  holdIndicator.querySelector('span:last-child').textContent = 'Segure para desvirar';
}

function renderCurrentQuestion() {
  const question = getCurrentQuestion();
  if (!question) return;

  document.getElementById('question-text').textContent = question.text;
  document.getElementById('card-inner').classList.remove('flipped');
  resetHoldVisuals();
}

function startHold() {
  if (gameState.state !== 'WAITING_REVEAL' || gameState.cardState !== 'CLOSED') return;
  if (holdRafId !== null) return;

  const holdIndicator = document.getElementById('hold-indicator');
  const holdRing = document.getElementById('hold-ring');
  const holdText = holdIndicator.querySelector('span:last-child');

  holdStartTime = performance.now();
  holdIndicator.classList.add('active');
  holdRing.classList.add('active');
  holdRing.style.setProperty('--progress', '0');
  holdText.textContent = 'Solte para cancelar';

  const tick = (now) => {
    const elapsed = now - holdStartTime;
    const progress = Math.min(elapsed / HOLD_TIME, 1);
    holdRing.style.setProperty('--progress', progress.toFixed(4));

    if (progress >= 1) {
      holdRafId = null;
      revealCard();
      return;
    }
    holdRafId = requestAnimationFrame(tick);
  };

  holdRafId = requestAnimationFrame(tick);
}

function cancelHold() {
  if (holdRafId !== null) {
    cancelAnimationFrame(holdRafId);
    holdRafId = null;
  }
  resetHoldVisuals();
}

function revealCard() {
  if (gameState.state !== 'WAITING_REVEAL') return;

  cancelHold();
  gameState.state = 'REVEALING';
  gameState.cardState = 'REVEALING';

  if (settings.vibrationEnabled && navigator.vibrate) {
    navigator.vibrate(50);
  }

  document.getElementById('card-inner').classList.add('flipped');

  const duration = reducedMotionQuery.matches ? 0 : FLIP_DURATION;
  revealTimer = setTimeout(() => {
    revealTimer = null;
    if (gameState.state !== 'REVEALING') return;
    gameState.state = 'QUESTION_REVEALED';
    gameState.cardState = 'REVEALED';
  }, duration);
}

function initCardInteraction() {
  const cardBack = document.getElementById('card-back');
  const btnNext = document.getElementById('btn-next-question');

  // Pointer Events only on the card back so #btn-next-question on the front is never blocked on touch screens
  cardBack.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (gameState.state !== 'WAITING_REVEAL' || gameState.cardState !== 'CLOSED') return;
    e.preventDefault();
    startHold();
  });

  cardBack.addEventListener('pointerup', cancelHold);
  cardBack.addEventListener('pointerleave', cancelHold);
  cardBack.addEventListener('pointercancel', cancelHold);
  cardBack.addEventListener('contextmenu', (e) => e.preventDefault());

  // Keyboard accessibility for revealing the card
  cardBack.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      revealCard();
    }
  });

  btnNext.addEventListener('click', () => nextRound());
}

function nextRound() {
  if (gameState.state !== 'QUESTION_REVEALED') return;

  gameState.currentIndex++;

  if (gameState.currentIndex >= gameState.shuffledQuestions.length) {
    endGame();
    return;
  }

  gameState.round++;
  gameState.state = 'TRANSITIONING';
  gameState.cardState = 'CLOSED';

  updateGameUI();
  resetHoldVisuals();

  // Flip card back to face-down first, then swap text once front face is past 90deg (no spoiler flash)
  document.getElementById('card-inner').classList.remove('flipped');

  const swapDelay = reducedMotionQuery.matches ? 0 : Math.ceil(FLIP_DURATION / 2);
  transitionTimer = setTimeout(() => {
    transitionTimer = null;
    if (gameState.state !== 'TRANSITIONING') return;
    const nextQuestion = getCurrentQuestion();
    if (nextQuestion) {
      document.getElementById('question-text').textContent = nextQuestion.text;
    }
    gameState.state = 'WAITING_REVEAL';
  }, swapDelay);
}

function endGame() {
  clearGameTimers();
  gameState.state = 'FINISHED';
  gameState.cardState = 'CLOSED';

  const session = getSessionData();
  document.getElementById('gameover-count').textContent =
    `Você respondeu ${session.answeredCount} pergunta${session.answeredCount !== 1 ? 's' : ''}.`;

  showScreen('gameover');
}

function resetGame() {
  clearGameTimers();
  gameState = {
    sessionId: null,
    shuffledQuestions: [],
    currentIndex: 0,
    round: 1,
    state: 'READY',
    cardState: 'CLOSED'
  };
  document.getElementById('card-inner')?.classList.remove('flipped');
}

// ----- UI HANDLERS -----
function openEditQuestion(id) {
  currentEditId = id;
  const question = questions.find(q => q.id === id);
  if (!question) return;

  document.getElementById('edit-input').value = question.text;
  document.getElementById('edit-counter').textContent = `${question.text.length} / 180`;
  showScreen('editQuestion');
}

function confirmDelete(id) {
  openConfirmModal({
    title: 'Excluir pergunta?',
    message: 'Esta carta será removida do seu baralho atual.',
    confirmLabel: 'Excluir',
    onConfirm: () => {
      deleteQuestion(id);
      renderQuestionsList();
      showToast('Pergunta removida do baralho.');
    }
  });
}

function confirmRestore() {
  openConfirmModal({
    title: 'Restaurar baralho original?',
    message: `Isso apagará suas perguntas personalizadas e restaurará as ${DEFAULT_QUESTIONS.length} cartas originais.`,
    confirmLabel: 'Restaurar',
    onConfirm: () => {
      restoreDefaultQuestions();
      renderQuestionsList();
      showToast(`${DEFAULT_QUESTIONS.length} perguntas originais restauradas.`);
    }
  });
}

// ----- EVENT LISTENERS -----
function initEventListeners() {
  // Menu
  document.getElementById('btn-play').addEventListener('click', () => startGame());
  document.getElementById('btn-questions').addEventListener('click', () => {
    renderQuestionsList();
    showScreen('questions');
  });
  document.getElementById('btn-settings-menu').addEventListener('click', () => showModal('settings'));

  // Settings Modal
  document.getElementById('btn-close-settings').addEventListener('click', () => hideModal('settings'));
  document.getElementById('btn-save-settings').addEventListener('click', () => hideModal('settings'));
  document.getElementById('setting-shuffle').addEventListener('change', (e) => {
    settings.shuffleOnStart = e.target.checked;
    saveSettings();
  });
  document.getElementById('setting-vibration').addEventListener('change', (e) => {
    settings.vibrationEnabled = e.target.checked;
    saveSettings();
  });
  modals.settings.addEventListener('click', (e) => {
    if (e.target === modals.settings) hideModal('settings');
  });

  // Hide APK download option when already running inside the installed Android app
  const apkSection = document.getElementById('setting-apk-section');
  const apkDownloadBtn = document.getElementById('btn-download-apk');
  if (apkSection && window.Capacitor?.isNativePlatform?.()) {
    apkSection.hidden = true;
  }
  apkDownloadBtn?.addEventListener('click', () => {
    showToast('Iniciando download do NOCTURNA.apk...');
  });

  // Questions Screen (delegated edit/delete listeners)
  document.getElementById('btn-back-menu').addEventListener('click', () => showScreen('menu'));
  document.getElementById('btn-add-question').addEventListener('click', () => {
    document.getElementById('question-input').value = '';
    document.getElementById('char-counter').textContent = '0 / 180';
    showScreen('addQuestion');
  });
  document.getElementById('btn-restore').addEventListener('click', confirmRestore);
  document.getElementById('questions-list').addEventListener('click', (e) => {
    const editBtn = e.target.closest('.btn-edit');
    if (editBtn) {
      const article = editBtn.closest('article');
      if (article?.dataset.id) openEditQuestion(article.dataset.id);
      return;
    }

    const deleteBtn = e.target.closest('.btn-delete');
    if (deleteBtn) {
      const article = deleteBtn.closest('article');
      if (article?.dataset.id) confirmDelete(article.dataset.id);
    }
  });

  // Add Question
  document.getElementById('btn-back-questions').addEventListener('click', () => showScreen('questions'));
  document.getElementById('btn-cancel-add').addEventListener('click', () => showScreen('questions'));
  document.getElementById('question-input').addEventListener('input', (e) => {
    document.getElementById('char-counter').textContent = `${e.target.value.length} / 180`;
  });
  document.getElementById('new-question-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = document.getElementById('question-input').value.trim();
    if (!text) {
      showToast('Escreva o texto da pergunta antes de salvar.');
      return;
    }
    try {
      addQuestion(text);
      renderQuestionsList();
      showScreen('questions');
      showToast('Pergunta adicionada ao baralho.');
    } catch (err) {
      showToast(err.message);
    }
  });

  // Edit Question
  document.getElementById('btn-back-questions-edit').addEventListener('click', () => showScreen('questions'));
  document.getElementById('btn-cancel-edit').addEventListener('click', () => showScreen('questions'));
  document.getElementById('edit-input').addEventListener('input', (e) => {
    document.getElementById('edit-counter').textContent = `${e.target.value.length} / 180`;
  });
  document.getElementById('edit-question-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = document.getElementById('edit-input').value.trim();
    if (!text || !currentEditId) {
      showToast('Escreva o texto da pergunta antes de salvar.');
      return;
    }
    try {
      updateQuestion(currentEditId, text);
      renderQuestionsList();
      showScreen('questions');
      showToast('Alterações salvas.');
    } catch (err) {
      showToast(err.message);
    }
  });

  // Game Screen
  initCardInteraction();
  document.getElementById('btn-back-game').addEventListener('click', () => {
    openConfirmModal({
      title: 'Sair da partida?',
      message: 'O progresso da rodada atual será perdido.',
      confirmLabel: 'Sair',
      onConfirm: () => {
        resetGame();
        showScreen('menu');
      }
    });
  });
  document.getElementById('btn-pause-game').addEventListener('click', () => showModal('settings'));

  // Game Over
  document.getElementById('btn-play-again').addEventListener('click', () => {
    resetGame();
    startGame();
  });
  document.getElementById('btn-menu-gameover').addEventListener('click', () => {
    resetGame();
    showScreen('menu');
  });

  // Confirm Modal backdrop
  modals.confirm.addEventListener('click', (e) => {
    if (e.target === modals.confirm && confirmCleanup) {
      confirmCleanup();
    }
  });

  // Global Escape handler for modals
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!modals.confirm.hidden && confirmCleanup) {
      confirmCleanup();
    } else if (!modals.settings.hidden) {
      hideModal('settings');
    }
  });
}

// ----- INIT -----
function init() {
  loadQuestions();
  loadSettings();
  initEventListeners();
  updateMenuCount();
  showScreen('menu');
}

document.addEventListener('DOMContentLoaded', init);

// Cancel any active hold if the user switches tabs/apps
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelHold();
  }
});
