"use strict";
/* ============================================================
   Cipher engines — pure functions, each returns {output, steps}
   steps is an array of {title, html}
   ============================================================ */
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function mod(n,m){return ((n % m) + m) % m;}
function lettersOnly(s){return s.toUpperCase().replace(/[^A-Z]/g,"");}
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=a%b;a=b;b=t;}return a;}

/* ---------- 1. Caesar ---------- */
function caesar(text, shift, decrypt){
  shift = mod(parseInt(shift,10),26);
  if(isNaN(shift)) throw new Error("Enter a shift number between 0 and 25.");
  var s = decrypt ? mod(-shift,26) : shift;
  var out="", chips="";
  for(var i=0;i<text.length;i++){
    var ch=text[i], code=ch.toUpperCase().charCodeAt(0);
    if(code>=65 && code<=90){
      var p=code-65, c=mod(p+s,26), outCh=String.fromCharCode(65+c);
      if(ch===ch.toLowerCase()) outCh=outCh.toLowerCase();
      out+=outCh;
      if(chips.length<4000) chips+='<div class="chip"><b>'+esc(ch.toUpperCase())+' → <span class="res">'+esc(outCh.toUpperCase())+'</span></b><span>'+p+' '+(decrypt?"−":"+")+' '+shift+' = '+c+' (mod 26)</span></div>';
    } else out+=ch;
  }
  if(!lettersOnly(text)) throw new Error("Type at least one English letter (A–Z) to " + (decrypt?"decrypt":"encrypt") + ".");
  var map="";
  for(var j=0;j<26;j++) map+='<div><span>'+String.fromCharCode(65+j)+'</span><b>'+String.fromCharCode(65+mod(j+s,26))+'</b></div>';
  return {output:out, steps:[
    {title:"The rule", html:'<p>Every letter moves <span class="mono amber">'+shift+' places</span> '+(decrypt?"backwards":"forwards")+' in the alphabet (wrapping Z → A). '+(decrypt?'<span class="mono">P = (C − '+shift+') mod 26</span>':'<span class="mono">C = (P + '+shift+') mod 26</span>')+', with A = 0 … Z = 25. Spaces and punctuation stay as they are.</p>'},
    {title:"Alphabet mapping", html:'<div class="map-grid">'+map+'</div>'},
    {title:"Letter by letter", html:'<div class="chips">'+chips+'</div>'}
  ]};
}

/* ---------- 2. Vigenère (presentation method) ---------- */
function vigenere(text, key, decrypt){
  var k = lettersOnly(key||"");
  if(!k) throw new Error("Enter a keyword made of English letters, e.g. ITEAM.");
  var out="", ki=0, msgRow="", keyRow="", outRow="", chips="";
  for(var i=0;i<text.length;i++){
    var ch=text[i], code=ch.toUpperCase().charCodeAt(0);
    if(code>=65 && code<=90){
      var p=code-65, kv=k.charCodeAt(ki % k.length)-65;
      var c = decrypt ? mod(p-kv,26) : mod(p+kv,26);
      var outCh=String.fromCharCode(65+c);
      out+=outCh; msgRow+=ch.toUpperCase(); keyRow+=k[ki % k.length]; outRow+=outCh; ki++;
      chips+='<div class="chip"><b>'+esc(ch.toUpperCase())+' <span>'+(decrypt?"−":"+")+'</span> '+esc(k[(ki-1)%k.length])+' <span>=</span> <span class="res">'+esc(outCh)+'</span></b><span>'+p+' '+(decrypt?"−":"+")+' '+kv+' = '+((decrypt?p-kv:p+kv))+' → mod 26 = '+c+'</span></div>';
    } else { out+=ch; msgRow+=ch; keyRow+=ch; outRow+=ch; }
  }
  if(!lettersOnly(text)) throw new Error("Type at least one English letter (A–Z) to " + (decrypt?"decrypt":"encrypt") + ".");
  return {output:out, steps:[
    {title:"The formula (from the presentation)", html:'<p>'+(decrypt?'<span class="mono amber">P = (C − K) mod 26</span>':'<span class="mono amber">C = (P + K) mod 26</span>')+' &nbsp;where A = 0, B = 1, … Z = 25. The keyword <span class="mono">'+esc(k)+'</span> repeats under the message; spaces are skipped and do not consume a key letter.</p>'},
    {title:"Align message, key and result", html:'<div class="rows" dir="ltr"><span class="lbl">'+(decrypt?"Cipher":"Plain")+'</span>'+esc(msgRow)+'\n<span class="lbl">Key</span>'+esc(keyRow)+'\n<span class="lbl">'+(decrypt?"Plain":"Cipher")+'</span><span class="teal">'+esc(outRow)+'</span></div>'},
    {title:"Letter by letter", html:'<div class="chips">'+chips+'</div>'}
  ]};
}

/* ---------- 3. Playfair ---------- */
function playfairSquare(key){
  var seen={}, sq=[];
  var src=lettersOnly(key||"").replace(/J/g,"I")+"ABCDEFGHIKLMNOPQRSTUVWXYZ";
  for(var i=0;i<src.length;i++){ if(!seen[src[i]]){seen[src[i]]=1;sq.push(src[i]);} }
  return sq; /* 25 letters, I/J merged */
}
function playfairDigraphs(text){
  var clean=lettersOnly(text).replace(/J/g,"I"), pairs=[], i=0;
  while(i<clean.length){
    var a=clean[i], b=clean[i+1];
    if(b===undefined){ pairs.push(a+(a==="X"?"Q":"X")); i+=1; }
    else if(a===b){ pairs.push(a+(a==="X"?"Q":"X")); i+=1; }
    else { pairs.push(a+b); i+=2; }
  }
  return pairs;
}
function playfair(text, key, decrypt){
  if(!lettersOnly(key||"")) throw new Error("Enter a keyword made of English letters, e.g. KEYWORD.");
  if(!lettersOnly(text)) throw new Error("Type at least one English letter (A–Z) to " + (decrypt?"decrypt":"encrypt") + ".");
  var sq=playfairSquare(key), pos={};
  sq.forEach(function(ch,idx){pos[ch]={r:Math.floor(idx/5),c:idx%5};});
  var pairs;
  if(decrypt){
    var clean=lettersOnly(text).replace(/J/g,"I");
    if(clean.length%2!==0) throw new Error("Playfair ciphertext always has an even number of letters — check you copied all of it.");
    pairs=[]; for(var i=0;i<clean.length;i+=2) pairs.push(clean.slice(i,i+2));
  } else pairs=playfairDigraphs(text);
  var dir=decrypt?-1:1, out="", chips="";
  pairs.forEach(function(pair){
    var A=pos[pair[0]], B=pos[pair[1]], rule, o1, o2;
    if(A.r===B.r){ rule="same row → shift "+(decrypt?"left":"right"); o1=sq[A.r*5+mod(A.c+dir,5)]; o2=sq[B.r*5+mod(B.c+dir,5)]; }
    else if(A.c===B.c){ rule="same column → shift "+(decrypt?"up":"down"); o1=sq[mod(A.r+dir,5)*5+A.c]; o2=sq[mod(B.r+dir,5)*5+B.c]; }
    else { rule="rectangle → swap columns"; o1=sq[A.r*5+B.c]; o2=sq[B.r*5+A.c]; }
    out+=o1+o2;
    chips+='<div class="chip"><b>'+pair+' → <span class="res">'+o1+o2+'</span></b><span>'+rule+'</span></div>';
  });
  var keyLetters={}; lettersOnly(key).replace(/J/g,"I").split("").forEach(function(ch){keyLetters[ch]=1;});
  var grid=sq.map(function(ch){return '<div'+(keyLetters[ch]?' class="key-letter"':'')+'>'+ch+'</div>';}).join("");
  var steps=[
    {title:"Build the 5 × 5 square", html:'<p>Keyword letters first (duplicates removed, shown in amber), then the rest of the alphabet. <span class="mono">I</span> and <span class="mono">J</span> share one cell.</p><div class="square">'+grid+'</div>'}
  ];
  if(!decrypt) steps.push({title:"Prepare digraphs (pairs)", html:'<p>Split the message into pairs. A doubled letter is separated with <span class="mono amber">X</span>, and a final odd letter is padded with <span class="mono amber">X</span>:</p><p class="mono">'+pairs.join(" ")+'</p>'});
  steps.push({title:"Apply the Playfair rules", html:'<div class="chips">'+chips+'</div>'+(decrypt?'<p style="margin-top:10px">Note: padding <span class="mono">X</span> letters from encryption may remain in the result — remove them by reading the word.</p>':"")});
  return {output:out, steps:steps};
}

