import './style.css';
import * as animePkg from 'animejs';
// Fallback logic for vite rollups
const getAnimeFunc = () => {
  if (typeof animePkg === 'function') return animePkg;
  if (animePkg.default && typeof animePkg.default === 'function') return animePkg.default;
  if (animePkg.default && typeof animePkg.default.default === 'function') return animePkg.default.default;
  return () => ({ finished: Promise.resolve() }); // Dummy fallback that won't crash
};
const anime = getAnimeFunc();

function safeAnime(config) {
  try {
    return anime(config);
  } catch(e) {
    console.warn("Anime.JS fallback triggered:", e);
    return { finished: Promise.resolve() };
  }
}

import { GameState } from './state.js';
import { getRandomQuestionForLayer, checkAnswer } from './questions.js';
import { submitScore, getTopScores } from './supabase.js';

let currentQuestion = null;

// Screens
const screens = {
  MENU: document.getElementById('screen-menu'),
  GAME: document.getElementById('screen-game'),
  GAME_OVER: document.getElementById('screen-game-over'),
  VICTORY: document.getElementById('screen-victory'),
  LEADERBOARD: document.getElementById('screen-leaderboard'),
  SUBMIT: document.getElementById('screen-submit')
};

// --- DOM Elements ---
// Game
const layerBadge = document.getElementById('layer-badge');
const livesContainer = document.getElementById('lives-container');
const categoryTag = document.getElementById('category-tag');
const questionText = document.getElementById('question-text');
const answerInput = document.getElementById('answer-input');
const feedbackMsg = document.getElementById('feedback-msg');

// Game Over & Victory
const gameOverDesc = document.getElementById('game-over-desc');
const submitDesc = document.getElementById('submit-desc');
const lbList = document.getElementById('lb-list');
const btnLbPrev = document.getElementById('btn-lb-prev');
const btnLbNext = document.getElementById('btn-lb-next');
const lbPageInfo = document.getElementById('lb-page-info');

const playerNameInput = document.getElementById('player-name');
const submitFeedbackBox = document.getElementById('submit-feedback');

// Global App State
let currentLbPage = 1;
const lbPageSize = 5;

// App initialization
function init() {
  bindAllEvents();
  navigate(screens.MENU);
}

// Global Navigator
async function navigate(targetScreen) {
  // Hide all screens first
  Object.values(screens).forEach(s => {
      s.style.display = 'none';
  });

  // Reset body background
  document.body.style.backgroundColor = 'var(--color-bg)';
  document.body.style.transition = 'background-color 0.5s ease';

  // Show target
  targetScreen.style.display = 'flex';
  targetScreen.style.opacity = '1';

  // Specific Screen Setups
  if (targetScreen === screens.MENU) {
    safeAnime({ targets: '.hero-text', translateY: [-30, 0], opacity: [0, 1], duration: 1000, easing: 'easeOutExpo' });
    safeAnime({ targets: '.buttons-container .btn', translateY: [20, 0], opacity: [0, 1], duration: 800, delay: 150, easing: 'easeOutExpo' });
  } 
  else if (targetScreen === screens.GAME) {
    setupGameLayer();
    safeAnime({ targets: '.anim-fade-down', translateY: [-20, 0], opacity: [0, 1], duration: 800 });
    safeAnime({ targets: '.anim-scale-up', scale: [0.95, 1], opacity: [0, 1], duration: 800, delay: 200 });
    safeAnime({ targets: '.anim-fade-up', translateY: [20, 0], opacity: [0, 1], duration: 800, delay: 400 });
  }
  else if (targetScreen === screens.GAME_OVER) {
    const state = GameState.get();
    gameOverDesc.textContent = `Langkah Anda terhenti di Layer ${state.currentLayer}.`;
    
    document.body.style.transition = 'background-color 1.5s ease';
    document.body.style.backgroundColor = '#1a1a1a'; // Fade to dark
    safeAnime({ targets: targetScreen, opacity: [0, 1], duration: 1500 });
  }
  else if (targetScreen === screens.VICTORY) {
    safeAnime({ targets: targetScreen, scale: [0.9, 1], opacity: [0, 1], duration: 1000 });
  }
  else if (targetScreen === screens.LEADERBOARD) {
    lbList.innerHTML = `<p class="text-center">Memuat skor tertinggi...</p>`;
    currentLbPage = 1; // Reset to page 1 on open
    safeAnime({ targets: targetScreen, opacity: [0, 1], duration: 800 });
    await loadLeaderboard();
  }
  else if (targetScreen === screens.SUBMIT) {
    const state = GameState.get();
    submitDesc.textContent = `Pencapaian: Layer ${state.currentLayer} | Skor: ${state.score}`;
    submitFeedbackBox.textContent = '';
    playerNameInput.value = '';
    safeAnime({ targets: targetScreen, opacity: [0, 1], translateY: [10, 0], duration: 800 });
  }
}

function setupGameLayer() {
  const state = GameState.get();
  currentQuestion = getRandomQuestionForLayer(state.currentLayer, state.askedQuestions);
  
  layerBadge.textContent = `Layer ${state.currentLayer} / 10`;
  categoryTag.textContent = currentQuestion.category || 'UMUM';
  questionText.textContent = currentQuestion.q;
  answerInput.value = '';
  feedbackMsg.textContent = '';
  feedbackMsg.className = 'feedback-msg'; // Reset class
  
  updateLivesUI(state.livesLeft);
  answerInput.focus();
}

function updateLivesUI(livesLeft) {
  livesContainer.innerHTML = Array(3).fill(0).map((_, i) => 
    `<span class="life-icon ${i < livesLeft ? 'active' : 'inactive'}">🌙</span>`
  ).join('');
}

