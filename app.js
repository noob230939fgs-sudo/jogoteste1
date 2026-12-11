// ============================================
// NOCTURNA - Vanilla JS Game Logic
// ============================================

// ----- CONSTANTS -----
const STORAGE_KEY = 'nocturna_questions';
const SETTINGS_KEY = 'nocturna_settings';
const DEFAULT_QUESTIONS = [
  { id: 'q-001', text: 'Qual é seu maior sonho?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-002', text: 'Se pudesse jantar com qualquer pessoa, viva ou morta, quem seria?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-003', text: 'Qual superpoder você escolheria?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-004', text: 'Qual foi o melhor conselho que já recebeu?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-005', text: 'Se ganhasse na loteria, qual a primeira coisa que faria?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-006', text: 'Qual lugar do mundo você mais gostaria de conhecer?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-007', text: 'Qual livro ou filme mudou sua forma de pensar?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-008', text: 'Se pudesse voltar no tempo, qual conselho daria para seu eu mais novo?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-009', text: 'Qual sua maior conquista até hoje?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-010', text: 'O que te faz sorrir mesmo nos piores dias?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-011', text: 'Se pudesse dominar qualquer habilidade instantaneamente, qual seria?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() },
  { id: 'q-012', text: 'Qual memória da infância você mais valoriza?', source: 'default', active: true, modified: false, createdAt: new Date().toISOString() }
];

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
  state: 'READY', // READY, COUNTDOWN, WAITING_REVEAL, REVEALING, QUESTION_REVEALED, FINISHED
  cardState: 'CLOSED'
};
let holdTimer = null;
let holdStartTime = 0;
let currentEditId = null;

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

// ----- UTILITIES -----
function generateId() {
  return 'q-' + Math.random().toString(36).substr(2, 9);
}

function fisherYatesShuffle(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function showScreen(screenName) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[screenName]?.classList.add('active');
}

function showModal(modalName) {
  modals[modalName].hidden = false;
}

function hideModal(modalName) {
  modals[modalName].hidden = true;
}

// ----- STORAGE -----
function loadQuestions() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      questions = JSON.parse(stored);
      // Ensure defaults exist
      DEFAULT_QUESTIONS.forEach(dq => {
        if (!questions.find(q => q.id === dq.id)) {
          questions.push({ ...dq });
        }
      });
    } else {
      questions = DEFAULT_QUESTIONS.map(q => ({ ...q }));
      saveQuestions();
    }
  } catch (e) {
    console.error('Failed to load questions:', e);
    questions = DEFAULT_QUESTIONS.map(q => ({ ...q }));
  }
}

function saveQuestions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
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
    // Apply to UI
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
  return questions.filter(q => q.active);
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
  questions = questions.filter(q => q.id !== id);
  saveQuestions();
}

function restoreDefaultQuestions() {
  const customIds = questions.filter(q => q.source === 'custom').map(q => q.id);
  questions = questions.filter(q => q.source === 'default');

  // Reset modified defaults
  questions = questions.map(q => {
    const original = DEFAULT_QUESTIONS.find(dq => dq.id === q.id);
    return original ? { ...original } : q;
  });

  // Add back any defaults that were deleted
  DEFAULT_QUESTIONS.forEach(dq => {
    if (!questions.find(q => q.id === dq.id)) {
      questions.push({ ...dq });
    }
  });

  saveQuestions();
}

function renderQuestionsList() {
  const list = document.getElementById('questions-list');
  const countEl = document.getElementById('deck-count');

  list.innerHTML = questions.map(q => `
    <article class="rounded-md bg-surface-container border border-outline p-gutter-lg flex flex-col gap-gutter-md" data-id="${q.id}">
      <header class="flex items-center justify-between gap-gutter-sm">
        <span class="inline-flex items-center gap-gutter-xs font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full ${q.source === 'default' ? 'bg-primary-dark text-on-primary-dark border border-outline' : 'bg-primary/20 text-accent-pink border border-accent-pink/40'}">
          <span class="material-symbols-outlined text-label-sm">${q.source === 'default' ? 'auto_awesome' : 'edit_note'}</span>
          ${q.source === 'default' ? 'Original' : 'Criada por você'}
        </span>
        <div class="flex items-center gap-gutter-xs">
          <button class="btn-edit inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-elevated text-on-surface active:scale-90 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-luminous" aria-label="Editar pergunta">
            <span class="material-symbols-outlined text-title-md">edit</span>
          </button>
          <button class="btn-delete inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-elevated text-on-surface-muted active:scale-90 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error" aria-label="Excluir pergunta">
            <span class="material-symbols-outlined text-title-md">delete</span>
          </button>
        </div>
      </header>
      <p class="font-body text-body-md text-on-surface">${escapeHtml(q.text)}</p>
    </article>
  `).join('');

  countEl.textContent = `${questions.length} pergunta${questions.length !== 1 ? 's' : ''}`;

  // Bind events
  list.querySelectorAll('.btn-edit').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const article = e.target.closest('article');
      openEditQuestion(article.dataset.id);
    });
  });

  list.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const article = e.target.closest('article');
      confirmDelete(article.dataset.id);
    });
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ----- GAME LOGIC -----
function startGame() {
  const activeQuestions = getActiveQuestions();
  if (activeQuestions.length === 0) {
    alert('Nenhuma pergunta disponível. Adicione perguntas primeiro.');
    return false;
  }

  gameState.sessionId = `session-${Date.now()}`;
  gameState.shuffledQuestions = settings.shuffleOnStart
    ? fisherYatesShuffle(activeQuestions)
    : activeQuestions;
  gameState.currentIndex = 0;
  gameState.round = 1;
  gameState.state = 'WAITING_REVEAL';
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
    numberEl.style.opacity = '0';
    numberEl.style.transform = 'scale(0.5)';
    // Force reflow
    numberEl.offsetHeight;
    numberEl.style.animation = 'countdown-pop 1s ease-out forwards';
  }

  showNumber(3);

  const timer = setInterval(() => {
    count--;
    if (count > 0) {
      showNumber(count);
    } else {
      clearInterval(timer);
      numberEl.style.animation = '';
      enterGameScreen();
    }
  }, COUNTDOWN_DURATION);
}

