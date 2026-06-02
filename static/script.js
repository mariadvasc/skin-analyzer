// ─── Elementos do DOM ────────────────────────────────────
const fileInput      = document.getElementById('fileInput');
const dropZone       = document.getElementById('dropZone');
const previewWrap    = document.getElementById('previewWrap');
const previewImg     = document.getElementById('previewImg');
const symptomsWrap   = document.getElementById('symptomsWrap');
const btnAnalyze     = document.getElementById('btnAnalyze');
const btnClear       = document.getElementById('btnClear');
const btnCamera      = document.getElementById('btnCamera');
const btnCapture     = document.getElementById('btnCapture');
const btnCloseCamera = document.getElementById('btnCloseCamera');
const cameraWrap     = document.getElementById('cameraWrap');
const video          = document.getElementById('video');
const canvas         = document.getElementById('canvas');
const loader         = document.getElementById('loader');
const resultCard     = document.getElementById('resultCard');
const resultBody     = document.getElementById('resultBody');
const errorBox       = document.getElementById('errorBox');
const errorMsg       = document.getElementById('errorMsg');
const noteInput      = document.getElementById('noteInput');

// ─── Estado ──────────────────────────────────────────────
let currentFile  = null;
let cameraStream = null;

// ─── Acessibilidade ───────────────────────────────────────
const fabBtn    = document.getElementById('fabBtn');
const fabMenu   = document.getElementById('fabMenu');
const btnFontDec  = document.getElementById('btnFontDec');
const btnFontInc  = document.getElementById('btnFontInc');
const btnContrast = document.getElementById('btnContrast');
const btnDyslexia = document.getElementById('btnDyslexia');
const btnTTS      = document.getElementById('btnTTS');
const btnRuler        = document.getElementById('btnRuler');
const btnRulerDec     = document.getElementById('btnRulerDec');
const btnRulerInc     = document.getElementById('btnRulerInc');
const rulerSizeControl = document.getElementById('rulerSizeControl');
const rulerWrap       = document.getElementById('rulerWrap');
const rulerBand       = document.getElementById('rulerBand');

let fontSize  = parseFloat(localStorage.getItem('fontSize') || '16');
let ttsMode   = false;
let rulerMode = false;

// ─── FAB: abrir/fechar menu ───────────────────────────────
let menuOpen = false;

function openMenu() {
  menuOpen = true;
  fabMenu.classList.add('visible');
  fabBtn.classList.add('open');
  fabBtn.setAttribute('aria-expanded', true);
}

function closeMenu() {
  menuOpen = false;
  fabMenu.classList.remove('visible');
  fabBtn.classList.remove('open');
  fabBtn.setAttribute('aria-expanded', false);
}

fabBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  menuOpen ? closeMenu() : openMenu();
});

document.addEventListener('click', (e) => {
  if (menuOpen && !e.target.closest('.a11y-fab')) {
    closeMenu();
  }
});

// ─── Tamanho da fonte ─────────────────────────────────────
function applyFontSize() {
  document.documentElement.style.fontSize = fontSize + 'px';
  localStorage.setItem('fontSize', fontSize);
}

btnFontDec.addEventListener('click', () => {
  if (fontSize > 12) { fontSize -= 2; applyFontSize(); }
});

btnFontInc.addEventListener('click', () => {
  if (fontSize < 26) { fontSize += 2; applyFontSize(); }
});

// ─── Alto contraste ───────────────────────────────────────
btnContrast.addEventListener('click', () => {
  document.body.classList.toggle('high-contrast');
  const on = document.body.classList.contains('high-contrast');
  btnContrast.classList.toggle('active', on);
  btnContrast.setAttribute('aria-pressed', on);
  localStorage.setItem('highContrast', on);
});

// ─── Fonte dislexia ───────────────────────────────────────
btnDyslexia.addEventListener('click', () => {
  document.body.classList.toggle('dyslexia-font');
  const on = document.body.classList.contains('dyslexia-font');
  btnDyslexia.classList.toggle('active', on);
  btnDyslexia.setAttribute('aria-pressed', on);
  localStorage.setItem('dyslexia', on);
});

// ─── Leitura em voz alta por clique ──────────────────────
const TTS_TARGETS = 'p, li, h2, h3, .abcde-content, .compare-note, .compare-footer, .notice';

btnTTS.addEventListener('click', () => {
  ttsMode = !ttsMode;
  speechSynthesis.cancel();
  document.body.classList.toggle('tts-mode', ttsMode);
  btnTTS.classList.toggle('active', ttsMode);
  btnTTS.setAttribute('aria-pressed', ttsMode);
  btnTTS.querySelector('span').textContent = ttsMode ? 'Parar leitura' : 'Leitura em voz alta';
});

