// ================================================================
// StoryType — app.js
// Loads lessons from lessons.json and runs the typing tutor.
// ================================================================

// ── Finger map: character → { h: hand, f: finger number } ──────
const FMAP = {
  'q':{h:'L',f:'5'},'a':{h:'L',f:'5'},'z':{h:'L',f:'5'},
  'w':{h:'L',f:'4'},'s':{h:'L',f:'4'},'x':{h:'L',f:'4'},
  'e':{h:'L',f:'3'},'d':{h:'L',f:'3'},'c':{h:'L',f:'3'},
  'r':{h:'L',f:'2'},'f':{h:'L',f:'2'},'v':{h:'L',f:'2'},
  't':{h:'L',f:'2'},'g':{h:'L',f:'2'},'b':{h:'L',f:'2'},
  'y':{h:'R',f:'2'},'h':{h:'R',f:'2'},'n':{h:'R',f:'2'},
  'u':{h:'R',f:'2'},'j':{h:'R',f:'2'},'m':{h:'R',f:'2'},
  'i':{h:'R',f:'3'},'k':{h:'R',f:'3'},',':{h:'R',f:'3'},
  'o':{h:'R',f:'4'},'l':{h:'R',f:'4'},'.':{h:'R',f:'4'},
  'p':{h:'R',f:'5'},';':{h:'R',f:'5'},'/':{h:'R',f:'5'},
  ' ':{h:'R',f:'T'},
  "'":{h:'R',f:'5'},'?':{h:'R',f:'5'},'!':{h:'L',f:'5'}
};

const HOME_FINGERS = ['L5','L4','L3','L2','R2','R3','R4','R5'];

// ── State ───────────────────────────────────────────────────────
let STORIES = [];
let si = 0, pi = 0, typed = 0, errors = 0, totalTyped = 0;
let startTime = null, timerInt = null, finished = false;
let scores = [];
let typedSoFar = ''; // full sentence typed so far this paragraph

const story   = () => STORIES[si];
const paraObj = () => story().paragraphs[pi];
const target  = () => paraObj().text;

// ── Boot: load lessons.json ─────────────────────────────────────
fetch('./lessons.json')
  .then(r => {
    if (!r.ok) throw new Error('Could not load lessons.json');
    return r.json();
  })
  .then(data => {
    STORIES = data.stories;
    scores  = STORIES.map(s => new Array(s.paragraphs.length).fill(null));
    loadStory(0, 0);
  })
  .catch(err => {
    document.querySelector('main').innerHTML =
      `<div style="padding:40px;text-align:center;color:#FF6B6B;font-weight:800;font-size:1.1rem;">
        ⚠️ Could not load lessons.json.<br>
        <small style="color:#999;font-weight:600;">Make sure you're running this from a local server or GitHub Pages, not by opening the HTML file directly.</small>
       </div>`;
    console.error(err);
  });

// ── Story tabs ──────────────────────────────────────────────────
function buildTabs() {
  const wrap = document.getElementById('storyTabs');
  wrap.innerHTML = '';
  STORIES.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'story-tab' + (i === si ? ' active' : '');
    b.textContent = s.icon + ' ' + s.title;
    b.onclick = () => loadStory(i, 0);
    wrap.appendChild(b);
  });
}

// ── Paragraph dots ──────────────────────────────────────────────
function buildDots() {
  const wrap = document.getElementById('paraIndicator');
  wrap.innerHTML = '';
  story().paragraphs.forEach((_, i) => {
    const d = document.createElement('div');
    d.className = 'para-dot' + (i === pi ? ' current' : scores[si][i] !== null ? ' done' : '');
    wrap.appendChild(d);
  });
}

// ── Banner ──────────────────────────────────────────────────────
function updateBanner() {
  const s = story();
  document.getElementById('bannerTitle').textContent = s.title;
  document.getElementById('bannerSub').textContent   = s.subtitle + ' · Part ' + (pi + 1) + ' of ' + s.paragraphs.length;
  document.getElementById('paraBadge').textContent   = 'Part ' + (pi + 1) + ' of ' + s.paragraphs.length;
  document.getElementById('bannerEmoji').textContent = s.icon;
  document.getElementById('storyBanner').style.borderLeftColor = s.color;
  const img = document.getElementById('bannerImg');
  if (s.image) {
    img.src = s.image; img.style.display = '';
    document.getElementById('bannerEmoji').style.display = 'none';
  } else {
    img.style.display = 'none';
    document.getElementById('bannerEmoji').style.display = '';
  }
}

