// A small optional shared leaderboard for the complete race.
import { enTiempo } from './marca.js';
const KEY = 'brinco-jugador-v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const save = p => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,'0')).join('');
const fmt = ms => enTiempo(ms / 1000);
async function api(path, body) {
  const r = await fetch('/api/' + path, body === undefined ? {cache:'no-store'} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'No se ha podido guardar');
  return data;
}
const css = `
#rank-toggle,#rank-toast{position:fixed;z-index:5;left:20px;bottom:20px;color:#31243a;background:#fff3dd;border:1px solid #e8d1ad;border-radius:13px;font:800 15px/1.2 system-ui;padding:12px 15px;box-shadow:0 3px 0 #b9a98a;cursor:pointer}
#rank-toast{bottom:76px;max-width:min(300px,85vw);cursor:default;pointer-events:none}
#rank-dialog{box-sizing:border-box;width:min(460px,calc(100% - 24px));max-height:calc(100dvh - 24px);overflow:auto;border:1px solid #ede1c5;border-radius:26px;background:#fff9ed;color:#35293d;padding:25px;box-shadow:0 28px 100px #1a102685;font:500 15px/1.45 system-ui;user-select:text;-webkit-user-select:text}
#rank-dialog::backdrop{background:#1b112a99;backdrop-filter:blur(8px)}
#rank-dialog *{box-sizing:border-box}
#rank-dialog header{display:flex;align-items:center;justify-content:space-between;gap:12px}
#rank-dialog h2{margin:0;font:900 28px/1.05 ui-rounded,system-ui;letter-spacing:-.05em}
#rank-dialog .eyebrow{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#8a6c85;font-weight:800;margin:0 0 7px}
#rank-dialog p{margin:10px 0;color:#6d5d70} #rank-dialog .sub{font-size:12px}
#rank-dialog button{font:800 14px system-ui;cursor:pointer;border:none;border-radius:12px;padding:12px;background:#6c426e;color:white}
#rank-dialog .close{background:#eee3d7;color:#37283c;border-radius:50%;width:35px;height:35px;padding:0;flex-shrink:0}
#rank-dialog .secondary{background:none;color:#826b80;padding:10px 0;text-decoration:underline}
#rank-dialog label{display:block;font-weight:750;margin:15px 0 6px}
#rank-dialog input{width:100%;padding:12px;font:600 16px system-ui;border:1px solid #dec9d2;border-radius:12px;background:#fffdf8;color:#35293d;outline:none}
#rank-dialog input:focus{border-color:#6c426e;box-shadow:0 0 0 3px #6c426e24}
#rank-dialog form div{display:flex;gap:8px;align-items:center;justify-content:space-between;margin-top:10px}
#rank-dialog .list{margin-top:20px;border-top:1px solid #e9dac7;padding-top:14px}
#rank-dialog .table{list-style:none;padding:0;margin:6px 0;max-height:36vh;overflow:auto}
#rank-dialog li{display:grid;grid-template-columns:30px minmax(0,1fr) max-content;gap:8px;align-items:center;padding:11px 8px;border-bottom:1px solid #eee4d6}
#rank-dialog li span:nth-child(2){overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
#rank-dialog li b{font-variant-numeric:tabular-nums;font-size:14px}
#rank-dialog .status{font-size:13px;color:#895273;min-height:1em}
@media(max-width:540px){#rank-toggle{left:10px;bottom:12px;padding:11px;font-size:13px}#rank-dialog{padding:18px;border-radius:22px}#rank-dialog h2{font-size:25px}}
`;
export function creaRanking() {
  let profile = read(), game, wasPaused = false, pending = null, busy = false, timer;
  if (!profile || !/^[a-f0-9]{32}$/.test(profile.id || '')) profile = {id:newId(),nickname:'',skip:false};
  const style = document.createElement('style'); style.textContent=css; document.head.append(style);
  const toggle = document.createElement('button'); toggle.id='rank-toggle'; toggle.type='button'; toggle.textContent='🏆 Ranking';
  const toast = document.createElement('div'); toast.id='rank-toast'; toast.hidden=true; toast.setAttribute('role','status');
  const dialog = document.createElement('dialog'); dialog.id='rank-dialog';
  dialog.innerHTML='<header><div><div class="eyebrow">Brinco · carrera</div><h2>El ranking</h2></div><button class="close" type="button" aria-label="Cerrar">×</button></header><p>¿Quién llegará a casa más rápido?</p><form><label for="brinco-nick">Tu apodo</label><input id="brinco-nick" name="nickname" maxlength="24" autocomplete="off" placeholder="Oveja veloz" required><p class="sub">Tu apodo y mejor tiempo serán públicos. Se recuerda tu jugador en este navegador; no necesitas cuenta.</p><div><button type="submit">Guardar y jugar</button><button class="secondary" type="button">Jugar sin nombre</button></div><p class="status" role="status"></p></form><section class="list"><div class="eyebrow" id="rank-count">Cargando ranking…</div><ol class="table"></ol><p class="sub">Cuenta tu mejor carrera completa desde el prado, descontando 0,1 s por madeja. Cambia a Carrera con V.</p></section>';
  document.body.append(toggle,toast,dialog); toggle.hidden=true;
  const $ = sel => dialog.querySelector(sel), form = $('form'), input = $('input'), status = $('.status'), list = $('.table');
  function notify(s) { toast.textContent=s; toast.hidden=false; clearTimeout(timer); timer=setTimeout(()=>toast.hidden=true,4500); }
  async function refresh() {
    try {
      const data = await api('ranking'); $('#rank-count').textContent = data.players + (data.players===1?' jugador':' jugadores');
      list.replaceChildren(); let n=0;
      for (const row of data.ranking) {
        const li=document.createElement('li'), rank=document.createElement('span'), name=document.createElement('span'), score=document.createElement('b');
        rank.textContent=row.best_ms===null?'·':(['🥇','🥈','🥉'][n]||String(n+1)); if(row.best_ms!==null)n++;
        name.textContent=row.nickname; score.textContent=row.best_ms===null?'Sin marca':fmt(row.best_ms); li.append(rank,name,score); list.append(li);
      }
      if (!data.ranking.length) { const p=document.createElement('p'); p.textContent='Todavía no hay marcas. ¡Sé el primero!'; list.append(p); }
    } catch { $('#rank-count').textContent = 'No se pudo cargar el ranking'; }
  }
  function open() {
    if (dialog.open) return;
    wasPaused=Boolean(game?.pausado); game?.pausa(true); input.value=profile.nickname||''; status.textContent=pending?'Guarda tu apodo para incluir tu marca.':''; dialog.showModal(); refresh();
  }
  function close() { dialog.close(); }
  dialog.addEventListener('close',()=>{ if(!wasPaused)game?.pausa(false); });
  $('.close').addEventListener('click',close);
  $('.secondary').addEventListener('click',()=>{profile.skip=true; save(profile); close();});
  toggle.addEventListener('click',open);
  // Registered before the game controls: typing a nickname must never activate WASD/P/R/V.
  addEventListener('keydown', ev=>{if(dialog.open)ev.stopImmediatePropagation();},true);
  addEventListener('keyup', ev=>{if(dialog.open)ev.stopImmediatePropagation();},true);
  async function submitResult() {
    if (!pending || !profile.nickname) return;
    const run=pending;
    try {
      await api('player',{id:profile.id,nickname:profile.nickname});
      const r=await api('finish',{id:profile.id,...run});
      if(pending===run)pending=null;
      notify('🏆 Marca guardada · '+fmt(r.bestMs)); if(dialog.open)refresh();
    } catch { notify('No se guardó la marca. Abre el ranking para reintentar.'); }
  }
  form.addEventListener('submit',async ev=>{
    ev.preventDefault(); if(busy)return; busy=true; const btn=$('button[type=submit]'); btn.disabled=true; status.textContent='Guardando…';
    try {
      const nickname=input.value.trim(); await api('player',{id:profile.id,nickname}); profile={...profile,nickname,skip:false};save(profile);await submitResult();close();
    } catch(e) {status.textContent=e.message||'No se ha podido guardar';}
    finally{busy=false;btn.disabled=false;}
  });
  return {
    attach(b){game=b;toggle.hidden=false;if(!profile.nickname&&!profile.skip)open();else if(profile.nickname)api('player',{id:profile.id,nickname:profile.nickname}).catch(()=>{});},
    finish(ev){ if(!ev.rankeable||!Number.isFinite(ev.reloj))return;pending={clockMs:Math.round(ev.reloj*1000),yarn:ev.total};if(profile.nickname)submitResult();else notify('🏆 Guarda tu apodo en el ranking para publicar tu marca.');}
  };
}
