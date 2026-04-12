// ════════════════════════════════════════════════════════════
// CONFIG
// ════════════════════════════════════════════════════════════
const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000'
  : ''; // Update this with your production backend URL or use relative paths if on the same domain

// ════════════════════════════════════════════════════════════
// ROUTER
// ════════════════════════════════════════════════════════════
const VIEWS = ['home','analyze','dashboard','builder'];
let radarBuilt = false;

function goTo(view) {
  // Hide all views
  VIEWS.forEach(v => document.getElementById('view-'+v).classList.remove('active'));
  document.getElementById('view-'+view).classList.add('active');

  // Update nav active states
  VIEWS.forEach(v => {
    const btn = document.getElementById('nl-'+v);
    if(btn) btn.classList.remove('active');
  });
  const activeBtn = document.getElementById('nl-'+view);
  if(activeBtn) activeBtn.classList.add('active');

  // Close mobile menu
  document.getElementById('navLinks').classList.remove('open');
  document.getElementById('hamburger').classList.remove('open');

  // Scroll to top
  window.scrollTo({top:0, behavior:'smooth'});

  // Dashboard: load data
  if(view === 'dashboard') loadDashboard();

  // Home: start reveal observer
  if(view === 'home') initReveal();

  // Builder: init skill picker
  if(view === 'builder') { if(!document.getElementById('skillPicker').children.length) initSkillPicker(); }
}

// ════════════════════════════════════════════════════════════
// NAV / HAMBURGER
// ════════════════════════════════════════════════════════════
function toggleMenu() {
  document.getElementById('hamburger').classList.toggle('open');
  document.getElementById('navLinks').classList.toggle('open');
}

document.addEventListener('click', e => {
  const nav = document.getElementById('navLinks');
  const burger = document.getElementById('hamburger');
  if (nav && burger && !nav.contains(e.target) && !burger.contains(e.target)) {
    nav.classList.remove('open');
    burger.classList.remove('open');
  }
});

// ════════════════════════════════════════════════════════════
// SCROLL REVEAL (HOME)
// ════════════════════════════════════════════════════════════
function initReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if(e.isIntersecting) e.target.classList.add('visible'); });
  }, {threshold:0.08});
  document.querySelectorAll('#view-home .reveal').forEach(el => obs.observe(el));
}
initReveal();

// ════════════════════════════════════════════════════════════
// OVERLAY / LOADING
// ════════════════════════════════════════════════════════════
function showOverlay(title, stepLabels) {
  const ov = document.getElementById('overlay');
  document.getElementById('ovTitle').textContent = title;
  const stepsEl = document.getElementById('ovSteps');
  stepsEl.innerHTML = stepLabels.map(s => `<div class="ov-step">${s}</div>`).join('');
  ov.classList.add('show');
  let cur = 0;
  const steps = stepsEl.querySelectorAll('.ov-step');
  const delays = [700,700,700,700,700];
  function next() {
    if(cur > 0) { steps[cur-1].classList.remove('on'); steps[cur-1].classList.add('done'); }
    if(cur < steps.length) { steps[cur].classList.add('on'); cur++; setTimeout(next, delays[cur-1]||700); }
  }
  next();
}
function hideOverlay() {
  const ov = document.getElementById('overlay');
  if (ov) ov.classList.remove('show');
}

// ════════════════════════════════════════════════════════════
// ANALYZE
// ════════════════════════════════════════════════════════════
const JD_PRESETS = {
  ds: `We are looking for a Data Scientist.\nRequirements:\n- Python, SQL, Machine Learning\n- Deep Learning, TensorFlow, NLP\n- Pandas, NumPy, Scikit-learn\n- AWS or GCP experience\n- Docker and Git knowledge`,
  ml: `Machine Learning Engineer:\n- Python, TensorFlow, PyTorch\n- Docker, Kubernetes\n- FastAPI or Flask\n- Git, CI/CD\n- Mathematics and statistics`,
  web: `Full Stack Web Developer:\n- React, JavaScript, HTML5, CSS3\n- Node.js, Express.js\n- MongoDB or PostgreSQL\n- Git, GitHub, CI/CD`,
  da: `Data Analyst:\n- SQL, Python or R\n- Excel, Power BI, Tableau\n- Pandas, NumPy\n- Statistical analysis`,
  be: `Backend Developer:\n- Python or Node.js\n- REST APIs, GraphQL\n- PostgreSQL, Redis\n- Docker, AWS`,
  fe: `Frontend Developer:\n- React.js, Next.js, TypeScript\n- HTML5, CSS3, Tailwind CSS\n- State management (Redux, Zustand)\n- REST API integration, Git\n- Figma and responsive design`,
  devops: `DevOps Engineer:\n- AWS, GCP or Azure\n- Docker, Kubernetes, Terraform\n- CI/CD pipelines (Jenkins, GitHub Actions)\n- Linux, Bash scripting\n- Monitoring: Prometheus, Grafana`,
  android: `Android Developer:\n- Kotlin, Java\n- Android SDK, Jetpack Compose\n- MVVM architecture, Room DB\n- REST APIs, Firebase\n- Git and Play Store deployment`,
  aiml: `AI/ML Research Engineer:\n- Python, PyTorch, TensorFlow\n- Computer Vision, NLP, LLMs\n- Hugging Face, ONNX, TensorRT\n- CUDA, GPU programming\n- Research paper reading & implementation`,
  cloud: `Cloud Solutions Architect:\n- AWS / GCP / Azure (multi-cloud)\n- Serverless, Lambda, Cloud Functions\n- IaC: Terraform, CloudFormation\n- Networking, VPC, IAM, Security\n- Cost optimization and SLA management`,
  cyber: `Cybersecurity Analyst:\n- Network security, Firewalls, VPN\n- SIEM tools, Splunk, IBM QRadar\n- Penetration testing, Kali Linux\n- OWASP Top 10, Vulnerability assessment\n- Incident response and forensics`,
  pm: `Product Manager:\n- Product roadmapping, Agile/Scrum\n- Jira, Confluence, Figma\n- User research, A/B testing\n- Stakeholder management\n- KPIs, OKRs, data-driven decisions`
};

let fileAttached = false;
const fileInput = () => document.getElementById('resumeFile');
const uploadZone = () => document.getElementById('uploadZone');