/* ---------- 4. Rail Fence ---------- */
function railPattern(len, rails){
  var pat=[], rail=0, dir=1;
  for(var i=0;i<len;i++){ pat.push(rail); if(rails>1){ if(rail===0)dir=1; else if(rail===rails-1)dir=-1; rail+=dir; } }
  return pat;
}
function railFence(text, rails, decrypt){
  rails=parseInt(rails,10);
  if(isNaN(rails)||rails<2||rails>10) throw new Error("Choose a number of rails between 2 and 10.");
  if(!text) throw new Error("Type a message first.");
  var pat=railPattern(text.length, rails), out="", rows=[];
  var r,i;
  if(!decrypt){
    for(r=0;r<rails;r++) rows.push("");
    for(i=0;i<text.length;i++) rows[pat[i]]+=text[i];
    out=rows.join("");
  } else {
    var counts=[]; for(r=0;r<rails;r++)counts.push(0);
    pat.forEach(function(x){counts[x]++;});
    var slices=[], idx=0;
    for(r=0;r<rails;r++){ slices.push(text.slice(idx,idx+counts[r]).split("")); idx+=counts[r]; }
    rows=slices.map(function(s){return s.join("");});
    var ptr=[]; for(r=0;r<rails;r++)ptr.push(0);
    for(i=0;i<text.length;i++){ out+=slices[pat[i]][ptr[pat[i]]++]; }
  }
  var chips="";
  var shown=Math.min(text.length,60);
  for(i=0;i<shown;i++) chips+='<div class="chip"><b>'+esc(text[i]===" "?"␣":text[i])+'</b><span>rail '+(pat[i]+1)+'</span></div>';
  var rowHtml=rows.map(function(row,r2){return '<p><span class="mono amber">Rail '+(r2+1)+':</span> <span class="mono">'+esc(row.replace(/ /g,"␣"))+'</span></p>';}).join("");
  return {output:out, steps:[
    {title:"Write in a zigzag over "+rails+" rails", html:'<p>Each character drops onto the next rail, bouncing back up at the bottom — like a fence. <span class="mono">␣</span> marks a space.</p><div class="chips">'+chips+'</div>'+(text.length>shown?'<p>… first '+shown+' characters shown.</p>':"")},
    {title:decrypt?"Split the ciphertext back into rails":"Read rail by rail", html:rowHtml+'<p>'+(decrypt?'Then read in zigzag order to rebuild the message.':'Joining the rails top-to-bottom gives the ciphertext.')+'</p>'}
  ]};
}

/* ---------- 5. Hill (2×2) ---------- */
function modInverse(a,m){ a=mod(a,m); for(var x=1;x<m;x++) if(mod(a*x,m)===1) return x; return null; }
function hill(text, m, decrypt){
  var a=mod(m[0],26), b=mod(m[1],26), c=mod(m[2],26), d=mod(m[3],26);
  if(m.some(function(v){return isNaN(v);})) throw new Error("Fill in all four numbers of the 2 × 2 key matrix.");
  var det=mod(a*d-b*c,26), detInv=modInverse(det,26);
  if(detInv===null) throw new Error("This matrix cannot be used: its determinant is "+det+", which has no inverse mod 26 (gcd("+det+", 26) ≠ 1), so decryption would be impossible. Try [[3, 3], [2, 5]].");
  var K = decrypt ? [mod(detInv*d,26), mod(-detInv*b,26), mod(-detInv*c,26), mod(detInv*a,26)] : [a,b,c,d];
  var clean=lettersOnly(text);
  if(!clean) throw new Error("Type at least one English letter (A–Z) to " + (decrypt?"decrypt":"encrypt") + ".");
  var padded=clean; if(padded.length%2===1) padded+="X";
  var out="", chips="";
  for(var i=0;i<padded.length;i+=2){
    var x=padded.charCodeAt(i)-65, y=padded.charCodeAt(i+1)-65;
    var u=mod(K[0]*x+K[1]*y,26), v=mod(K[2]*x+K[3]*y,26);
    out+=String.fromCharCode(65+u)+String.fromCharCode(65+v);
    chips+='<div class="chip"><b>'+padded.slice(i,i+2)+' → <span class="res">'+String.fromCharCode(65+u)+String.fromCharCode(65+v)+'</span></b><span>['+K[0]+'·'+x+' + '+K[1]+'·'+y+', '+K[2]+'·'+x+' + '+K[3]+'·'+y+'] mod 26 = ['+u+', '+v+']</span></div>';
  }
  return {output:out, steps:[
    {title:"Check the key matrix", html:'<p class="mono">K = [['+a+', '+b+'], ['+c+', '+d+']]</p><p>det(K) = ('+a+'·'+d+' − '+b+'·'+c+') mod 26 = <span class="mono amber">'+det+'</span>, and '+det+'<sup>−1</sup> mod 26 = <span class="mono amber">'+detInv+'</span> — invertible, so decryption exists.</p>'+(decrypt?'<p>Inverse matrix K<sup>−1</sup> = <span class="mono teal">[['+K[0]+', '+K[1]+'], ['+K[2]+', '+K[3]+']]</span> is used for decryption.</p>':"")},
    {title:"Group into pairs"+(padded!==clean?" (padded with X)":""), html:'<p class="mono">'+padded.match(/.{1,2}/g).join(" ")+'</p><p>Each pair is a column vector [x, y] with A = 0 … Z = 25, multiplied by '+(decrypt?"K<sup>−1</sup>":"K")+' mod 26.</p>'},
    {title:"Matrix multiplication, block by block", html:'<div class="chips">'+chips+'</div>'}
  ]};
}

/* ---------- 6. One-Time Pad (Vernam) ---------- */
function otp(text, key, decrypt){
  var enc=new TextEncoder(), dec=new TextDecoder("utf-8",{fatal:true});
  var keyBytes=enc.encode(key||"");
  if(!keyBytes.length) throw new Error("Enter a key, or press “Generate random key”.");
  var rows="", out;
  if(!decrypt){
    if(!text) throw new Error("Type a message first.");
    var msgBytes=enc.encode(text);
    if(keyBytes.length<msgBytes.length) throw new Error("The key is too short: it must be at least as long as the message ("+msgBytes.length+" bytes needed, key has "+keyBytes.length+"). Press “Generate random key” for a correct one.");
    var hex=[];
    for(var i=0;i<msgBytes.length;i++){
      var x=msgBytes[i]^keyBytes[i];
      hex.push(x.toString(16).padStart(2,"0").toUpperCase());
      if(i<40) rows+='<div class="chip"><b>'+esc(String.fromCharCode(msgBytes[i])===" "?"␣":String.fromCharCode(msgBytes[i]))+' ⊕ '+esc(String.fromCharCode(keyBytes[i]))+'</b><span>'+msgBytes[i].toString(16).toUpperCase().padStart(2,"0")+' ⊕ '+keyBytes[i].toString(16).toUpperCase().padStart(2,"0")+' = <span class="res">'+hex[i]+'</span></span></div>';
    }
    out=hex.join(" ");
  } else {
    var cleanHex=text.replace(/[^0-9a-fA-F]/g,"");
    if(!cleanHex||cleanHex.length%2!==0) throw new Error("Paste the ciphertext as hex pairs, e.g. 30 0A 12 …");
    var cipherBytes=[]; for(var j=0;j<cleanHex.length;j+=2) cipherBytes.push(parseInt(cleanHex.slice(j,j+2),16));
    if(keyBytes.length<cipherBytes.length) throw new Error("The key is too short for this ciphertext ("+cipherBytes.length+" bytes needed, key has "+keyBytes.length+"). Use the exact key from encryption.");
    var plainBytes=new Uint8Array(cipherBytes.length);
    for(var k2=0;k2<cipherBytes.length;k2++){
      plainBytes[k2]=cipherBytes[k2]^keyBytes[k2];
      if(k2<40) rows+='<div class="chip"><b>'+cipherBytes[k2].toString(16).toUpperCase().padStart(2,"0")+' ⊕ '+esc(String.fromCharCode(keyBytes[k2]))+'</b><span>= <span class="res">'+plainBytes[k2].toString(16).toUpperCase().padStart(2,"0")+'</span> ('+esc(String.fromCharCode(plainBytes[k2]))+')</span></div>';
    }
    try{ out=dec.decode(plainBytes); }
    catch(e){ throw new Error("That key does not decode this ciphertext into readable text — check the key is exactly the one used to encrypt."); }
  }
  return {output:out, steps:[
    {title:"XOR every byte with the key", html:'<p><span class="mono amber">C = P ⊕ K</span> and decryption is the same operation: <span class="mono amber">P = C ⊕ K</span>. The ciphertext is shown in hex because XOR results are bytes, not readable letters.</p><div class="chips">'+rows+'</div>'},
    {title:"Why it is unbreakable — if used correctly", html:'<p>The key must be truly random, at least as long as the message, kept secret, and <b>never reused</b>. Break any of those rules and the One-Time Pad loses its perfect secrecy.</p>'}
  ]};
}

