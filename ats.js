// ============================================================
//  ats.js — View switching + ATS Score Checker (frontend only)
//  Does NOT touch anything in script.js
// ============================================================

// ── View switching ──────────────────────────────────────────
function switchView(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('view-' + view).classList.add('active');
  document.getElementById('nav-' + view).classList.add('active');
}

// ── Drag-and-drop on upload zone ────────────────────────────
(function initDropZone() {
  const zone = document.getElementById('atsDropZone');
  if (!zone) return;
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) processAtsFile(file);
  });
})();

// ── File handling ────────────────────────────────────────────
let atsResumeText = '';

function handleAtsFile(event) {
  const file = event.target.files[0];
  if (file) processAtsFile(file);
}

function processAtsFile(file) {
  const allowed = ['application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
  if (!allowed.includes(file.type) && !file.name.match(/\.(pdf|doc|docx|txt)$/i)) {
    alert('Please upload a PDF, DOC, DOCX, or TXT file.');
    return;
  }

  showFileInfo(file);
  readFileText(file);
}

function showFileInfo(file) {
  const info = document.getElementById('ats-file-info');
  info.style.display = 'flex';
  info.innerHTML = `
    <span style="font-size:18px;">📄</span>
    <span class="ats-file-info-name">${escAts(file.name)}</span>
    <span style="font-size:10.5px;color:var(--text3);">${(file.size/1024).toFixed(1)} KB</span>
    <span class="ats-file-remove" onclick="removeAtsFile()" title="Remove">✕</span>
  `;
  document.getElementById('atsAnalyzeBtn').disabled = false;
}

function removeAtsFile() {
  atsResumeText = '';
  document.getElementById('ats-file-info').style.display = 'none';
  document.getElementById('atsFileInput').value = '';
  document.getElementById('atsAnalyzeBtn').disabled = true;
  // Reset results
  document.getElementById('atsResultsEmpty').style.display = 'flex';
  document.getElementById('atsResultsContent').style.display = 'none';
}

function readFileText(file) {
  if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
    const reader = new FileReader();
    reader.onload = e => { atsResumeText = e.target.result; };
    reader.readAsText(file);
  } else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
    // For PDF: try to extract text via FileReader (basic extraction)
    const reader = new FileReader();
    reader.onload = e => {
      // Simple PDF text extraction — reads raw bytes for visible text strings
      const text = extractPdfText(e.target.result);
      atsResumeText = text || '[pdf-binary]';
    };
    reader.readAsText(file, 'latin1');
  } else {
    // DOC/DOCX: read as text (very basic, works for .txt-like content)
    const reader = new FileReader();
    reader.onload = e => { atsResumeText = e.target.result; };
    reader.readAsText(file);
  }
}

// Basic PDF text scraper (extracts strings between parentheses in PDF streams)
function extractPdfText(raw) {
  let text = '';
  // Extract text between BT and ET markers, grab Tj/TJ strings
  const btEtMatches = raw.match(/BT[\s\S]*?ET/g) || [];
  btEtMatches.forEach(block => {
    const tjMatches = block.match(/\(([^)]*)\)\s*Tj/g) || [];
    tjMatches.forEach(m => {
      const inner = m.match(/\(([^)]*)\)/);
      if (inner) text += inner[1] + ' ';
    });
    const tjArrMatches = block.match(/\[([^\]]*)\]\s*TJ/g) || [];
    tjArrMatches.forEach(m => {
      const inner = m.match(/\(([^)]*)\)/g) || [];
      inner.forEach(p => { text += p.replace(/[()]/g, '') + ' '; });
    });
  });
  // Also grab plain text runs
  const plainMatches = raw.match(/\(([A-Za-z0-9 ,.\-+@:/\\n]+)\)/g) || [];
  plainMatches.forEach(m => { text += m.replace(/[()]/g, '') + ' '; });
  return text.replace(/\s+/g, ' ').trim();
}

// ── Main ATS Analysis ────────────────────────────────────────
function runAtsCheck() {
  const resumeText = atsResumeText || getSampleTextForDemo();
  const jd = document.getElementById('ats-jd-input').value.trim();

  // Show loading state
  document.getElementById('atsResultsEmpty').style.display = 'none';
  document.getElementById('atsResultsContent').style.display = 'none';
  document.getElementById('atsResultsPanel').innerHTML = `
    <div class="ats-analyzing">
      <div class="ats-spinner"></div>
      <div class="ats-analyzing-text">Analyzing your resume…</div>
    </div>
  `;

  // Simulate async (gives time for file read)
  setTimeout(() => {
    const result = analyzeAts(resumeText, jd);
    renderAtsResults(result);
  }, 900);
}

