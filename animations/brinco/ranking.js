// The shared leaderboard belongs to the finish screen, never the start of play.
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
.br .f.rank-finish.va{box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,430px);align-items:center;align-content:center;justify-items:stretch;gap:clamp(28px,6vw,90px);padding:clamp(28px,6vw,88px);text-align:left;background:linear-gradient(100deg,#18121de8 0%,#251929dd 56%,#1d1525f5 100%);pointer-events:auto;overflow:auto;scrollbar-width:thin;color:#fff4df;text-shadow:none}
.br .rank-finish *{box-sizing:border-box}
.br .rank-summary{display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-width:0}
.br .rank-summary .rank-kicker,.br .rank-board .rank-kicker{display:flex;align-items:center;gap:7px;font:800 11px/1.3 system-ui;text-transform:uppercase;letter-spacing:.18em;color:#e5b97f}
.br .rank-summary .rank-kicker::before{content:'';background:#e5b97f;width:20px;height:2px;border-radius:4px}
.br .rank-summary h2{margin:0;font:900 clamp(32px,5vw,68px)/.99 ui-rounded,system-ui;letter-spacing:-.06em;max-width:12ch}
.br .rank-summary .rank-time{font:900 clamp(56px,8vw,116px)/1 ui-rounded,system-ui;letter-spacing:-.07em;font-variant-numeric:tabular-nums;color:#ffdfa8;margin:4px 0}
.br .rank-summary .rank-detail{font:500 clamp(13px,1.4vw,16px)/1.4 system-ui;color:#d4becc}
.br .rank-summary .rank-best{display:inline-flex;align-items:center;gap:8px;font:700 13px/1.3 system-ui;color:#ffdfa8;background:#ffdea910;border:1px solid #ffdea931;border-radius:10px;padding:8px 11px;margin:6px 0 2px}
.br .rank-summary .rank-actions{display:flex;align-items:center;flex-wrap:wrap;gap:14px;margin-top:16px}
.br .rank-finish button{cursor:pointer;pointer-events:auto;touch-action:manipulation;font:750 14px/1.2 system-ui;border:0;border-radius:12px;padding:12px 16px;min-height:44px}
.br .rank-summary .rank-replay{background:#ffdfaa;color:#382338;box-shadow:0 3px 0 #9c7658}
.br .rank-summary .rank-switch{background:#ffffff0b;border:1px solid #ffffff24;color:#ffdfaa}
.br .rank-summary .rank-hint{font:500 12px/1.4 system-ui;color:#cbb6c8}
.br .rank-board{min-width:0;color:#33253d;background:#fff8e9;border:1px solid #e8ceb2;border-radius:24px;padding:clamp(20px,3vw,30px);box-shadow:0 18px 75px #100a1c55;font:500 14px/1.4 system-ui;user-select:text;-webkit-user-select:text}
.br .rank-board .rank-kicker{color:#97734c}
.br .rank-board h3{margin:7px 0 4px;font:900 clamp(24px,3vw,34px)/1 ui-rounded,system-ui;letter-spacing:-.055em}
.br .rank-board .rank-top{display:flex;gap:12px;align-items:center;justify-content:space-between}
.br .rank-board .rank-icon{display:grid;place-items:center;background:#f2dfbe;width:48px;height:48px;border-radius:16px;font-size:23px}
.br .rank-board .rank-sub{margin:5px 0 13px;color:#8b7785;font-size:12px}
.br .rank-board .rank-table{margin:0;padding:0;list-style:none;max-height:min(28vh,245px);overflow:auto;scrollbar-width:thin}
.br .rank-board .rank-row{min-height:42px;padding:9px 3px;display:grid;grid-template-columns:30px minmax(0,1fr) max-content;gap:10px;align-items:center;border-bottom:1px solid #eaded0}
.br .rank-board .rank-row .rank-pos{color:#9e826b;font-weight:800;text-align:center}
.br .rank-board .rank-row .rank-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
.br .rank-board .rank-row .rank-score{font:800 14px/1.2 system-ui;font-variant-numeric:tabular-nums;color:#5a3b59}
.br .rank-board .rank-row:first-child .rank-pos{color:#a76c16}
.br .rank-board .rank-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:19px 12px;background:#f5ebd9;border:1px dashed #dccaac;border-radius:14px;color:#79645d}
.br .rank-board .rank-empty .rank-empty-icon{font-size:27px}
.br .rank-board .rank-empty strong{font:800 15px/1.3 system-ui;color:#5a4058}
.br .rank-board .rank-empty span{font-size:12px}
.br .rank-board form{border-top:1px solid #e7d8c6;margin-top:18px;padding-top:15px}
.br .rank-board label{display:block;color:#644b62;font:750 12px/1.3 system-ui;margin-bottom:7px}
.br .rank-board .rank-input-row{display:flex;gap:8px;align-items:stretch}
.br .rank-board input{min-width:0;width:100%;background:#fffdf8;color:#35293d;border:1px solid #dec9d2;border-radius:11px;padding:11px 12px;font:600 16px/1.2 system-ui;outline:none}
.br .rank-board input:focus{border-color:#9c6997;box-shadow:0 0 0 3px #ad84a52b}
.br .rank-board .rank-save{background:#6b426c;color:#fff9ed;flex-shrink:0}
.br .rank-board .rank-save:disabled{opacity:.55;cursor:default}
.br .rank-board .rank-privacy,.br .rank-board .rank-status{margin:8px 0 0;font:500 11px/1.4 system-ui;color:#8b7785}
.br .rank-board .rank-status{font-size:12px;font-weight:650;color:#795274}
.br .rank-board .rank-status:empty{display:none}
@media(min-width:950px){.br .f.rank-finish.va{padding-inline:max(6vw,calc((100vw - 1200px)/2));}}
@media(max-width:720px){.br .f.rank-finish.va{grid-template-columns:1fr;align-content:start;max-height:100%;padding:24px 16px 76px;gap:20px}.br .rank-summary{gap:7px}.br .rank-summary h2{max-width:none;font-size:34px}.br .rank-summary .rank-time{font-size:62px}.br .rank-summary .rank-actions{margin-top:9px}.br .rank-board{padding:18px;max-width:480px;width:100%;justify-self:center}.br .rank-board .rank-table{max-height:205px}}
@media(max-height:570px) and (min-width:721px){.br .f.rank-finish.va{align-content:start;padding:22px 40px;gap:26px}.br .rank-summary h2{font-size:36px}.br .rank-summary .rank-time{font-size:72px}.br .rank-board{padding:16px}.br .rank-board .rank-table{max-height:135px}}
`;
export function creaRanking() {
  let game, board, serial=0;
  // Install only keyboard isolation; no UI, storage or network access before completion.
  addEventListener('keydown', ev=>{if(board?.contains(ev.target)&&ev.target.matches('input,button'))ev.stopImmediatePropagation();},true);
  addEventListener('keyup', ev=>{if(board?.contains(ev.target)&&ev.target.matches('input,button'))ev.stopImmediatePropagation();},true);
  const style = document.createElement('style'); style.textContent=css; document.head.append(style);
  function reset() {serial++;board=null;document.querySelector('.br .f')?.classList.remove('rank-finish');}
  function render(ev) {
    const finish=document.querySelector('.br .f.va');
    if(!finish)return;
    const generation=++serial;
    const current=()=>generation===serial&&board?.isConnected;
    const valid=!!ev.rankeable && Number.isFinite(ev.reloj);
    const previous=read();
    let player=previous && /^[a-f0-9]{32}$/.test(previous.id||'')?previous:null;
    const summary=document.createElement('div');summary.className='rank-summary';
    const cup=document.createElement('div');cup.className='rank-kicker';cup.textContent=ev.medalla?'Medalla de '+ev.medalla:'¡Llegaste a casa!';
    const h=document.createElement('h2');h.textContent=ev.record?'Tu mejor versión.':'¡Lo has conseguido!';
    const score=document.createElement('div');score.className='rank-time';score.textContent=valid?enTiempo(ev.tiempo):String(ev.total)+' 🧶';
    const detail=document.createElement('div');detail.className='rank-detail';detail.textContent=valid?enTiempo(ev.reloj)+' de carrera · '+ev.total+' madejas recogidas':'Madejas recogidas en tu paseo.';
    summary.append(cup,h,score,detail);
    if(valid&&ev.antes){const best=document.createElement('div');best.className='rank-best';best.textContent='✦ Tu mejor marca · '+enTiempo(Math.min(ev.antes,ev.tiempo));summary.append(best);}
    const actions=document.createElement('div');actions.className='rank-actions';
    const replay=document.createElement('button');replay.className='rank-replay';replay.type='button';replay.textContent='↻  Volver a jugar';replay.addEventListener('click',()=>{replay.disabled=true;game?.repetir();});
    actions.append(replay);
    if(!valid){const race=document.createElement('button');race.className='rank-switch';race.type='button';race.textContent='🏁  Jugar carrera';race.addEventListener('click',()=>game?.cambiaModo());actions.append(race);}
    const hint=document.createElement('small');hint.className='rank-hint';hint.textContent='También puedes pulsar Espacio para volver a jugar.';
    summary.append(actions,hint);
    const panel=document.createElement('section');panel.className='rank-board';panel.setAttribute('aria-label','Clasificación de Brinco');
    panel.innerHTML='<header class="rank-top"><div><div class="rank-kicker">BRINCO · CLASIFICACIÓN</div><h3>El ranking</h3></div><div class="rank-icon" aria-hidden="true">🏆</div></header><p class="rank-sub" aria-live="polite">Cargando mejores marcas…</p><div class="rank-content"><div class="rank-empty"><span class="rank-empty-icon">🧶</span><strong>Un momento…</strong><span>Buscando las mejores carreras.</span></div></div><form><label for="brinco-end-nick">Tu apodo</label><div class="rank-input-row"><input id="brinco-end-nick" name="nickname" maxlength="24" autocomplete="off" placeholder="Oveja veloz" required><button class="rank-save" type="submit"></button></div><p class="rank-privacy"></p><p class="rank-status" role="status"></p></form>';
    board=panel;finish.replaceChildren(summary,panel);finish.classList.add('rank-finish');
    const $=q=>panel.querySelector(q),input=$('input'),status=$('.rank-status'),btn=$('.rank-save'),content=$('.rank-content'),sub=$('.rank-sub');
    input.value=player?.nickname||'';btn.textContent=valid?'Publicar marca':'Guardar apodo';
    $('.rank-privacy').textContent=valid?'Tu apodo y mejor tiempo serán públicos. Sin cuenta.':'Completa una carrera para publicar un tiempo. Tu apodo será público.';
    function empty(title,message,icon='🏁'){
      const box=document.createElement('div');box.className='rank-empty';const i=document.createElement('span');i.className='rank-empty-icon';i.textContent=icon;const strong=document.createElement('strong');strong.textContent=title;const p=document.createElement('span');p.textContent=message;box.append(i,strong,p);content.replaceChildren(box);
    }
    async function refresh(){
      try{
        const data=await api('ranking');if(!current())return;
        const ranked=data.ranking.filter(row=>row.best_ms!==null);
        sub.textContent=ranked.length?ranked.length+(ranked.length===1?' marca publicada':' marcas publicadas'):'La primera marca está por escribir.';
        if(!ranked.length){empty('Todavía no hay marcas','¡Sé quien estrene la clasificación!');return;}
        const list=document.createElement('ol');list.className='rank-table';
        for(const [index,row] of ranked.entries()){
          const li=document.createElement('li');li.className='rank-row';
          const pos=document.createElement('span');pos.className='rank-pos';pos.textContent=['🥇','🥈','🥉'][index]||String(index+1);
          const name=document.createElement('span');name.className='rank-name';name.textContent=row.nickname;
          const time=document.createElement('span');time.className='rank-score';time.textContent=fmt(row.best_ms);
          li.append(pos,name,time);list.append(li);
        }
        content.replaceChildren(list);
      }catch{if(current()){sub.textContent='No disponible en este momento';empty('El ranking no ha cargado','Puedes seguir jugando sin problema.','☁️');}}
    }
    panel.querySelector('form').addEventListener('submit',async e=>{
      e.preventDefault();if(btn.disabled)return;btn.disabled=true;status.textContent='Guardando…';
      try{
        player={id:player?.id||newId(),nickname:input.value.trim(),skip:false};
        await api('player',{id:player.id,nickname:player.nickname});save(player);
        if(valid){const r=await api('finish',{id:player.id,clockMs:Math.round(ev.reloj*1000),yarn:ev.total});if(current())status.textContent='✓ Mejor marca guardada · '+fmt(r.bestMs);}
        else if(current())status.textContent='✓ Apodo guardado.';
        if(current())refresh();
      }catch(e){if(current())status.textContent=e.message||'No se ha podido guardar. Inténtalo otra vez.';}
      finally{if(current())btn.disabled=false;}
    });
    refresh();
  }
  return {
    attach(b){game=b;},
    finish(ev){queueMicrotask(()=>render(ev));},
    reset
  };
}