/* ---------- 8. RSA (textbook) ---------- */
function isPrime(n){ if(n<2)return false; if(n%2===0)return n===2; for(var i=3;i*i<=n;i+=2) if(n%i===0)return false; return true; }
function powMod(base,exp,modulus){
  var result=1n, b=BigInt(base)%BigInt(modulus), e=BigInt(exp), m=BigInt(modulus);
  while(e>0n){ if(e&1n) result=(result*b)%m; b=(b*b)%m; e>>=1n; }
  return Number(result);
}
function rsa(text, p, q, e, decrypt){
  p=parseInt(p,10); q=parseInt(q,10); e=parseInt(e,10);
  if([p,q,e].some(isNaN)) throw new Error("Enter numbers for p, q and e.");
  if(!isPrime(p)) throw new Error("p = "+p+" is not prime. Pick a prime number, e.g. 61.");
  if(!isPrime(q)) throw new Error("q = "+q+" is not prime. Pick a prime number, e.g. 53.");
  if(p===q) throw new Error("p and q must be two different primes.");
  var n=p*q, phi=(p-1)*(q-1);
  if(e<=1||e>=phi) throw new Error("e must be between 1 and φ(n) = "+phi+".");
  if(gcd(e,phi)!==1) throw new Error("gcd(e, φ(n)) = gcd("+e+", "+phi+") = "+gcd(e,phi)+" ≠ 1, so e has no inverse. Choose another e, e.g. 17.");
  var d=modInverse(e,phi);
  var out, chips="";
  if(!decrypt){
    if(!text) throw new Error("Type a message first.");
    var nums=[];
    for(var i=0;i<text.length;i++){
      var m=text.charCodeAt(i);
      if(m>=n) throw new Error("Character “"+text[i]+"” has code "+m+", which is not smaller than n = "+n+". Choose larger primes so every character code fits below n.");
      var c=powMod(m,e,n); nums.push(c);
      chips+='<div class="chip"><b>'+esc(text[i]===" "?"␣":text[i])+' <span>('+m+')</span> → <span class="res">'+c+'</span></b><span>'+m+'<sup>'+e+'</sup> mod '+n+' = '+c+'</span></div>';
    }
    out=nums.join(" ");
  } else {
    var parts=text.trim().split(/[\s,]+/).filter(Boolean);
    if(!parts.length||parts.some(function(x){return !/^\d+$/.test(x);})) throw new Error("Paste the ciphertext as space-separated numbers, e.g. 2790 1313 …");
    out="";
    parts.forEach(function(part){
      var c=parseInt(part,10);
      if(c>=n) throw new Error("Cipher number "+c+" is not smaller than n = "+n+" — it was not produced with these keys.");
      var m=powMod(c,d,n); out+=String.fromCharCode(m);
      chips+='<div class="chip"><b>'+c+' → <span class="res">'+esc(String.fromCharCode(m)===" "?"␣":String.fromCharCode(m))+'</span> <span>('+m+')</span></b><span>'+c+'<sup>'+d+'</sup> mod '+n+' = '+m+'</span></div>';
    });
  }
  return {output:out, steps:[
    {title:"Generate the keys", html:'<dl class="kv"><div><dt>n = p × q</dt><dd>'+p+' × '+q+' = '+n+'</dd></div><div><dt>φ(n) = (p−1)(q−1)</dt><dd>'+(p-1)+' × '+(q-1)+' = '+phi+'</dd></div><div><dt>d = e<sup>−1</sup> mod φ(n)</dt><dd>'+e+'<sup>−1</sup> mod '+phi+' = '+d+'</dd></div><div><dt>Public key (e, n)</dt><dd>('+e+', '+n+')</dd></div><div><dt>Private key (d, n)</dt><dd>('+d+', '+n+')</dd></div></dl>'},
    {title:decrypt?"Decrypt each number: M = C<sup>d</sup> mod n":"Encrypt each character: C = M<sup>e</sup> mod n", html:'<div class="chips">'+chips+'</div><p style="margin-top:10px">Textbook RSA with small primes is for learning how the maths works — real RSA uses primes hundreds of digits long plus padding.</p>'}
  ]};
}

/* ---------- 7. AES-GCM (WebCrypto) ---------- */
function bytesToB64(bytes){ var s=""; bytes.forEach(function(b){s+=String.fromCharCode(b);}); return btoa(s); }
function b64ToBytes(b64){ var s=atob(b64); var out=new Uint8Array(s.length); for(var i=0;i<s.length;i++)out[i]=s.charCodeAt(i); return out; }
function toHex(bytes){ return Array.from(bytes).map(function(b){return b.toString(16).padStart(2,"0").toUpperCase();}).join(" "); }
async function aesDeriveKey(password, salt, bits){
  var base=await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt:salt,iterations:100000,hash:"SHA-256"}, base, {name:"AES-GCM",length:bits}, false, ["encrypt","decrypt"]);
}
async function aesRun(text, password, bits, decrypt){
  if(!password) throw new Error("Enter a password — it is turned into the AES key.");
  if(!text) throw new Error(decrypt?"Paste the Base64 ciphertext first.":"Type a message first.");
  if(!decrypt){
    var salt=crypto.getRandomValues(new Uint8Array(16));
    var iv=crypto.getRandomValues(new Uint8Array(12));
    var key=await aesDeriveKey(password, salt, bits);
    var ct=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:iv}, key, new TextEncoder().encode(text)));
    var packed=new Uint8Array(1+16+12+ct.length);
    packed[0]=bits/8; packed.set(salt,1); packed.set(iv,17); packed.set(ct,29);
    return {output:bytesToB64(packed), steps:[
      {title:"From password to key (PBKDF2)", html:'<p>The password is stretched with <span class="mono">PBKDF2-SHA256</span>, 100,000 iterations and a random 16-byte salt, into a <span class="mono amber">'+bits+'-bit</span> AES key.</p><p class="mono">salt = '+toHex(salt)+'</p>'},
      {title:"Encrypt with AES-GCM", html:'<p>AES encrypts in 128-bit blocks (SubBytes → ShiftRows → MixColumns → AddRoundKey, '+(bits===128?10:bits===192?12:14)+' rounds for AES-'+bits+'); GCM mode adds an authentication tag so any tampering is detected.</p><p class="mono">IV = '+toHex(iv)+'</p>'},
      {title:"Package the output", html:'<p>The Base64 output bundles key size + salt + IV + ciphertext, so decryption needs only the password. Encrypt the same message twice and the output changes every time — that is the random salt and IV doing their job.</p>'}
    ]};
  }
  var packed;
  try{ packed=b64ToBytes(text.trim()); }catch(e){ throw new Error("That does not look like the Base64 ciphertext this tool produces — copy the full output."); }
  if(packed.length<30) throw new Error("That ciphertext is too short to be valid — copy the full Base64 output.");
  var storedBits=packed[0]*8;
  if([128,192,256].indexOf(storedBits)===-1) throw new Error("Unrecognised ciphertext format — use a ciphertext produced by this AES tool.");
  var salt2=packed.slice(1,17), iv2=packed.slice(17,29), ct2=packed.slice(29);
  var key2=await aesDeriveKey(password, salt2, storedBits);
  var plain;
  try{ plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:iv2}, key2, ct2); }
  catch(e){ throw new Error("Decryption failed — wrong password, or the ciphertext was changed. AES-GCM refuses to output anything rather than give you corrupted text."); }
  return {output:new TextDecoder().decode(plain), steps:[
    {title:"Unpack and re-derive the key", html:'<p>Key size (AES-'+storedBits+'), salt and IV are read from the ciphertext itself; PBKDF2 rebuilds the same key from your password.</p><p class="mono">salt = '+toHex(salt2)+'</p><p class="mono">IV = '+toHex(iv2)+'</p>'},
    {title:"Verify, then decrypt", html:'<p>GCM checks the authentication tag first. It matched, so the password is right and the message is untouched — then AES-'+storedBits+' decrypts block by block.</p>'}
  ]};
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {caesar:caesar, vigenere:vigenere, playfair:playfair, railFence:railFence, hill:hill, otp:otp, rsa:rsa};
}

