// ============================================================ STATE
let state = {
  name:'',title:'',email:'',phone:'',location:'',website:'',summary:'',photo:'',
  exp:[],edu:[],skills:[],langs:[],certs:[],projs:[],
  template:'clean', accentColor:'#1e3a5f', headingFont:'Outfit',
  fontSize:100, skillStyle:'chips', showPhoto:false,
  sections:{summary:true,exp:true,projs:true,edu:true,skills:true,langs:true,certs:true},
  sectionOrder:['summary','exp','projs','edu','skills','langs','certs']
};
let zoomLevel=80, idCounter=0;

const accentColors = [
  '#1e3a5f','#0f172a','#166534','#6d28d9','#9f1239',
  '#0369a1','#065f46','#92400e','#1e1b4b','#374151'
];
const sectionLabels = {
  summary:'Summary', exp:'Experience', projs:'Projects',
  edu:'Education', skills:'Skills', langs:'Languages', certs:'Certifications'
};

// Default section order (ATS recommended for experienced)
const defaultSectionOrder = ['summary','exp','projs','edu','skills','langs','certs'];

// ============================================================ INIT
window.onload = () => {
  buildColorSwatches();
  buildSectionOrder();
  ['exp','edu','skill','lang','cert','proj'].forEach(t=>addEntry(t));
  applyZoom(); render(); tryLoadSaved();
};

function buildColorSwatches() {
  const wrap = document.getElementById('color-swatches');
  accentColors.forEach(c => {
    const el = document.createElement('div');
    el.className = 'color-swatch'+(c===state.accentColor?' selected':'');
    el.style.background = c;
    el.onclick = () => {
      document.querySelectorAll('.color-swatch').forEach(s=>s.classList.remove('selected'));
      el.classList.add('selected'); state.accentColor=c; render();
    };
    wrap.appendChild(el);
  });
}

// ── Section-order drag state ──
let secDragSrc = null;

function buildSectionOrder() {
  const wrap = document.getElementById('section-order-list');
  if (!wrap) return;
  wrap.innerHTML = '';
  state.sectionOrder.forEach(key => {
    const label = sectionLabels[key];
    const visible = state.sections[key];
    const row = document.createElement('div');
    row.className = 'sec-order-row';
    row.setAttribute('draggable', 'true');
    row.dataset.key = key;
    row.innerHTML = `
      <span class="sec-order-handle">⠿</span>
      <span class="sec-order-label">${label}</span>
      <div class="sec-order-arrows">
        <button class="icon-btn move-btn" style="width:22px;height:22px;font-size:11px;" title="Move up"   onclick="moveSec('${key}',-1)">↑</button>
        <button class="icon-btn move-btn" style="width:22px;height:22px;font-size:11px;" title="Move down" onclick="moveSec('${key}',+1)">↓</button>
      </div>
      <input type="checkbox" class="sec-order-vis" title="Toggle visibility"
        ${visible?'checked':''} style="width:auto;margin-left:6px;"
        onchange="state.sections['${key}']=this.checked;render()">`;

    // drag events
    row.addEventListener('dragstart', e => {
      secDragSrc = key;
      row.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', key);
    });
    row.addEventListener('dragend', () => {
      row.classList.remove('dragging');
      wrap.querySelectorAll('.sec-order-row').forEach(r=>r.classList.remove('drag-over'));
    });
    row.addEventListener('dragover', e => {
      e.preventDefault();
      if (secDragSrc !== key) row.classList.add('drag-over');
    });
    row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
    row.addEventListener('drop', e => {
      e.preventDefault();
      row.classList.remove('drag-over');
      if (!secDragSrc || secDragSrc === key) return;
      const from = state.sectionOrder.indexOf(secDragSrc);
      const to   = state.sectionOrder.indexOf(key);
      if (from < 0 || to < 0) return;
      state.sectionOrder.splice(from, 1);
      state.sectionOrder.splice(to, 0, secDragSrc);
      buildSectionOrder();
      render();
      notify('↕ Section moved!');
    });

    wrap.appendChild(row);
  });
}

function moveSec(key, dir) {
  const arr = state.sectionOrder;
  const idx = arr.indexOf(key);
  const ni  = idx + dir;
  if (ni < 0 || ni >= arr.length) return;
  [arr[idx], arr[ni]] = [arr[ni], arr[idx]];
  buildSectionOrder();
  render();
}

