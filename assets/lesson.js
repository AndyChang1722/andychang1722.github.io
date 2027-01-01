{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const D=JSON.parse($('lesson-data').textContent);
const MV=D.mv||{},traits=D.traits||[],examples=D.examples||[],vocab=D.vocab||[];
let S={sel:[],hideZ:false};

let koVoice=null;
function pickVoice(){try{koVoice=speechSynthesis.getVoices().find(v=>/^ko/i.test(v.lang))||null}catch(e){koVoice=null}}
try{pickVoice();speechSynthesis.addEventListener('voiceschanged',pickVoice)}catch(e){}
function toast(msg){const t=$('toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>{t.hidden=true},6000)}
function speakNow(text){
 speechSynthesis.cancel();
 setTimeout(()=>{try{const u=new SpeechSynthesisUtterance(text);u.voice=koVoice;u.lang=koVoice.lang;u.rate=.9;speechSynthesis.speak(u)}catch(e){toast('朗讀失敗，請重新整理頁面再試一次。')}},80);
}
function say(text){
 text=String(text).replace(/<[^>]+>/g,'');
 if(!('speechSynthesis' in window)){toast('這個瀏覽器不支援朗讀，可以改用 Chrome 或 Edge。');return}
 pickVoice();
 if(koVoice){speakNow(text);return}
 setTimeout(()=>{pickVoice();if(koVoice)speakNow(text);else toast('你的電腦或瀏覽器沒有韓文語音，所以聽不到聲音。可以改用 Chrome 或 Edge，或在系統設定加裝韓文語音。')},700);
}

if(traits.length&&$('chips')){
 const B=D.builder||{};
 const renderChips=()=>{
  $('chips').innerHTML=traits.map((t,i)=>`<button type="button" class="chip ko" data-i="${i}" aria-pressed="${S.sel.includes(i)}">${esc(t.m)}<small>${esc(t.z)}</small></button>`).join('');
  const sel=S.sel.map(i=>traits[i]);
  if(!sel.length){$('outK').innerHTML=esc(B.koBefore||'')+'<mark>？</mark>'+esc(B.koAfter||'');$('outZ').textContent=(B.zhBefore||'')+'＿＿'+(B.zhAfter||'');return}
  const parts=sel.map((t,i)=>i<sel.length-1?esc(t.go):`<mark>${esc(t.m)}</mark>`);
  $('outK').innerHTML=esc(B.koBefore||'')+parts.join(' ')+esc(B.koAfter||'');
  const z=sel.map(t=>t.z);
  const zj=z.length>1?z.slice(0,-1).join(B.zhSep||'、')+(B.zhLast||'又')+z[z.length-1]:z[0];
  $('outZ').textContent=(B.zhBefore||'')+zj+(B.zhAfter||'');
 };
 $('chips').addEventListener('click',e=>{
  const b=e.target.closest('.chip');if(!b)return;
  const i=+b.dataset.i,k=S.sel.indexOf(i);
  if(k>=0)S.sel.splice(k,1);else{if(S.sel.length>=3)S.sel.shift();S.sel.push(i)}
  renderChips();
 });
 $('sayOut').addEventListener('click',()=>say($('outK').textContent.replace('？','')));
 $('clearOut').addEventListener('click',()=>{S.sel=[];renderChips()});
 renderChips();
}

$('exList').innerHTML=examples.map((x,i)=>`<div class="exi"><div class="k ko">${x.k}</div><div class="z">${esc(x.z)}</div><button type="button" class="btn ghost say" data-i="${i}" aria-label="聽第 ${i+1} 句">聽</button></div>`).join('');
$('exList').addEventListener('click',e=>{const b=e.target.closest('.say');if(b)say(examples[+b.dataset.i].k)});
function renderZ(){$('examples').classList.toggle('hide-z',S.hideZ);$('toggleZ').setAttribute('aria-pressed',S.hideZ);$('toggleZ').textContent=S.hideZ?'顯示中文':'遮住中文'}
$('toggleZ').addEventListener('click',()=>{S.hideZ=!S.hideZ;renderZ()});
renderZ();

$('vList').innerHTML=vocab.map((v,i)=>`<button type="button" class="v" data-i="${i}" style="text-align:left;font:inherit;color:inherit;cursor:pointer"><div class="k ko">${esc(v[0])}</div><div class="z">${esc(v[1])}</div>${v[2]?`<div class="h">漢字　${esc(v[2])}</div>`:''}</button>`).join('');
$('vList').addEventListener('click',e=>{const b=e.target.closest('.v');if(b)say(vocab[+b.dataset.i][0])});

if(/^[A-Za-z0-9_-]{11}$/.test(MV.id||'')){
 const st=parseInt(MV.start,10)||0,en=parseInt(MV.end,10)||0;
 const mv=$('mv');mv.innerHTML='<div id="ytp"></div>';mv.removeAttribute('role');mv.removeAttribute('aria-label');
 let loop=en>st,player=null,timer=null;
 const note=$('mvNote');
 const fmt=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 note.innerHTML=en>st?`<span class="row" style="margin:0"><button type="button" class="btn" id="loopBtn" aria-pressed="true">重複這句：開</button><button type="button" class="btn ghost" id="againBtn">從這句重播</button></span><span style="display:block;margin-top:6px">${fmt(st)} 到 ${fmt(en)} 會反覆播放，關掉就能繼續往下看。</span>`:(st>0?'影片會從引用的那一句開始播。':'');
 const tick=()=>{if(!player||!loop)return;try{const t=player.getCurrentTime();if(t>=en||t<st-1)player.seekTo(st,true)}catch(e){}};
 window.onYouTubeIframeAPIReady=()=>{
  player=new YT.Player('ytp',{host:'https://www.youtube-nocookie.com',videoId:MV.id,
   playerVars:{start:st,rel:0,playsinline:1},
   events:{onStateChange:e=>{
    if(e.data===YT.PlayerState.PLAYING){clearInterval(timer);timer=setInterval(tick,200)}
    else{clearInterval(timer);if(e.data===YT.PlayerState.ENDED&&loop){player.seekTo(st,true);player.playVideo()}}
   }}});
  const f=player.getIframe&&player.getIframe();if(f)f.title=(MV.title||'官方 MV');
 };
 const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';document.head.appendChild(sc);
 if(en>st){
  $('loopBtn').addEventListener('click',e=>{loop=!loop;e.currentTarget.setAttribute('aria-pressed',loop);e.currentTarget.textContent='重複這句：'+(loop?'開':'關');e.currentTarget.classList.toggle('ghost',!loop)});
  $('againBtn').addEventListener('click',()=>{if(player){try{player.seekTo(st,true);player.playVideo()}catch(e){}}});
 }
}
}