/* ============================================================
   UI
   ============================================================ */
if (typeof document !== "undefined") (function(){
  var ALGOS = [
    {id:"caesar", name:"Caesar Cipher", kind:"Classical", kicker:"01 · Classical substitution",
     formula:"C = (P + shift) mod 26",
     desc:'The oldest trick in the book: shift every letter by the same amount. <span class="ar" dir="rtl" lang="ar">كل حرف بيتحرك نفس عدد الخطوات.</span> Only 25 possible keys, so it falls to brute force in seconds.',
     inputHint:"English letters; spaces and punctuation are kept.",
     example:{input:"HELLO THERE", key:{shift:3}},
     keyHtml:'<div class="field" style="max-width:280px"><label class="field-label" for="k-shift">Shift key (0–25)</label><input type="number" id="k-shift" min="0" max="25" step="1" value="3"><p class="hint">Julius Caesar reportedly used shift 3.</p></div>',
     run:function(t,k,dec){return caesar(t,k.shift,dec);},
     readKey:function(){return {shift:document.getElementById("k-shift").value};},
     writeKey:function(k){document.getElementById("k-shift").value=k.shift;}},

    {id:"vigenere", name:"Vigenère Cipher", kind:"Classical", kicker:"02 · Classical polyalphabetic — our team’s algorithm",
     formula:"C = (P + K) mod 26   ·   P = (C − K) mod 26",
     desc:'A keyword repeats under the message, so the same letter encrypts differently each time — the method from our presentation, with A = 0 … Z = 25. <span class="ar" dir="rtl" lang="ar">الكلمة المفتاحية بتتكرر تحت الرسالة.</span>',
     inputHint:"English letters; spaces are kept and skip the key. Try the presentation example: HELLO THERE with key ITEAM → PXPLA BAIRQ.",
     example:{input:"HELLO THERE", key:{keyword:"ITEAM"}},
     keyHtml:'<div class="field" style="max-width:420px"><label class="field-label" for="k-keyword">Keyword</label><input type="text" id="k-keyword" dir="ltr" autocomplete="off" spellcheck="false" value="ITEAM"></div>',
     run:function(t,k,dec){return vigenere(t,k.keyword,dec);},
     readKey:function(){return {keyword:document.getElementById("k-keyword").value};},
     writeKey:function(k){document.getElementById("k-keyword").value=k.keyword;}},

    {id:"playfair", name:"Playfair Cipher", kind:"Classical", kicker:"03 · Classical digraph",
     formula:"5 × 5 key square · encrypt pairs of letters",
     desc:'Letters are encrypted two at a time using a keyword square, which hides single-letter frequency. <span class="ar" dir="rtl" lang="ar">التشفير بيتم على حرفين مع بعض.</span> I and J share one cell.',
     inputHint:"English letters only in the result; doubles are split with X and an odd ending is padded with X.",
     example:{input:"HELLO WORLD", key:{keyword:"KEYWORD"}},
     keyHtml:'<div class="field" style="max-width:420px"><label class="field-label" for="k-keyword">Keyword</label><input type="text" id="k-keyword" dir="ltr" autocomplete="off" spellcheck="false" value="KEYWORD"></div>',
     run:function(t,k,dec){return playfair(t,k.keyword,dec);},
     readKey:function(){return {keyword:document.getElementById("k-keyword").value};},
     writeKey:function(k){document.getElementById("k-keyword").value=k.keyword;}},

    {id:"railfence", name:"Rail Fence Cipher", kind:"Classical", kicker:"04 · Classical transposition",
     formula:"Write in a zigzag, read rail by rail",
     desc:'Nothing is substituted — the letters themselves are rearranged. The message zigzags across rails, then each rail is read off in turn. <span class="ar" dir="rtl" lang="ar">الحروف نفسها بتترتب من جديد.</span>',
     inputHint:"Any characters work, including spaces — they travel through the zigzag too.",
     example:{input:"WE ARE DISCOVERED", key:{rails:3}},
     keyHtml:'<div class="field" style="max-width:280px"><label class="field-label" for="k-rails">Number of rails (2–10)</label><input type="number" id="k-rails" min="2" max="10" step="1" value="3"></div>',
     run:function(t,k,dec){return railFence(t,k.rails,dec);},
     readKey:function(){return {rails:document.getElementById("k-rails").value};},
     writeKey:function(k){document.getElementById("k-rails").value=k.rails;}},

    {id:"hill", name:"Hill Cipher", kind:"Classical", kicker:"05 · Classical block · linear algebra",
     formula:"C = K · P (mod 26)   ·   K is a 2 × 2 matrix",
     desc:'Pairs of letters become vectors and are multiplied by a key matrix — the first cipher built on linear algebra. <span class="ar" dir="rtl" lang="ar">كل حرفين بيتحولوا لمتجه ويتضربوا في مصفوفة المفتاح.</span>',
     inputHint:"English letters, grouped in pairs; an odd ending is padded with X.",
     example:{input:"HELP", key:{m:[3,3,2,5]}},
     keyHtml:'<div class="field"><span class="field-label">Key matrix K (2 × 2)</span><div class="matrix-wrap"><span class="matrix-bracket">[</span><div class="matrix"><input type="number" id="k-m0" value="3" aria-label="Matrix row 1 column 1"><input type="number" id="k-m1" value="3" aria-label="Matrix row 1 column 2"><input type="number" id="k-m2" value="2" aria-label="Matrix row 2 column 1"><input type="number" id="k-m3" value="5" aria-label="Matrix row 2 column 2"></div><span class="matrix-bracket">]</span></div><p class="hint">The determinant must be invertible mod 26 — the tool checks and explains if it is not.</p></div>',
     run:function(t,k,dec){return hill(t,k.m,dec);},
     readKey:function(){return {m:[0,1,2,3].map(function(i){return parseInt(document.getElementById("k-m"+i).value,10);})};},
     writeKey:function(k){k.m.forEach(function(v,i){document.getElementById("k-m"+i).value=v;});}},

    {id:"otp", name:"One-Time Pad", kind:"Vernam", kicker:"06 · Vernam cipher · perfect secrecy",
     formula:"C = P ⊕ K   (XOR, byte by byte)",
     desc:'XOR the message with a random key as long as the message itself. Used correctly it is mathematically unbreakable. <span class="ar" dir="rtl" lang="ar">مفتاح عشوائي بطول الرسالة، ويُستخدم مرة واحدة بس.</span>',
     inputHint:"Encrypt: any text. Decrypt: paste the hex ciphertext (e.g. 30 0A 12).",
     warn:"Key rules: truly random, at least as long as the message, kept secret, and never reused. Reusing a pad destroys its security.",
     example:{input:"HELLO", key:{key:"XMCKL"}},
     keyHtml:'<div class="field"><label class="field-label" for="k-otpkey">One-time key</label><input type="text" id="k-otpkey" dir="ltr" autocomplete="off" spellcheck="false" value="XMCKL"><div style="margin-top:10px"><button type="button" class="btn" id="genKeyBtn" style="min-height:46px">Generate random key</button></div><p class="hint" id="otpKeyHint"></p></div>',
     run:function(t,k,dec){return otp(t,k.key,dec);},
     readKey:function(){return {key:document.getElementById("k-otpkey").value};},
     writeKey:function(k){document.getElementById("k-otpkey").value=k.key;},
     afterRender:function(){
       document.getElementById("genKeyBtn").addEventListener("click",function(){
         var len=Math.max(new TextEncoder().encode(document.getElementById("inputText").value).length,16);
         var letters="ABCDEFGHIJKLMNOPQRSTUVWXYZ", buf=crypto.getRandomValues(new Uint8Array(len)), s="";
         for(var i=0;i<len;i++) s+=letters[buf[i]%26];
         document.getElementById("k-otpkey").value=s; scheduleRun();
       });
     }},

    {id:"aes", name:"AES", kind:"Modern", kicker:"07 · Modern symmetric — the real one",
     formula:"AES-GCM · PBKDF2 password → 128 / 192 / 256-bit key",
     desc:'The Advanced Encryption Standard protects banks, Wi-Fi and messaging apps today. This is genuine AES-GCM via your browser’s WebCrypto — not a simulation. <span class="ar" dir="rtl" lang="ar">ده التشفير الحقيقي المستخدم حاليًا في البنوك والتطبيقات.</span>',
     inputHint:"Encrypt: any text, Arabic included. Decrypt: paste the full Base64 output and enter the same password.",
     example:{input:"Meet me at the library at 9 PM", key:{password:"DigitalShield2026", bits:256}},
     keyHtml:'<div class="key-grid cols-2"><div class="field"><label class="field-label" for="k-password">Password</label><input type="password" id="k-password" dir="ltr" autocomplete="off" value="DigitalShield2026"><p class="hint">Turned into the AES key with PBKDF2 (100,000 iterations).</p></div><div class="field"><label class="field-label" for="k-bits">Key size</label><select id="k-bits"><option value="128">AES-128</option><option value="192">AES-192</option><option value="256" selected>AES-256</option></select><p class="hint">Stored inside the output, so decryption detects it automatically.</p></div></div>',
     run:function(t,k,dec){return aesRun(t,k.password,parseInt(k.bits,10),dec);},
     readKey:function(){return {password:document.getElementById("k-password").value, bits:document.getElementById("k-bits").value};},
     writeKey:function(k){document.getElementById("k-password").value=k.password;document.getElementById("k-bits").value=String(k.bits);}},

    {id:"rsa", name:"RSA", kind:"Asymmetric", kicker:"08 · Asymmetric · public-key",
     formula:"C = M<sup>e</sup> mod n   ·   M = C<sup>d</sup> mod n",
     desc:'Two keys: encrypt with the public key (e, n), decrypt with the private key (d, n). Built on the difficulty of factoring n back into p and q. <span class="ar" dir="rtl" lang="ar">مفتاح عام للتشفير ومفتاح خاص لفك التشفير.</span>',
     inputHint:"Encrypt: text (each character code must be smaller than n). Decrypt: space-separated numbers.",
     warn:"Textbook RSA for learning: small primes like 61 and 53 can be factored instantly. Real RSA uses primes hundreds of digits long, with padding.",
     example:{input:"HELLO", key:{p:61,q:53,e:17}},
     keyHtml:'<div class="key-grid cols-3"><div class="field"><label class="field-label" for="k-p">Prime p</label><input type="number" id="k-p" value="61"></div><div class="field"><label class="field-label" for="k-q">Prime q</label><input type="number" id="k-q" value="53"></div><div class="field"><label class="field-label" for="k-e">Exponent e</label><input type="number" id="k-e" value="17"></div></div><p class="hint" style="margin:-8px 0 18px">n, φ(n) and the private exponent d are computed for you in the steps below.</p>',
     run:function(t,k,dec){return rsa(t,k.p,k.q,k.e,dec);},
     readKey:function(){return {p:document.getElementById("k-p").value,q:document.getElementById("k-q").value,e:document.getElementById("k-e").value};},
     writeKey:function(k){document.getElementById("k-p").value=k.p;document.getElementById("k-q").value=k.q;document.getElementById("k-e").value=k.e;}}
  ];

  var picker=document.getElementById("picker");
  var state={}; /* per-algorithm remembered input/mode/key */
  var current=null; /* set by selectAlgo below — opens on Vigenère, the team's algorithm */
  var mode="encrypt";
  var lastOutput="";
  var runToken=0, debounce=null;

  ALGOS.forEach(function(algo,i){
    var btn=document.createElement("button");
    btn.type="button"; btn.className="algo-btn"; btn.dataset.id=algo.id;
    btn.setAttribute("aria-pressed","false");
    btn.innerHTML='<span class="num">0'+(i+1)+'</span><span>'+esc(algo.name)+'</span><span class="kind">'+esc(algo.kind)+'</span>';
    btn.addEventListener("click",function(){selectAlgo(algo);});
    picker.appendChild(btn);
  });

  function saveState(){
    state[current.id]={input:document.getElementById("inputText").value, mode:mode, key:current.readKey()};
  }
  function selectAlgo(algo){
    if(current) saveState();
    current=algo;
    Array.prototype.forEach.call(picker.children,function(b){b.setAttribute("aria-pressed", b.dataset.id===algo.id ? "true":"false");});
    document.getElementById("algoKicker").textContent=algo.kicker;
    document.getElementById("algoTitle").textContent=algo.name;
    document.getElementById("algoFormula").innerHTML=algo.formula;
    document.getElementById("algoDesc").innerHTML=algo.desc;
    document.getElementById("inputHint").textContent=algo.inputHint;
    document.getElementById("keyArea").innerHTML=(algo.warn?'<div class="warn">'+esc(algo.warn)+'</div>':"")+algo.keyHtml;
    var saved=state[algo.id];
    if(saved){ document.getElementById("inputText").value=saved.input; algo.writeKey(saved.key); setMode(saved.mode,false); }
    else { document.getElementById("inputText").value=algo.example.input; algo.writeKey(algo.example.key); setMode("encrypt",false); }
    if(algo.afterRender) algo.afterRender();
    bindKeyInputs();
    run();
  }
  function setMode(m, rerun){
    mode=m;
    document.getElementById("modeEnc").setAttribute("aria-pressed", m==="encrypt"?"true":"false");
    document.getElementById("modeDec").setAttribute("aria-pressed", m==="decrypt"?"true":"false");
    document.getElementById("inputLabel").textContent = m==="encrypt" ? "Plaintext — النص الأصلي" : "Ciphertext — النص المشفّر";
    document.getElementById("outputLabel").textContent = m==="encrypt" ? "Ciphertext — النص المشفّر" : "Plaintext — النص الأصلي";
    document.getElementById("runBtn").textContent = m==="encrypt" ? "Encrypt →" : "Decrypt →";
    if(rerun!==false) run();
  }
  function bindKeyInputs(){
    Array.prototype.forEach.call(document.querySelectorAll("#keyArea input, #keyArea select"),function(el){
      el.addEventListener("input",scheduleRun);
      el.addEventListener("change",scheduleRun);
    });
  }
  function scheduleRun(){ clearTimeout(debounce); debounce=setTimeout(run,220); }

  async function run(){
    var token=++runToken;
    var input=document.getElementById("inputText").value;
    var errorBox=document.getElementById("errorBox");
    var outputEl=document.getElementById("outputText");
    document.getElementById("copiedNote").textContent="";
    try{
      var result=await current.run(input, current.readKey(), mode==="decrypt");
      if(token!==runToken) return;
      lastOutput=result.output;
      errorBox.className="error"; errorBox.textContent="";
      outputEl.textContent=result.output;
      outputEl.className="output-text";
      document.getElementById("stepsBody").innerHTML=result.steps.map(function(s,i){
        return '<div class="step"><h4>Step '+(i+1)+' — '+esc(s.title)+'</h4>'+s.html+'</div>';
      }).join("");
      document.getElementById("stepsSection").style.display="";
    }catch(err){
      if(token!==runToken) return;
      lastOutput="";
      errorBox.textContent=err.message;
      errorBox.className="error show";
      outputEl.textContent="Fix the highlighted problem and the result will appear here.";
      outputEl.className="output-text empty";
      document.getElementById("stepsSection").style.display="none";
    }
  }

  document.getElementById("modeEnc").addEventListener("click",function(){setMode("encrypt");});
  document.getElementById("modeDec").addEventListener("click",function(){setMode("decrypt");});
  document.getElementById("inputText").addEventListener("input",scheduleRun);
  document.getElementById("runBtn").addEventListener("click",run);
  document.getElementById("exampleBtn").addEventListener("click",function(){
    document.getElementById("inputText").value=current.example.input;
    current.writeKey(current.example.key);
    setMode("encrypt",false);
    run();
  });
  document.getElementById("copyBtn").addEventListener("click",async function(){
    var note=document.getElementById("copiedNote");
    if(!lastOutput){ note.textContent="Nothing to copy yet."; return; }
    try{ await navigator.clipboard.writeText(lastOutput); note.textContent="Copied ✓"; }
    catch(e){
      var ta=document.createElement("textarea"); ta.value=lastOutput; document.body.appendChild(ta);
      ta.select(); try{document.execCommand("copy"); note.textContent="Copied ✓";}catch(e2){ note.textContent="Select the output and copy manually."; }
      ta.remove();
    }
  });
  document.getElementById("swapBtn").addEventListener("click",function(){
    if(!lastOutput) return;
    document.getElementById("inputText").value=lastOutput;
    setMode(mode==="encrypt"?"decrypt":"encrypt",false);
    run();
    document.getElementById("inputText").scrollIntoView({behavior:"smooth",block:"center"});
  });

  selectAlgo(ALGOS[1]); /* Vigenère — Digital Shield's algorithm */
})();