// ── Analysis Engine ──────────────────────────────────────────
function analyzeAts(text, jd) {
  const t = text.toLowerCase();

  // ── 1. Contact Info (20 pts) ──
  let contactScore = 0;
  const contactDetails = [
    { check: /@[\w.-]+\.\w+/.test(t) || /email/i.test(t),            label: 'Email address', pts: 5 },
    { check: /(\+?\d[\d\s\-()]{8,})/.test(t) || /phone/i.test(t),   label: 'Phone number',  pts: 5 },
    { check: /linkedin/.test(t),                                       label: 'LinkedIn URL',  pts: 5 },
    { check: /(location|city|india|delhi|mumbai|bangalore|\bIN\b|address)/i.test(t), label: 'Location', pts: 5 },
  ];
  contactDetails.forEach(d => { if (d.check) contactScore += d.pts; });

  // ── 2. Section Structure (25 pts) ──
  let structScore = 0;
  const sections = [
    { keywords: ['summary', 'objective', 'profile', 'about'],        pts: 5,  label: 'Summary/Objective' },
    { keywords: ['experience', 'work history', 'employment'],         pts: 6,  label: 'Work Experience' },
    { keywords: ['education', 'degree', 'university', 'b.tech','btech','b.e','mba'], pts: 5, label: 'Education' },
    { keywords: ['skills', 'technical skills', 'core competencies'],  pts: 5,  label: 'Skills section' },
    { keywords: ['project', 'portfolio', 'github'],                    pts: 2,  label: 'Projects' },
    { keywords: ['certif', 'award', 'achievement'],                    pts: 2,  label: 'Certifications/Achievements' },
  ];
  sections.forEach(s => {
    if (s.keywords.some(k => t.includes(k))) structScore += s.pts;
  });

  // ── 3. Keyword Density (20 pts) ──
  const commonResumeKeywords = [
    'developed','implemented','managed','led','designed','built','improved',
    'achieved','delivered','collaborated','optimized','analyzed','created',
    'responsible','experience','years','team','project','client','results'
  ];
  let kwHits = commonResumeKeywords.filter(k => t.includes(k)).length;
  let densityScore = Math.min(20, Math.round((kwHits / commonResumeKeywords.length) * 20));

  // ── 4. Formatting Quality (15 pts) ──
  let formatScore = 15;
  const textLen = text.length;
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  // Too short
  if (wordCount < 100) { formatScore -= 8; }
  else if (wordCount < 200) { formatScore -= 4; }
  // Good length (300-700 words for 1-pager)
  if (wordCount > 800) { formatScore -= 3; } // might be too long
  // Check for bullet-like content
  if (/[•\-\*]/.test(text)) { formatScore = Math.min(15, formatScore + 2); }
  formatScore = Math.max(0, formatScore);

  // ── 5. JD Keyword Match (20 pts, only if JD provided) ──
  let jdScore = 0;
  let foundKws = [], missingKws = [];

  if (jd.trim()) {
    const jdWords = extractKeywords(jd);
    const matches = jdWords.filter(k => t.includes(k.toLowerCase()));
    const missed  = jdWords.filter(k => !t.includes(k.toLowerCase()));
    jdScore = Math.min(20, Math.round((matches.length / Math.max(1, jdWords.length)) * 20));
    foundKws   = matches.slice(0, 20);
    missingKws = missed.slice(0, 15);
  } else {
    // No JD — give partial credit for having tech keywords
    const techKws = extractTechKeywords(t);
    jdScore = Math.min(20, techKws.length * 2);
    foundKws = techKws.slice(0, 12);
  }

  // ── Total ──
  const total = contactScore + structScore + densityScore + formatScore + jdScore;

  const categories = [
    { icon: '📋', name: 'Contact Info',    score: contactScore, max: 20, color: '#60a5fa' },
    { icon: '🏗️', name: 'Section Structure', score: structScore, max: 25, color: '#a78bfa' },
    { icon: '🔑', name: 'Keyword Density', score: densityScore, max: 20, color: '#f59e0b' },
    { icon: '✨', name: 'Formatting',       score: formatScore,  max: 15, color: '#34d399' },
    { icon: '🎯', name: jd.trim() ? 'JD Keyword Match' : 'Tech Keywords', score: jdScore, max: 20, color: '#fb7185' },
  ];

  const suggestions = generateSuggestions(contactDetails, structScore, densityScore, formatScore, wordCount, jd, missingKws);

  return { total, categories, foundKws, missingKws, suggestions, hasJd: !!jd.trim() };
}