document.addEventListener('DOMContentLoaded', () => {
  const fi = fileInput();
  if(fi) fi.addEventListener('change', () => { if(fi.files.length > 0) showFile(fi.files[0].name); });
  const uz = uploadZone();
  if(uz) {
    uz.addEventListener('dragover', e => { e.preventDefault(); uz.classList.add('drag-over'); });
    uz.addEventListener('dragleave', () => uz.classList.remove('drag-over'));
    uz.addEventListener('drop', e => { e.preventDefault(); uz.classList.remove('drag-over'); if(e.dataTransfer.files.length > 0) showFile(e.dataTransfer.files[0].name); });
  }
  const jd = document.getElementById('jdInput');
  if(jd) jd.addEventListener('input', () => { document.getElementById('charCount').textContent = jd.value.length + ' characters'; checkReady(); });
});

function showFile(name) { fileAttached = true; document.getElementById('fileName').textContent = name; document.getElementById('fileSelected').classList.add('show'); markStep(1,'done'); markStep(2,'active'); checkReady(); }
function removeFile() { fileAttached = false; const fs = document.getElementById('fileSelected'); if(fs) fs.classList.remove('show'); const fi = fileInput(); if(fi) fi.value = ''; markStep(1,'active'); markStep(2,''); checkReady(); }
function loadPreset(key) { const jd = document.getElementById('jdInput'); if(jd) { jd.value = JD_PRESETS[key]; document.getElementById('charCount').textContent = jd.value.length + ' characters'; checkReady(); } }
function checkReady() {
  const jd = document.getElementById('jdInput');
  const hasJD = jd && jd.value.trim().length > 20;
  const btn = document.getElementById('analyzeBtn');
  if(btn) btn.disabled = !hasJD;
  if(hasJD && fileAttached) { markStep(2,'done'); markStep(3,'active'); }
  else if(hasJD) { markStep(2,'active'); }
}
function clearAll() { removeFile(); const jd = document.getElementById('jdInput'); if(jd) { jd.value = ''; document.getElementById('charCount').textContent = '0 characters'; } [1,2,3,4,5].forEach(i => markStep(i, i===1?'active':'')); checkReady(); }
function markStep(n, state) {
  const c = document.getElementById('sc'+n); const l = document.getElementById('sl'+n);
  if(!c) return;
  c.className = 'step-circle' + (state ? ' '+state : '');
  l.className = 'step-label' + (state ? ' '+state : '');
  c.textContent = state === 'done' ? '✓' : n;
  if(n < 5) { const ln = document.getElementById('line'+n); if(ln) ln.className = 'step-line' + (state==='done'?' done':''); }
}

async function startAnalysis() {
  showOverlay('Analyzing your resume…', [
    'Extracting resume text',
    'Running AI skill extraction',
    'Comparing with job description',
    'Calculating ATS score',
    'Generating recommendations'
  ]);

  const DEMO = {
    success: true, ai_powered: false,
    resume_score: 72, skill_match_percent: 68, ats_score: 78,
    score_msg: 'Good — room to improve',
    total_matched: 7, total_missing: 3,
    matched_skills: ['Python','SQL','Pandas','NumPy','Scikit-Learn','Flask','Git'],
    missing_skills: ['TensorFlow','Deep Learning','NLP'],
    tips: ['Add TensorFlow to skills','Include quantified achievements','Add Deep Learning projects'],
    career_paths: [
      {role:'Data Scientist',match_pct:85},{role:'ML Engineer',match_pct:72},{role:'Data Analyst',match_pct:80}
    ],
    rewrite_suggestions: [{
      original:'Worked on machine learning project using Python.',
      improved:'Built ML classification model with Python & Scikit-learn achieving 92% accuracy on 10,000 samples.'
    }],
    interview_questions: [
      'Explain overfitting vs underfitting and how you handle each.',
      'Walk me through building a classifier on an imbalanced dataset.',
      'What is cross-validation and why is it important?',
      'Describe an ML project you built end-to-end.',
      'What is the bias-variance tradeoff?'
    ],
    salary_range: {min:'8 LPA',max:'12 LPA',currency:'INR',experience:'Fresher'},
    ats_checklist: [
      {label:'Contact info present',pass:true},{label:'Skills section found',pass:true},
      {label:'Education section found',pass:true},{label:'Good resume length',pass:true},
      {label:'Work experience found',pass:false},{label:'Projects section found',pass:false},
      {label:'Quantified achievements',pass:false},{label:'No formatting issues',pass:true}
    ],
    courses: [
      {name:'Deep Learning Specialization',platform:'Coursera',skill:'Deep Learning',url:'https://www.coursera.org/specializations/deep-learning'},
      {name:'TensorFlow Developer Certificate',platform:'Coursera',skill:'TensorFlow',url:'https://www.coursera.org/professional-certificates/tensorflow-in-practice'},
      {name:'NLP Specialization',platform:'Coursera',skill:'NLP',url:'https://www.coursera.org/specializations/natural-language-processing'}
    ]
  };

  let result = null;

  try {
    const formData = new FormData();
    const files = fileInput().files;
    if (files && files.length > 0) formData.append('resume', files[0]);
    formData.append('job_description', document.getElementById('jdInput').value);

    const res = await Promise.race([
      fetch(`${API_BASE_URL}/analyze`, { method: 'POST', body: formData }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000))
    ]);
    const json = await res.json();
    result = json.success ? json : DEMO;
  } catch (e) {
    result = DEMO;
  }

  try { localStorage.setItem('analysisResult', JSON.stringify(result)); } catch(e) {}
  markStep(3,'done'); markStep(4,'active'); markStep(5,'active');
  setTimeout(() => { hideOverlay(); goTo('dashboard'); }, 800);
}

// ════════════════════════════════════════════════════════════
// ENHANCE SUMMARY (calls /enhance-summary)
// ════════════════════════════════════════════════════════════
async function enhanceSummary() {
  const btn = document.getElementById('enhanceSummaryBtn');
  if (!btn) return;
  const orig = document.getElementById('w_summary').value.trim();
  btn.textContent = '⏳ Enhancing…'; btn.disabled = true;

  const payload = {
    name: document.getElementById('w_name')?.value || '',
    role: document.getElementById('w_role')?.value || '',
    summary: orig,
    skills: selectedSkills.slice(0, 10),
    experience: Array.from(document.querySelectorAll('#expBlocks .block-wrap')).map(b => ({
      title: b.querySelector('.exp-title')?.value || '',
      company: b.querySelector('.exp-company')?.value || '',
      desc: b.querySelector('.exp-desc')?.value || ''
    }))
  };

  try {
    const res = await Promise.race([
      fetch(`${API_BASE_URL}/enhance-summary`, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(payload)
      }),
      new Promise((_,rej) => setTimeout(()=>rej(new Error('timeout')),10000))
    ]);
    const data = await res.json();
    if (data.success) {
      document.getElementById('w_summary').value = data.enhanced_summary;
      btn.textContent = '✓ Enhanced!';
      btn.style.background = 'var(--green-light)';
      btn.style.color = 'var(--green)';
      setTimeout(() => { btn.textContent = '✨ AI Enhance'; btn.disabled = false; btn.style = ''; }, 3000);
    } else { throw new Error(data.error); }
  } catch(e) {
    btn.textContent = '✨ AI Enhance'; btn.disabled = false;
    alert('Could not enhance summary. Make sure the backend is running with an API key.');
  }
}