/* ============================================================
   Cipher Lab — feature additions
   Visualizer · Compare · Presentation · Vault
   Reuses the page's own cipher engines; design untouched.
   ============================================================ */
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};

/* ---------- 1. Animated Visualizer ---------- */
var viz={timer:null,idx:-1,playing:false};
function vizSteps(){return Array.prototype.slice.call(document.querySelectorAll("#stepsBody .step"));}
function vizShow(i){
  var steps=vizSteps(); if(!steps.length) return;
  viz.idx=Math.max(0,Math.min(i,steps.length-1));
  steps.forEach(function(s,j){s.classList.toggle("active",j===viz.idx);});
  $("stepsSection").classList.add("playing");
  $("vizProgress").textContent="Step "+(viz.idx+1)+" of "+steps.length+".";
  steps[viz.idx].scrollIntoView({behavior:"smooth",block:"center"});
}
function vizStop(){
  viz.playing=false;
  if(viz.timer){clearInterval(viz.timer);viz.timer=null;}
  var b=$("vizPlay"); if(b) b.textContent="▶ Play";
}
function vizPlay(){
  var steps=vizSteps(); if(!steps.length) return;
  if(viz.playing){vizStop();return;}
  if(viz.idx>=steps.length-1) viz.idx=-1;
  viz.playing=true; $("vizPlay").textContent="❚❚ Pause";
  var tick=function(){
    if(viz.idx>=vizSteps().length-1){vizStop();return;}
    vizShow(viz.idx+1);
  };
  tick();
  viz.timer=setInterval(tick,parseInt($("vizSpeed").value,10));
}
function vizReset(){
  vizStop(); viz.idx=-1;
  vizSteps().forEach(function(s){s.classList.remove("active");});
  var sec=$("stepsSection"); if(sec) sec.classList.remove("playing");
  var p=$("vizProgress"); if(p) p.textContent="Ready — "+vizSteps().length+" steps. Press Play.";
}
function initVisualizer(){
  var sec=$("stepsSection"), body=$("stepsBody");
  if(!sec||!body||$("vizBar")) return;
  var bar=document.createElement("div");
  bar.className="viz-bar"; bar.id="vizBar";
  bar.innerHTML=
    '<button type="button" class="btn primary" id="vizPlay">▶ Play</button>'+
    '<button type="button" class="btn" id="vizPrev" aria-label="Previous step">← Step</button>'+
    '<button type="button" class="btn" id="vizNext" aria-label="Next step">Step →</button>'+
    '<button type="button" class="btn" id="vizRestart">↺ Restart</button>'+
    '<span class="viz-progress" id="vizProgress">Ready — press Play.</span>'+
    '<label>Speed <select id="vizSpeed" aria-label="Playback speed">'+
      '<option value="2600">0.5×</option>'+
      '<option value="1600" selected>1×</option>'+
      '<option value="850">2×</option>'+
    '</select></label>';
  sec.insertBefore(bar,body);
  $("vizPlay").addEventListener("click",vizPlay);
  $("vizPrev").addEventListener("click",function(){vizStop();vizShow(viz.idx<=0?0:viz.idx-1);});
  $("vizNext").addEventListener("click",function(){vizStop();vizShow(viz.idx+1);});
  $("vizRestart").addEventListener("click",function(){vizReset();vizPlay();});
  $("vizSpeed").addEventListener("change",function(){if(viz.playing){vizStop();vizPlay();}});
  new MutationObserver(function(){vizReset();}).observe(body,{childList:true});
}

