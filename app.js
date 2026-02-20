// ================================================================
// StoryType — app.js
// Loads lessons from lessons.json
// ================================================================

// ── Finger map ──────────────────────────────────────────────────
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

// ── Auto stretch map — every non-home-row key ───────────────────
// Lesson-defined stretches in lessons.json take priority over these.
const AUTO_STRETCH = {
  // Left hand — upper row
  'q':{ fromId:'L5', label:'A → Q  (left pinky stretches up!)' },
  'w':{ fromId:'L4', label:'S → W  (left ring stretches up!)' },
  'e':{ fromId:'L3', label:'D → E  (left middle stretches up!)' },
  'r':{ fromId:'L2', label:'F → R  (left index stretches up!)' },
  't':{ fromId:'L2', label:'F → T  (left index reaches further up!)' },
  // Left hand — lower row
  'z':{ fromId:'L5', label:'A → Z  (left pinky reaches down!)' },
  'x':{ fromId:'L4', label:'S → X  (left ring reaches down!)' },
  'c':{ fromId:'L3', label:'D → C  (left middle reaches down!)' },
  'v':{ fromId:'L2', label:'F → V  (left index reaches down!)' },
  'b':{ fromId:'L2', label:'F → B  (left index stretches down-right!)' },
  // Right hand — upper row
  'y':{ fromId:'R2', label:'J → Y  (right index reaches further up!)' },
  'u':{ fromId:'R2', label:'J → U  (right index stretches up!)' },
  'i':{ fromId:'R3', label:'K → I  (right middle stretches up!)' },
  'o':{ fromId:'R4', label:'L → O  (right ring stretches up!)' },
  'p':{ fromId:'R5', label:'; → P  (right pinky stretches up!)' },
  // Right hand — lower row
  'n':{ fromId:'R2', label:'J → N  (right index reaches down!)' },
  'm':{ fromId:'R2', label:'J → M  (right index stretches down-right!)' },
  ',':{ fromId:'R3', label:'K → ,  (right middle reaches down!)' },
  '.':{ fromId:'R4', label:'L → .  (right ring reaches down!)' },
  '/':{ fromId:'R5', label:'; → /  (right pinky reaches down!)' },
  // Sideways
  'g':{ fromId:'L2', label:'F → G  (left index slides right!)' },
  'h':{ fromId:'R2', label:'J → H  (right index slides left!)' }
};

const HOME_FINGERS     = ['L5','L4','L3','L2','R2','R3','R4','R5'];
const LINES_PER_SCREEN = 3;

// ── State ────────────────────────────────────────────────────────
let STORIES    = [];
let si         = 0;
let groupIdx   = 0;
let lineIdx    = 0;
let typed      = 0;
let errors     = 0;
let totalTyped = 0;
let startTime  = null, timerInt = null, finished = false;
let scores     = [];
let typedSoFar = '';

const story = () => STORIES[si];

function getGroup(gi) {
  const paras = story().paragraphs;
  return paras.slice(gi * LINES_PER_SCREEN, gi * LINES_PER_SCREEN + LINES_PER_SCREEN);
}
function totalGroups()   { return Math.ceil(story().paragraphs.length / LINES_PER_SCREEN); }
function globalParaIdx() { return groupIdx * LINES_PER_SCREEN + lineIdx; }
function currentLine()   { return getGroup(groupIdx)[lineIdx]; }
function target()        { return currentLine().text; }

// ── Boot: fetch lessons.json ─────────────────────────────────────
fetch('./lessons.json')
  .then(r => {
    if (!r.ok) throw new Error('Could not load lessons.json — status: ' + r.status);
    return r.json();
  })
  .then(data => {
    STORIES = data.stories;
    scores  = STORIES.map(s => new Array(s.paragraphs.length).fill(null));
    loadStory(0, 0, 0);
  })
  .catch(err => {
    document.querySelector('main').innerHTML =
      '<div style="padding:40px;text-align:center;color:#FF6B6B;font-weight:800;font-size:1.1rem;">' +
      '⚠️ Could not load lessons.json.<br>' +
      '<small style="color:#999;font-weight:600;">Make sure you are running from a server (not opening the file directly).</small>' +
      '</div>';
    console.error(err);
  });

// ── Tabs ──────────────────────────────────────────────────────────
function buildTabs() {
  const wrap = document.getElementById('storyTabs');
  wrap.innerHTML = '';
  STORIES.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'story-tab' + (i === si ? ' active' : '');
    b.textContent = s.icon + ' ' + s.title;
    b.onclick = () => loadStory(i, 0, 0);
    wrap.appendChild(b);
  });
}