// ════════════════════════════════════════════════════════════
// REWRITE BULLET (calls /rewrite-bullet from dashboard)
// ════════════════════════════════════════════════════════════
async function rewriteBullet(bullet, role, onSuccess) {
  try {
    const res = await Promise.race([
      fetch(`${API_BASE_URL}/rewrite-bullet`, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ bullet, role, context: '' })
      }),
      new Promise((_,rej) => setTimeout(()=>rej(new Error('timeout')),8000))
    ]);
    const data = await res.json();
    if (data.success) onSuccess(data.improved);
    else throw new Error(data.error);
  } catch(e) {
    alert('Rewrite failed. Make sure backend is running.');
  }
}

// ════════════════════════════════════════════════════════════
// DASHBOARD
// ════════════════════════════════════════════════════════════
function animateCount(el, end, suffix='', dur=1000) {
  if (!el) return;
  let s = 0; const step = end / (dur/16);
  const t = setInterval(() => { s = Math.min(s+step, end); el.textContent = Math.round(s)+suffix; if(s>=end) clearInterval(t); }, 16);
}

function loadDashboard() {
  const saved = localStorage.getItem('analysisResult');
  const data = saved ? JSON.parse(saved) : {
    resume_score:72, skill_match_percent:68, ats_score:78, score_msg:'Good — room to improve',
    total_matched:7, total_missing:3,
    matched_skills:['Python','SQL','Pandas','NumPy','Scikit-Learn','Flask','Git'],
    missing_skills:['TensorFlow','Deep Learning','NLP'],
    tips:['Add missing skills','Add quantified achievements'],
    career_paths:[{role:'Data Scientist',match_pct:85},{role:'ML Engineer',match_pct:72},{role:'Data Analyst',match_pct:80}],
    rewrite_suggestions:[{original:'Worked on ML project.',improved:'Built ML classification model achieving 92% accuracy on 10,000 samples using Python & Scikit-learn.'}],
    interview_questions:['Explain overfitting vs underfitting.','How do you handle class imbalance?','What is cross-validation?','Describe an end-to-end ML project.','What is bias-variance tradeoff?'],
    salary_range:{min:'8 LPA',max:'12 LPA',currency:'INR',experience:'Fresher'},
    ats_checklist:[
      {label:'Contact info present',pass:true},{label:'Skills section found',pass:true},
      {label:'Education section found',pass:true},{label:'Good resume length',pass:true},
      {label:'Work experience found',pass:false},{label:'Projects section found',pass:false},
      {label:'Quantified achievements',pass:false},{label:'No formatting issues',pass:true}
    ],
    courses:[
      {name:'Deep Learning Specialization',platform:'Coursera',skill:'Deep Learning',url:'https://www.coursera.org/specializations/deep-learning'},
      {name:'TensorFlow Developer Certificate',platform:'Coursera',skill:'TensorFlow',url:'https://www.coursera.org/professional-certificates/tensorflow-in-practice'},
      {name:'NLP Specialization',platform:'Coursera',skill:'NLP',url:'https://www.coursera.org/specializations/natural-language-processing'}
    ]
  };

  // ── Scores ──────────────────────────────────────────────
  setTimeout(() => {
    animateCount(document.getElementById('scoreNum'), data.resume_score);
    animateCount(document.getElementById('matchNum'), data.skill_match_percent, '%');
    animateCount(document.getElementById('atsNum'), data.ats_score);
    animateCount(document.getElementById('missingCount'), data.total_missing);
    setTimeout(() => {
      const mb = document.getElementById('matchBar'); if(mb) mb.style.width = data.skill_match_percent+'%';
      const ab = document.getElementById('atsBar'); if(ab) ab.style.width = data.ats_score+'%';
      const mi = document.getElementById('missingBar'); if(mi) mi.style.width = Math.min(data.total_missing*10,100)+'%';
    }, 200);
  }, 150);

  const sm = document.getElementById('scoreMsg'); if(sm) sm.textContent = data.score_msg || (data.resume_score>=80?'Excellent match!':data.resume_score>=60?'Good — room to improve':'Needs improvement');
  const abt = document.getElementById('actionBarText'); if(abt) abt.innerHTML = `Your resume scored <strong>${data.resume_score}/100</strong>. You have <strong>${data.total_missing} missing skill${data.total_missing!==1?'s':''}.</strong>${data.ai_powered?' <span style="color:var(--green);font-size:.78rem">✓ AI Analysis</span>':''}`;
  const msb = document.getElementById('matchedSkillsBox'); if(msb) msb.innerHTML = (data.matched_skills||[]).map(s=>`<span class="skill-tag match"><span class="dot"></span>${s}</span>`).join('');
  const mb = document.getElementById('matchedBadge'); if(mb) mb.textContent = (data.total_matched||0)+' matched';
  const mst = document.getElementById('matchSub'); if(mst) mst.textContent = (data.total_matched||0)+' of '+((data.total_matched||0)+(data.total_missing||0))+' skills';
  const mism = document.getElementById('missingSkillsBox'); if(mism) mism.innerHTML = (data.missing_skills||[]).map(s=>`<span class="skill-tag missing"><span class="dot"></span>${s}</span>`).join('');
  const mib = document.getElementById('missingBadge'); if(mib) mib.textContent = (data.total_missing||0)+' missing';
  const mist = document.getElementById('missingSub'); if(mist) mist.textContent = (data.missing_skills||[]).slice(0,2).join(', ');
  if((data.missing_skills||[]).length>0) { const qt = document.getElementById('quickTip'); if(qt) qt.textContent = `Adding ${data.missing_skills.slice(0,2).join(' and ')} could significantly boost your score.`; }

  // ── Role label ──────────────────────────────────────────
  const topRole = (data.career_paths && data.career_paths[0]) ? data.career_paths[0].role : 'Professional';
  const rl = document.getElementById('roleLabel'); if(rl) rl.textContent = topRole;

  // ── Career paths ──────────────────────────────
  const careerList = document.querySelector('.career-list');
  if (careerList && data.career_paths && data.career_paths.length) {
    careerList.innerHTML = data.career_paths.slice(0,3).map((cp,i)=>`
      <div class="career-item ${i===0?'top':''}">
        <div class="career-rank">${i+1}</div>
        <div class="career-info"><div class="career-role">${cp.role}</div><div class="career-match">${cp.match_pct}% match</div></div>
        <div class="career-bar-wrap"><div class="career-bar" data-w="${cp.match_pct}" style="width:0"></div></div>
      </div>`).join('');
    setTimeout(()=>{ document.querySelectorAll('.career-bar').forEach(b=>b.style.width=b.dataset.w+'%'); },300);
  }

  // ── ATS Checklist ─────────────────────────────
  const atsGrid = document.querySelector('.ats-grid');
  if (atsGrid && data.ats_checklist && data.ats_checklist.length) {
    const ab = document.getElementById('atsBadge'); if(ab) ab.textContent = `Score: ${data.ats_score || data.ats_checklist.filter(i=>i.pass).length*10}/100`;
    atsGrid.innerHTML = data.ats_checklist.map(item=>`
      <div class="ats-item ${item.pass?'pass':'fail'}">
        <div class="ats-icon">${item.pass?'✓':'✗'}</div>
        <div class="ats-text">${item.label}</div>
      </div>`).join('');
  } else if (document.getElementById('atsBadge')) {
    document.getElementById('atsBadge').textContent = 'Score: '+(data.ats_score||0)+'/100';
  }

  // ── Course recommendations ───────────────────
  const courseList = document.querySelector('.course-list');
  if (courseList && data.courses && data.courses.length) {
    const icons = {'Coursera':'🎓','Udemy':'🎒','edX':'📘','YouTube':'▶️','AWS':'☁️','KodeKloud':'⚙️','GeeksForGeeks':'💡','Educative':'📖'};
    courseList.innerHTML = data.courses.map(c=>`
      <div class="course-item">
        <div class="course-platform" style="background:#f0fdf4">${icons[c.platform]||'📚'}</div>
        <div class="course-info">
          <div class="course-name">${c.name}</div>
          <div class="course-skill">${c.skill} · ${c.platform}</div>
        </div>
        <span class="course-link" onclick="window.open('${c.url}','_blank')">${c.platform} →</span>
      </div>`).join('');
  }

  // ── AI Rewriter ─────────────────
  const rwBlock = document.querySelector('.rewrite-block');
  if (rwBlock && data.rewrite_suggestions && data.rewrite_suggestions.length) {
    const rw = data.rewrite_suggestions[0];
    rwBlock.innerHTML = `
      <div class="rewrite-side rw-before"><div class="rewrite-label">Before</div><div class="rewrite-text">${rw.original}</div></div>
      <div class="rewrite-side rw-after"><div class="rewrite-label">After AI Rewrite</div><div class="rewrite-text">${rw.improved}</div></div>`;
    const moreEl = rwBlock.nextElementSibling;
    if (moreEl) { const mdiv = moreEl.querySelector('div'); if(mdiv) mdiv.textContent = `${data.rewrite_suggestions.length} bullet${data.rewrite_suggestions.length>1?'s':''} can be improved ↗`; }
  }

  // ── Interview Questions ──────────────────────
  const iqList = document.querySelector('.iq-list');
  if (iqList && data.interview_questions && data.interview_questions.length) {
    iqList.innerHTML = data.interview_questions.slice(0,6).map((q,i)=>`
      <div class="iq-item"><div class="iq-num">${i+1}</div><div class="iq-text">${q}</div></div>`).join('');
  }

  // ── Salary Estimator ─────────────────────────
  const salEl = document.querySelector('.salary-display');
  if (salEl && data.salary_range) {
    const sr = data.salary_range;
    salEl.innerHTML = `<div class="salary-range">${sr.min}</div><div class="salary-div">—</div><div class="salary-range">${sr.max}</div>`;
    const salSub = salEl.nextElementSibling;
    if (salSub) salSub.textContent = `${topRole} · ${sr.experience||'Fresher'} · ${sr.currency==='INR'?'India':'Global'}`;
  }

  // ── Radar Chart ─────────────────────────────────────────
  if (!radarBuilt && document.getElementById('radarChart')) { buildRadar(data); radarBuilt = true; }
}

