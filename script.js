'use strict';
// Luta de Classes — jogo local, sem dependências externas.
const $ = id => document.getElementById(id);
const icons = [
  '<path d="M3 10h18L12 4 3 10ZM5 12v6m5-6v6m4-6v6m5-6v6M3 20h18"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M15 8h-4a2 2 0 1 0 0 4h2a2 2 0 1 1 0 4H9m3-10v2m0 8v2"/>',
  '<path d="M12 3v7M9 6h6M5 21V11l7-4 7 4v10H5Zm5 0v-5h4v5"/>',
  '<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-5"/>',
  '<path d="m2 9 10-5 10 5-10 5-10-5Zm4 2v6c4 3 8 3 12 0v-6m4-2v7"/>',
  '<path d="M20.8 8.6c0 4.5-8.8 10.4-8.8 10.4S3.2 13.1 3.2 8.6a4.5 4.5 0 0 1 8.8-1.1 4.5 4.5 0 0 1 8.8 1.1Z"/><path d="M3 12h5l2-3 3 6 2-3h6"/>'
];
const PARAMS = [
  {name:'Governo',labels:['Comunismo','Capitalismo','Fascismo'],short:['Comunismo','Capitalismo','Fascismo']},
  {name:'Economia',labels:['Estatal','Economia mista','Estado mínimo'],short:['Estatal','Mista','Estado mínimo']},
  {name:'Religião',labels:['Estado ateu','Estado laico','Teocracia'],short:['Ateu','Laico','Teocracia']},
  {name:'Forças armadas',labels:['Inexistentes','Moderadas','Potência militar'],short:['Ausentes','Moderadas','Potência militar']},
  {name:'Educação',labels:['Estatal','Mista','Privada'],short:['Estatal','Mista','Privada']},
  {name:'Saúde',labels:['Pública','Mista','Privada'],short:['Pública','Mista','Privada']}
];
const STORAGE = 'luta-de-classes-local-v1';
let state = null;
let toastTimer;
const icon = i => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[i]}</svg>`;
const pad = n => String(n).padStart(2,'0');
const dieRoll = () => 1+Math.floor(Math.random()*6);
const rollPair = () => [dieRoll(),dieRoll()];
const remaining = i => Math.max(0,state.locks[i]-state.turn);
const allBlocked = () => state.selection.every(n=>remaining(n-1)>0);
const round = () => Math.floor((state.turn-1)/state.players.length)+1;
const currentIndex = () => (state.turn-1)%state.players.length;
const currentName = () => state.players[currentIndex()];
function save(){try{if(state)localStorage.setItem(STORAGE,JSON.stringify(state));else localStorage.removeItem(STORAGE);}catch{/* file/localStorage may be restricted by browser */}}
function restore(){try{const data=JSON.parse(localStorage.getItem(STORAGE));if(data&&Array.isArray(data.players)&&data.players.length>=2&&data.players.length<=6&&Array.isArray(data.levels)&&data.levels.length===6&&data.levels.every(n=>Number.isInteger(n)&&n>=1&&n<=5)&&Array.isArray(data.locks)&&data.locks.length===6&&Number.isInteger(data.turn)&&data.turn>0&&['roll','select','test','move','end','lost'].includes(data.phase)){data.locks=data.locks.map((lock,i)=>data.levels[i]%2===0?0:lock);state=data;save();return true;}}catch{}return false;}
function notify(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').hidden=true;},3500);}
function setMessage(msg){state.message=msg;}
function eventLine(msg){state.event=msg;}
function button(text,cls,fn){const b=document.createElement('button');b.type='button';b.className=`button ${cls}`;b.textContent=text;b.addEventListener('click',fn);return b;}
function update(){save();render();}
function newGame(players){state={players:[...players],levels:Array(6).fill(3),locks:Array(6).fill(0),turn:1,instability:0,emergency:null,phase:'roll',selection:[],test:[],chosen:null,message:'',event:'Partida iniciada. Todos os indicadores no centro.'};$('lobby').hidden=true;$('game').hidden=false;update();window.scrollTo(0,0);}
function startSelection(pair){if(state.phase!=='roll')return;state.selection=pair;state.phase='select';setMessage(allBlocked()?'Os dois dados indicaram categorias blindadas. Passe a vez.':'Clique em um dos dados para escolher o indicador.');update();}
function chooseIndicator(i){if(state.phase!=='select'||!state.selection.includes(i+1))return;if(remaining(i)>0){setMessage(`${PARAMS[i].name} está blindado por mais ${remaining(i)} turno(s). ${allBlocked()?'Passe a vez.':'Escolha o outro dado ou passe a vez.'}`);notify(state.message);update();return;}state.chosen=i;state.phase='test';setMessage('O indicador está selecionado. Lance novamente os dados para tentar alterá-lo.');update();}
function attempt(pair){if(state.phase!=='test'||state.chosen===null)return;state.test=pair;const sum=state.test[0]+state.test[1];if(sum>6){state.phase='move';setMessage('Sucesso! Escolha um nível adjacente no tabuleiro.');}else{const prev=state.instability;state.instability=Math.min(10,prev+1);if(prev<10&&state.instability===10){state.emergency={started:state.turn,deadline:state.turn+state.players.length};eventLine(`${currentName()} provocou o estado de emergência. Uma rodada para evitar o golpe.`);setMessage('Instabilidade em 10. A emergência começa no próximo turno.');}else{eventLine(`${currentName()} falhou na tentativa de alterar ${PARAMS[state.chosen].name.toLowerCase()}.`);setMessage(prev===10?'Tentativa fracassada. A emergência continua.':'Tentativa fracassada. Instabilidade +1.');}state.phase='end';}update();}
function moveIndicator(i,target){if(state.phase!=='move'||i!==state.chosen||remaining(i)>0||target<1||target>5||Math.abs(target-state.levels[i])!==1)return;state.levels[i]=target;const blindado=target%2===1;state.locks[i]=blindado?state.turn+state.players.length*2+1:0;let text=`${currentName()} alterou ${PARAMS[i].name.toLowerCase()} para o nível ${target}.`;if(target===3){if(state.instability>0){state.instability--;text+=' Instabilidade −1.';}if(state.emergency){state.emergency=null;text+=' Emergência resolvida.';}}eventLine(text);state.phase='end';setMessage(`${PARAMS[i].name}: nível ${target}. ${blindado?`Blindagem pelos próximos ${state.players.length*2} turnos.`:'Nível de transição: sem blindagem.'}${target===3?' Retorno ao centro.':''}`);update();}
function endTurn(){if(state.phase!=='end'&&state.phase!=='select'&&state.phase!=='test'&&state.phase!=='roll')return;const passed=state.phase!=='end';if(passed)eventLine(`${currentName()} passou a vez.`);if(state.emergency&&state.turn>=state.emergency.deadline){state.phase='lost';setMessage('O prazo acabou. Nenhum indicador retornou ao centro.');eventLine('Golpe de Estado. Derrota coletiva.');update();if(!$('loss-dialog').open)$('loss-dialog').showModal();return;}state.turn++;state.phase='roll';state.selection=[];state.test=[];state.chosen=null;setMessage('');update();}
function stateLabel(i){const p=PARAMS[i],n=state.levels[i];return n===1?p.labels[0]:n===3?p.labels[1]:n===5?p.labels[2]:`Rumo a ${p.labels[n===2?0:2].toLocaleLowerCase('pt-BR')}`;}
function renderIndicators(){const root=$('indicators');root.replaceChildren();PARAMS.forEach((p,i)=>{const n=state.levels[i],lock=remaining(i),selected=state.chosen===i&&['test','move'].includes(state.phase),canMove=state.phase==='move'&&selected&&!lock,eligible=state.phase==='select'&&state.selection.includes(i+1)&&!lock;const el=document.createElement('article');el.className=`indicator${lock?' locked':''}${selected?' selected':''}${eligible?' eligible':''}`;el.dataset.indicator=i;el.innerHTML=`<div class="indicator-top"><span class="indicator-number">${pad(i+1)}</span><span class="indicator-icon">${icon(i)}</span></div><h2>${p.name}</h2><p class="category-label">INDICADOR ${pad(i+1)}</p><div class="indicator-state"><p class="state-name${n%2===0?' transition':''}">${stateLabel(i)}</p><p class="state-context">Nível ${n} de 5${n===3?' · Centro':n%2===0?' · Transição':''}</p></div><div class="track" aria-label="Níveis de ${p.name}"></div><div class="track-labels"><span>${p.short[0]}</span><span>${p.short[1]}</span><span>${p.short[2]}</span></div><div class="move-controls"></div><div class="indicator-bottom"><span class="lock-text">${lock?'▣ Blindado · '+Math.min(lock,state.players.length*2)+' turno(s)':selected?(canMove?'↔ Alteração liberada':'◈ Indicador selecionado'):'○ Disponível'}</span><div class="lock-meter"><i style="width:${Math.min(100,lock/(state.players.length*2)*100)}%"></i></div></div>`;
const track=el.querySelector('.track');for(let j=1;j<=5;j++){const b=document.createElement('button');b.type='button';b.className=`level${j===n?' active':''}${j===3?' center':''}${canMove&&Math.abs(j-n)===1?' target':''}`;b.textContent=j;b.setAttribute('aria-label',`${p.name}, nível ${j}${j===n?', atual':''}`);b.setAttribute('aria-current',j===n?'true':'false');b.disabled=!(canMove&&Math.abs(j-n)===1);b.addEventListener('click',()=>moveIndicator(i,j));track.append(b);}
const moves=el.querySelector('.move-controls');if(canMove){const left=button('← Reduzir','secondary',()=>moveIndicator(i,n-1));left.disabled=n===1;const right=button('Aumentar →','primary',()=>moveIndicator(i,n+1));right.disabled=n===5;moves.append(left,right);}else if(eligible){const choose=button('Selecionar','secondary',()=>chooseIndicator(i));choose.style.gridColumn='1 / -1';moves.append(choose);}root.append(el);});}
const pipPositions=[[],[[40,40]],[[22,22],[58,58]],[[22,22],[40,40],[58,58]],[[22,22],[58,22],[22,58],[58,58]],[[22,22],[58,22],[40,40],[22,58],[58,58]],[[22,18],[58,18],[22,40],[58,40],[22,62],[58,62]]];
function numericFace(n){return `<svg viewBox="0 0 80 80" aria-hidden="true">${pipPositions[n].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6.5" fill="currentColor"/>`).join('')}</svg>`;}
function renderDice(){const root=$('dice-area');root.replaceChildren();const numeric=state.test.length===2&&['move','end','lost'].includes(state.phase);const pair=numeric?state.test:state.selection;for(let k=0;k<2;k++){const n=pair[k];const b=document.createElement('button');b.type='button';b.className='die';if(!n){b.classList.add('placeholder','static');b.innerHTML='<span style="font-size:38px">?</span><span class="die-label">DADO '+(k+1)+'</span>';b.disabled=true;b.setAttribute('aria-label',`Dado ${k+1} não lançado`);}else if(numeric){b.classList.add('numeric','static');b.innerHTML=numericFace(n);b.disabled=true;b.setAttribute('aria-label',`Dado numérico: ${n}`);}else{const i=n-1;const locked=remaining(i)>0;b.classList.toggle('blocked',locked);b.classList.toggle('chosen',state.chosen===i);b.classList.toggle('selectable',state.phase==='select');b.innerHTML=`<span class="die-index">${n}</span>${icon(i)}<span class="die-label">${PARAMS[i].name}${locked?' · ▣':''}</span>`;b.setAttribute('aria-label',`${PARAMS[i].name}${locked?', blindado':''}`);b.disabled=state.phase!=='select';b.addEventListener('click',()=>chooseIndicator(i));}root.append(b);}
const result=$('dice-result');result.className='dice-result';if(numeric){const sum=pair[0]+pair[1];result.textContent=`${pair[0]} + ${pair[1]} = ${sum} · ${sum>6?'Sucesso':'Fracasso'}`;result.classList.add(sum>6?'success':'fail');}else if(state.phase==='select'){result.textContent=allBlocked()?'Ambos blindados':pair[0]===pair[1]?'Os dois dados indicam a mesma categoria':'Escolha uma das faces';}else if(state.phase==='test'){result.textContent=`Selecionado: ${PARAMS[state.chosen].name}`;}else{result.textContent='';}}
function renderSidebar(){const idx=currentIndex();$('turn-number').textContent=pad(state.turn);$('current-name').textContent=currentName();$('current-avatar').textContent=idx+1;$('player-label').textContent=`JOGADOR ${pad(idx+1)}`;$('board-round').textContent=`Rodada ${pad(round())}`;$('lock-rule').textContent=`Chegar aos níveis 1, 3 ou 5 protege o indicador por ${state.players.length*2} turnos. Níveis 2 e 4 não são blindados.`;const queue=$('queue');queue.replaceChildren();state.players.forEach((name,i)=>{const el=document.createElement('span');el.className='queue-player'+(i===idx?' active':'');el.textContent=`${i+1} · ${name}`;if(i===idx)el.setAttribute('aria-current','true');queue.append(el);});const data={roll:['01','SELEÇÃO','Lance os dados','Descubra quais indicadores podem ser alterados neste turno.'],select:['01','SELEÇÃO','Escolha um indicador',allBlocked()?'Os dois indicadores estão blindados. A única opção é passar.':'Selecione uma das duas faces ou passe a vez.'],test:['02','TESTE','Teste de alteração','Lance os dois dados numéricos. A soma precisa ser maior que 6.'],move:['03','ALTERAÇÃO','Defina a direção','Escolha um dos níveis vizinhos no indicador destacado do tabuleiro.'],end:['04','RESULTADO','Turno concluído','Confira o resultado e avance para o próximo jogador.'],lost:['—','ENCERRADO','Derrota coletiva','O prazo de emergência terminou sem que a instabilidade fosse reduzida.']}[state.phase];$('step-number').textContent=data[0];$('phase-name').textContent=data[1];$('phase-title').textContent=data[2];$('phase-description').textContent=data[3];$('turn-message').textContent=state.message||'';renderDice();const actions=$('turn-actions');actions.replaceChildren();if(state.phase==='roll'){actions.append(button('Lançar dados de indicadores','primary',startSelection),button('Passar a vez','secondary',endTurn));}else if(state.phase==='select'){actions.append(button('Passar a vez',allBlocked()?'primary':'secondary',endTurn));}else if(state.phase==='test'){actions.append(button('Lançar dados numéricos','primary',attempt));}else if(state.phase==='move'){const n=state.levels[state.chosen];const left=button('← Reduzir 1 nível','secondary',()=>moveIndicator(state.chosen,n-1));left.disabled=n===1;const right=button('Aumentar 1 nível →','primary',()=>moveIndicator(state.chosen,n+1));right.disabled=n===5;actions.append(left,right);}else if(state.phase==='end'){actions.append(button('Próximo turno →','primary',endTurn));}else{actions.append(button('Nova partida','primary',()=> $('reset-dialog').showModal()));}}
function renderStability(){const n=state.instability;const e=state.emergency;const lost=state.phase==='lost';$('stability').classList.toggle('emergency',!!e||lost);$('stability-value').innerHTML=`${n}<span>/10</span>`;$('stability-status').textContent=lost?'Golpe de Estado':e?'Estado de emergência':n>=8?'Risco crítico':n>=5?'Tensão crescente':'Estabilidade';$('stability-description').textContent=lost?'Derrota coletiva.':e?`Retorne um indicador ao centro para reduzir a instabilidade a 9. ${Math.min(state.players.length,Math.max(0,e.deadline-state.turn+1))} turno(s) restante(s).`:n>=8?'Um novo fracasso pode aproximar o país da emergência.':'Cada tentativa fracassada soma 1. Retornar ao centro reduz 1.';const seg=$('stability-segments');seg.setAttribute('aria-valuenow',n);seg.replaceChildren();for(let i=1;i<=10;i++){const el=document.createElement('i');if(i<=n)el.className='filled'+(i>=8?' high':i>=5?' mid':'');seg.append(el);}}
function render(){if(!state)return;renderIndicators();renderStability();renderSidebar();$('event-line').textContent=state.event;}
// Lobby: 2 a 6 participantes, ordem de cadastro determina ordem dos turnos.
let draft=['',''];
function readDraft(){draft=Array.from($('player-fields').querySelectorAll('input')).map(e=>e.value);}
function renderLobby(){const root=$('player-fields');root.replaceChildren();draft.forEach((name,i)=>{const row=document.createElement('div');row.className='player-field';const label=document.createElement('label');label.className='field-number';label.htmlFor=`player-${i}`;label.textContent=pad(i+1);const input=document.createElement('input');input.id=`player-${i}`;input.name=`player-${i}`;input.placeholder=`Nome do jogador ${i+1}`;input.value=name;input.maxLength=40;input.required=true;input.autocomplete='off';input.setAttribute('aria-label',`Nome do jogador ${i+1}`);const del=document.createElement('button');del.className='remove-player';del.type='button';del.textContent='×';del.disabled=draft.length<=2;del.setAttribute('aria-label',`Remover jogador ${i+1}`);del.addEventListener('click',()=>{readDraft();draft.splice(i,1);renderLobby();});row.append(label,input,del);root.append(row);});$('add-player').disabled=draft.length>=6;$('player-count').textContent=`${draft.length}/6`;}
$('add-player').addEventListener('click',()=>{readDraft();if(draft.length<6){draft.push('');renderLobby();$(`player-${draft.length-1}`).focus();}});
$('player-form').addEventListener('submit',e=>{e.preventDefault();readDraft();const names=draft.map(n=>n.trim());if(names.some(n=>!n)){$('lobby-error').textContent='Preencha todos os nomes.';return;}if(new Set(names.map(n=>n.toLocaleLowerCase('pt-BR'))).size!==names.length){$('lobby-error').textContent='Use nomes diferentes para distinguir os jogadores.';return;}$('lobby-error').textContent='';newGame(names);});
function reset(){if(state)draft=[...state.players];state=null;save();for(const d of document.querySelectorAll('dialog[open]'))d.close();$('game').hidden=true;$('lobby').hidden=false;$('toast').hidden=true;renderLobby();window.scrollTo(0,0);}

// V1.1 — dice suspense; cosmetic faces never influence the actual result.
let activeRoll = null;
const commitSelection = startSelection;
const commitAttempt = attempt;
function animatedRoll(numeric, commit){
  const phase = numeric ? 'test' : 'roll';
  if(activeRoll || !state || state.phase !== phase) return;
  const game = state, turn = state.turn, finalPair = rollPair();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = $('dice-area');
  const actionButtons = Array.from($('turn-actions').querySelectorAll('button'));
  const token = {game, turn, timer:null};
  activeRoll = token;
  root.classList.add('is-rolling');
  root.setAttribute('aria-busy','true');
  actionButtons.forEach(b=>{b.disabled=true;});
  $('dice-result').className='dice-result';
  $('dice-result').textContent='Dados em movimento…';
  $('turn-message').textContent='Aguarde o resultado dos dois dados.';
  const faces = [0,1].map(i=>{
    const b=document.createElement('button');
    b.type='button'; b.disabled=true; b.className='die static'+(numeric?' numeric':'');
    b.setAttribute('aria-label',`Dado ${i+1} em lançamento`);
    return b;
  });
  root.replaceChildren(...faces);
  const paint=(i,n)=>{
    faces[i].innerHTML=numeric?numericFace(n):`<span class="die-index">${n}</span>${icon(n-1)}<span class="die-label">${PARAMS[n-1].name}</span>`;
  };
  const finish=()=>{
    if(activeRoll!==token)return;
    activeRoll=null;
    root.classList.remove('is-rolling');root.removeAttribute('aria-busy');
    if(state!==game||state.turn!==turn||state.phase!==phase)return;
    commit(finalPair);
    if(!reduced)root.querySelectorAll('.die').forEach(b=>b.classList.add('roll-landed'));
  };
  if(reduced){finish();return;}
  const ticks=[0,80,170,270,390,530,690,880,1090,1320,1560,1750,2040,2350];
  const start=performance.now();
  let i=0;
  function frame(){
    if(activeRoll!==token)return;
    if(state!==game||state.turn!==turn||state.phase!==phase){activeRoll=null;root.classList.remove('is-rolling');root.removeAttribute('aria-busy');return;}
    const elapsed=performance.now()-start;
    if(elapsed>=2350){finish();return;}
    paint(0,elapsed>=1740?finalPair[0]:1+((i*5+turn)%6));
    paint(1,1+((i*5+turn+2)%6));
    i++;
    token.timer=setTimeout(frame,Math.max(0,(ticks[i]??2350)-(performance.now()-start)));
  }
  frame();
}
startSelection = ()=>animatedRoll(false,commitSelection);
attempt = ()=>animatedRoll(true,commitAttempt);
const resetOriginal = reset;
reset = function(){
  if(activeRoll){clearTimeout(activeRoll.timer);activeRoll=null;}
  $('dice-area').classList.remove('is-rolling');$('dice-area').removeAttribute('aria-busy');
  resetOriginal();
};

$('rules-button').addEventListener('click',()=>$('rules-dialog').showModal());$('reset-button').addEventListener('click',()=>$('reset-dialog').showModal());$('confirm-reset').addEventListener('click',reset);$('loss-reset').addEventListener('click',reset);document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
renderLobby();if(restore()){$('lobby').hidden=true;$('game').hidden=false;render();}
