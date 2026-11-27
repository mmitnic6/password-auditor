const COMMON = new Set(["password","123456","123456789","qwerty","password1","12345678","111111","123123","admin","letmein","welcome","monkey","dragon","football","iloveyou","1234567","sunshine","princess"]);
const KEYBOARD = ["qwerty","asdf","zxcv","12345","09876","qazwsx","1qaz2wsx"];
let wordlistSet = null;
let lastBulkData = [];

const BUILTIN_WORDLIST = new Set([
"password","123456","123456789","12345678","12345","qwerty","password1","1234567","1234567890","123123",
"111111","admin","letmein","welcome","monkey","dragon","football","iloveyou",
"sunshine","princess","master","shadow","superman","michael","jesus","password123","1234","123456a","qwerty123",
"1q2w3e4r","admin123","test","test123","guest","root","toor","kali","hunter","charlie","aa123456","donald",
"123321","qwertyuiop","123abc","abc123","football1","baseball","superman1","batman","trustno1","starwars",
"whatever","freedom","hello","hello123","login","passw0rd","p@ssw0rd","Password1","Password123",
"dragon123","monkey123","letmein123","welcome123","admin1234","qazwsx","1qaz2wsx","zxcvbnm","asdfghjkl",
"123qwe","qwe123","1q2w3e","987654321","87654321","112233","121212","123123123","11111111","000000",
"a123456","654321","555555","696969","12121212","101010","2020","2021","2022","2023","2024","2025",
"2026","secret","secret123","changeme","default","user","user123","administrator","Pass123","Pass1234","Passw0rd","Welcome1",
"Welcome123","Qwerty123","Qwerty1","Iloveyou123","Summer2024","Winter2024"
]);

const KNOWN_MD5 = {
  "5f4dcc3b5aa765d61d8327deb882cf99": "password",
  "e10adc3949ba59abbe56e057f20f883e": "123456",
  "d8578edf8458ce06fbc5bb76a58c5ca4": "qwerty",
  "e99a18c428cb38d5f260853678922e03": "abc123",
  "098f6bcd4621d373cade4e832627b4f6": "test",
  "21232f297a57a5a743894a0e4a801fc3": "admin",
  "5d41402abc4b2a76b9719d911017c592": "hello"
};

function showTab(n){
  [1,2,3,4].forEach(i=>{
    const tab = document.getElementById('tab'+i);
    const btn = document.getElementById('tab'+i+'Btn');
    if(tab) tab.classList.toggle('hidden', i!==n);
    if(btn) btn.classList.toggle('active', i===n);
  });
}

function toggleShow(){
  const input = document.getElementById('passwordInput');
  if(input) input.type = input.type === 'password' ? 'text' : 'password';
}

function formatTime(seconds){
  if(!isFinite(seconds)) return "More than a trillion years";
  if(seconds < 1) return "Less than 1 second - INSTANT CRACK";
  if(seconds < 60) return Math.round(seconds) + " seconds";
  if(seconds < 3600) return (seconds/60).toFixed(1) + " minutes";
  if(seconds < 86400) return (seconds/3600).toFixed(1) + " hours";
  if(seconds < 31536000) return (seconds/86400).toFixed(1) + " days";
  if(seconds < 3153600000) return (seconds/31536000).toFixed(1) + " years";
  return "More than a trillion years";
}

function analyze(pw){
  let score = 100; let issues = [];
  if(pw.length < 8){ issues.push("Too short - under 8 characters"); score -= 30; }
  else if(pw.length < 12){ issues.push("Okay length, but 12+ is much stronger"); score -= 10; }
  else score += 10;
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasDigit = /[0-9]/.test(pw);
  const hasSymbol = /[^A-Za-z0-9]/.test(pw);
  const variety = [hasLower,hasUpper,hasDigit,hasSymbol].filter(Boolean).length;
  if(variety < 3){ issues.push("Low variety - only "+variety+"/4 character types"); score -= 20; }
  if(COMMON.has(pw.toLowerCase())){ issues.push("In top common password lists - cracks instantly"); score -= 40; }
  const lowered = pw.toLowerCase();
  for(let pat of KEYBOARD){ if(lowered.includes(pat)){ issues.push("Contains keyboard pattern '"+pat+"'"); score -= 20; break; } }
  if(/(012|123|234|345|456|567|678|789|abc|bcd|cde)/.test(lowered)){ issues.push("Contains sequential pattern like 123 or abc"); score -= 15; }
  if(/(.)\1{2,}/.test(pw)){ issues.push("Contains repeated characters like 'aaa'"); score -= 10; }
  if(/(19|20)\d{2}/.test(pw)){ issues.push("Contains a year - attackers try years first"); score -= 10; }
  let charset = 0;
  if(hasLower) charset += 26;
  if(hasUpper) charset += 26;
  if(hasDigit) charset += 10;
  if(hasSymbol) charset += 32;
  const entropy = pw.length * Math.log2(charset || 1);
  const crackSeconds = Math.pow(2, entropy) / 10000000000;
  score = Math.max(0, Math.min(100, score));
  let verdict="", color="";
  if(score >= 85){ verdict="STRONG - Would survive a wordlist attack"; color="#22c55e"; }
  else if(score >= 60){ verdict="MEDIUM - Might survive basic attack"; color="#eab308"; }
  else if(score >= 35){ verdict="WEAK - Likely to crack in a CTF"; color="#f97316"; }
  else{ verdict="CRITICAL - Cracks in seconds"; color="#ef4444"; }
  return {score, issues, entropy, crackSeconds, verdict, color, hasLower, hasUpper, hasDigit, hasSymbol, length: pw.length};
}