function buildRadar(data) {
  const chartEl = document.getElementById('radarChart');
  if (!chartEl) return;
  const ctx = chartEl.getContext('2d');
  const matched = (data && data.matched_skills)||[];
  const missing = (data && data.missing_skills)||[];
  const all = [...matched,...missing];

  function catScore(keywords) {
    const m = keywords.filter(k=>matched.some(s=>s.toLowerCase().includes(k))).length;
    const t = keywords.filter(k=>all.some(s=>s.toLowerCase().includes(k))).length||1;
    return Math.round(Math.min((m/t)*100 + (m>0?20:0), 100));
  }

  const resume_vals = [
    catScore(['python','javascript','java','c++','typescript','kotlin','go']),
    catScore(['machine learning','deep learning','nlp','tensorflow','pytorch','ai','llm']),
    catScore(['sql','pandas','numpy','excel','tableau','power bi','data']),
    catScore(['mysql','postgresql','mongodb','redis','database']),
    catScore(['aws','gcp','azure','docker','kubernetes','cloud']),
    catScore(['git','agile','scrum','ci/cd','devops','linux']),
  ];
  const jd_vals = [85,90,80,75,80,75];

  if (window.radarChartInstance) window.radarChartInstance.destroy();
  window.radarChartInstance = new Chart(ctx, {
    type:'radar',
    data:{
      labels:['Programming','ML/AI','Data','Databases','Cloud/DevOps','Tools/Practices'],
      datasets:[
        {label:'Your Resume',data:resume_vals,backgroundColor:'rgba(37,99,235,0.12)',borderColor:'rgba(37,99,235,0.85)',borderWidth:2,pointBackgroundColor:'rgba(37,99,235,1)',pointRadius:4},
        {label:'Job Required',data:jd_vals,backgroundColor:'rgba(220,38,38,0.06)',borderColor:'rgba(220,38,38,0.5)',borderWidth:2,borderDash:[4,3],pointBackgroundColor:'rgba(220,38,38,0.8)',pointRadius:3}
      ]
    },
    options:{
      responsive:true,maintainAspectRatio:false,
      scales:{r:{min:0,max:100,ticks:{display:false},grid:{color:'rgba(0,0,0,0.06)'},pointLabels:{font:{family:'DM Sans',size:11,weight:'600'},color:'#4a4a4a'},angleLines:{color:'rgba(0,0,0,0.06)'}}},
      plugins:{legend:{position:'bottom',labels:{font:{family:'DM Sans',size:11},padding:14,usePointStyle:true}}}
    }
  });
}