// ── Build character spans ───────────────────────────────────────
function buildText() {
  const t   = target();
  const box = document.getElementById('storyDisplay');
  box.innerHTML = '';
  for (let i = 0; i < t.length; i++) {
    const sp = document.createElement('span');
    sp.id        = 'c' + i;
    sp.className = 'char ' + (i === 0 ? 'current' : 'pending');
    sp.textContent = t[i] === ' ' ? '\u00A0' : t[i];
    box.appendChild(sp);
  }
  updateHint();
}

// ── Update char colours ─────────────────────────────────────────
function updateDisplay() {
  const t = target();
  for (let i = 0; i < t.length; i++) {
    const el = document.getElementById('c' + i);
    if (!el) continue;
    el.className = 'char ' + (i < typed ? 'correct' : i === typed ? 'current' : 'pending');
  }
  updateHint();
}

// ── Typed sentence display ──────────────────────────────────────
function updateTypedDisplay() {
  const el = document.getElementById('typedDisplay');
  el.textContent = typedSoFar;
}

// ── Hint & finger highlight ─────────────────────────────────────
function updateHint() {
  const t  = target();
  const ch = t[typed];
  if (ch === undefined) return;

  const display     = ch === ' ' ? 'SPACE' : ch.toUpperCase();
  const stretches   = paraObj().stretch || {};
  const stretchInfo = stretches[ch.toLowerCase()];
  const hint        = document.getElementById('keyHint');
  const stretchEl   = document.getElementById('stretchHint');

  if (stretchInfo) {
    hint.textContent  = display;
    hint.className    = 'key-hint stretch';
    stretchEl.textContent = stretchInfo.label;
    stretchEl.className   = 'stretch-hint show';
    highlightStretch(stretchInfo);
  } else {
    hint.textContent  = display;
    hint.className    = 'key-hint';
    stretchEl.className = 'stretch-hint';
    highlightFinger(ch);
  }
}

function highlightFinger(ch) {
  clearFingers();
  HOME_FINGERS.forEach(id => {
    const el = document.getElementById(id); if (el) el.classList.add('home');
  });
  const info = FMAP[ch.toLowerCase()];
  if (info) {
    const el = document.getElementById(info.h + info.f);
    if (el) { el.classList.remove('home'); el.classList.add('active'); }
  }
}

function highlightStretch(stretchInfo) {
  clearFingers();
  HOME_FINGERS.forEach(id => {
    const el = document.getElementById(id); if (el) el.classList.add('home');
  });
  const srcEl = document.getElementById(stretchInfo.fromId);
  if (srcEl) {
    srcEl.classList.remove('home');
    srcEl.classList.add('stretch-src');
    srcEl.classList.add('stretch-dst');
  }
}

function clearFingers() {
  ['L2','L3','L4','L5','LT','R2','R3','R4','R5','RT'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.className = 'finger' + (el.tagName === 'ellipse' ? ' thumb' : '');
  });
}

// ── Home-row intro ──────────────────────────────────────────────
function showIntro() {
  document.getElementById('introOverlay').classList.add('show');
  document.getElementById('typeInput').disabled = true;
}

function dismissIntro() {
  document.getElementById('introOverlay').classList.remove('show');
  document.getElementById('typeInput').disabled = false;
  document.getElementById('typeInput').focus();
}
window.dismissIntro = dismissIntro;

// ── Input handler ───────────────────────────────────────────────
document.getElementById('typeInput').addEventListener('input', function () {
  if (finished) { this.value = ''; return; }
  const t  = target();
  const ch = this.value.slice(-1);
  if (!ch) return;
  this.value = '';

  if (!startTime) {
    startTime = Date.now();
    timerInt  = setInterval(() => {
      document.getElementById('timeStat').textContent =
        Math.round((Date.now() - startTime) / 1000) + 's';
      updateStats();
    }, 500);
  }
  totalTyped++;

  if (ch === t[typed]) {
    typedSoFar += ch;
    typed++;
    updateDisplay();
    updateTypedDisplay();
    if (typed === t.length) {
      clearInterval(timerInt);
      updateStats();
      showScore();
    }
  } else {
    errors++;
    document.getElementById('errStat').textContent = errors;
    const el = document.getElementById('c' + typed);
    if (el) {
      el.className = 'char wrong';
      setTimeout(() => { if (typed < t.length) el.className = 'char current'; }, 260);
    }
    this.classList.add('error');
    setTimeout(() => this.classList.remove('error'), 260);
    const exp = t[typed] === ' ' ? 'Space' : '"' + t[typed] + '"';
    showAlert('Oops! Press ' + exp + ' next 👆', 'error');
    updateStats();
  }
});