// SINGLE AUDIT - safe, only runs if element exists
const pwInput = document.getElementById('passwordInput');
if(pwInput){
  pwInput.addEventListener('input', ()=>{
    const pw = pwInput.value;
    if(!pw){
      document.getElementById('verdict').textContent="Enter a password to audit";
      document.getElementById('meter').style.width="0%";
      document.getElementById('scoreText').textContent="Score: -- / 100";
      document.getElementById('issues').innerHTML="";
      document.getElementById('crackTime').textContent="--";
      return;
    }
    const r = analyze(pw);
    const meter = document.getElementById('meter');
    meter.style.width = r.score + "%";
    meter.style.background = r.color;
    document.getElementById('scoreText').textContent = "Score: " + r.score + " / 100";
    document.getElementById('entropyText').textContent = "Entropy: " + r.entropy.toFixed(1) + " bits";
    document.getElementById('verdict').textContent = r.verdict;
    document.getElementById('verdict').style.color = r.color;
    document.getElementById('length').textContent = r.length;
    document.getElementById('hasLower').textContent = r.hasLower ? "✅" : "❌";
    document.getElementById('hasUpper').textContent = r.hasUpper ? "✅" : "❌";
    document.getElementById('hasDigit').textContent = r.hasDigit ? "✅" : "❌";
    document.getElementById('hasSymbol').textContent = r.hasSymbol ? "✅" : "❌";
    document.getElementById('crackTime').textContent = formatTime(r.crackSeconds);
    document.getElementById('crackExplain').textContent = "Entropy " + r.entropy.toFixed(1) + " bits";
    const issuesDiv = document.getElementById('issues');
    if(r.issues.length===0) issuesDiv.innerHTML = '<div class="good">✅ No common issues found. Nice.</div>';
    else issuesDiv.innerHTML = r.issues.map(i=>'<div class="issue">⚠️ '+i+'</div>').join('');
  });
}

// BULK AUDIT
function bulkAudit(){
  const input = document.getElementById('bulkInput');
  const lines = input.value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,50);
  if(lines.length===0){ document.getElementById('bulkResults').innerHTML="<p> Paste at least 1 password first.</p>"; return; }
  let critical=0, weak=0, medium=0, strong=0;
  lastBulkData = [];
  let rows = lines.map(pw=>{
    const r = analyze(pw);
    if(r.score < 35) critical++;
    else if(r.score < 60) weak++;
    else if(r.score < 85) medium++;
    else strong++;
    lastBulkData.push({ score: r.score, verdict: r.verdict.split(' - ')[0], issue: r.issues[0] || "Clean", crack: formatTime(r.crackSeconds) });
    const bg = r.score>=85 ? "#14532d" : r.score>=60 ? "#713f12" : r.score>=35 ? "#7c2d12" : "#7f1d1d";
    return "<tr><td>••••••••</td><td>"+pw.length+"</td><td>"+r.score+"</td><td><span class='pill' style='background:"+bg+"; color:white;'>"+r.verdict.split(' - ')[0]+"</span></td><td>"+(r.issues[0] || "Clean")+"</td><td>"+formatTime(r.crackSeconds)+"</td></tr>";
  }).join('');
  document.getElementById('bulkSummary').innerHTML = "<b>Report:</b> "+lines.length+" tested | 🟢 Strong: "+strong+" 🟡 Medium: "+medium+" 🟠 Weak: "+weak+" 🔴 Critical: "+critical;
  document.getElementById('bulkResults').innerHTML = "<table><tr><th>Password</th><th>Len</th><th>Score</th><th>Verdict</th><th>Top Issue</th><th>Crack Time</th></tr>"+rows+"</table>";
}

// PDF
function exportPDF(){
  if(lastBulkData.length === 0){ alert("Run AUDIT ALL first, then download PDF!"); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const date = new Date().toLocaleString();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 32, 'F');
}