// ════════════════════════════════════════════════════════════
// BUILDER — WIZARD (8 STEPS)
// ════════════════════════════════════════════════════════════
let selectedSkills = [], expCount = 1, eduCount = 1, projCount = 1;
const ALL_SKILLS = ['Python','JavaScript','Java','C++','C','R','SQL','TypeScript','Kotlin','Swift','Go','Rust','React','Next.js','Vue.js','Angular','Node.js','Express.js','Flask','FastAPI','Django','Spring Boot','Machine Learning','Deep Learning','NLP','Computer Vision','TensorFlow','PyTorch','Scikit-learn','Pandas','NumPy','Matplotlib','Seaborn','Tableau','Power BI','Excel','AWS','GCP','Azure','Docker','Kubernetes','Git','Linux','Bash','MongoDB','PostgreSQL','MySQL','Redis','SQLite','Firebase','GraphQL','REST API','HTML','CSS','Tailwind CSS','Bootstrap','Figma','Postman','Jira','CI/CD','Agile','Scrum','OpenCV','Hugging Face','CUDA','Unity','Android SDK','React Native'];

function initSkillPicker() {
  const picker = document.getElementById('skillPicker');
  if(!picker) return;
  picker.innerHTML = '';
  ALL_SKILLS.forEach(skill => {
    const chip = document.createElement('div');
    chip.className = 'skill-chip'; chip.textContent = skill;
    chip.onclick = () => toggleSkill(skill, chip);
    picker.appendChild(chip);
  });
}

function toggleSkill(skill, chip) {
  if(selectedSkills.includes(skill)) { selectedSkills = selectedSkills.filter(s=>s!==skill); chip.classList.remove('picked'); }
  else { selectedSkills.push(skill); chip.classList.add('picked'); }
  renderSelectedSkills();
}
function renderSelectedSkills() {
  const box = document.getElementById('selectedBox');
  if(!box) return;
  const count = document.getElementById('skillCount'); if(count) count.textContent = '('+selectedSkills.length+')';
  if(!selectedSkills.length) { box.innerHTML='<span style="font-size:.84rem;color:var(--ink-faint)">No skills selected yet.</span>'; return; }
  box.innerHTML = selectedSkills.map(s=>`<span class="skill-chip picked" onclick="removeSelectedSkill('${s}')">${s} ✕</span>`).join('');
}
function removeSelectedSkill(skill) {
  selectedSkills = selectedSkills.filter(s=>s!==skill);
  document.querySelectorAll('#skillPicker .skill-chip').forEach(c=>{ if(c.textContent===skill) c.classList.remove('picked'); });
  renderSelectedSkills();
}
function addCustomSkill(e) {
  if(e.key!=='Enter') return;
  const si = document.getElementById('customSkillInput');
  if(!si) return;
  const val = si.value.trim();
  if(val && !selectedSkills.includes(val)) { selectedSkills.push(val); renderSelectedSkills(); }
  si.value = '';
}
function addExpBlock() {
  expCount++;
  const div = document.createElement('div'); div.className='block-wrap'; div.id='exp'+(expCount-1);
  div.innerHTML=`<div class="block-title">Experience ${expCount}</div><button class="remove-btn" onclick="this.parentElement.remove()">✕</button><div class="form-grid"><div class="fg"><label>Job Title</label><input class="exp-title" placeholder="e.g. ML Intern"/></div><div class="fg"><label>Company</label><input class="exp-company" placeholder="e.g. Infosys"/></div><div class="fg"><label>Start Date</label><input class="exp-start" placeholder="Jun 2023"/></div><div class="fg"><label>End Date</label><input class="exp-end" placeholder="Dec 2023 / Present"/></div><div class="fg"><label>Location</label><input class="exp-location" placeholder="Chennai / Remote"/></div><div class="fg"><label>Employment Type</label><input class="exp-type" placeholder="Internship / Full-Time"/></div><div class="fg full"><label>Responsibilities & Achievements</label><textarea class="exp-desc" placeholder="Describe your work..."></textarea></div><div class="fg full"><label>Technologies Used</label><input class="exp-tech" placeholder="Python, Flask, PostgreSQL"/></div></div>`;
  const container = document.getElementById('expBlocks'); if(container) container.appendChild(div);
}
function addEduBlock() {
  eduCount++;
  const div = document.createElement('div'); div.className='block-wrap'; div.id='edu'+(eduCount-1);
  div.innerHTML=`<div class="block-title">Education ${eduCount}</div><button class="remove-btn" onclick="this.parentElement.remove()">✕</button><div class="form-grid"><div class="fg"><label>Degree</label><input class="edu-deg" placeholder="e.g. B.Sc Mathematics"/></div><div class="fg"><label>Institution</label><input class="edu-inst" placeholder="e.g. IIT Madras"/></div><div class="fg"><label>Year</label><input class="edu-year" placeholder="2020-2024"/></div><div class="fg"><label>CGPA/%</label><input class="edu-grade" placeholder="7.9 CGPA"/></div><div class="fg"><label>Location</label><input class="edu-loc" placeholder="Chennai"/></div><div class="fg"><label>Relevant Courses</label><input class="edu-courses" placeholder="DBMS, ML, OS"/></div></div>`;
  const container = document.getElementById('eduBlocks'); if(container) container.appendChild(div);
}
function addProjectBlock() {
  projCount++;
  const div = document.createElement('div'); div.className='block-wrap'; div.id='proj'+(projCount-1);
  div.innerHTML=`<div class="block-title">Project ${projCount}</div><button class="remove-btn" onclick="this.parentElement.remove()">✕</button><div class="form-grid"><div class="fg"><label>Project Title</label><input class="proj-title" placeholder="e.g. Chat Application"/></div><div class="fg"><label>Role</label><input class="proj-role" placeholder="e.g. Developer"/></div><div class="fg"><label>Technologies</label><input class="proj-tech" placeholder="React, Node.js, Socket.io"/></div><div class="fg"><label>Duration</label><input class="proj-dur" placeholder="e.g. Feb 2025"/></div><div class="fg full"><label>Description & Impact</label><textarea class="proj-desc" placeholder="Describe what you built and its impact..."></textarea></div><div class="fg"><label>GitHub / Live Link</label><input class="proj-link" placeholder="github.com/you/project"/></div></div>`;
  const container = document.getElementById('projectBlocks'); if(container) container.appendChild(div);
}
function wNext(step) {
  const nameEl = document.getElementById('w_name');
  const roleEl = document.getElementById('w_role');
  if(step===1 && (!nameEl || !nameEl.value.trim())) { alert('Please enter your full name.'); return; }
  if(step===1 && (!roleEl || !roleEl.value.trim())) { alert('Please enter your target job role.'); return; }
  markWS(step,'done'); markWS(step+1,'active');
  const cur = document.getElementById('ws'+step); if(cur) cur.classList.remove('active');
  const next = document.getElementById('ws'+(step+1)); if(next) next.classList.add('active');
  if(step+1===8) buildWizardSummary();
  window.scrollTo({top:200,behavior:'smooth'});
}
function wBack(step) {
  markWS(step,''); markWS(step-1,'active');
  const cur = document.getElementById('ws'+step); if(cur) cur.classList.remove('active');
  const prev = document.getElementById('ws'+(step-1)); if(prev) prev.classList.add('active');
  window.scrollTo({top:200,behavior:'smooth'});
}
function markWS(n, state) {
  const c=document.getElementById('wc'+n), l=document.getElementById('wl'+n);
  if(!c) return;
  c.className='wc'+(state?' '+state:''); if(l) l.className='wl'+(state?' '+state:'');
  c.textContent=state==='done'?'✓':n;
  if(n<8){const ln=document.getElementById('wln'+n);if(ln)ln.className='wln'+(state==='done'?' done':'');}
}
function buildWizardSummary() {
  const name=document.getElementById('w_name')?.value||'—';
  const role=document.getElementById('w_role')?.value||'—';
  const email=document.getElementById('w_email')?.value||'—';
  const expSummary=Array.from(document.querySelectorAll('#expBlocks .exp-title')).map(el=>el.value).filter(Boolean).join(', ')||'—';
  const eduSummary=Array.from(document.querySelectorAll('#eduBlocks .edu-deg')).map(el=>el.value).filter(Boolean).join(', ')||'—';
  const projSummary=Array.from(document.querySelectorAll('#projectBlocks .proj-title')).map(el=>el.value).filter(Boolean).join(', ')||'—';
  const skillsSum = selectedSkills.slice(0,8).join(', ') || document.getElementById('w_prog_langs')?.value || '—';
  const ws = document.getElementById('wizardSummary');
  if (ws) {
    ws.innerHTML=`
      <div class="sum-row"><span class="sum-key">Name</span><span class="sum-val">${name}</span></div>
      <div class="sum-row"><span class="sum-key">Target Role</span><span class="sum-val">${role}</span></div>
      <div class="sum-row"><span class="sum-key">Email</span><span class="sum-val">${email}</span></div>
      <div class="sum-row"><span class="sum-key">Experience</span><span class="sum-val">${expSummary}</span></div>
      <div class="sum-row"><span class="sum-key">Education</span><span class="sum-val">${eduSummary}</span></div>
      <div class="sum-row"><span class="sum-key">Projects</span><span class="sum-val">${projSummary}</span></div>
      <div class="sum-row"><span class="sum-key">Skills</span><span class="sum-val">${skillsSum}</span></div>`;
  }
}