document.addEventListener('click', (e) => {
  if (!ttsMode) return;
  const target = e.target.closest(TTS_TARGETS);
  if (!target || e.target.closest('.a11y-fab')) return;
  e.preventDefault();
  speechSynthesis.cancel();
  const text = target.innerText.trim();
  if (!text || !('speechSynthesis' in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'pt-BR';
  utterance.rate = 0.9;
  speechSynthesis.speak(utterance);
});

// ─── Réguas de leitura ────────────────────────────────────
let rulerHeight = 36;

btnRuler.addEventListener('click', () => {
  rulerMode = !rulerMode;
  rulerWrap.classList.toggle('active', rulerMode);
  btnRuler.classList.toggle('active', rulerMode);
  btnRuler.setAttribute('aria-pressed', rulerMode);
  rulerSizeControl.classList.toggle('visible', rulerMode);
});

btnRulerDec.addEventListener('click', (e) => {
  e.stopPropagation();
  if (rulerHeight > 16) {
    rulerHeight -= 8;
    rulerBand.style.height = rulerHeight + 'px';
  }
});

btnRulerInc.addEventListener('click', (e) => {
  e.stopPropagation();
  if (rulerHeight < 120) {
    rulerHeight += 8;
    rulerBand.style.height = rulerHeight + 'px';
  }
});

document.addEventListener('mousemove', (e) => {
  if (!rulerMode) return;
  rulerBand.style.top = e.clientY + 'px';
});

// ─── Restaurar preferências ───────────────────────────────
(function restorePrefs() {
  applyFontSize();
  if (localStorage.getItem('highContrast') === 'true') {
    document.body.classList.add('high-contrast');
    btnContrast.classList.add('active');
  }
  if (localStorage.getItem('dyslexia') === 'true') {
    document.body.classList.add('dyslexia-font');
    btnDyslexia.classList.add('active');
  }
})();

// ─── Tabs ─────────────────────────────────────────────────
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;

    document.querySelectorAll('.tab').forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));

    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    document.getElementById('tab-' + target).classList.add('active');
  });
});

// ─── Drag & Drop ─────────────────────────────────────────
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) loadFile(file);
});

fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) loadFile(fileInput.files[0]);
});

// ─── Carregar Ficheiro ────────────────────────────────────
function loadFile(file) {
  currentFile = file;
  previewImg.src = URL.createObjectURL(file);
  previewWrap.classList.add('visible');
  symptomsWrap.classList.add('visible');
  resetResults();
}

// ─── Limpar ───────────────────────────────────────────────
btnClear.addEventListener('click', () => {
  currentFile = null;
  fileInput.value = '';
  previewImg.src = '';
  previewWrap.classList.remove('visible');
  symptomsWrap.classList.remove('visible');
  clearSymptoms();
  resetResults();
});

// ─── Câmera ───────────────────────────────────────────────
btnCamera.addEventListener('click', async () => {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
    });
    video.srcObject = cameraStream;
    cameraWrap.classList.add('visible');
  } catch {
    showError('Não foi possível aceder à câmera. Verifique as permissões do navegador.');
  }
});

btnCloseCamera.addEventListener('click', closeCamera);

function closeCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }
  video.srcObject = null;
  cameraWrap.classList.remove('visible');
}

btnCapture.addEventListener('click', () => {
  canvas.width  = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);

  canvas.toBlob((blob) => {
    const file = new File([blob], 'captura.jpg', { type: 'image/jpeg' });
    loadFile(file);
    closeCamera();
  }, 'image/jpeg', 0.9);
});

// ─── Recolher Sintomas ────────────────────────────────────
function getSelectedSymptoms() {
  return [...document.querySelectorAll('#symptomsGroup input:checked')]
    .map((el) => el.value);
}

function getSelectedDuration() {
  const checked = document.querySelector('#durationGroup input:checked');
  return checked ? checked.value : '';
}

function clearSymptoms() {
  document.querySelectorAll('#symptomsGroup input, #durationGroup input')
    .forEach((el) => { el.checked = false; });
  noteInput.value = '';
}

// ─── Analisar Imagem ──────────────────────────────────────
btnAnalyze.addEventListener('click', analyzeImage);

async function analyzeImage() {
  if (!currentFile) return;

  setLoading(true);
  resetResults();

  const formData = new FormData();
  formData.append('file', currentFile);
  formData.append('symptoms', JSON.stringify(getSelectedSymptoms()));
  formData.append('duration', getSelectedDuration());
  formData.append('note', noteInput.value.trim());

  try {
    const response = await fetch('/analyze', { method: 'POST', body: formData });
    const data = await response.json();

    if (!response.ok) {
      showError(data.detail || 'Erro desconhecido ao analisar a imagem.');
      return;
    }

    renderResult(data.analysis);
  } catch {
    showError('Erro de conexão. Verifique se o servidor está a funcionar.');
  } finally {
    setLoading(false);
  }
}

// ─── Renderizar Resultado ─────────────────────────────────
function renderResult(text) {
  let html = text
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/^## (.+)$/gm,    '<h2>$1</h2>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^---$/gm,        '<hr>')
    .replace(/^- (.+)$/gm,     '<li>$1</li>')
    .replace(/\n\n/g,          '</p><p>')
    .replace(/\n/g,            '<br>');

  // Agrupar <li> consecutivos em <ul>
  html = html.replace(/(<li>.*?<\/li>(\s*<br>)*)+/gs, (match) =>
    '<ul>' + match.replace(/<br>/g, '') + '</ul>'
  );

  if (!html.startsWith('<')) html = '<p>' + html + '</p>';

  // Colorir badges de urgência
  html = html
    .replace(/ROTINA/g,  '<span class="badge-routine">ROTINA ✅</span>')
    .replace(/BREVE/g,   '<span class="badge-breve">BREVE ⚠️</span>')
    .replace(/URGENTE/g, '<span class="badge-urgente">URGENTE 🚨</span>');

  resultBody.innerHTML = html;
  resultCard.classList.add('visible');
  resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ─── Utilitários ─────────────────────────────────────────
function setLoading(on) {
  loader.classList.toggle('visible', on);
  btnAnalyze.disabled = on;
  btnClear.disabled   = on;
}

function resetResults() {
  resultCard.classList.remove('visible');
  errorBox.classList.remove('visible');
  resultBody.innerHTML = '';
  errorMsg.textContent = '';
}

function showError(message) {
  errorMsg.textContent = message;
  errorBox.classList.add('visible');
}