function enterGameScreen() {
  showScreen('game');
  updateGameUI();
  renderCurrentQuestion();
  setupCardInteraction();
}

function updateGameUI() {
  const session = getSessionData();
  document.getElementById('round-label').textContent = `PERGUNTA #${session.round}`;
  document.getElementById('progress-label').textContent = `${session.round} de ${session.totalQuestions}`;
}

function getSessionData() {
  return {
    sessionId: gameState.sessionId,
    round: gameState.round,
    totalQuestions: gameState.shuffledQuestions.length,
    answeredCount: gameState.currentIndex + (gameState.state === 'QUESTION_REVEALED' || gameState.state === 'FINISHED' ? 1 : 0)
  };
}

function getCurrentQuestion() {
  if (gameState.currentIndex >= gameState.shuffledQuestions.length) return null;
  return gameState.shuffledQuestions[gameState.currentIndex];
}

function renderCurrentQuestion() {
  const question = getCurrentQuestion();
  if (!question) return;

  const questionText = document.getElementById('question-text');
  questionText.textContent = question.text;

  // Reset card to back side
  const cardInner = document.getElementById('card-inner');
  cardInner.classList.remove('flipped');

  // Reset hold indicator
  const holdIndicator = document.getElementById('hold-indicator');
  const holdRing = document.getElementById('hold-ring');
  holdIndicator.classList.remove('active');
  holdRing.classList.remove('active');
  holdIndicator.querySelector('span:last-child').textContent = 'Segure para desvirar';
}

function setupCardInteraction() {
  const cardInner = document.getElementById('card-inner');
  const holdIndicator = document.getElementById('hold-indicator');
  const holdRing = document.getElementById('hold-ring');
  const holdText = holdIndicator.querySelector('span:last-child');
  const btnNext = document.getElementById('btn-next-question');

  // Remove old listeners
  cardInner.replaceWith(cardInner.cloneNode(true));
  const newCardInner = document.getElementById('card-inner');

  let holdInterval = null;

  function startHold() {
    if (gameState.state !== 'WAITING_REVEAL' || gameState.cardState !== 'CLOSED') return;
    holdStartTime = Date.now();
    holdIndicator.classList.add('active');
    holdRing.classList.add('active');
    holdText.textContent = 'Solte para cancelar';

    holdInterval = setInterval(() => {
      const elapsed = Date.now() - holdStartTime;
      const progress = Math.min(elapsed / HOLD_TIME, 1);
      holdRing.style.setProperty('--progress', progress);
      if (progress >= 1) {
        clearInterval(holdInterval);
        revealCard();
      }
    }, 50);
  }

  function cancelHold() {
    if (!holdInterval) return;
    clearInterval(holdInterval);
    holdInterval = null;
    holdIndicator.classList.remove('active');
    holdRing.classList.remove('active');
    holdText.textContent = 'Segure para desvirar';
  }

  function revealCard() {
    if (gameState.state !== 'WAITING_REVEAL') return;

    cancelHold();
    gameState.state = 'REVEALING';
    gameState.cardState = 'REVEALING';

    // Vibration
    if (settings.vibrationEnabled && navigator.vibrate) {
      navigator.vibrate(50);
    }

    newCardInner.classList.add('flipped');

    setTimeout(() => {
      gameState.state = 'QUESTION_REVEALED';
      gameState.cardState = 'REVEALED';
    }, FLIP_DURATION);
  }

  // Mouse events
  newCardInner.addEventListener('mousedown', startHold);
  newCardInner.addEventListener('mouseup', cancelHold);
  newCardInner.addEventListener('mouseleave', cancelHold);

  // Touch events
  newCardInner.addEventListener('touchstart', (e) => {
    e.preventDefault();
    startHold();
  }, { passive: false });
  newCardInner.addEventListener('touchend', cancelHold);
  newCardInner.addEventListener('touchcancel', cancelHold);

  // Next button
  btnNext.onclick = () => nextRound();
}