// ════════════════════════════════════════════════════════════
// RESUME GENERATION & DOWNLOAD
// ════════════════════════════════════════════════════════════
function collectWizardData() {
  const expData=[];
  document.querySelectorAll('#expBlocks .block-wrap').forEach(b=>{
    const title=b.querySelector('.exp-title')?.value; const company=b.querySelector('.exp-company')?.value;
    const start=b.querySelector('.exp-start')?.value; const end=b.querySelector('.exp-end')?.value;
    const desc=b.querySelector('.exp-desc')?.value; const tech=b.querySelector('.exp-tech')?.value;
    const loc=b.querySelector('.exp-location')?.value; const type=b.querySelector('.exp-type')?.value;
    if(title||company) expData.push({title,company,start,end,desc,tech,loc,type});
  });
  const eduData=[];
  document.querySelectorAll('#eduBlocks .block-wrap').forEach(b=>{
    const deg=b.querySelector('.edu-deg')?.value; const inst=b.querySelector('.edu-inst')?.value;
    const year=b.querySelector('.edu-year')?.value; const grade=b.querySelector('.edu-grade')?.value;
    const loc=b.querySelector('.edu-loc')?.value; const courses=b.querySelector('.edu-courses')?.value;
    if(deg||inst) eduData.push({deg,inst,year,grade,loc,courses});
  });
  const projData=[];
  document.querySelectorAll('#projectBlocks .block-wrap').forEach(b=>{
    const title=b.querySelector('.proj-title')?.value; const role=b.querySelector('.proj-role')?.value;
    const tech=b.querySelector('.proj-tech')?.value; const dur=b.querySelector('.proj-dur')?.value;
    const desc=b.querySelector('.proj-desc')?.value; const link=b.querySelector('.proj-link')?.value;
    if(title) projData.push({title,role,tech,dur,desc,link});
  });
  const allSkills=[...selectedSkills];
  ['w_prog_langs','w_frameworks','w_tools','w_databases'].forEach(id=>{
    const v=document.getElementById(id)?.value;
    if(v) v.split(/[,;]/).map(s=>s.trim()).filter(Boolean).forEach(s=>{ if(!allSkills.includes(s)) allSkills.push(s); });
  });
  return {
    name:document.getElementById('w_name')?.value || '', role:document.getElementById('w_role')?.value || '',
    email:document.getElementById('w_email')?.value || '', phone:document.getElementById('w_phone')?.value || '',
    linkedin:document.getElementById('w_linkedin')?.value || '', github:document.getElementById('w_github')?.value || '',
    location:document.getElementById('w_location')?.value||'', website:document.getElementById('w_website')?.value||'',
    summary:document.getElementById('w_summary')?.value || '', notice:document.getElementById('w_notice')?.value||'',
    softSkills:document.getElementById('w_soft')?.value||'', languages:document.getElementById('w_languages')?.value||'',
    experience:expData, education:eduData, projects:projData,
    skills:allSkills, certifications:document.getElementById('w_certs')?.value||'',
    achievements:document.getElementById('w_achievements')?.value||'', extra:document.getElementById('w_extra')?.value||'',
    hobbies:document.getElementById('w_hobbies')?.value||'', ref_name:document.getElementById('w_ref_name')?.value||'',
    ref_org:document.getElementById('w_ref_org')?.value||'', ref_email:document.getElementById('w_ref_email')?.value||'',
    ref_phone:document.getElementById('w_ref_phone')?.value||'', declaration:document.getElementById('w_declaration')?.value||''
  };
}