// ============================================================ TABS
function switchTab(tab,el){
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('panel-'+tab).classList.add('active');
}
function setTemplate(name,el){
  document.querySelectorAll('.tpl-card').forEach(c=>c.classList.remove('selected'));
  el.classList.add('selected'); state.template=name; render();
}
function setFont(font,el){
  document.querySelectorAll('.font-card').forEach(c=>c.classList.remove('selected'));
  el.classList.add('selected'); state.headingFont=font; render();
}

// ============================================================ ZOOM
function zoom(d){zoomLevel=Math.min(130,Math.max(40,zoomLevel+d));applyZoom();}
function applyZoom(){
  const w=document.getElementById('scaleWrap');
  const s=zoomLevel/100;
  w.style.transform=`scale(${s})`;
  w.style.transformOrigin='top center';
  w.style.marginBottom=`${(1-s)*-1123}px`;
  document.getElementById('zoom-label').textContent=zoomLevel+'%';
}

// ============================================================ PHOTO
function handlePhoto(e){
  const file=e.target.files[0]; if(!file)return;
  const r=new FileReader();
  r.onload=ev=>{
    state.photo=ev.target.result;
    document.getElementById('photoPreview').src=state.photo;
    document.getElementById('photoPreview').style.display='block';
    document.getElementById('photoIcon').style.display='none';
    render();
  };
  r.readAsDataURL(file);
}

// ============================================================ ENTRIES
function addEntry(type){
  const id=++idCounter, data={id,type};
  if(type==='exp') {data.role='';data.company='';data.start='';data.end='';data.desc='';}
  else if(type==='edu') {data.degree='';data.school='';data.start='';data.end='';}
  else if(type==='skill'){data.name='';data.level=3;}
  else if(type==='lang') {data.name='';data.level='Fluent';}
  else if(type==='cert') {data.name='';data.issuer='';data.year='';}
  else if(type==='proj') {data.name='';data.tech='';data.link='';data.desc='';}

  const key={exp:'exp',edu:'edu',skill:'skills',lang:'langs',cert:'certs',proj:'projs'}[type];
  state[key].push(data);
  renderList(type); render();
}

function removeEntry(type,id){
  const key={exp:'exp',edu:'edu',skill:'skills',lang:'langs',cert:'certs',proj:'projs'}[type];
  state[key]=state[key].filter(e=>e.id!==id);
  renderList(type); render();
}

function getArr(type){
  return state[{exp:'exp',edu:'edu',skill:'skills',lang:'langs',cert:'certs',proj:'projs'}[type]]||[];
}

// ── drag state ──
let dragSrcType = null;
let dragSrcId   = null;

function renderList(type){
  const el = document.getElementById(type+'-list');
  if(!el) return;
  const arr = getArr(type);
  el.innerHTML = '';
  arr.forEach(entry => el.appendChild(buildEntryEl(type, entry)));
}