async function loadLeaderboard() {
  lbList.innerHTML = `<p class="text-center">Memuat skor tertinggi...</p>`;
  btnLbPrev.disabled = true;
  btnLbNext.disabled = true;

  const scoresRes = await getTopScores(currentLbPage, lbPageSize);
  if (scoresRes && scoresRes.data && scoresRes.data.length > 0) {
    const startRank = (currentLbPage - 1) * lbPageSize + 1;
    lbList.innerHTML = scoresRes.data.map((s, i) => `
      <div class="lb-item flex-row items-center justify-between">
        <div class="lb-rank-name">
          <span class="lb-rank">#${startRank + i}</span>
          <span class="lb-name">${s.name}</span>
        </div>
        <div class="lb-layer">Layer ${s.layer_reached}</div>
      </div>
    `).join('');
    
    // Update pagination UI
    lbPageInfo.textContent = `Page ${currentLbPage}`;
    btnLbPrev.disabled = currentLbPage <= 1;
    
    // Check if we have more pages (totalCount > current page max items)
    const maxItemsShown = currentLbPage * lbPageSize;
    btnLbNext.disabled = maxItemsShown >= scoresRes.totalCount;

  } else {
    lbList.innerHTML = `<p class="text-center">Belum ada statistik. Silakan lengkapi konfigurasi Supabase Anda di .env jika error.</p>`;
    lbPageInfo.textContent = `Page 1`;
  }
}

// Binders
function bindAllEvents() {
  // Menu
  document.getElementById('btn-play').addEventListener('click', () => { GameState.reset(); navigate(screens.GAME); });
  document.getElementById('btn-leaderboard').addEventListener('click', () => navigate(screens.LEADERBOARD));

  // Game Logic
  document.getElementById('btn-game-quit').addEventListener('click', () => navigate(screens.MENU));
  document.getElementById('btn-submit').addEventListener('click', handleGameAnswer);
  answerInput.addEventListener('keyup', (e) => { if (e.key === 'Enter') handleGameAnswer(); });

  // Game Over
  document.getElementById('btn-retry').addEventListener('click', () => { GameState.reset(); navigate(screens.GAME); });
  document.getElementById('btn-goto-submit').addEventListener('click', () => navigate(screens.SUBMIT));

  // Victory
  document.getElementById('btn-victory-submit').addEventListener('click', () => navigate(screens.SUBMIT));
  document.getElementById('btn-victory-menu').addEventListener('click', () => navigate(screens.MENU));

  // Leaderboard & Submit Modals
  document.getElementById('btn-lb-menu').addEventListener('click', () => navigate(screens.MENU));
  document.getElementById('btn-submit-menu').addEventListener('click', () => navigate(screens.MENU));
  
  btnLbPrev.addEventListener('click', async () => {
    if (currentLbPage > 1) {
      currentLbPage--;
      await loadLeaderboard();
    }
  });

  btnLbNext.addEventListener('click', async () => {
    currentLbPage++;
    await loadLeaderboard();
  });

  document.getElementById('btn-save-score').addEventListener('click', async () => {
    const name = playerNameInput.value.trim();
    if(!name) {
      submitFeedbackBox.textContent = 'Nama tidak boleh kosong';
      submitFeedbackBox.style.color = 'var(--color-error)';
      return;
    }
    
    submitFeedbackBox.textContent = 'Menyimpan...';
    submitFeedbackBox.style.color = 'var(--color-text)';
    
    const state = GameState.get();
    const res = await submitScore(name, state.currentLayer, state.score);
    
    if(res.success) {
      navigate(screens.LEADERBOARD);
    } else {
      submitFeedbackBox.textContent = res.error || 'Gagal menyimpan skor. Periksa .env Supabase Anda.';
      submitFeedbackBox.style.color = 'var(--color-error)';
    }
  });
}

function handleGameAnswer() {
  const val = answerInput.value;
  if (!val) return;

  if (checkAnswer(val, currentQuestion.a)) {
    feedbackMsg.textContent = 'Jawaban Benar! ✨';
    feedbackMsg.className = 'feedback-msg success';
    
    // Advance logic FIRST before manipulating DOM and animations
    const state = GameState.get();
    if (state.currentLayer >= 10) {
      setTimeout(() => navigate(screens.VICTORY), 1000);
    } else {
      GameState.advanceLayer(100, currentQuestion.q);
      
      // Success transition animation (fade out question, then re-setup)
      safeAnime({ targets: '.question-container', translateY: [0, -10], opacity: [1, 0], duration: 1000, delay: 500 });
      
      setTimeout(() => {
        setupGameLayer();
        safeAnime({ targets: '.question-container', translateY: [10, 0], opacity: [0, 1], duration: 800 });
      }, 1500);
    }
  } else {
    feedbackMsg.textContent = 'Jawaban Salah!';
    feedbackMsg.className = 'feedback-msg error';
    answerInput.value = '';
    
    // Decrease logic FIRST
    const newState = GameState.decreaseLife();
    updateLivesUI(newState.livesLeft);
    
    if (newState.livesLeft <= 0) {
      setTimeout(() => navigate(screens.GAME_OVER), 1000);
    }

    // Shake animation
    safeAnime({
      targets: '.question-container',
      translateX: [
        { value: -10, duration: 100 }, { value: 10, duration: 100 },
        { value: -10, duration: 100 }, { value: 10, duration: 100 },
        { value: 0, duration: 100 }
      ],
      easing: 'linear'
    });
  }
}

// Boot application
init();