function generateResume() {
  const data = collectWizardData();
  if(!data.name||!data.role) { alert('Please fill in at least your name and target role.'); return; }
  showOverlay('Building your resume…', ['Understanding your profile','Writing professional summary','Formatting experience & projects','Optimizing for ATS','Final polish & review']);
  setTimeout(() => {
    const paper = document.getElementById('resumePaper');
    if (paper && !['classic','modern','minimal','executive','creative','corporate'].some(t => paper.classList.contains('theme-'+t))) { paper.classList.add('theme-classic'); }
    renderResumeFromData(data);
    hideOverlay();
  }, 3500);
}

function makeLink(url, label) {
  if (!url) return '';
  let href = url.trim();
  if (!href.startsWith('http://') && !href.startsWith('https://') && !href.startsWith('mailto:')) { href = 'https://' + href; }
  return `<a href="${href}" target="_blank" rel="noopener" class="r-link">${label || url}</a>`;
}
function formatContactItem(val, type) {
  if (!val) return null;
  if (type === 'email') return `<a href="mailto:${val}" class="r-link">✉ ${val}</a>`;
  if (type === 'phone') return `<a href="tel:${val.replace(/\s/g,'')} " class="r-link">📞 ${val}</a>`;
  if (type === 'linkedin') return makeLink(val, '🔗 LinkedIn');
  if (type === 'github') return makeLink(val, '💻 GitHub');
  if (type === 'website') return makeLink(val, '🌐 Portfolio');
  if (type === 'location') return `📍 ${val}`;
  return val;
}

// ════════════════════════════════════════════════════════════
// STYLE PANEL
// ════════════════════════════════════════════════════════════
let currentTheme = 'classic', currentAccent = '#0f0f0f';

function toggleStylePanel() {
  const sp = document.getElementById('stylePanel');
  if (!sp) return;
  sp.classList.toggle('open');
  const btn = document.getElementById('styleToggleBtn');
  if(btn) btn.textContent = sp.classList.contains('open') ? '✕ Close Style' : '🎨 Change Style';
}

function applyTemplate(tpl) {
  const paper = document.getElementById('resumePaper');
  if(!paper) return;
  const themes = ['classic','modern','minimal','executive','creative','corporate'];
  themes.forEach(t => { paper.classList.remove('theme-'+t); const tc = document.getElementById('tpl-'+t); if(tc) tc.classList.remove('active'); });
  paper.classList.add('theme-'+tpl);
  const tc = document.getElementById('tpl-'+tpl); if(tc) tc.classList.add('active');
  currentTheme = tpl;
  if (window._lastResumeData) renderResumeFromData(window._lastResumeData);
}

function changeFontSize(size) {
  const paper = document.getElementById('resumePaper');
  if(!paper) return;
  paper.classList.remove('fs-sm','fs-md','fs-lg');
  if (size !== 'md') paper.classList.add('fs-'+size);
  document.querySelectorAll('.size-btn').forEach((b,i) => { if(i < 3) b.classList.toggle('active', ['sm','md','lg'][i] === size); });
}

function changeSpacing(sp) {
  const paper = document.getElementById('resumePaper');
  if(!paper) return;
  paper.classList.remove('sp-compact','sp-normal','sp-relaxed');
  if (sp !== 'normal') paper.classList.add('sp-'+sp);
  const btns = document.querySelectorAll('.size-btn');
  ['compact','normal','relaxed'].forEach((s,i) => { if(btns[3+i]) btns[3+i].classList.toggle('active', s === sp); });
}

function changeAccent(color, dark) {
  document.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
  if (event && event.currentTarget) event.currentTarget.classList.add('active');
  currentAccent = color;
  const paper = document.getElementById('resumePaper');
  if(!paper) return;
  paper.style.setProperty('--r-accent', color);
  paper.style.setProperty('--r-accent-dark', dark);
  const style = document.getElementById('accentOverride') || (() => { const s = document.createElement('style'); s.id = 'accentOverride'; document.head.appendChild(s); return s; })();
  style.textContent = `
    .resume-paper .r-sec-title { color: ${color} !important; border-bottom-color: ${color}22 !important; }
    .resume-paper .r-skill-tag { background: ${color}11 !important; color: ${color} !important; }
    .resume-paper .r-link { color: ${color} !important; }
  `;
}

function downloadResumePDF() {
  const sp = document.getElementById('stylePanel'); if(sp) sp.classList.remove('open');
  setTimeout(() => { window.print(); }, 200);
}