/* ---------- 2. Compare Mode ---------- */
var COMPARE=[
  {id:"caesar",name:"Caesar",kind:"Classical substitution",sec:"Very weak",keyLabel:"Caesar shift",key:"3",
   note:"Same shift for every letter. 25 keys total — brute force wins.",
   keyText:function(k){return "shift "+k;},
   run:function(t,k){return caesar(t,parseInt(k,10)||0,false).output;}},
  {id:"vigenere",name:"Vigenère",kind:"Classical polyalphabetic",sec:"Weak",keyLabel:"Vigenère keyword",key:"ITEAM",
   note:"Our team's algorithm. Keyword repeats, so frequency analysis per key column breaks it.",
   keyText:function(k){return "keyword "+k.toUpperCase();},
   run:function(t,k){return vigenere(t,k,false).output;}},
  {id:"playfair",name:"Playfair",kind:"Classical digraph",sec:"Weak",keyLabel:"Playfair keyword",key:"KEYWORD",
   note:"Pairs of letters, I/J merged, X padding. Digraph patterns still leak.",
   keyText:function(k){return "keyword "+k.toUpperCase();},
   run:function(t,k){return playfair(t,k,false).output;}},
  {id:"railfence",name:"Rail Fence",kind:"Classical transposition",sec:"Very weak",keyLabel:"Rail Fence rails",key:"3",
   note:"Letters keep their identity, only the order changes. Try a few rail counts and read.",
   keyText:function(k){return k+" rails";},
   run:function(t,k){return railFence(t,parseInt(k,10)||2,false).output;}},
  {id:"hill",name:"Hill",kind:"Classical matrix",sec:"Weak",keyLabel:"Hill matrix a,b,c,d",key:"3,3,2,5",
   note:"Matrix multiplication mod 26. Known plaintext solves the key directly.",
   keyText:function(k){return "matrix "+k;},
   run:function(t,k){
     var m=k.trim().split(/[\s,]+/).map(Number);
     if(m.length!==4||m.some(isNaN)) throw new Error("Enter 4 numbers, e.g. 3,3,2,5");
     return hill(t,m,false).output;}},
  {id:"otp",name:"One-Time Pad",kind:"Vernam XOR",sec:"Perfect*",keyLabel:"One-Time Pad key",key:"SJVBRUYRKLWYVDF",
   note:"Perfect secrecy with a random single-use key as long as the message.",
   keyText:function(k){return "key "+k.toUpperCase();},
   run:function(t,k){return otp(t,k,false).output;}},
  {id:"aes",name:"AES-256",kind:"Modern symmetric",sec:"Strong",keyLabel:"AES password",key:"DigitalShield2026",
   note:"The modern standard. GCM also detects tampering; wrong password is rejected.",
   keyText:function(){return "password ••••";},
   run:function(t,k){return aesRun(t,k,256,false).then(function(r){return r.output;});}},
  {id:"rsa",name:"RSA",kind:"Modern asymmetric",sec:"Strong",keyLabel:"RSA p, q, e",key:"61,53,17",
   note:"Public key encrypts, private key decrypts. Textbook size here — real RSA is 2048-bit.",
   keyText:function(k){return "p, q, e = "+k;},
   run:function(t,k){
     var v=k.trim().split(/[\s,]+/).map(Number);
     if(v.length!==3||v.some(isNaN)) throw new Error("Enter p,q,e, e.g. 61,53,17");
     return rsa(t,v[0],v[1],v[2],false).output;}}
];
var cmpToken=0;
function runCompare(){
  var token=++cmpToken, msg=$("cmpInput").value;
  COMPARE.forEach(function(c){
    var out=$("cmp-out-"+c.id), key=$("cmp-key-"+c.id).value;
    $("cmp-kind-"+c.id).textContent=c.kind+" · "+c.keyText(key);
    Promise.resolve().then(function(){return c.run(msg,key);}).then(function(res){
      if(token!==cmpToken) return;
      out.textContent=res; out.classList.remove("err");
    }).catch(function(err){
      if(token!==cmpToken) return;
      out.textContent=err.message; out.classList.add("err");
    });
  });
}
function initCompare(){
  var grid=$("compareGrid"), keys=$("compareKeys"); if(!grid||!keys) return;
  keys.innerHTML=COMPARE.map(function(c){
    return '<div class="cmp-keyfield"><label for="cmp-key-'+c.id+'">'+c.keyLabel+'</label>'+
      '<input type="text" id="cmp-key-'+c.id+'" dir="ltr" value="'+esc(c.key)+'" spellcheck="false"></div>';
  }).join("");
  grid.innerHTML=COMPARE.map(function(c,i){
    return '<div class="cmp" style="--d:'+(i*0.07)+'s">'+
      '<div class="cmp-head"><span class="cmp-name">'+(i+1)+' · '+c.name+'</span>'+
      '<span class="cmp-sec">'+c.sec+'</span></div>'+
      '<div class="cmp-kind" id="cmp-kind-'+c.id+'"></div>'+
      '<div class="cmp-out" id="cmp-out-'+c.id+'" dir="ltr">…</div>'+
      '<p class="cmp-note">'+c.note+'</p></div>';
  }).join("");
  $("cmpInput").addEventListener("input",runCompare);
  COMPARE.forEach(function(c){$("cmp-key-"+c.id).addEventListener("input",runCompare);});
  var runBtn=$("cmpRun"); if(runBtn) runBtn.addEventListener("click",runCompare);
  runCompare();
}