function buildEntryEl(type, entry){
  const wrap = document.createElement('div');
  wrap.className = 'list-item';
  wrap.setAttribute('draggable','true');
  wrap.dataset.id   = entry.id;
  wrap.dataset.type = type;

  const idx    = getArr(type).findIndex(e=>e.id===entry.id)+1;
  const labels = {exp:'Experience',edu:'Education',skill:'Skill',lang:'Language',cert:'Cert',proj:'Project'};
  let inner = '';

  if(type==='exp') inner=`
    <div class="field-group"><label>Job Title</label>
      <input type="text" value="${ev(entry.role)}" placeholder="Full Stack Developer" oninput="upd('exp',${entry.id},'role',this.value)"></div>
    <div class="field-group"><label>Company</label>
      <input type="text" value="${ev(entry.company)}" placeholder="Company Name" oninput="upd('exp',${entry.id},'company',this.value)"></div>
    <div class="row-2">
      <div class="field-group"><label>Start</label><input type="text" value="${ev(entry.start)}" placeholder="Jan 2022" oninput="upd('exp',${entry.id},'start',this.value)"></div>
      <div class="field-group"><label>End</label><input type="text" value="${ev(entry.end)}" placeholder="Present" oninput="upd('exp',${entry.id},'end',this.value)"></div>
    </div>
    <div class="field-group"><label>Description <span style="color:var(--success);font-size:10px;">(action verbs + metrics)</span></label>
      <textarea rows="3" placeholder="• Built X that improved Y by Z%..." oninput="upd('exp',${entry.id},'desc',this.value)">${ev(entry.desc)}</textarea></div>`;

  else if(type==='edu') inner=`
    <div class="field-group"><label>Degree</label>
      <input type="text" value="${ev(entry.degree)}" placeholder="B.Tech Computer Science" oninput="upd('edu',${entry.id},'degree',this.value)"></div>
    <div class="field-group"><label>University</label>
      <input type="text" value="${ev(entry.school)}" placeholder="University Name" oninput="upd('edu',${entry.id},'school',this.value)"></div>
    <div class="row-2">
      <div class="field-group"><label>Start</label><input type="text" value="${ev(entry.start)}" placeholder="2019" oninput="upd('edu',${entry.id},'start',this.value)"></div>
      <div class="field-group"><label>End</label><input type="text" value="${ev(entry.end)}" placeholder="2023" oninput="upd('edu',${entry.id},'end',this.value)"></div>
    </div>`;

  else if(type==='skill') inner=`
    <div class="row-2">
      <div class="field-group"><label>Skill</label>
        <input type="text" value="${ev(entry.name)}" placeholder="React" oninput="upd('skill',${entry.id},'name',this.value)"></div>
      <div class="field-group"><label>Level</label>
        <div class="skill-level-wrap" id="dots-${entry.id}">
          ${[1,2,3,4,5].map(n=>`<div class="skill-dot ${n<=entry.level?'active':''}" onclick="setSkillLevel(${entry.id},${n})"></div>`).join('')}
        </div></div>
    </div>`;

  else if(type==='lang') inner=`
    <div class="row-2">
      <div class="field-group"><label>Language</label>
        <input type="text" value="${ev(entry.name)}" placeholder="Hindi" oninput="upd('lang',${entry.id},'name',this.value)"></div>
      <div class="field-group"><label>Level</label>
        <select oninput="upd('lang',${entry.id},'level',this.value)">
          ${['Native','Fluent','Advanced','Intermediate','Basic'].map(l=>`<option ${l===entry.level?'selected':''}>${l}</option>`).join('')}
        </select></div>
    </div>`;

  else if(type==='cert') inner=`
    <div class="field-group"><label>Certification Name</label>
      <input type="text" value="${ev(entry.name)}" placeholder="AWS Solutions Architect" oninput="upd('cert',${entry.id},'name',this.value)"></div>
    <div class="row-2">
      <div class="field-group"><label>Issuer</label><input type="text" value="${ev(entry.issuer)}" placeholder="Amazon" oninput="upd('cert',${entry.id},'issuer',this.value)"></div>
      <div class="field-group"><label>Year</label><input type="text" value="${ev(entry.year)}" placeholder="2024" oninput="upd('cert',${entry.id},'year',this.value)"></div>
    </div>`;

  else if(type==='proj') inner=`
    <div class="field-group"><label>Project Name</label>
      <input type="text" value="${ev(entry.name)}" placeholder="E-Commerce Platform" oninput="upd('proj',${entry.id},'name',this.value)"></div>
    <div class="row-2">
      <div class="field-group"><label>Tech Stack</label><input type="text" value="${ev(entry.tech)}" placeholder="React, Node, MongoDB" oninput="upd('proj',${entry.id},'tech',this.value)"></div>
      <div class="field-group"><label>Link</label><input type="url" value="${ev(entry.link)}" placeholder="github.com/..." oninput="upd('proj',${entry.id},'link',this.value)"></div>
    </div>
    <div class="field-group"><label>Description</label>
      <textarea rows="2" placeholder="Built a platform that... Achieved X% improvement..." oninput="upd('proj',${entry.id},'desc',this.value)">${ev(entry.desc)}</textarea></div>`;

  wrap.innerHTML=`
    <div class="list-item-header">
      <div class="list-item-left">
        <div class="drag-handle" title="Drag to reorder">⠿</div>
        <span class="list-item-title">${labels[type]} #${idx}</span>
      </div>
      <div class="list-item-actions">
        <button class="icon-btn move-btn" title="Move up"   onclick="moveEntry('${type}',${entry.id},-1)">↑</button>
        <button class="icon-btn move-btn" title="Move down" onclick="moveEntry('${type}',${entry.id},+1)">↓</button>
        <button class="icon-btn" title="Delete" onclick="removeEntry('${type}',${entry.id})">✕</button>
      </div>
    </div>${inner}`;

  // ── Drag events ──
  wrap.addEventListener('dragstart', e => {
    dragSrcType = type;
    dragSrcId   = entry.id;
    wrap.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', entry.id); // required for Firefox
  });

  wrap.addEventListener('dragend', () => {
    wrap.classList.remove('dragging');
    document.querySelectorAll('.list-item.drag-over').forEach(el=>el.classList.remove('drag-over'));
  });

  wrap.addEventListener('dragover', e => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if(dragSrcId !== entry.id) wrap.classList.add('drag-over');
  });

  wrap.addEventListener('dragleave', () => {
    wrap.classList.remove('drag-over');
  });

  wrap.addEventListener('drop', e => {
    e.preventDefault();
    wrap.classList.remove('drag-over');
    if(dragSrcId === entry.id || dragSrcType !== type) return;

    // reorder array
    const key = {exp:'exp',edu:'edu',skill:'skills',lang:'langs',cert:'certs',proj:'projs'}[type];
    const arr  = state[key];
    const fromIdx = arr.findIndex(x=>x.id===dragSrcId);
    const toIdx   = arr.findIndex(x=>x.id===entry.id);
    if(fromIdx < 0 || toIdx < 0) return;

    const [moved] = arr.splice(fromIdx, 1);
    arr.splice(toIdx, 0, moved);

    renderList(type);
    render();
    notify('↕ Reordered!');
  });

  return wrap;
}