// ── Dots ──────────────────────────────────────────────────────────
function buildDots() {
  const wrap = document.getElementById('paraIndicator');
  wrap.innerHTML = '';
  for (let g = 0; g < totalGroups(); g++) {
    const d = document.createElement('div');
    const groupDone = getGroup(g).every((_, li) => scores[si][g * LINES_PER_SCREEN + li] !== null);
    d.className = 'para-dot' + (g === groupIdx ? ' current' : groupDone ? ' done' : '');
    wrap.appendChild(d);
  }
}

// ── Banner ────────────────────────────────────────────────────────
function updateBanner() {
  const s  = story();
  const tg = totalGroups();
  document.getElementById('bannerTitle').textContent = s.title;
  document.getElementById('bannerSub').textContent   = s.subtitle + ' · Part ' + (groupIdx + 1) + ' of ' + tg;
  document.getElementById('paraBadge').textContent   = 'Part ' + (groupIdx + 1) + ' of ' + tg;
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

// ── Build 3-line display ──────────────────────────────────────────
function buildText() {
  const box   = document.getElementById('storyDisplay');
  const group = getGroup(groupIdx);
  box.innerHTML = '';
  group.forEach((para, li) => {
    const lineDiv = document.createElement('div');
    lineDiv.className = 'story-line' +
      (li < lineIdx ? ' line-done' : li === lineIdx ? ' line-active' : ' line-pending');
    lineDiv.id = 'line' + li;
    if (li < lineIdx) {
      lineDiv.textContent = para.text;
    } else if (li === lineIdx) {
      for (let i = 0; i < para.text.length; i++) {
        const sp = document.createElement('span');
        sp.id = 'c' + i;
        sp.className = 'char ' + (i === 0 ? 'current' : 'pending');
        sp.textContent = para.text[i] === ' ' ? '\u00A0' : para.text[i];
        lineDiv.appendChild(sp);
      }
    } else {
      lineDiv.textContent = para.text;
    }
    box.appendChild(lineDiv);
    if (li < group.length - 1) {
      const gap = document.createElement('div');
      gap.style.height = '10px';
      box.appendChild(gap);
    }
  });
  updateHint();
}

// ── Update active line chars ──────────────────────────────────────
function updateDisplay() {
  const t = target();
  for (let i = 0; i < t.length; i++) {
    const el = document.getElementById('c' + i);
    if (!el) continue;
    el.className = 'char ' + (i < typed ? 'correct' : i === typed ? 'current' : 'pending');
  }
  updateHint();
}

function updateTypedDisplay() {
  document.getElementById('typedDisplay').textContent = typedSoFar;
}

// ── Stretch: lesson override takes priority, then auto map ────────
function getStretchInfo(ch) {
  const key     = ch.toLowerCase();
  const defined = (currentLine().stretch || {})[key];
  if (defined) return defined;
  return AUTO_STRETCH[key] || null;
}

// ── Hint & finger highlight ───────────────────────────────────────
function updateHint() {
  const t  = target();
  const ch = t[typed];
  if (ch === undefined) return;
  const display     = ch === ' ' ? 'SPACE' : ch.toUpperCase();
  const stretchInfo = getStretchInfo(ch);
  const hint        = document.getElementById('keyHint');
  const stretchEl   = document.getElementById('stretchHint');
  if (stretchInfo) {
    hint.textContent      = display;
    hint.className        = 'key-hint stretch';
    stretchEl.textContent = stretchInfo.label;
    stretchEl.className   = 'stretch-hint show';
    highlightStretch(stretchInfo);
  } else {
    hint.textContent    = display;
    hint.className      = 'key-hint';
    stretchEl.className = 'stretch-hint';
    highlightFinger(ch);
  }
}

function highlightFinger(ch) {
  clearFingers();
  HOME_FINGERS.forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('home'); });
  const info = FMAP[ch.toLowerCase()];
  if (info) {
    const el = document.getElementById(info.h + info.f);
    if (el) { el.classList.remove('home'); el.classList.add('active'); }
  }
}

function highlightStretch(info) {
  clearFingers();
  HOME_FINGERS.forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('home'); });
  const el = document.getElementById(info.fromId);
  if (el) { el.classList.remove('home'); el.classList.add('stretch-src'); el.classList.add('stretch-dst'); }
}

function clearFingers() {
  ['L2','L3','L4','L5','LT','R2','R3','R4','R5','RT'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.className = 'finger' + (el.tagName === 'ellipse' ? ' thumb' : '');
  });
}

// ── Home-row intro ────────────────────────────────────────────────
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