/* ---------- 4. Presentation Mode ---------- */
var TEAM=[
  {name:"Mohamed Ebrahim",role:"Team Leader",leader:true},
  {name:"Youssef Badawy El-Sadek"},{name:"Ahmed Gamal Mohamed"},
  {name:"Ahmed Ehab Eid"},{name:"Ahmed Fouad Abu Shosha"}
];
var SLIDES=[
  {eyebrow:"Information Security · The Practical",title:"Cipher <em>Lab</em>",
   sub:"Digital Shield — Team 2",
   points:["Eight algorithms from the course in one web app",
     "Every cipher encrypts, decrypts, and shows its working step by step",
     "Runs 100% in the browser — nothing is sent anywhere"]},
  {team:true,eyebrow:"Presented by",title:"Digital <em>Shield</em>"},
  {eyebrow:"01 · Classical substitution",title:"Caesar <em>Cipher</em>",formula:"C = (P + shift) mod 26",
   example:"HELLO THERE  →  KHOOR WKHUH   (shift 3)",
   points:["Every letter moves by the same fixed shift","Only 25 possible keys — brute force breaks it instantly"]},
  {eyebrow:"02 · Classical polyalphabetic — our algorithm",title:"Vigenère <em>Cipher</em>",
   formula:"C = (P + K) mod 26   ·   P = (C − K) mod 26",
   example:"HELLO THERE + ITEAM  →  PXPLA BAIRQ",
   points:["A keyword repeats over the message, shifting each letter differently",
     "The same plaintext letter encrypts to many ciphertext letters",
     "Frequency analysis gets harder — until the key length is found"]},
  {eyebrow:"03 · Classical digraph",title:"Playfair <em>Cipher</em>",formula:"5 × 5 keyword square · I/J share a cell",
   example:"HELLO WORLD + KEYWORD  →  digraphs in the square",
   points:["Encrypts two letters at a time, not one",
     "Same row: shift right · same column: shift down · rectangle: swap corners",
     "Double letters are split with X"]},
  {eyebrow:"04 · Classical transposition",title:"Rail Fence <em>Cipher</em>",formula:"Write in a zigzag, read row by row",
   example:"WE ARE DISCOVERED  →  read across 3 rails",
   points:["Letters keep their identity — only their order changes",
     "The secret is just the number of rails",
     "A pure transposition cipher"]},
  {eyebrow:"05 · Classical matrix",title:"Hill <em>Cipher</em>",formula:"C = K × P  (mod 26)",
   example:"HELP  →  HIAT   with [[3,3],[2,5]]",
   points:["Letters become numbers, multiplied by a key matrix",
     "The matrix must have an inverse modulo 26 to decrypt",
     "Linear algebra is its strength — and its weakness"]},
  {eyebrow:"06 · Vernam",title:"One-Time <em>Pad</em>",formula:"C = P XOR K",
   example:"HELLO + XMCKL  →  hex ciphertext",
   points:["Key is random, as long as the message, and used exactly once",
     "The only cipher with proven perfect secrecy",
     "Reuse the key once and the secrecy collapses"]},
  {eyebrow:"07 · Modern symmetric",title:"AES",formula:"AES-GCM · 128 / 192 / 256-bit keys",
   example:"Meet me at the library at 9 PM  →  Base64 ciphertext",
   points:["The world standard for symmetric encryption",
     "One password encrypts and decrypts — try a wrong one and it refuses",
     "The same engine seals files in our Vault"]},
  {eyebrow:"08 · Modern asymmetric",title:"RSA",formula:"C = Mᵉ mod n   ·   M = Cᵈ mod n",
   example:"HELLO with p=61, q=53, e=17  →  numbers",
   points:["A public key encrypts, a private key decrypts",
     "Security rests on factoring huge numbers",
     "Textbook RSA here — real RSA uses 2048-bit primes"]},
  {eyebrow:"Beyond the eight",title:"The <em>Lab</em> itself",
   points:["Animated Visualizer plays every step like a film",
     "Compare Mode runs one message through all eight",
     "Image & File Vault seals real files with AES-256-GCM"]},
  {eyebrow:"Digital Shield · Team 2",title:"Thank <em>you</em>",
   sub:"digital-shield-cipher-lab.vercel.app",
   points:["Questions are welcome — pick any algorithm and we will run it live"]}
];
var pres={idx:0};
function slideHTML(s){
  if(s.team){
    return '<p class="eyebrow">'+s.eyebrow+'</p><h2>'+s.title+'</h2><div class="pres-team">'+
      TEAM.map(function(m,i){
        return '<div class="pres-member'+(m.leader?" leader":"")+'" style="animation-delay:'+(0.2+i*0.22)+'s">'+
          '<span class="m-name">'+m.name+'</span>'+
          (m.role?'<span class="role">◆ '+m.role+' ◆</span>':"")+'</div>';
      }).join("")+'</div>';
  }
  return '<p class="eyebrow">'+s.eyebrow+'</p><h2>'+s.title+'</h2>'+
    (s.sub?'<p class="formula-big">'+s.sub+'</p>':"")+
    (s.formula?'<p class="formula-big">'+s.formula+'</p>':"")+
    (s.example?'<div><span class="example">'+s.example+'</span></div>':"")+
    (s.points?'<ul class="points">'+s.points.map(function(p){return "<li>"+p+"</li>";}).join("")+"</ul>":"");
}
function presShow(i){
  pres.idx=Math.max(0,Math.min(i,SLIDES.length-1));
  Array.prototype.forEach.call($("presStage").children,function(el,j){
    el.classList.toggle("on",j===pres.idx);
    if(j===pres.idx){el.style.animation="none";void el.offsetWidth;el.style.animation="";}
  });
  Array.prototype.forEach.call($("presDots").children,function(el,j){
    el.classList.toggle("on",j===pres.idx);
  });
  $("presCount").textContent=(pres.idx+1)+" / "+SLIDES.length;
}
function presOpen(){
  $("pres").classList.add("open");
  document.body.style.overflow="hidden";
  presShow(0);
  var el=$("pres");
  if(el.requestFullscreen) el.requestFullscreen().catch(function(){});
}
function presClose(){
  $("pres").classList.remove("open");
  document.body.style.overflow="";
  if(document.fullscreenElement) document.exitFullscreen().catch(function(){});
}
function initPresentation(){
  var stage=$("presStage"); if(!stage) return;
  stage.innerHTML=SLIDES.map(function(s){return '<div class="slide">'+slideHTML(s)+"</div>";}).join("");
  $("presDots").innerHTML=SLIDES.map(function(_,i){
    return '<button type="button" aria-label="Go to slide '+(i+1)+'" data-i="'+i+'"></button>';
  }).join("");
  Array.prototype.forEach.call($("presDots").children,function(b){
    b.addEventListener("click",function(){presShow(parseInt(b.dataset.i,10));});
  });
  $("presNext").addEventListener("click",function(){presShow(pres.idx+1);});
  $("presPrev").addEventListener("click",function(){presShow(pres.idx-1);});
  $("presClose").addEventListener("click",presClose);
  document.addEventListener("keydown",function(e){
    if(!$("pres").classList.contains("open")) return;
    if(e.key==="ArrowRight"||e.key===" "||e.key==="PageDown"){e.preventDefault();presShow(pres.idx+1);}
    else if(e.key==="ArrowLeft"||e.key==="PageUp"){e.preventDefault();presShow(pres.idx-1);}
    else if(e.key==="Escape") presClose();
    else if(e.key==="Home") presShow(0);
    else if(e.key==="End") presShow(SLIDES.length-1);
  });
  var tx=null;
  stage.addEventListener("touchstart",function(e){tx=e.changedTouches[0].clientX;},{passive:true});
  stage.addEventListener("touchend",function(e){
    if(tx===null) return;
    var dx=e.changedTouches[0].clientX-tx; tx=null;
    if(Math.abs(dx)>48) presShow(pres.idx+(dx<0?1:-1));
  },{passive:true});
  var btn=$("presentBtn");
  if(btn) btn.addEventListener("click",presOpen);
}