// ════════════════════════════════════════════════════════════
// RESUME RENDERER
// ════════════════════════════════════════════════════════════
function renderResumeFromData(d) {
  window._lastResumeData = d;
  const isHeaderBand = ['modern','executive','creative'].includes(currentTheme);
  const contactItems = [
    formatContactItem(d.email, 'email'), formatContactItem(d.phone, 'phone'),
    formatContactItem(d.location, 'location'), formatContactItem(d.linkedin, 'linkedin'),
    formatContactItem(d.github, 'github'), formatContactItem(d.website, 'website'),
  ].filter(Boolean);
  const contactHTML = `<div class="r-contact">${contactItems.map(c=>`<span>${c}</span>`).join('')}</div>`;
  const headerHTML = isHeaderBand
    ? `<div class="r-header-band"><div class="r-header-main"><div class="r-name">${d.name}</div><div class="r-role">${d.role}</div>${contactHTML}</div></div><div class="r-body">`
    : `<div class="r-name">${d.name}</div><div class="r-role">${d.role}</div>${contactHTML}`;
  const bodyClose = isHeaderBand ? '</div>' : '';
  const expHTML = d.experience.length ? d.experience.map(e=>`
    <div class="r-exp-item">
      <div class="r-exp-head"><div><div class="r-exp-title">${e.title||'Position'}</div><div class="r-exp-co">${[e.company,e.type,e.loc].filter(Boolean).join(' · ')}</div></div><div class="r-exp-date">${e.start||''}${e.end?' — '+e.end:''}</div></div>
      <ul class="r-bullets">${e.desc?e.desc.split('\n').filter(l=>l.trim()).map(l=>`<li>${l.replace(/^[•\-\*]\s*/,'')}</li>`).join(''):'<li>Contributed to key projects and team objectives.</li>'}</ul>
      ${e.tech?`<div style="font-size:.76rem;color:#6a6a6a;margin-top:4px"><strong>Tech:</strong> ${e.tech}</div>`:''}
    </div>`).join('') : '<div style="color:#9a9a9a;font-size:.85rem;font-style:italic">No experience added.</div>';
  const eduHTML = d.education.length ? d.education.map(e=>`
    <div class="r-exp-item"><div class="r-edu-row"><div><div class="r-edu-deg">${e.deg||'Degree'}</div><div class="r-edu-sch">${[e.inst,e.loc].filter(Boolean).join(', ')}</div>${e.courses?`<div style="font-size:.76rem;color:#6a6a6a;margin-top:2px">Courses: ${e.courses}</div>`:''}</div><div style="text-align:right"><div class="r-edu-date">${e.year||''}</div>${e.grade?`<div class="r-edu-date">${e.grade}</div>`:''}</div></div></div>`).join('') : '';
  const projHTML = d.projects&&d.projects.length ? `<div class="r-section"><div class="r-sec-title">Projects</div>${d.projects.map(p=>`
    <div class="r-exp-item"><div class="r-exp-head"><div><div class="r-exp-title">${p.title}</div>${p.role?`<div class="r-exp-co">${p.role}${p.tech?' · '+p.tech:''}</div>`:''}</div><div style="text-align:right"><div class="r-exp-date">${p.dur||''}</div>${p.link?`<div style="margin-top:2px">${makeLink(p.link, '🔗 View Project')}</div>`:''}</div></div>${p.desc?`<ul class="r-bullets">${p.desc.split('\n').filter(l=>l.trim()).map(l=>`<li>${l.replace(/^[•\-\*]\s*/,'')}</li>`).join('')}</ul>`:''}</div>`).join('')}</div>` : '';
  const allSkills = [...(d.skills||[])];
  const skillsHTML = allSkills.length ? `<div class="r-skills">${allSkills.map(s=>`<span class="r-skill-tag">${s}</span>`).join('')}${d.softSkills?d.softSkills.split(',').map(s=>`<span class="r-skill-tag" style="opacity:.7">${s.trim()}</span>`).join(''):''}</div>` : '';
  const certsHTML = d.certifications ? `<div class="r-section"><div class="r-sec-title">Certifications</div><div class="r-summary">${d.certifications.split('\n').filter(l=>l.trim()).map(l=>`• ${l.replace(/^[•\-\*]\s*/,'')}`).join('<br>')}</div></div>` : '';
  const achHTML = d.achievements ? `<div class="r-section"><div class="r-sec-title">Achievements & Awards</div><div class="r-summary">${d.achievements.split('\n').filter(l=>l.trim()).map(l=>`• ${l.replace(/^[•\-\*]\s*/,'')}`).join('<br>')}</div></div>` : '';
  const extraHTML = d.extra ? `<div class="r-section"><div class="r-sec-title">Extracurricular Activities</div><div class="r-summary">${d.extra.split('\n').filter(l=>l.trim()).map(l=>`• ${l.replace(/^[•\-\*]\s*/,'')}`).join('<br>')}</div></div>` : '';
  const hobbiesHTML = d.hobbies ? `<div class="r-section"><div class="r-sec-title">Interests & Hobbies</div><div class="r-summary">${d.hobbies}</div></div>` : '';
  const langHTML = d.languages ? `<div class="r-section"><div class="r-sec-title">Languages</div><div class="r-summary">${d.languages}</div></div>` : '';
  const refHTML = d.ref_name ? `<div class="r-section"><div class="r-sec-title">Reference</div><div class="r-summary"><strong>${d.ref_name}</strong>${d.ref_org?', '+d.ref_org:''}${d.ref_email?'<br><a href="mailto:'+d.ref_email+'" class="r-link">'+d.ref_email+'</a>':''}${d.ref_phone?' · '+d.ref_phone:''}</div></div>` : '';
  const declHTML = `<div class="r-section"><div class="r-sec-title">Declaration</div><div class="r-summary">${d.declaration||'I hereby declare that all the information provided above is true and correct to the best of my knowledge and belief.'}</div></div>`;
  const bodyContent = `${d.summary?`<div class="r-section"><div class="r-sec-title">Professional Summary</div><div class="r-summary">${d.summary}</div></div>`:''}${d.experience.length?`<div class="r-section"><div class="r-sec-title">Work Experience</div>${expHTML}</div>`:''}${d.education.length?`<div class="r-section"><div class="r-sec-title">Education</div>${eduHTML}</div>`:''}${projHTML}${allSkills.length||d.softSkills?`<div class="r-section"><div class="r-sec-title">Skills</div>${skillsHTML}</div>`:''}${certsHTML}${achHTML}${extraHTML}${langHTML}${hobbiesHTML}${refHTML}${declHTML}`;
  const paper = document.getElementById('resumePaper');
  if(paper) { paper.innerHTML = headerHTML + bodyContent + bodyClose; if (!paper.classList.contains('theme-'+currentTheme)) { paper.classList.add('theme-'+currentTheme); } }
  const ro = document.getElementById('resumeOutput'); if(ro) ro.classList.add('show');
  const target = document.getElementById('resumeOutput'); if(target) window.scrollTo({top: target.offsetTop - 80, behavior: 'smooth'});
}

function backToBuilder() {
  const ro = document.getElementById('resumeOutput'); if(ro) ro.classList.remove('show');
  const sp = document.getElementById('stylePanel'); if(sp) sp.classList.remove('open');
  const btn = document.getElementById('styleToggleBtn'); if(btn) btn.textContent = '🎨 Change Style';
  window.scrollTo({top:0, behavior:'smooth'});
}

// ════════════════════════════════════════════════════════════
// INIT
// ════════════════════════════════════════════════════════════
window.addEventListener('load',()=>{
  initSkillPicker();
  const saved=localStorage.getItem('analysisResult');
  if(saved){try{const d=JSON.parse(saved);if(d.matched_skills){d.matched_skills.forEach(skill=>{document.querySelectorAll('#skillPicker .skill-chip').forEach(c=>{if(c.textContent===skill){c.classList.add('picked');if(!selectedSkills.includes(skill))selectedSkills.push(skill);}});});renderSelectedSkills();}}catch(e){}}
});