// ── Keyword Extractors ───────────────────────────────────────
function extractKeywords(jd) {
  const stopWords = new Set(['a','an','the','and','or','but','in','on','at','to','for','of','with','by',
    'from','as','is','was','are','were','be','been','being','have','has','had','do','does','did',
    'will','would','could','should','may','might','shall','must','can','that','this','these','those',
    'we','you','they','it','its','our','your','their','all','any','each','every','both','few','more',
    'most','other','some','such','no','not','only','own','same','so','than','too','very','just','into',
    'through','about','during','before','after','above','below','between','out','up','down','off',
    'over','under','again','further','then','once','here','there','when','where','why','how',
    'who','which','what','if','while','because','although','however','therefore','thus','hence']);

  return [...new Set(
    jd.toLowerCase()
      .replace(/[^a-z0-9+#.\s-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopWords.has(w))
  )].slice(0, 40);
}

function extractTechKeywords(text) {
  const techWords = ['javascript','python','java','react','node','angular','vue','php','laravel',
    'django','flask','express','mongodb','mysql','postgresql','sql','nosql','redis','docker',
    'kubernetes','aws','azure','gcp','git','linux','html','css','typescript','rest','api',
    'graphql','microservices','agile','scrum','ci/cd','devops','machine learning','ai'];
  return techWords.filter(k => text.includes(k));
}

// ── Suggestion Generator ─────────────────────────────────────
function generateSuggestions(contactDetails, structScore, densityScore, formatScore, wordCount, jd, missingKws) {
  const sug = [];

  // Contact
  contactDetails.filter(c => !c.check).forEach(c => {
    sug.push({ icon: '📋', text: `Add your ${c.label} — ATS systems extract contact details automatically.`, severity: 'high' });
  });

  // Structure
  if (structScore < 15) {
    sug.push({ icon: '🏗️', text: 'Use standard section headings like "Summary", "Experience", "Education", "Skills". Non-standard headings confuse ATS parsers.', severity: 'high' });
  }
  if (structScore < 20) {
    sug.push({ icon: '📝', text: 'Add a professional summary at the top — it\'s the first thing both ATS and recruiters read.', severity: 'medium' });
  }

  // Density
  if (densityScore < 10) {
    sug.push({ icon: '🔑', text: 'Use strong action verbs: Developed, Implemented, Led, Designed, Achieved. Each bullet should start with a verb.', severity: 'high' });
  }

  // Length
  if (wordCount < 200) {
    sug.push({ icon: '📏', text: 'Your resume seems too short. Aim for 400–700 words (1 page). Add more detail to experience bullets and your summary.', severity: 'high' });
  } else if (wordCount > 900) {
    sug.push({ icon: '✂️', text: 'Your resume may be too long. ATS systems and recruiters prefer concise 1-page resumes for under 5 years of experience.', severity: 'medium' });
  }

  // JD keywords
  if (jd && missingKws.length > 0) {
    sug.push({ icon: '🎯', text: `Your resume is missing these keywords from the job description: ${missingKws.slice(0,6).join(', ')}. Try to naturally incorporate them.`, severity: 'high' });
  }

  // Formatting tips
  sug.push({ icon: '🖋️', text: 'Avoid tables, text boxes, headers/footers, and images. ATS systems often skip content inside these elements.', severity: 'medium' });
  sug.push({ icon: '📁', text: 'Submit as a .docx file when possible. ATS systems parse Word documents more reliably than PDFs.', severity: 'low' });

  if (sug.length === 0) {
    sug.push({ icon: '✅', text: 'Great job! Your resume is well-structured for ATS systems. Keep keywords aligned with each specific job application.', severity: 'low' });
  }

  return sug;
}

// ── Render Results ───────────────────────────────────────────
function renderAtsResults(result) {
  // Rebuild results panel HTML (it was replaced with spinner)
  document.getElementById('atsResultsPanel').innerHTML = `
    <div id="atsResultsContent">
      <div class="ats-score-header">
        <div class="ats-score-ring-wrap">
          <svg class="ats-score-ring" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface3)" stroke-width="10"/>
            <circle cx="60" cy="60" r="52" fill="none" stroke-width="10"
              id="atsScoreCircle"
              stroke-linecap="round"
              stroke-dasharray="326.7"
              stroke-dashoffset="326.7"
              transform="rotate(-90 60 60)"/>
          </svg>
          <div class="ats-score-center">
            <div class="ats-score-num" id="atsScoreNum">0</div>
            <div class="ats-score-lbl">/ 100</div>
          </div>
        </div>
        <div class="ats-score-verdict">
          <div class="ats-verdict-badge" id="atsVerdictBadge">—</div>
          <div class="ats-verdict-desc" id="atsVerdictDesc"></div>
        </div>
      </div>

      <div class="section-title" style="margin-top:20px;">Score Breakdown</div>
      <div id="atsCategoryBars"></div>

      <div id="atsKwSection"></div>
      <div id="atsKwMissSection"></div>

      <div class="section-title" style="margin-top:20px;">Improvement Tips</div>
      <div id="atsSuggestions"></div>
    </div>
  `;

  const total = result.total;

  // ── Score ring animation ──
  setTimeout(() => {
    const circle = document.getElementById('atsScoreCircle');
    const circumference = 326.7;
    const offset = circumference - (total / 100) * circumference;
    let color = '#ef4444';
    if (total >= 80) color = '#10b981';
    else if (total >= 60) color = '#60a5fa';
    else if (total >= 40) color = '#f59e0b';
    circle.style.stroke = color;
    circle.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(.16,1,.3,1)';
    circle.style.strokeDashoffset = offset;
  }, 50);

  // ── Animated counter ──
  animateCounter('atsScoreNum', 0, total, 1000);

  // ── Verdict ──
  const verdictEl = document.getElementById('atsVerdictBadge');
  const descEl    = document.getElementById('atsVerdictDesc');
  let verdict, cls, desc;
  if (total >= 80) {
    verdict = '✓ Excellent'; cls = 'excellent';
    desc = 'Your resume is highly ATS-compatible. Strong structure, good keywords, and complete contact info. Minor tweaks can push it further.';
  } else if (total >= 60) {
    verdict = '◎ Good'; cls = 'good';
    desc = 'Your resume is mostly ATS-compatible with room for improvement. Address the suggestions below for better parsing accuracy.';
  } else if (total >= 40) {
    verdict = '⚠ Average'; cls = 'average';
    desc = 'Your resume may struggle with ATS parsers. Several critical elements are missing or weak. Review the tips below carefully.';
  } else {
    verdict = '✗ Needs Work'; cls = 'poor';
    desc = 'Your resume is likely to be filtered out by ATS systems. Please address the high-priority issues below before applying.';
  }
  verdictEl.textContent = verdict;
  verdictEl.className = 'ats-verdict-badge ' + cls;
  descEl.textContent = desc;

  // ── Category bars ──
  const barsEl = document.getElementById('atsCategoryBars');
  result.categories.forEach((cat, i) => {
    const pct = Math.round((cat.score / cat.max) * 100);
    const row = document.createElement('div');
    row.className = 'ats-cat-row';
    row.innerHTML = `
      <span class="ats-cat-icon">${cat.icon}</span>
      <span class="ats-cat-name">${cat.name}</span>
      <div class="ats-cat-bar-wrap">
        <div class="ats-cat-bar-fill" id="catBar${i}" style="width:0%;background:${cat.color}"></div>
      </div>
      <span class="ats-cat-score" style="color:${cat.color}">${cat.score}/${cat.max}</span>
    `;
    barsEl.appendChild(row);
    setTimeout(() => {
      document.getElementById('catBar' + i).style.width = pct + '%';
    }, 100 + i * 80);
  });

  // ── Keywords ──
  if (result.foundKws.length > 0) {
    document.getElementById('atsKwSection').innerHTML = `
      <div class="section-title" style="margin-top:20px;">${result.hasJd ? 'Keywords Found in Resume' : 'Tech Keywords Detected'}</div>
      <div class="ats-kw-chips">${result.foundKws.map(k=>`<span class="ats-kw-chip found">✓ ${escAts(k)}</span>`).join('')}</div>
    `;
  }
  if (result.missingKws.length > 0) {
    document.getElementById('atsKwMissSection').innerHTML = `
      <div class="section-title" style="margin-top:14px;">Keywords Missing from Resume</div>
      <div class="ats-kw-chips">${result.missingKws.map(k=>`<span class="ats-kw-chip missing">✗ ${escAts(k)}</span>`).join('')}</div>
    `;
  }

  // ── Suggestions ──
  const sugEl = document.getElementById('atsSuggestions');
  result.suggestions.forEach(s => {
    const div = document.createElement('div');
    div.className = 'ats-suggestion-item';
    div.innerHTML = `
      <span class="sug-icon">${s.icon}</span>
      <span class="sug-text">${escAts(s.text)}</span>
      <span class="sug-severity ${s.severity}">${s.severity}</span>
    `;
    sugEl.appendChild(div);
  });
}

// ── Helpers ──────────────────────────────────────────────────
function animateCounter(elId, from, to, duration) {
  const el = document.getElementById(elId);
  if (!el) return;
  const start = performance.now();
  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (to - from) * eased);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function escAts(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Demo fallback if file not yet read (pure binary PDF with no extractable text)
function getSampleTextForDemo() {
  return 'summary experience education skills javascript react node.js python sql git docker linkedin email phone location developed implemented managed led designed built improved achieved delivered collaborated team project client';
}