/* ---------- 5. Image & File Vault ---------- */
var vault={file:null};
function vaultError(msg){
  var el=$("vaultError"); if(!el) return;
  el.textContent=msg||""; el.className="error"+(msg?" show":"");
}
function previewImage(file){
  var wrap=$("vaultPreview"); if(!wrap) return;
  if(file && file.type && file.type.indexOf("image/")===0){
    var img=wrap.querySelector("img");
    if(img.src) URL.revokeObjectURL(img.src);
    img.src=URL.createObjectURL(file);
    wrap.style.display="block";
  }else wrap.style.display="none";
}
function deriveKey(password,salt){
  return crypto.subtle.importKey("raw",new TextEncoder().encode(password),
    "PBKDF2",false,["deriveKey"]).then(function(base){
    return crypto.subtle.deriveKey(
      {name:"PBKDF2",salt:salt,iterations:210000,hash:"SHA-256"},
      base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  });
}
function downloadBlob(blob,name){
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
}
function vaultEncrypt(){
  vaultError("");
  var file=vault.file, pass=$("vaultPass").value;
  if(!file) return vaultError("Choose a file first.");
  if(/\.cipherlab$/i.test(file.name)) return vaultError("That file is already encrypted — use Decrypt instead.");
  if(!pass) return vaultError("Set a password — without it the file can never be opened.");
  file.arrayBuffer().then(function(buf){
    var payload=new TextEncoder().encode(JSON.stringify({
      name:file.name,type:file.type||"application/octet-stream",
      data:Array.from(new Uint8Array(buf))
    }));
    var salt=crypto.getRandomValues(new Uint8Array(16));
    var iv=crypto.getRandomValues(new Uint8Array(12));
    return deriveKey(pass,salt).then(function(key){
      return crypto.subtle.encrypt({name:"AES-GCM",iv:iv},key,payload);
    }).then(function(cipher){
      var magic=new TextEncoder().encode("CIPHERLAB1");
      var out=new Uint8Array(magic.length+salt.length+iv.length+cipher.byteLength);
      out.set(magic,0); out.set(salt,magic.length);
      out.set(iv,magic.length+salt.length);
      out.set(new Uint8Array(cipher),magic.length+salt.length+iv.length);
      downloadBlob(new Blob([out],{type:"application/octet-stream"}),
        file.name.replace(/\.[^.]*$/,"")+".cipherlab");
    });
  }).catch(function(){vaultError("Encryption failed in this browser. Try again.");});
}
function vaultDecrypt(){
  vaultError("");
  var file=vault.file, pass=$("vaultPass").value;
  if(!file) return vaultError("Choose a .cipherlab file first.");
  if(!pass) return vaultError("Enter the password used to encrypt it.");
  file.arrayBuffer().then(function(buf){
    var bytes=new Uint8Array(buf);
    var magic=new TextDecoder().decode(bytes.slice(0,10));
    if(magic!=="CIPHERLAB1") throw new Error("not-vault");
    var salt=bytes.slice(10,26), iv=bytes.slice(26,38), cipher=bytes.slice(38);
    return deriveKey(pass,salt).then(function(key){
      return crypto.subtle.decrypt({name:"AES-GCM",iv:iv},key,cipher);
    }).then(function(plain){
      var meta=JSON.parse(new TextDecoder().decode(plain));
      var blob=new Blob([new Uint8Array(meta.data)],{type:meta.type});
      previewImage(new File([blob],meta.name,{type:meta.type}));
      downloadBlob(blob,meta.name);
    });
  }).catch(function(err){
    if(err&&err.message==="not-vault")
      vaultError("That is not a .cipherlab file from this Vault.");
    else
      vaultError("Wrong password — AES-GCM rejected it. Check the password and try again.");
  });
}
function initVault(){
  var drop=$("vaultDrop"),input=$("vaultFile"); if(!drop||!input) return;
  function onFile(f){
    vault.file=f;
    $("vaultFileName").textContent=f.name+" · "+(f.size/1024).toFixed(1)+" KB";
    previewImage(f); vaultError("");
  }
  input.addEventListener("change",function(){if(input.files[0]) onFile(input.files[0]);});
  ["dragover","dragenter"].forEach(function(ev){
    drop.addEventListener(ev,function(e){e.preventDefault();drop.classList.add("over");});
  });
  ["dragleave","drop"].forEach(function(ev){
    drop.addEventListener(ev,function(e){e.preventDefault();drop.classList.remove("over");});
  });
  drop.addEventListener("drop",function(e){
    var f=e.dataTransfer.files[0]; if(f) onFile(f);
  });
  $("encBtn").addEventListener("click",vaultEncrypt);
  $("decBtn").addEventListener("click",vaultDecrypt);
  $("vaultShow").addEventListener("click",function(){
    var p=$("vaultPass"), show=p.type==="password";
    p.type=show?"text":"password";
    this.textContent=show?"Hide":"Show";
  });
}

/* ---------- feature nav ---------- */
function initNav(){
  var team=document.querySelector(".team");
  if(!team||document.querySelector(".feature-nav")) return;
  var nav=document.createElement("nav");
  nav.className="feature-nav"; nav.setAttribute("aria-label","Lab modes");
  nav.innerHTML=
    '<a href="#" id="presentBtn" class="mode-btn primary">▶ Presentation Mode — وضع العرض</a>'+
    '<a href="#compare" class="mode-btn">Compare All 8</a>'+
    '<a href="#vault" class="mode-btn">Image &amp; File Vault</a>';
  team.parentNode.insertBefore(nav,team.nextSibling);
  $("presentBtn").addEventListener("click",function(e){e.preventDefault();presOpen();});
}

initNav();
initVisualizer();
initCompare();
initPresentation();
initVault();
})();