// ── Input handler ─────────────────────────────────────────────────
document.getElementById('typeInput').addEventListener('input', function () {
  if (finished) { this.value = ''; return; }
  const t  = target();
  const ch = this.value.slice(-1);
  if (!ch) return;
  this.value = '';

  if (!startTime) {
    startTime = Date.now();
    timerInt  = setInterval(() => {
      document.getElementById('timeStat').textContent = Math.round((Date.now() - startTime) / 1000) + 's';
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
      const acc = totalTyped > 0 ? Math.round((totalTyped - errors) / totalTyped * 100) : 100;
      scores[si][globalParaIdx()] = acc;
      const group = getGroup(groupIdx);
      if (lineIdx < group.length - 1) {
        // Move to next line in same group
        lineIdx++;
        typed = 0; typedSoFar = '';
        document.getElementById('typedDisplay').textContent = '';
        buildText();
        document.getElementById('typeInput').focus();
      } else {
        // All lines done — show score
        clearInterval(timerInt);
        updateStats();
        showScore();
      }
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

// ── Alert ─────────────────────────────────────────────────────────
let alertTimer;
function showAlert(msg, type) {
  const bar = document.getElementById('alertBar');
  bar.textContent = msg; bar.className = 'alert-bar show ' + type;
  clearTimeout(alertTimer);
  alertTimer = setTimeout(() => { bar.className = 'alert-bar'; }, 2100);
}

// ── Score screen ──────────────────────────────────────────────────
function showScore() {
  finished = true;
  const elapsed     = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;
  const wpm         = elapsed > 0 ? Math.round((typed / 5) / elapsed * 60) : 0;
  const acc         = totalTyped > 0 ? Math.round((totalTyped - errors) / totalTyped * 100) : 100;
  const stars       = acc >= 90 ? '⭐⭐⭐' : acc >= 70 ? '⭐⭐' : '⭐';
  const emoji       = acc >= 90 ? '🎉' : acc >= 70 ? '😊' : '💪';
  const title       = acc >= 90 ? 'Superstar!' : acc >= 70 ? 'Great job!' : 'Keep going!';
  const s           = story();
  const isLastGroup = groupIdx === totalGroups() - 1;
  const isLastStory = si === STORIES.length - 1;

  document.getElementById('scoreEmoji').textContent  = emoji;
  document.getElementById('scoreTitle').textContent  = title;
  document.getElementById('scoreSub').textContent    = s.title + ' · Part ' + (groupIdx + 1) + ' done!';
  document.getElementById('scoreStars').textContent  = stars;
  document.getElementById('finalWPM').textContent    = wpm;
  document.getElementById('finalAcc').textContent    = acc + '%';
  document.getElementById('finalErrors').textContent = errors;
  document.getElementById('finalTime').textContent   = elapsed + 's';
  document.getElementById('btnNext').textContent     =
    (isLastGroup && isLastStory) ? '🏆 All Done!' : isLastGroup ? '📖 Next Story' : 'Next Part ➡️';

  document.getElementById('scoreOverlay').classList.add('show');
  buildDots();
}

// ── Navigation ────────────────────────────────────────────────────
function advanceNext() {
  document.getElementById('scoreOverlay').classList.remove('show');
  if (groupIdx < totalGroups() - 1) {
    groupIdx++;
    resetState(); buildDots(); updateBanner(); buildText();
    document.getElementById('typeInput').focus();
  } else if (si < STORIES.length - 1) {
    loadStory(si + 1, 0, 0);
  } else {
    showAlert('🎓 You finished all stories! You are a typing superstar!', 'success');
  }
}

function retryParagraph() {
  document.getElementById('scoreOverlay').classList.remove('show');
  resetParagraph();
}

function resetParagraph() {
  lineIdx = 0;
  resetState(); buildDots(); buildText();
  document.getElementById('typeInput').focus();
}

function loadStory(newSi, newGroup, newLine) {
  si = newSi; groupIdx = newGroup; lineIdx = newLine;
  resetState(); buildTabs(); buildDots(); updateBanner(); buildText();
  if (story().homeRow) showIntro();
  else document.getElementById('typeInput').focus();
}

function resetState() {
  typed = 0; errors = 0; totalTyped = 0; typedSoFar = '';
  startTime = null; finished = false;
  clearInterval(timerInt);
  document.getElementById('typeInput').value    = '';
  document.getElementById('typeInput').disabled = false;
  document.getElementById('typedDisplay').textContent = '';
  document.getElementById('alertBar').className = 'alert-bar';
  document.getElementById('wpmStat').textContent  = '0';
  document.getElementById('accStat').textContent  = '100%';
  document.getElementById('errStat').textContent  = '0';
  document.getElementById('timeStat').textContent = '0s';
  document.getElementById('scoreOverlay').classList.remove('show');
  clearFingers();
  HOME_FINGERS.forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('home'); });
}

window.advanceNext    = advanceNext;
window.retryParagraph = retryParagraph;
window.resetParagraph = resetParagraph;