// Move entry up or down by 1 position
function moveEntry(type, id, dir){
  const key = {exp:'exp',edu:'edu',skill:'skills',lang:'langs',cert:'certs',proj:'projs'}[type];
  const arr  = state[key];
  const idx  = arr.findIndex(e=>e.id===id);
  const newIdx = idx + dir;
  if(newIdx < 0 || newIdx >= arr.length) return;
  [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
  renderList(type);
  render();
}

function ev(s){return(s||'').replace(/"/g,'&quot;');}
function esc(s){return(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');}
function upd(type,id,field,val){
  const arr=getArr(type), entry=arr.find(e=>e.id===id);
  if(entry){entry[field]=val;render();}
}
function setSkillLevel(id,level){
  const e=state.skills.find(s=>s.id===id); if(e)e.level=level;
  document.querySelectorAll(`#dots-${id} .skill-dot`).forEach((d,i)=>d.classList.toggle('active',i<level));
  render();
}

// ============================================================ READ FORM
function readForm(){
  ['name','title','email','phone','location','website','summary'].forEach(k=>{
    const el=document.getElementById('f-'+k); if(el)state[k]=el.value;
  });
  state.fontSize   = parseInt(document.getElementById('opt-fontsize').value);
  state.skillStyle = document.getElementById('opt-skill-style').value;
  state.showPhoto  = document.getElementById('opt-photo').checked;
}

// ============================================================ RENDER
function render(){
  readForm();
  if(!state.projs) state.projs=[];
  if(state.sections.projs===undefined) state.sections.projs=true;
  if(!state.sectionOrder||state.sectionOrder.length!==7)
    state.sectionOrder=[...defaultSectionOrder];

  const sheet=document.getElementById('resumeSheet');
  sheet.className='resume-sheet tpl-'+state.template;
  sheet.style.setProperty('--tp',state.accentColor);

  const fStacks={'Outfit':"'Outfit','Inter',sans-serif",'Inter':"'Inter',sans-serif",
    'Source Serif 4':"'Source Serif 4',Georgia,serif",'Georgia':"Georgia,serif"};
  sheet.style.setProperty('--th', fStacks[state.headingFont]||fStacks['Outfit']);
  sheet.style.fontSize=(state.fontSize*0.01*13)+'px';

  const t=state.template;
  if(t==='clean')  renderClean(sheet);
  else if(t==='slate')  renderSlate(sheet);
  else if(t==='forest') renderForest(sheet);
}

// Build ordered body sections respecting sectionOrder + visibility
function buildBodySections(){
  const p = state;
  const map = {
    summary: () => p.sections.summary&&p.summary ? sec('Summary',`<div class="re-desc">${esc(p.summary)}</div>`) : '',
    exp:     () => p.sections.exp     ? sec('Experience',    entryBlocks(p.exp,'company','role'))        : '',
    projs:   () => p.sections.projs   ? sec('Projects',      projBlocks(p.projs))                        : '',
    edu:     () => p.sections.edu     ? sec('Education',     entryBlocks(p.edu,'school','degree'))        : '',
    skills:  () => p.sections.skills&&p.skills.filter(s=>s.name).length ? sec('Skills', skillsBlock())  : '',
    langs:   () => p.sections.langs&&p.langs.filter(l=>l.name).length   ? sec('Languages', langsBlock()): '',
    certs:   () => p.sections.certs&&p.certs.filter(c=>c.name).length   ? sec('Certifications',certsBlock(p.certs)) : '',
  };
  return state.sectionOrder.map(k => (map[k]?map[k]():'')).join('');
}

// ---- helpers ----
function photoEl(style){
  if(!state.showPhoto||!state.photo)return'';
  return`<img src="${state.photo}" style="${style}" alt="Profile">`;
}

function contactHTML(color){
  const items=[state.email,state.phone,state.location,state.website].filter(Boolean);
  if(!items.length)return'';
  return`<div class="rh-contact" style="${color?'color:'+color:''}">
    ${items.map(i=>`<span>${esc(i)}</span>`).join('')}
  </div>`;
}

function entryBlocks(arr, org_field, title_field){
  return arr.filter(e=>e[title_field||'role']||e[org_field]).map(e=>`
    <div class="re">
      <div class="re-row">
        <div class="re-title">${esc(e[title_field||'role']||e.degree||e.name||'')}</div>
        <div class="re-date">${esc((e.start?e.start+' – ':'')+(e.end||''))}</div>
      </div>
      ${e[org_field]?`<div class="re-org">${esc(e[org_field])}</div>`:''}
      ${e.desc?`<div class="re-desc">${esc(e.desc)}</div>`:''}
    </div>`).join('');
}

function projBlocks(arr){
  return arr.filter(p=>p.name).map(p=>`
    <div class="re">
      <div class="re-row">
        <div class="re-title">${esc(p.name)}${p.link?` <span style="font-size:10.5px;font-weight:400;color:#9ca3af;">| ${esc(p.link)}</span>`:''}</div>
      </div>
      ${p.tech?`<div class="re-org">${esc(p.tech)}</div>`:''}
      ${p.desc?`<div class="re-desc">${esc(p.desc)}</div>`:''}
    </div>`).join('');
}

function skillsBlock(){
  const sk=state.skills.filter(s=>s.name);
  if(!sk.length)return'';
  const st=state.skillStyle;
  if(st==='plain')
    return`<p class="sk-plain">${sk.map(s=>esc(s.name)).join(' &bull; ')}</p>`;
  if(st==='bars')
    return sk.map(s=>`<div class="sk-bar">
      <div class="sk-bar-lbl">${esc(s.name)}</div>
      <div class="sk-bar-trk"><div class="sk-bar-fil" style="width:${s.level*20}%"></div></div>
    </div>`).join('');
  // chips
  return`<div class="sk-list">${sk.map(s=>`<span class="sk-chip">${esc(s.name)}</span>`).join('')}</div>`;
}

function langsBlock(){
  const l=state.langs.filter(l=>l.name);
  if(!l.length)return'';
  return`<div class="lang-row">${l.map(l=>`<span>${esc(l.name)} <span style="color:#9ca3af;">(${esc(l.level)})</span></span>`).join('')}</div>`;
}

function certsBlock(arr){
  return arr.filter(c=>c.name).map(c=>`
    <div class="re">
      <div class="re-row">
        <div class="re-title">${esc(c.name)}</div>
        <div class="re-date">${esc(c.year)}</div>
      </div>
      ${c.issuer?`<div class="re-org">${esc(c.issuer)}</div>`:''}
    </div>`).join('');
}

function sec(title, content){
  if(!content||!content.trim())return'';
  return`<div class="rs"><div class="rs-title">${title}</div>${content}</div>`;
}

// ---- CLEAN PRO ----
function renderClean(sheet){
  const p=state;
  sheet.innerHTML=`
    <div class="rh">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <div>
          <div class="rh-name" style="font-family:var(--th,'Outfit',sans-serif)">${esc(p.name)||'Your Name'}</div>
          <div class="rh-title">${esc(p.title)||'Professional Title'}</div>
          ${contactHTML('')}
        </div>
        ${photoEl('width:68px;height:68px;border-radius:4px;object-fit:cover;border:2px solid #e2e8f0;')}
      </div>
    </div>
    <div class="rb">${buildBodySections()}</div>`;
}

// ---- SLATE PRO ----
function renderSlate(sheet){
  const p=state;
  sheet.innerHTML=`
    <div class="rh">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <div>
          <div class="rh-name" style="font-family:var(--th,'Outfit',sans-serif)">${esc(p.name)||'Your Name'}</div>
          <div class="rh-title">${esc(p.title)||'Professional Title'}</div>
          ${contactHTML('rgba(255,255,255,.72)')}
        </div>
        ${photoEl('width:68px;height:68px;border-radius:6px;object-fit:cover;border:2px solid rgba(255,255,255,.2);')}
      </div>
    </div>
    <div class="rb">${buildBodySections()}</div>`;
}

// ---- FOREST ----
function renderForest(sheet){
  const p=state;
  sheet.innerHTML=`
    <div class="rh">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <div>
          <div class="rh-name" style="font-family:var(--th,'Source Serif 4',Georgia,serif)">${esc(p.name)||'Your Name'}</div>
          <div class="rh-title">${esc(p.title)||'Professional Title'}</div>
          ${contactHTML('')}
        </div>
        ${photoEl('width:68px;height:68px;border-radius:4px;object-fit:cover;border:2px solid #bbf7d0;')}
      </div>
    </div>
    <div class="rb">${buildBodySections()}</div>`;
}

// ============================================================ PRINT
function printResume(){
  // Inject a temporary <style> that overrides print CSS for multi-page
  const styleId = '__rf_print_style__';
  let s = document.getElementById(styleId);
  if(!s){ s = document.createElement('style'); s.id = styleId; document.head.appendChild(s); }
  s.textContent = `
    @media print {
      @page { size: A4 portrait; margin: 15mm 15mm 15mm 15mm; }
      html, body { margin:0!important; padding:0!important; background:white!important; width:auto!important; height:auto!important; overflow:visible!important; }
      body > *:not(#rf-print-wrap) { display:none!important; }
      #rf-print-wrap {
        display: block!important;
        position: static!important;
        width: 100%!important;
        background: white!important;
      }
      #rf-print-wrap .resume-sheet {
        width: 100%!important;
        min-height: unset!important;
        max-height: unset!important;
        height: auto!important;
        overflow: visible!important;
        box-shadow: none!important;
        transform: none!important;
        margin: 0!important;
        padding: 0!important;
        page-break-after: auto;
      }
      /* Allow sections to break across pages naturally */
      #rf-print-wrap .rs {
        page-break-inside: avoid;
        break-inside: avoid;
      }
      #rf-print-wrap .re {
        page-break-inside: avoid;
        break-inside: avoid;
      }
      #rf-print-wrap .rh {
        page-break-after: avoid;
        break-after: avoid;
      }
    }
  `;

  // Create or reuse a print wrapper div outside the workspace
  let wrap = document.getElementById('rf-print-wrap');
  if(!wrap){
    wrap = document.createElement('div');
    wrap.id = 'rf-print-wrap';
    wrap.style.display = 'none';
    document.body.appendChild(wrap);
  }

  // Clone the live resume sheet into the wrapper
  const src = document.getElementById('resumeSheet');
  const clone = src.cloneNode(true);
  clone.style.cssText = src.style.cssText; // carry over CSS vars
  clone.style.setProperty('--tp', state.accentColor);
  clone.style.setProperty('--th', src.style.getPropertyValue('--th'));
  clone.style.transform = 'none';
  clone.style.boxShadow = 'none';
  clone.style.margin = '0';
  clone.style.width = '100%';
  clone.style.minHeight = 'unset';
  clone.style.height = 'auto';
  clone.style.overflow = 'visible';

  wrap.innerHTML = '';
  wrap.appendChild(clone);

  window.print();
}

// ============================================================ SAVE / LOAD
function saveToLocalStorage(){
  readForm();
  localStorage.setItem('rf_v3',JSON.stringify(state));
  notify('✓ Saved!');
}

function tryLoadSaved(){
  try{
    const saved=localStorage.getItem('rf_v3');
    if(!saved)return;
    const s=JSON.parse(saved);
    Object.assign(state,s);
    if(!state.projs) state.projs=[];
    if(state.sections.projs===undefined) state.sections.projs=true;
    if(!state.sectionOrder||state.sectionOrder.length!==7)
      state.sectionOrder=[...defaultSectionOrder];
    fillForm();
    buildSectionOrder();
    ['exp','edu','skill','lang','cert','proj'].forEach(t=>renderList(t));
    render();
  }catch(e){}
}

function fillForm(){
  ['name','title','email','phone','location','website','summary'].forEach(k=>{
    const el=document.getElementById('f-'+k); if(el)el.value=state[k]||'';
  });
  const fs=document.getElementById('opt-fontsize');
  if(fs)fs.value=state.fontSize;
  document.getElementById('font-size-val').textContent=state.fontSize;
  const sk=document.getElementById('opt-skill-style');
  if(sk)sk.value=state.skillStyle;
}

function exportJSON(){
  readForm();
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='resume.json'; a.click();
  notify('⬇ Exported!');
}

function loadSample(){
  document.getElementById('f-name').value    ='Sahil Sharma';
  document.getElementById('f-title').value   ='Full Stack Developer';
  document.getElementById('f-email').value   ='sahil.sharma@email.com';
  document.getElementById('f-phone').value   ='+91 98765 43210';
  document.getElementById('f-location').value='Delhi, India';
  document.getElementById('f-website').value ='linkedin.com/in/sahilsharma';
  document.getElementById('f-summary').value =
    'Motivated Full Stack Developer with 2+ years of hands-on experience designing, developing, and deploying scalable web applications. Proficient in Laravel, React, and REST APIs. Strong focus on clean code, performance optimization, and on-time delivery.';

  state.exp=[
    {id:++idCounter,type:'exp',role:'Full Stack Developer',company:'Core Tech Info',start:'June 2025',end:'Present',
     desc:'• Built end-to-end web applications using React and Laravel\n• Integrated REST APIs reducing data fetch latency by 35%\n• Optimized MySQL queries improving dashboard speed by 40%'},
    {id:++idCounter,type:'exp',role:'Laravel Developer',company:'Core Tech Info',start:'May 2024',end:'June 2025',
     desc:'• Developed backend systems handling 10k+ daily requests\n• Implemented JWT authentication and role-based access control\n• Delivered 5+ projects on schedule in Agile environment'},
  ];
  state.edu=[
    {id:++idCounter,type:'edu',degree:'B.Tech Computer Science',school:'Delhi Technical University',start:'2020',end:'2024'},
  ];
  state.skills=[
    {id:++idCounter,type:'skill',name:'Laravel',level:5},
    {id:++idCounter,type:'skill',name:'React',level:4},
    {id:++idCounter,type:'skill',name:'JavaScript',level:5},
    {id:++idCounter,type:'skill',name:'Node.js',level:3},
    {id:++idCounter,type:'skill',name:'MySQL',level:4},
    {id:++idCounter,type:'skill',name:'Python',level:3},
    {id:++idCounter,type:'skill',name:'REST APIs',level:5},
    {id:++idCounter,type:'skill',name:'Git',level:4},
  ];
  state.langs=[
    {id:++idCounter,type:'lang',name:'Hindi',level:'Native'},
    {id:++idCounter,type:'lang',name:'English',level:'Fluent'},
  ];
  state.certs=[
    {id:++idCounter,type:'cert',name:'Laravel Certified Developer',issuer:'Laravel',year:'2024'},
  ];
  state.projs=[
    {id:++idCounter,type:'proj',name:'Food Delivery Web App',
     tech:'Laravel, React, MySQL, Stripe API',link:'github.com/sahil/food-delivery',
     desc:'Full-stack food ordering platform with real-time order tracking, payment integration, and admin dashboard. 500+ active users.'},
    {id:++idCounter,type:'proj',name:'Task Management System',
     tech:'Node.js, Express, MongoDB, React',link:'github.com/sahil/taskflow',
     desc:'Collaborative task manager with drag-and-drop boards, real-time WebSocket updates, and team permissions.'},
  ];

  state.sectionOrder = [...defaultSectionOrder];
  buildSectionOrder();
  ['exp','edu','skill','lang','cert','proj'].forEach(t=>renderList(t));
  render(); notify('✓ Sample loaded!');
}

function notify(msg){
  const n=document.createElement('div');
  n.className='notif'; n.textContent=msg;
  document.body.appendChild(n);
  setTimeout(()=>n.remove(),2500);
}