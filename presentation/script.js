const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
/* title letters */
"CIPHER LAB".split("").forEach((c,i)=>{const s=document.createElement("span");s.textContent=c===" "?"\u00A0":c;s.style.setProperty("--i",i);if(i>6)s.style.color="var(--gold2)";$("#titleLetters").appendChild(s)});
/* algorithms */
const algos=[["01","Caesar","Classical shift · 25 keys"],["02","Vigenère","Keyword polyalphabetic"],["03","Playfair","Digraphs on a 5×5 square"],["04","Rail Fence","Transposition zigzag"],["05","Hill","Matrix linear algebra"],["06","One-Time Pad","Perfect secrecy, if done right"],["07","AES","Modern symmetric standard"],["08","RSA","Public-key asymmetric"]];
$("#algoGrid").innerHTML=algos.map((a,i)=>`<div class="card flip" style="--d:${.3+i*.13}s"><div class="n">${a[0]}</div><h3>${a[1]}</h3><p>${a[2]}</p></div>`).join("");
/* playfair grid */
const sq="MONARCHYBDEFGIKLPQSTUVWXZ".split("");
$("#playGrid").innerHTML=sq.map(c=>`<span class="${"ST".includes(c)?"hot":""}">${c}</span>`).join("");
/* caesar keys */
$("#keyGrid").innerHTML=Array.from({length:25},(_,i)=>`<div class="keycell">key ${i+1}</div>`).join("");
/* key-space bars */
/* demo steps */
const steps=[["Open the lab","Hero, team, eight algorithms — one page."],["Encrypt live","Vigenère: HELLO THERE + ITEAM → PXPLA BAIRQ."],["Press Play","Visualizer walks every step, letter by letter."],["Attack it","All 25 Caesar keys ranked; plaintext on top."],["Compare all 8","One message, eight outputs, honest levels."],["Lock a photo","AES-256-GCM Vault — then unlock it back."]];
$("#stepGrid").innerHTML=steps.map((s,i)=>`<div class="step" style="--d:${.4+i*.45}s"><div class="sn">STEP ${i+1}</div><h3>${s[0]}</h3><p>${s[1]}</p></div>`).join("");
/* particles */
const cv=$("#particles"),cx=cv.getContext("2d");let ps=Array.from({length:70},()=>({x:Math.random()*1600,y:Math.random()*900,r:Math.random()*2.2+.6,s:Math.random()*.35+.08,o:Math.random()*.7+.2}));
(function tick(){cx.clearRect(0,0,1600,900);ps.forEach(p=>{p.y-=p.s;if(p.y<-4){p.y=904;p.x=Math.random()*1600}cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fillStyle=`rgba(212,167,44,${p.o})`;cx.fill()});requestAnimationFrame(tick)})();
/* scramble + counters + keys */
const CH="ABCDEFGHIJKLMNOPQRSTUVWXYZ#@$%&";
function scramble(el){const target=el.dataset.scramble;let f=0;const iv=setInterval(()=>{f++;el.textContent=target.split("").map((c,i)=>c===" "||c==="→"||i<f/2?c:CH[Math.random()*CH.length|0]).join("");if(f/2>target.length){el.textContent=target;clearInterval(iv)}},45)}
function count(el){const end=+el.dataset.count;let v=0;const iv=setInterval(()=>{v+=Math.ceil(end/28);if(v>=end){v=end;clearInterval(iv)}el.textContent=v},42)}
function runKeys(){const cells=$$("#keyGrid .keycell");cells.forEach(c=>c.className="keycell");let i=0;const iv=setInterval(()=>{if(i>0)cells[i-1].classList.remove("hit");if(i>=25){cells[2].classList.add("win");cells[2].textContent="key 3 ✓ HELLO";clearInterval(iv);return}cells[i].classList.add("hit");i++},95)}
/* engine */
const slides=$$(".slide");let cur=-1;
function go(n){n=Math.max(0,Math.min(slides.length-1,n));if(n===cur)return;
 slides.forEach((s,i)=>{s.classList.toggle("active",i===n);s.classList.toggle("out",i===cur)});
 cur=n;$("#counter").textContent=String(n+1).padStart(2,"0")+" / "+slides.length;
 $("#progress").style.width=((n+1)/slides.length*100)+"%";
 const sl=slides[n];
 sl.querySelectorAll("[data-scramble]").forEach(el=>setTimeout(()=>scramble(el),700));
 sl.querySelectorAll("[data-count]").forEach(el=>setTimeout(()=>count(el),900));
 if(sl.querySelector("#keyGrid"))setTimeout(runKeys,650);
 location.hash=n+1;}
function fit(){const s=Math.min(innerWidth/1600,innerHeight/900);$("#stage").style.transform=`scale(${s})`}
addEventListener("resize",fit);fit();
addEventListener("keydown",e=>{if(["ArrowRight"," ","PageDown"].includes(e.key)){e.preventDefault();go(cur+1)}else if(["ArrowLeft","PageUp"].includes(e.key))go(cur-1);else if(e.key==="Home")go(0);else if(e.key==="End")go(slides.length-1);else if(e.key.toLowerCase()==="f")document.documentElement.requestFullscreen?.()});
$("#stage").addEventListener("click",e=>{go(cur+(e.clientX<innerWidth*.25?-1:1))});
let tx=null;addEventListener("touchstart",e=>tx=e.touches[0].clientX);addEventListener("touchend",e=>{if(tx===null)return;const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>50)go(cur+(d<0?1:-1));tx=null});
setTimeout(()=>$("#hint").style.opacity=0,6000);
go(Math.max(0,(parseInt(location.hash.slice(1))||1)-1));