function nextRound() {
  if (gameState.state !== 'QUESTION_REVEALED') return;

  gameState.currentIndex++;

  if (gameState.currentIndex >= gameState.shuffledQuestions.length) {
    endGame();
    return;
  }

  gameState.round++;
  gameState.state = 'WAITING_REVEAL';
  gameState.cardState = 'CLOSED';

  updateGameUI();
  renderCurrentQuestion();
}

function endGame() {
  gameState.state = 'FINISHED';
  gameState.cardState = 'CLOSED';

  const session = getSessionData();
  document.getElementById('gameover-count').textContent = `Você respondeu ${session.answeredCount} pergunta${session.answeredCount !== 1 ? 's' : ''}.`;

  showScreen('gameover');
}

function resetGame() {
  gameState = {
    sessionId: null,
    shuffledQuestions: [],
    currentIndex: 0,
    round: 1,
    state: 'READY',
    cardState: 'CLOSED'
  };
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
  const question = questions.find(q => q.id === id);
  if (!question) return;

  document.getElementById('confirm-title').textContent = 'Excluir pergunta?';
  document.getElementById('confirm-message').textContent = 'Esta ação não pode ser desfeita.';

  const okBtn = document.getElementById('btn-confirm-ok');
  const cancelBtn = document.getElementById('btn-confirm-cancel');

  const cleanup = () => {
    hideModal('confirm');
    okBtn.removeEventListener('click', handleOk);
    cancelBtn.removeEventListener('click', cleanup);
  };

  const handleOk = () => {
    deleteQuestion(id);
    renderQuestionsList();
    cleanup();
  };

  okBtn.addEventListener('click', handleOk);
  cancelBtn.addEventListener('click', cleanup);
  showModal('confirm');
}

function confirmRestore() {
  document.getElementById('confirm-title').textContent = 'Restaurar baralho original?';
  document.getElementById('confirm-message').textContent = 'Isso apagará suas perguntas personalizadas e restaurará as originais.';

  const okBtn = document.getElementById('btn-confirm-ok');
  const cancelBtn = document.getElementById('btn-confirm-cancel');

  const cleanup = () => {
    hideModal('confirm');
    okBtn.removeEventListener('click', handleOk);
    cancelBtn.removeEventListener('click', cleanup);
  };

  const handleOk = () => {
    restoreDefaultQuestions();
    renderQuestionsList();
    cleanup();
  };

  okBtn.addEventListener('click', handleOk);
  cancelBtn.addEventListener('click', cleanup);
  showModal('confirm');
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

  // Questions Screen
  document.getElementById('btn-back-menu').addEventListener('click', () => showScreen('menu'));
  document.getElementById('btn-add-question').addEventListener('click', () => {
    document.getElementById('question-input').value = '';
    document.getElementById('char-counter').textContent = '0 / 180';
    showScreen('addQuestion');
  });
  document.getElementById('btn-restore').addEventListener('click', confirmRestore);

  // Add Question
  document.getElementById('btn-back-questions').addEventListener('click', () => showScreen('questions'));
  document.getElementById('btn-cancel-add').addEventListener('click', () => showScreen('questions'));
  document.getElementById('question-input').addEventListener('input', (e) => {
    document.getElementById('char-counter').textContent = `${e.target.value.length} / 180`;
  });
  document.getElementById('new-question-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = document.getElementById('question-input').value.trim();
    if (!text) return;
    try {
      addQuestion(text);
      showScreen('questions');
      renderQuestionsList();
    } catch (err) {
      alert(err.message);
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
    if (!text || !currentEditId) return;
    try {
      updateQuestion(currentEditId, text);
      showScreen('questions');
      renderQuestionsList();
    } catch (err) {
      alert(err.message);
    }
  });

  // Game Screen
  document.getElementById('btn-back-game').addEventListener('click', () => {
    if (confirm('Deseja realmente sair da partida?')) {
      resetGame();
      showScreen('menu');
    }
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
    if (e.target === modals.confirm) {
      document.getElementById('btn-confirm-cancel').click();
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

function updateMenuCount() {
  const activeCount = getActiveQuestions().length;
  document.getElementById('menu-question-count').textContent = `${activeCount} CARTAS PRONTAS`;
}

// Start
document.addEventListener('DOMContentLoaded', init);

// Handle visibility change (pause game if hidden)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && gameState.state === 'WAITING_REVEAL') {
    // Game is paused automatically by browser
  }
});