function updateStats() {
  const el  = (Date.now() - startTime) / 1000;
  const wpm = el > 0 ? Math.round((typed / 5) / el * 60) : 0;
  const acc = totalTyped > 0 ? Math.round((totalTyped - errors) / totalTyped * 100) : 100;
  document.getElementById('wpmStat').textContent = wpm;
  document.getElementById('accStat').textContent = acc + '%';
}

// ── Alert ───────────────────────────────────────────────────────
let alertTimer;
function showAlert(msg, type) {
  const bar = document.getElementById('alertBar');
  bar.textContent = msg;
  bar.className   = 'alert-bar show ' + type;
  clearTimeout(alertTimer);
  alertTimer = setTimeout(() => { bar.className = 'alert-bar'; }, 2100);
}

// ── Score screen ────────────────────────────────────────────────
function showScore() {
  finished = true;
  const elapsed = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;
  const wpm     = elapsed > 0 ? Math.round((typed / 5) / elapsed * 60) : 0;
  const acc     = totalTyped > 0 ? Math.round((totalTyped - errors) / totalTyped * 100) : 100;
  scores[si][pi] = acc;

  const stars = acc >= 90 ? '⭐⭐⭐' : acc >= 70 ? '⭐⭐' : '⭐';
  const emoji = acc >= 90 ? '🎉'    : acc >= 70 ? '😊'   : '💪';
  const title = acc >= 90 ? 'Superstar!' : acc >= 70 ? 'Great job!' : 'Keep going!';
  const s          = story();
  const isLastPara  = pi === s.paragraphs.length - 1;
  const isLastStory = si === STORIES.length - 1;

  document.getElementById('scoreEmoji').textContent   = emoji;
  document.getElementById('scoreTitle').textContent   = title;
  document.getElementById('scoreSub').textContent     = s.title + ' · Part ' + (pi + 1) + ' done!';
  document.getElementById('scoreStars').textContent   = stars;
  document.getElementById('finalWPM').textContent     = wpm;
  document.getElementById('finalAcc').textContent     = acc + '%';
  document.getElementById('finalErrors').textContent  = errors;
  document.getElementById('finalTime').textContent    = elapsed + 's';

  const btnNext = document.getElementById('btnNext');
  btnNext.textContent = (isLastPara && isLastStory) ? '🏆 All Done!'
                      : isLastPara ? '📖 Next Story'
                      : 'Next Part ➡️';

  document.getElementById('scoreOverlay').classList.add('show');
  buildDots();
}

// ── Navigation ──────────────────────────────────────────────────
function advanceNext() {
  document.getElementById('scoreOverlay').classList.remove('show');
  const s = story();
  if (pi < s.paragraphs.length - 1) {
    pi++;
    resetState(); buildDots(); updateBanner(); buildText();
    document.getElementById('typeInput').focus();
  } else if (si < STORIES.length - 1) {
    loadStory(si + 1, 0);
  } else {
    showAlert('🎓 You finished all stories! You are a typing superstar!', 'success');
  }
}

function retryParagraph() {
  document.getElementById('scoreOverlay').classList.remove('show');
  resetParagraph();
}

function resetParagraph() {
  resetState(); buildDots(); buildText();
  document.getElementById('typeInput').focus();
}

function loadStory(newSi, newPi) {
  si = newSi; pi = newPi;
  resetState(); buildTabs(); buildDots(); updateBanner(); buildText();
  if (story().homeRow) showIntro();
  else document.getElementById('typeInput').focus();
}

function resetState() {
  typed = 0; errors = 0; totalTyped = 0;
  typedSoFar = '';
  startTime  = null; finished = false;
  clearInterval(timerInt);
  document.getElementById('typeInput').value   = '';
  document.getElementById('typeInput').disabled = false;
  document.getElementById('typedDisplay').textContent = '';
  document.getElementById('alertBar').className = 'alert-bar';
  document.getElementById('wpmStat').textContent  = '0';
  document.getElementById('accStat').textContent  = '100%';
  document.getElementById('errStat').textContent  = '0';
  document.getElementById('timeStat').textContent = '0s';
  document.getElementById('scoreOverlay').classList.remove('show');
  clearFingers();
  HOME_FINGERS.forEach(id => {
    const el = document.getElementById(id); if (el) el.classList.add('home');
  });
}

// Expose to HTML onclick attributes
window.advanceNext    = advanceNext;
window.retryParagraph = retryParagraph;
window.resetParagraph = resetParagraph;
