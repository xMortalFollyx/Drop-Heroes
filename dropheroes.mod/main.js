// Dropnaut Heroes 0.3.8 • single-player campaign alpha
export default function setup(api) {
  const names=['Elias Voss','Mara Rook','Tess Vale','Gideon Ward'],calls=['Crown','Anvil','Echo','Beacon'];
 const allies=['colonial','frontier'];
 const marks=[
 ['raiders','Vesk Reavers','Drenn Korr'],
 ['syndicate','Halvard Syndicate','Ivo Halvard'],['noxian','Noxian Combine','Odile Varr'],['helion','Helion Directorate','Casimir Aune'],['cult','Choir of the Deep','Cantor Selka']
 ];
const sites=[
 ['Reaver landing trail','Raid captain','Raider uplink','Korr’s lieutenant'],
 ['Freight depot','Convoy captain','Foundry uplink','Halvard’s adjutant'],
 ['Combine relay','Signal officer','Cipher uplink','Varr’s commander'],
 ['Directorate outpost','Security chief','Fleet uplink','Aune’s marshal'],
 ['Silent shrine','Choir warden','Choir transmitter','Selka’s herald']
 ];
 const major=s=>s.op===4;
 const fixedPoint=s=>s.op===0||s.op===2;
 const title=s=>major(s)?mark(s)[2]:sites[marks.indexOf(mark(s))][s.op];
 const orderText=s=>s.confirmed?'Extract all squads':needsIntel(s)?'Alpha • RMB Astrid Dahl':s.op===0?'Scout '+title(s)+' • 9 m':s.op===2?'Hold '+title(s)+' • '+Math.floor(s.holdTime||0)+'/20 s':'Defeat '+title(s);
 const countText=s=>'H'+(s.index+1)+'/5  M'+(s.op+1)+'/5';
 let pin;
 function marker(g,s,live){
   if(pin)pin.hidden=true;
   if(!live||s.tutorial<scenes.length||s.finished||s.ending||s.interview||s.confirmed||s.aboard||!g.pr?.worldToScreen||!document.body)return;
   const p=person(g,s)?.pos;if(!p)return;
   const v=g.pr.worldToScreen(p);if(!v||v.z>1||v.x<0||v.y<0||v.x>innerWidth||v.y>innerHeight)return;
   if(!pin){
     pin=document.createElement('div');document.body.append(pin);
     pin.style.cssText='position:fixed;pointer-events:none;transform:translate(-50%,-100%);z-index:30;background:#101a22e8;border:1px solid #ad9559;border-radius:5px;padding:4px 7px;font:600 12px system-ui;color:#ffd476';
   }
   pin.style.left=v.x+'px';pin.style.top=(v.y-(fixedPoint(s)&&!needsIntel(s)?8:48))+'px';
   pin.textContent=(needsIntel(s)?'Dahl • Talk':title(s))+' ▼';pin.hidden=false;
 }
 function fieldOp(g,s,m,dt){
   if(s.opSite!==g.site.id||!s.point){
     const p=g.L?.pad||g.squad.find(u=>ground(g,u)).pos;
     for(let j=0;j<24;j++){
       const a=j*2.4+s.index+s.op,r=64-j*1.6;
       const b=g.nav.nearestFree(p.x+r*Math.cos(a),p.z+r*Math.sin(a),8);if(!b)continue;
       const x=g.nav.minX+b[0]+.5,z=g.nav.minZ+b[1]+.5;
       if(near(p,{x,z})<18)continue;
       s.point={x,y:p.y||0,z};s.opSite=g.site.id;s.holdTime=0;
       s.joined[m[0]]=true;coalition(g.campaign,s);
       if(s.op!==0){
         const officer=g.spawnEnemy(x,z,{mode:'patrol',points:[{x,z},{x:x+2,z}],i:0,hot:true,faction:m[0],roster:m[0]},'officer');
         if(!officer){s.point=null;return}
         identify(officer,title(s));officer.calm=false;officer.neutral=false;
         officer.maxHp=officer.hp=Math.round(danger[marks.indexOf(m)]*(s.op===3?.78:.55));
         s.markId=officer.id;s.markSite=g.site.id;
         escort(g,s,m,x,z,Math.min(marks.indexOf(m),s.op===1?1:s.op===2?2:3));
       }
       tell(countText(s)+' • '+orderText(s));break;
     }
   }
   if(!s.point)return;
   if(!fixedPoint(s)){
     const v=g.enemies.find(a=>a.id===s.markId&&faction(a)===m[0])||g.enemies.find(a=>a.name===title(s));
     if(!v){s.point=null;return}
     identify(v,title(s));s.markId=v.id;
     if(v.dead)confirmTarget(g,v);else{v.calm=false;v.neutral=false}
     return;
   }
   const inside=g.squad.some(u=>ground(g,u)&&!u.downed&&near(u.pos,s.point)<=9);
   if(s.op===2)s.holdTime=inside?(s.holdTime||0)+dt:0;
   if(inside&&(s.op===0||s.holdTime>=19.999)){
     s.confirmed=true;tell('Intel secured. Extract all squads.');
   }
 }
 const questions=[
 [[0,'Your men were carrying factory rifles. Who paid for them?'],[-1,'Halvard. He paid in rifles and took the crews as collateral.'],[2,'Who signed the freight orders?'],[-1,'Astrid Dahl. Look for her at the depot. Keep your weapons down.'],[3,'Alpha, find Dahl at the next landing. We need her alive.']],
 [[1,'Dahl kept a copy of the ledger. Who bought your last shipment?'],[-1,'Odile Varr. She paid twice the asking price for an empty freighter.'],[0,'What did you leave on board?'],[-1,'A Combine transmitter. It still checks in with the relay.'],[3,'I have the frequency. We scout that relay next.']],
 [[2,'We broke your cipher. Why is the Directorate answering on this channel?'],[-1,'Casimir Aune gave us the keys. He wanted his patrols waved through.'],[1,'Through to where?'],[-1,'The outpost beyond the shipping lane. Check the night watch.'],[0,'Beacon, plot a landing short of the outpost. We go in quiet.']],
 [[3,'Every ship in your fleet went silent at the same time. Who gave that order?'],[-1,'Cantor Selka. We thought we were escorting refugees. Then the singing started.'],[2,'Where did the transmission come from?'],[-1,'The silent shrine. Kill the transmitter before the Choir finds you.'],[0,'Mark the shrine. This is our last hunt.']]
 ];
 function question(g,s,u,from){
   if(s.interview||s.confirmed)return;
   s.interview={beat:0,from:from?.id??null};film=0;bar.hidden=true;
   if(!u.dead)Object.assign(u,{hp:1,calm:true,neutral:true,target:null,path:null});
   if(!D()?.hold)D()?.pause?.('photo');
 }
 function finishQuestion(g,s){
   if(!s.interview)return;
   const u=g.enemies.find(v=>v.id===s.markId),killer=g.squad.find(v=>v.id===s.interview.from);
   s.interview=null;s.confirmed=true;
   if(u&&!u.dead)casualty(g,u,killer);
   closeFilm();tell('Intel secured. Extract all squads. Next lead • '+sites[marks.indexOf(mark(s))+1][0]);
 }
 function interview(g,s){
   const lines=questions[marks.indexOf(mark(s))],q=s.interview;
   if(!curtain||owner!==g){
     dropStage();owner=g;
     curtain=document.createElement('section');curtain.id='dh-final';
     curtain.style.cssText='position:fixed;inset:0;display:grid;place-items:center;z-index:2147483646;background:#05090d;color:white;text-align:center';
     screen=document.createElement('canvas');screen.style.cssText='width:100%;height:76vh';
     caption=document.createElement('div');caption.style.cssText='position:absolute;bottom:3%;width:90%;font:clamp(15px,1.5vw,24px)/1.4 system-ui';
     curtain.append(screen,caption);document.body.append(curtain);
     try{stage=makeStage(g,s,screen)}catch(e){api.warn(String(e))}
     for(const ev of ['pointerdown','mousedown','mouseup','wheel','contextmenu'])curtain.addEventListener(ev,e=>e.stopPropagation());
     curtain.onclick=e=>{
       const a=e.target.closest('button')?.dataset.dh;
       if(!s.interview)return;
       if(a==='skipQ'||(a==='nextQ'&&++q.beat>=lines.length))finishQuestion(g,s);
     };
   }
   if(!D()?.hold)D()?.pause?.('photo');
   const [k,line]=lines[q.beat],now=performance.now();
   if(shot!==q.beat){
     shot=q.beat;at=now;
     caption.innerHTML='<strong style="color:#f0bf65">'+(k<0?mark(s)[2]:calls[k])+' • FIELD INTERROGATION '+(shot+1)+'/5</strong><div>'+line+'</div>'+btn('nextQ',shot===4?'Extract orders':'Next')+btn('skipQ','Skip scene');
     if(!stage){
       screen.hidden=true;
       let still=curtain.querySelector?.('.still');
       if(!still){still=document.createElement('div');still.className='still';curtain.append(still)}
       still.innerHTML=k<0?'<h1>'+mark(s)[2]+'</h1>':face(k===3?8:k,180);
     }
   }
   const t=Math.min(1,(now-at)/Math.max(4600,line.length*62));
   if(stage)try{stage.draw(-1,k,t)}catch(e){api.warn(String(e));stage.dispose();stage=null;shot=-1}
   if(t>=1&&++q.beat>=lines.length)finishQuestion(g,s);
 }
const flights=new WeakMap(),installed=new WeakSet(),synced=new WeakSet(),fuelHooks=new WeakSet();
 const system=id=>globalThis.__sys?.get?.(id)||globalThis.__sys?.[id];
const damageHooks=new WeakSet(),bursts=new WeakMap(),routes=new WeakMap();
 const explosive=hit=>!!(hit?.rpg||hit?.rocket||hit?.missile||hit?.rocketPod||/missile|rocket|rpg|manpad/i.test(String(hit?.how||hit?.kind||'')));
 function counter(g,b){
   const f=flights.get(g);
   if(f)f.firedAt=g.time;
   if(!b?.pos||g.time-(bursts.get(b)??-99)<1.2)return;
   bursts.set(b,g.time);
   const p=b.pos;
   for(let i=0;i<8;i++){
     const a=i/8*Math.PI*2;
     const vx=Math.cos(a)*12,vz=Math.sin(a)*12,vy=2+(i%3);
     if(g.airdef?.flares&&p.clone){
       g.airdef.flares.push({p:p.clone().set(p.x,p.y+1,p.z),v:p.clone().set(vx,vy,vz),t:0,life:2.8});
     }else g.fx?.glow?.spawn?.({x:p.x,y:p.y+1,z:p.z,vx,vy,vz,life:2,s0:.8,s1:.12,a:1,c0:[1,.75,.28]});
   }
   g.fx?.flash?.(p.x,p.y+1,p.z,.8,0xffaa55);
 }
 function shield(g){
   const craft=system('craft');if(!craft?.damageCraft||damageHooks.has(craft))return;
   const damage=craft.damageCraft;
   craft.damageCraft=function(world,amount,strike,hit){
     if(!strike?.phase&&amount>0&&state(world)?.active&&world.ship?.mission&&tails.includes(world.liveCraft||world.campaign.ship?.craft?.acting||world.campaign.ship?.craft?.primary)){
       counter(world,world.ship);
       if(explosive(hit))return 0;
     }
     return damage.apply(this,arguments);
   };damageHooks.add(craft);
 }
 function divert(g,target){
   if(!state(g)?.active||target?.kind!=='kestrel'||!g.ship?.mission||!tails.includes(g.liveCraft||g.campaign.ship?.craft?.acting||g.campaign.ship?.craft?.primary))return;
   for(const m of g.airdef?.missiles||[])if(m.T===target&&!m.decoy){
     m.flareAt=0;m.spoofed=true;
   }
   counter(g,g.ship);
 }
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function guards(g,s){
   const a=g.campaign.ship?.craft;
   const ids=s.kiteIds||[],living=ids.filter(id=>a?.wing?.some(v=>v.id===id&&v.status!=='lost'&&v.hp>0));
   const patrols=(a?.patrols||[]).filter(t=>living.includes(t.tail)&&t.site===g.site?.id&&t.phase!=='home'&&!t.ending);
   const p=system('patrol');
   const here=patrols.filter(t=>{
     if(t.phase!=='station')return false;
     const strike=p?.liveStrike?.(g,t);
     return p?.liveStrike?strike?.phase==='loiter':true;
   });
   return {patrols,here,lost:ids.length===2&&!living.length};
 }
 function waitForCover(g,b,dt){
   const m=b.mission,s=state(g);
   if(!s?.active||m?.kind!=='extract'||m.aborted||m.abandon||!g.site||!['launch','transit','entry','inbound'].includes(b.state))return false;
   const guard=guards(g,s);
   let job=routes.get(m);
   if(!job){job={delay:0};routes.set(m,job)}
   if(job.released||guard.lost)return false;
   if(b.state==='launch'||b.state==='transit'&&b.tx&&b.t+dt*8<b.tx.transit)return false;
   if(!job.warn){job.warn=true;tell('Kestrels holding • Kite Guard clearing approach.')}
   job.delay+=dt;
   if(guard.here.length>=2){job.onStation=(job.onStation||0)+dt;if(job.onStation>=3){job.released=true;return false}}
   else job.onStation=0;
   // Grounded, unavailable or destroyed escorts must not strand the company.
   if(job.delay>=90||job.delay>=12&&!guard.patrols.some(t=>t.phase==='out')&&guard.here.length===guard.patrols.length&&guard.here.length<2){
     job.released=true;job.noCover=!guard.here.length;
     tell('Escort shortfall • scanning for a lower-risk pickup.');return false;
   }
   return true;
 }
 function risk(p,enemies){
   let score=0;
   for(const e of enemies){
     const r=gap(e.pos,p);
     const aa=e.manpads||e.role==='manpads'||e.w?.aa||e.w?.flak||/rocket|rpg/i.test(e.weaponKey||'');
     score+=Math.max(0,1-r/(aa?100:48))*(aa?7:2);
   }
   return score;
 }
 function footprint(p,ds,enemies){
   return Math.max(...[{x:0,z:0},...ds].map(d=>risk({x:p.x+d.x,z:p.z+d.z},enemies)));
 }
 function clearPad(g,p){
   for(let i=-6;i<=6;i+=2)for(let j=-6;j<=10;j+=2)
     if(!g.nav.nearestFree(p.x+(i-j)*Math.SQRT1_2,p.z+(i+j)*Math.SQRT1_2,0))return false;
   return true;
 }
 function planDiversion(g,f,enemies,forced){
   const pad=f.pad,wing=activeWings(f),ds=wing.map(w=>w.d);
   const initial=footprint(pad,ds,enemies);
   const troops=g.squad.filter(u=>ground(g,u)&&!u.downed&&(!f.mission.lift?.length||f.mission.lift.includes(u.id)));
   const center=troops[0]?.pos||pad;
   const options=[];
   for(const r of [30,45,62,82])for(let j=0;j<16;j++){
     const a=j*Math.PI/8,pt={x:pad.x+Math.cos(a)*r,z:pad.z+Math.sin(a)*r};
     if(gap(pt,g.L.pad)>110||!clearPad(g,pt))continue;
     const danger=risk(pt,enemies);
     if(danger>initial+.001)continue;
     options.push({pt,cost:danger+r*.003+gap(center,pt)*.003});
   }
   options.sort((a,b)=>a.cost-b.cost);
   let best=null;
   for(const {pt} of options.slice(0,18)){
     const corners=wing.length?offsets(g,pt).slice(0,wing.length):[];
     if(corners.length<wing.length)continue;
     const riskHere=footprint(pt,corners,enemies);
     if(initial>0?riskHere>=initial-.001:!forced||riskHere>0)continue;
     const score=riskHere+gap(center,pt)*.003;
     if(best&&score>=best.score)continue;
     if(g.nav.findPath&&[{x:0,z:0},...corners].some(d=>!g.nav.findPath(center.x,center.z,pt.x+d.x,pt.z+d.z)))continue;
     best={pt,corners,score};
     if(!riskHere)break;
   }
   return best;
 }
 function checkApproach(g,f){
   const b=f.lead;
   if(!['launch','transit','entry','inbound','descend','goaround'].includes(b.state)||!g.nav?.nearestFree||f.moves>=2)return;
   const {lost,patrols}=guards(g,state(g));
   const unsupported=lost||routes.get(f.mission)?.noCover;
   const forced=unsupported&&!f.uncovered;
   if(g.time<(f.scanAt||0)&&(!forced||f.noCoverTried))return;
   f.scanAt=g.time+1;if(forced)f.noCoverTried=true;
   const enemies=Array.from(g.hostileTargets||g.enemies||[]).filter(u=>u.pos&&!u.dead&&!u.downed&&!u.neutral&&!u.calm&&u.alive!==false);
   const danger=footprint(f.pad,activeWings(f).map(w=>w.d),enemies);
   const hit=g.time-(f.firedAt??-99)<4;
   if(!forced&&!hit&&danger<1.65)return;
   if(g.time<(f.cool||0)&&(!forced||f.lastForced))return;f.lastForced=forced;
   const plan=planDiversion(g,f,enemies,forced||hit);
   f.cool=g.time+7;
   if(!plan){
     if(!f.warned){tell('No safer reachable LZ found. Cover the marked approach.');f.warned=true}
     if(!f.evaded&&['inbound','descend'].includes(b.state)){f.evaded=!!b.goAround?.(g)}
     return;
   }
   if(['inbound','descend'].includes(b.state))b.goAround?.(g);
   const {pt,corners}=plan;
   f.moves=(f.moves||0)+1;f.uncovered=unsupported;f.pad=pt;f.firedAt=-99;
   f.mission.lz={...pt,r:g.L.pad.r};
   activeWings(f).forEach((w,i)=>{
     w.d=corners[i];w.ship.mission.lz={x:pt.x+w.d.x,z:pt.z+w.d.z};
   });
   const patrol=system('patrol');
   patrols.forEach((t,i)=>patrol?.aim?.(g,t.id,{x:pt.x+(i?9:-9),z:pt.z}));
   tell((unsupported?'Escort unavailable':'Hot approach')+' • LZ moved. Take the squad to the blue pickup marker.');
 }
 let pickupPin;
 function showPickup(g,live){
   const f=live&&flights.get(g);
   if(pickupPin)pickupPin.hidden=true;
   if(!f?.moves||!holding(g,state(g))||!g.pr?.worldToScreen)return;
   const p=g.pr.worldToScreen({x:f.pad.x,y:1,z:f.pad.z});if(!p||p.z>1)return;
   if(!pickupPin){
     pickupPin=document.createElement('div');document.body.append(pickupPin);
     pickupPin.style.cssText='position:fixed;transform:translate(-50%,-100%);pointer-events:none;z-index:32;color:#a2ebff;border:1px solid #70cdea;border-radius:5px;background:#0e2533ee;font:600 12px system-ui;padding:5px 8px';
   }
   pickupPin.textContent='PICKUP LZ ▼';
   pickupPin.style.left=Math.max(60,Math.min(innerWidth-60,p.x))+'px';pickupPin.style.top=Math.max(34,Math.min(innerHeight-12,p.y))+'px';pickupPin.hidden=false;
 }

 function holding(g,s){
   if(!s?.active||!g.site)return false;
   const m=g.ship?.mission;
   if(m?.aborted)return false;
   const pending=g._extractMore||g._extractWave?.site===g.site.id||
     [...g.campaign.air?.tasks||[],...g.campaign.air?.queue||[]].some(t=>t.kind==='extract'&&t.site===g.site.id);
   if(m?.kind!=='extract'&&!pending)return false;
   const ids=g.extractIds||m?.lift||g._extractWave?.ids;
   return g.squad.some(u=>ground(g,u)&&(!ids?.length||ids.includes(u.id)));
 }
 function reserveFuel(g,s){
   const patrol=system('patrol');
   if(patrol?.step&&!fuelHooks.has(patrol)){
     const step=patrol.step;
     patrol.step=function(c,t,dt,live){
       protect(live||this.game,c?.[field],t,dt);
       return step.apply(this,arguments);
     };fuelHooks.add(patrol);
   }
   for(const t of g.campaign.ship?.craft?.patrols||[])protect(g,s,t,0);
 }
 function protect(g,s,t,dt){
   if(!g||!s?.kiteIds?.includes(t?.tail)||t.site!==g.site?.id||t.ending||t.phase!=='station'||!holding(g,s))return;
   // Keep the normal reserve intact. No change to damage, ammunition or voluntary recall.
   t.t=Math.max(t.t,30+(dt||0));
 }
 function offsets(g,p){
   const clear=(x,z)=>!g.nav?.nearestFree||!!g.nav.nearestFree(x,z,0);
   let spare=[];
   for(const dist of [20,23,18,26]){
     for(let j=0;j<24;j++){
       const theta=Math.PI/4+(j%2?-1:1)*Math.ceil(j/2)*Math.PI/12;
       const pair=[];
       for(const sign of [-1,1]){
         const angle=theta+sign*Math.PI/6,x=dist*Math.cos(angle),z=dist*Math.sin(angle);
         let ok=true;
         for(let a=-6;a<=6&&ok;a+=2)for(let b=-5;b<=10;b+=2){
           if(!clear(p.x+x+(a-b)*Math.SQRT1_2,p.z+z+(a+b)*Math.SQRT1_2)){ok=false;break}
         }
         if(ok)pair.push({x,z});
       }
       if(pair.length===2)return pair;
       if(pair.length>spare.length)spare=pair;
     }
   }
   return spare;
 }
 function endFlight(g){
   const f=flights.get(g);if(!f)return;
   for(const w of f.wings){
     w.ship.g.removeFromParent?.();g.scene?.remove?.(w.ship.g);
     if(w.pilot?.status==='flying')w.pilot.status='ready';
   }
   flights.delete(g);
 }
 function beginFlight(g){
   const lead=g.ship,m=lead?.mission,air=g.campaign.ship?.craft;
   if(!state(g)?.active||!air||!g.scene||!lead?.g||!g.site||!g.L?.pad||!m||m.aborted||m.abandon||m.kind!=='extract'||lead.constructor===Object)return;
   const first=g.liveCraft||air.acting||air.primary;
   if(!tails.includes(first))return;
   const pad=m.lz||g.L.pad,pts=offsets(g,pad);
   const f={lead,mission:m,first,wings:[],pad,fire:0};
   flights.set(g,f);
   for(const id of tails){
     if(id===first||!pts.length)continue;
     const a=air.fleet[id],pilot=air.pilots.find(p=>p.id===a?.pilot);
     if(!a?.owned||a.wreck||a.due!=null||a.hp<=0||pilot?.status!=='ready'||g.campaign.air?.tasks?.some(t=>t.craft===id))continue;
     const d=pts.shift(),ship=new lead.constructor(g.scene,lead.M||g.M);
     ship.mission={kind:'extract',lz:{x:pad.x+d.x,z:pad.z+d.z}};
     f.wings.push({id,d,ship,pilot,a});pilot.status='flying';
   }
   if(f.wings.length<2)tell((1+f.wings.length)+' Kestrel(s) inbound. Limited aircraft or clear ground. Remaining crews follow in waves.');
   return f;
 }
 function activeWings(f){return f.wings.filter(w=>!w.lost)}
 function syncFlight(g,dt){
   let f=flights.get(g);
   const lead=g.ship,m=lead?.mission;
   if(f&&(lead!==f.lead||f.mission!==m||m?.aborted||['away','crashing','impact','wrecked'].includes(lead.state))){
     endFlight(g);return;
   }
   if(!f&&!lead?.dhFault&&m?.kind==='extract'&&['launch','transit','entry','inbound','descend','landed'].includes(lead.state))f=beginFlight(g);
   if(!f||!f.wings.length)return;
   if(g.airframe?.manifest)for(const w of f.wings)for(const u of g.squad)if(w.ids?.includes(u.id))g.airframe.manifest.delete(u);
   f.fire-=dt;const check=f.fire<=0;if(check)f.fire=.4;
   for(const w of activeWings(f)){
     const b=w.ship;
     b.state=lead.state;b.pos.copy(lead.pos);b.pos.x+=w.d.x;b.pos.z+=w.d.z;
     b.g.position.copy(b.pos);b.g.rotation.copy(lead.g.rotation);
     b.ramp.rotation.copy(lead.ramp.rotation);
     if(b.g.visible!==lead.g.visible)b.hidden(!lead.g.visible);
     if(!b.g.visible||!check||!['inbound','descend','landed','ascend','outbound'].includes(b.state))continue;
     const def=system('airdef');
     if(def?.airThreats&&!def.disabled&&g.hostileTargets){
       const view=Object.create(g);view.ship=b;
       for(const hit of def.airThreats(view,{isKestrel:true,pos:b.pos,st:{aa:1}})||[]){
         if(hit.dmg>0)counter(g,b);if(explosive(hit))continue;
         if(hit.dmg>0)w.a.hp=Math.max(0,w.a.hp-Math.max(1,hit.dmg-2));
       }
     }
     if(w.a.hp>0&&w.a.owned&&!w.a.wreck)continue;
     w.lost=true;b.hidden(true);
     const aboard=(w.ids||[]).map(id=>g.squad.find(u=>u.id===id)).filter(u=>u&&!u.dead&&(u.extracted||u.boarded));
     w.a.owned=false;w.a.hp=0;
     system('airframe')?.holderImpact?.(g,{craft:w.id,x:b.pos.x,z:b.pos.z,yaw:b.g.rotation.y,destroyed:true,aboard,cause:'hit'});
     f.replan=true;
     for(const u of g.squad)if(g.airframe?.manifest&&w.ids?.includes(u.id))g.airframe.manifest.delete(u);
   }
 }
 function assignSeats(g,f){
   const planes=[f,...activeWings(f)],members=g.squadOnGround().filter(u=>!u.dead&&(!g.extractIds||g.extractIds.includes(u.id)));
   const team=u=>state(g).assignment?.[u.id]||g.campaign.teams?.list?.find(t=>t.ids.includes(u.id))?.id||1;
   const previous=new Set([f,...f.wings].flatMap(p=>p.ids||[]));
   for(const p of planes)p.ids=(p.ids||[]).filter(id=>g.squad.some(u=>u.id===id&&!u.dead&&(u.extracted||u.boarded)));
   members.sort((a,b)=>Number(b.downed)-Number(a.downed)||Number(team(a)===1)-Number(team(b)===1));
   for(const u of members){
     const free=planes.filter(p=>p.ids.length<8);
     if(!free.length)break;
     const preferred=planes[team(u)-2];
     const dest=free.includes(preferred)?preferred:free.sort((a,b)=>a.ids.length-b.ids.length)[0];
     dest.ids.push(u.id);
     if(previous.has(u.id)&&u.order?.extract){u.path=null;u.order=null}
   }
   f.planned=true;f.replan=false;
   g.extractSeats=8*planes.length;
 }
 function hookTransports(g){
   shield(g);
   const lead=g.ship;
   if(lead?.update&&!synced.has(lead)){
     synced.add(lead);const step=lead.update;
     lead.update=function(dt,world){
       if(world===g&&g.ship===this){
         try{
           if(waitForCover(g,this,dt))return;
           const f=flights.get(g);
           if(f&&f.mission===this.mission&&!this.mission?.aborted)checkApproach(g,f);
         }catch(e){if(!this.dhApproachFault){this.dhApproachFault=true;api.warn('Approach: '+e)}}
       }
       const result=step.apply(this,arguments);
       if(world===g&&g.ship===this){
         try{syncFlight(g,dt)}catch(e){endFlight(g);if(!this.dhFault){api.warn('Pickup formation: '+e);this.dhFault=true}}
       }
       return result;
     };
   }
   if(installed.has(g)||!g.updateExtraction||!g.boardWounded)return;
   installed.add(g);
   const board=g.updateExtraction,rescue=g.boardWounded;
   function split(world,fn,isRescue){
     const f=flights.get(world);
     if(!f||f.lead!==world.ship||!world.extracting||f.mission!==world.ship.mission||(!f.planned&&!activeWings(f).length))return fn.call(world);
     if(!f.planned||f.replan)assignSeats(world,f);
     const planes=[f,...activeWings(f)],ids=world.extractIds,lead=world.ship;
     let busy=false;
     try{
       for(const p of planes){
         if(!p.ids.length)continue;
         world.ship=p===f?lead:p.ship;
         world.extractIds=p.ids;world.extracting=true;
         fn.call(world);
         if(world.extracting)busy=true;
         if(p!==f&&world.airframe?.manifest)for(const u of world.squad)if(p.ids.includes(u.id))world.airframe.manifest.delete(u);
       }
     }finally{
       world.ship=lead;world.extractIds=ids;
       world.extracting=isRescue||busy;
     }
     if(!isRescue&&!busy&&world.squadOnGround().some(u=>!u.dead&&(!ids||ids.includes(u.id))&&!planes.some(p=>p.ids.includes(u.id))))world._extractMore=f.first;
   }
   g.boardWounded=function(){return split(this,rescue,true)};
   g.updateExtraction=function(){return split(this,board,false)};
 }

 api.on('missileLaunch',(g,src,target)=>divert(g,target));
 const escortJobs=new WeakMap();
 function fitKites(g,s){
   const a=g.campaign.ship?.craft;if(!a?.wing||!a.pilots)return;
   if(!s.kiteIds){
     s.kiteIds=[];
     for(let i=1;i<=2;i++){
       const id='dhKite'+i,pilot='dhAir'+i;
       if(!a.pilots.some(p=>p.id===pilot))a.pilots.push({id:pilot,name:i===1?'N. Ortiz':'K. Hayes',rank:'Capt.',skill:3,from:'crew',status:'ready',sorties:0,kills:0});
       if(!a.wing.some(v=>v.id===id))a.wing.push({id,kind:'fighter',name:'Kite Guard '+i,hp:200,pilot,status:'ready',loadout:{engines:'highThrust',armour:'plate',weapons:'heavyMg',paint:'navy'},refits:[]});
       s.kiteIds.push(id);
     }
   }
 }
 function coverLanding(g,s){
   hookTransports(g);reserveFuel(g,s);
   fitKites(g,s);
   const a=g.campaign.ship?.craft,p=globalThis.__sys?.get?.('patrol')||globalThis.__sys?.patrol;
   const mission=g.ship?.mission;
   if(!g.site||!a?.wing||!p?.dispatch||!mission||!['extract','insert','medevac','resupply','cargo','reinforce','pickup'].includes(mission.kind))return;
   if(['ascend','outbound','away','wrecked','crashing','impact'].includes(g.ship.state)||mission.aborted)return;
   const pad=mission.lz||g.L?.pad||g.squad.find(u=>ground(g,u))?.pos;if(!pad)return;
   let job=escortJobs.get(g);
   if(job?.mission!==mission){job={mission,sent:new Set(),next:0};escortJobs.set(g,job)}
   if(g.time<job.next)return;job.next=g.time+3;
   for(const [i,id] of s.kiteIds.entries()){
     if(job.sent.has(id)&&!holding(g,s))continue;
     const v=a.wing.find(w=>w.id===id);
     const active=a.patrols?.find(t=>t.tail===id&&t.site===g.site.id&&t.phase!=='home');
     if(active){job.sent.add(id);continue}if(job.sent.has(id)&&!Array.isArray(a.patrols))continue;
     if(!v||v.status!=='ready'||v.hp<=60)continue;
     // Only the two AI escort dispatches draw on the flight deck fuel allowance.
     const ship=g.campaign.ship,before=ship.supply,spent=ship.spent?.patrol||0;
     let why;
     try{
       ship.supply=before+24;
       why=p.dispatch(g,id,g.site.id,{aim:{x:pad.x+(i?9:-9),z:pad.z},alt:i?29:23,r:36,untilEmpty:true});
     }catch(e){why='Patrol unavailable';if(!job.warned)api.warn(String(e))}
     finally{
       const fuel=Math.max(0,(ship.spent?.patrol||0)-spent);
       ship.supply=ship.supply-24+Math.min(24,fuel);
       if(fuel)ship.spent.patrol=spent;
     }
     if(!why)job.sent.add(id);
     else if(!job.warned){job.warned=true;tell('Kite escort delayed • '+why)}
   }
 }
 api.on('kestrelDispatch',g=>{const s=state(g);if(s?.active)coverLanding(g,s)});

 function prep(g,s){
   if(s.op==null){s.op=s.markId!=null||s.confirmed||s.ending?4:0;if(s.tutorial===9)s.tutorial=scenes.length}
   s.originals??=g.squad.filter(u=>u.role==='leader').slice(0,4).map(u=>u.id);
   s.hunt??=marks.filter(([key])=>g.campaign.factions?.[key]).map(row=>row[0]);
   s.broken??={};s.index??=0;s.reserve??=1;s.confirmed??=false;
   s.joined??={};s.mode=g.campaign.difficulty?.preset||'veteran';
   if(g.campaign.difficulty)g.campaign.difficulty.permadeath=true;
   if(!s.kit){
     s.kit=g.campaign.origin?.story||'corp';
     if(s.kit==='corp')g.campaign.ship.supply+=20;
     for(const u of g.squad){
       const h=hero(g,u);if(!h)continue;
       if(s.kit==='merc')h.xp+=40;
       if(s.kit==='pilgrim')h.bag.push('Regen');
       if(s.kit==='refugee')h.bag.push('Medkit');
     }
   }
   ties(g.campaign,s);coalition(g.campaign,s);
 }
 function ties(c,s){
   for(const id of allies){
     const f=c.factions?.[id];if(!f)continue;
     if(s.broken[id])Object.assign(f,{rep:-70,stance:'war',ally:false,pact:false,war:true,ceasefire:0});
     else Object.assign(f,{rep:Math.max(65,f.rep||0),ally:true,war:false,forever:false,stance:'allied'});
   }
 }
 function betray(g,key){
   const s=state(g);if(!s?.active||!allies.includes(key)||s.broken[key])return;
   s.broken[key]=true;ties(g.campaign,s);tell((key==='frontier'?'Frontier Compact':'Colonial Authority')+' alliance broken.');
 }
 const faction=u=>u?.faction||u?.ai?.faction||u?.roster;
 api.on('dropheroes.mod:betray',(g,id)=>betray(g,id));
 api.on('repChanged',(c,id)=>{if(c?.[field]?.active&&c[field].broken&&allies.includes(id))ties(c,c[field])});
 api.on('unitHit',(target,amount,attacker,g)=>{
   intercept(target,g,attacker);
   if(amount>0&&g?.squad?.includes(attacker)&&attacker.order?.type==='attack'&&attacker.order.target===target)betray(g,faction(target));
 });
 const mark=s=>marks.find(m=>m[0]===s.hunt[s.index]);
 // Each hunt adds a contingent drawn from the factions already committed.
 const danger=[140,220,320,450,620];
 function coalition(c,s){
   for(const [id] of marks){
     const f=c.factions?.[id];if(!f)continue;
     if(id==='raiders'||id==='cult'||s.joined[id]){
       Object.assign(f,{ally:false,pact:false,war:true,rep:-70,stance:'war',ceasefire:0});
     }else Object.assign(f,{ally:false,war:false,forever:false,rep:0,stance:'neutral',vassal:null,pact:false});
   }
 }
 function escort(g,s,m,x,z,tier){
   const pool=marks.slice(0,tier+1).map(r=>r[0]).filter(id=>s.hunt.includes(id));
   for(let i=0;i<tier*(balance[s.mode]||balance.veteran)[0];i++){
     const theta=i*2.4,r=4+Math.floor(i/4)*3;
     const p=g.nav.nearestFree(x+r*Math.cos(theta),z+r*Math.sin(theta),6);
     if(!p)continue;
     const a=g.nav.minX+p[0]+.5,b=g.nav.minZ+p[1]+.5;
     const id=pool[(pool.length-1-i%pool.length)];
     const role=id==='cult'?'zealot':i%4===3?'heavy':'raider';
     g.spawnEnemy(a,b,{mode:'patrol',points:[{x:a,z:b},{x,z}],i:0,faction:id,roster:id},role);
   }
 }
 function startFinal(g,s,boss){
   if(s.finished||s.ending)return;
   s.ending=1;s.confirmed=false;s.beat=0;s.pick=null;film=0;
   boss.hp=1;boss.downed=false;
   D()?.pause?.('photo');
 }
 function intercept(u,g,from){
   const s=state(g);
   if(!s?.active||s.finished||!u)return;
   if(major(s)&&!needsIntel(s)&&!s.confirmed&&s.markSite===g.site?.id&&s.markId===u.id&&u.hp<=u.maxHp*.1){
     if(mark(s)?.[0]!=='cult'){u.hp=1;question(g,s,u,from);return}
     u.hp=1;startFinal(g,s,u);return;
   }
   // Founders are wounded instead of permanently lost to ordinary gunfire.
   if(u.hp<=0&&s.originals?.includes(u.id)&&g.squad.includes(u)){
     u.hp=1;
     if(!s.ending&&!u.downed){
       u.downed=true;u._bleed=0;u.target=null;u.path=null;u.order=null;
       hero(g,u).recover=g.time+25;
       g.ui?.refreshRoster?.();
     }
   }
 }
const tails=['kestrel','kestrel2','kestrel3'];
 const hooked=new WeakSet();
 function fleet(g,s,rotate=false){
   const air=g.campaign.ship?.craft,f=air?.fleet;
   if(!air?.pilots||!tails.every(id=>f[id]))return;
   const ready=[];
   for(const [i,id] of tails.entries()){
     const a=f[id];
     if(!s.flightDeck&&i&&!a.owned&&!a.wreck&&a.due==null)Object.assign(a,{owned:true,hp:300});
     if(a.wreck||!a.owned){
       if(a.due==null){
         Object.assign(a,{owned:false,hp:0,wreck:null,due:90});
         tell('Kestrel '+(i+1)+' lost. Bulwark building replacement • 90 s');
       }
       continue;
     }
     if(a.due!=null||a.hp<=0)continue;
     const pilot=air.pilots.find(p=>p.id===a.pilot);
     if(!pilot||['kia','down','captured','ejected'].includes(pilot.status)){
       a.pilot='dhPilot'+air.pilots.length+'_'+i;
       air.pilots.push({id:a.pilot,name:['J. Park','L. Vega','N. Cole'][i],rank:'Lt.',skill:2,from:'crew',status:'ready',sorties:0,kills:0});
     }else if(pilot.status!=='ready')continue;
     a.duty='drops';ready.push(id);
   }
   s.flightDeck=true;s.available=ready.length;
   if(ready.length&&(rotate||(!ready.includes(air.primary)&&!g.ship?.mission))){
     const next=ready[(ready.indexOf(air.primary)+1)%ready.length];
     if(next!==air.primary){
       air.primary=next;
       if(g.ship?.state==='away')g.ship.outfit?.();
     }
   }
   if(!hooked.has(g)&&typeof g.flushExtractWave==='function'){
     const flush=g.flushExtractWave;
     g.flushExtractWave=function(...args){
       const t=state(this);
       if(t?.active&&this._extractWave&&this.ship?.mission?.kind!=='extract'){
         fleet(this,t,true);
         if(!t.available)return;
         this._extractWave.craft=this.campaign.ship.craft.primary;
       }
       return flush.apply(this,args);
     };hooked.add(g);
   }
 }
 const needsIntel=s=>mark(s)?.[0]==='syndicate'&&!s.dahlBriefed&&!s.confirmed;
 function identify(v,name){
   if(!v._keepName||v.name!==name){v.name=name;v._keepName=true;v.ident=null}
 }
 function contact(g,s){
   let v=g.enemies.find(a=>!a.dead&&a.name==='Astrid Dahl'&&a.calm);
   if(!v){
     const p=g.L?.pad||g.squad.find(a=>ground(g,a)).pos;
     const b=g.nav.nearestFree(p.x+12,p.z+5,9);if(!b)return;
     const x=g.nav.minX+b[0]+.5,z=g.nav.minZ+b[1]+.5;
     v=g.spawnEnemy(x,z,{mode:'patrol',points:[{x,z},{x:x+1,z}],i:0,faction:'syndicate',roster:'syndicate',calm:true},'officer');
     if(!v)return;
   }
   identify(v,'Astrid Dahl');Object.assign(v,{calm:true,neutral:true,target:null});
   s.contact=v.id;
 }
 const person=(g,s)=>!needsIntel(s)&&fixedPoint(s)&&s.point?{pos:s.point}:g.enemies?.find(v=>!v.dead&&v.id===(needsIntel(s)?s.contact:s.markId));
 function talk(g,s){
   const v=person(g,s),u=g.selected?.find(a=>a.role==='leader'&&ground(g,a)&&!a.downed);
   if(!needsIntel(s)||!v||s.dialog)return;
   if(!u)return tell('Select a conscious Alpha leader to speak to Astrid Dahl.');
   if(near(u.pos,v.pos)>8)return tell('Move '+u.name+' within 8 m of Dahl, then right-click her.');
   s.dialog={id:u.id,step:0};film=0;bar.hidden=true;
 }
 let blockUntil=0;
 function rightClick(e){
   const g=game,s=state(g);
   if(!s?.active||s.finished||s.ending||s.aboard||!needsIntel(s)||s.tutorial<scenes.length||D()?.active?.name!=='tactical'||!g.site)return;
   if(e.type!=='contextmenu'&&e.button!==2)return;
   const v=person(g,s);if(!v)return;
   const p=g.pr?.worldToScreen?.(v.pos);
   if(performance.now()>blockUntil||e.type==='pointerdown'){
     if(!p||Math.abs(e.clientX-p.x)>19||e.clientY<p.y-52||e.clientY>p.y+10)return;
     if(e.target?.closest?.('button,input,#dhPanel,.ui-obj'))return;
     blockUntil=performance.now()+550;talk(g,s);
   }
   e.preventDefault();e.stopImmediatePropagation();
 }
 for(const ev of ['pointerdown','mousedown','contextmenu','mouseup','pointerup'])globalThis.addEventListener?.(ev,rightClick,true);
 function exchange(g,s,d){
   const v=person(g,s),u=g.squad.find(a=>a.id===s.dialog.id),i=s.dialog.step;
   if(!v||!u||!ground(g,u)||u.downed){s.dialog=null;bar.hidden=true;film=0;return}
   const r=d.views.tactical?.rig,p=(i===1?u:v).pos;
   if(r){r.x=r.xTarget=p.x;r.z=r.zTarget=p.z;r.zoom=r.zoomTarget=13;r.yaw=r.yawTarget=i===1?2.5:.65}
   if(!film||bar.hidden){
     const lines=['Hold your fire. I ran freight for Halvard. Those crates you saw with the Reavers? I signed the manifests.','Give me a position, Dahl. My people can cover your way out.','Uploading his coordinates now. Ivo brought a guard detail. Watch the flanks.'];
     film=performance.now()+6800;briefingPosition();
     bar.innerHTML='<strong>'+(i===1?u.name.toUpperCase():'ASTRID DAHL')+' / '+(i+1)+' OF 3</strong><p>'+lines[i]+'</p>'+btn('intel',i===2?'Begin hunt':'Next')+btn('skipIntel','Skip scene');bar.hidden=false;
   }
   if(performance.now()>=film)nextIntel(g,s,false);
 }
 function nextIntel(g,s,skip){
   film=0;bar.hidden=true;
   if(!skip&&++s.dialog.step<3)return;
   s.dahlBriefed=true;s.dialog=null;s.joined.syndicate=true;
   coalition(g.campaign,s);objective(g,s);
 }
 let tracked;
 function tracker(g,s,live){
   showPickup(g,live);marker(g,s,live);const el=live&&s.tutorial>=scenes.length&&!s.ending&&!s.finished&&$('#flow .ui-obj__t');
   if(tracked&&tracked.el!==el){
     const {el:l,html,tip,step,hidden,text}=tracked;
     if(l.textContent===text){l.innerHTML=html;l.dataset.tip=tip;if(step)step.hidden=hidden}
     tracked=null;
   }
   if(!el||!mark(s))return;
   const step=$('#flow .ui-obj__steps');
   if(!tracked||el.textContent!==tracked.text)tracked={el,html:el.innerHTML,tip:el.dataset.tip||'',step,hidden:step?.hidden};
   const text=countText(s)+' • '+(flights.get(g)?.moves&&holding(g,s)?'Move to blue pickup LZ':orderText(s));
   if(el.textContent!==text)el.textContent=text;
   tracked.text=text;if(step)step.hidden=true;
   el.dataset.tip=(s.confirmed?'Use Extract. Send all squads back to the Bulwark.':needsIntel(s)?'Select a Drop Leader, move within 8 m and right-click Astrid Dahl. She is friendly.':'Use Hunt → Locate. Scout or hold within 9 m, defeat marked enemies, then extract all squads.')+' Kestrels ready '+(s.available??0)+'/3.';
 }

 function objective(g,s,dt=0){
   const m=mark(s);if(!m||s.confirmed||s.tutorial<scenes.length||!g.site||!g.nav||!g.spawnEnemy||!g.squad.some(u=>ground(g,u)))return;
   if(needsIntel(s)){
     const old=s.markSite===g.site.id&&g.enemies.find(v=>v.id===s.markId&&!v.dead);
     if(old){old.calm=true;old.neutral=true;old.target=null;identify(old,m[2])}
     contact(g,s);return;
   }
   if(!major(s)){fieldOp(g,s,m,dt);return}
   const existing=g.enemies?.find(v=>!v.dead&&(v.name===m[2]||s.markSite===g.site.id&&v.id===s.markId&&faction(v)===m[0]));
   if(existing){
     identify(existing,m[2]);existing.calm=false;existing.neutral=false;
     if(existing.ai){existing.ai.hot=true;existing.ai.calm=false}
     s.markId=existing.id;s.markSite=g.site.id;return;
   }
   const known=s.markSite===g.site.id&&g.enemies?.find(v=>v.id===s.markId);
   if(known?.dead&&known.name===m[2]){confirmTarget(g,known);return}
   const p=g.L?.pad||g.squad.find(u=>ground(g,u)).pos;
   for(let j=0;j<16;j++){
     const a=j*2.4+s.index,r=74-2*j;
     const b=g.nav.nearestFree(p.x+r*Math.cos(a),p.z+r*Math.sin(a),9);if(!b)continue;
     const x=g.nav.minX+b[0]+.5,z=g.nav.minZ+b[1]+.5;
     if(near(p,{x,z})<30)continue;
     const boss=g.spawnEnemy(x,z,{mode:'patrol',points:[{x,z},{x:x+2,z:z+2}],i:0,faction:m[0],roster:m[0]},'officer');
     if(!boss)return;
     const tier=marks.indexOf(m);
     identify(boss,m[2]);boss.calm=false;boss.neutral=false;boss.maxHp=danger[tier];boss.hp=boss.maxHp;
     s.joined[m[0]]=true;coalition(g.campaign,s);
     s.markId=boss.id;s.markSite=g.site.id;
     escort(g,s,m,x,z,tier);
     tell('Target identified • '+m[2]+' / '+m[1]);break;
   }
 }
 function confirmTarget(g,u){
   const s=state(g);if(!s?.active||!mark(s)||s.confirmed||!s.markSite||s.markSite!==g.site?.id||s.markId!==u.id)return;
   if(s.ending||s.finished||needsIntel(s))return;
   if(fixedPoint(s))return;
   if(major(s)){
     if(mark(s)[0]==='cult')startFinal(g,s,u);else question(g,s,u);
     return;
   }
   s.confirmed=true;tell('Target down. Extract the squad to secure the landing credit.');
 }
 function debrief(g){
   const s=state(g);if(s?.active&&!s.finished&&!s.ending&&!s.confirmed&&!s.aboard&&s.deployed?.some(id=>g.squad.some(u=>u.id===id&&!u.dead&&u.extracted))&&!g.squad.some(v=>ground(g,v))){s.aboard=true;s.deployed=[];if(!s.reserve){s.reserve=1;tell('Emergency insertion authorized. No bounty paid.')}return}
   if(!s?.active||!s.confirmed||s.interview||s.finished||!g.squad.some(u=>!u.dead&&u.extracted&&s.deployed?.includes(u.id)))return;
   if(g.squad.some(v=>ground(g,v)))return;
   if(major(s)){s.index++;s.op=0}else s.op++;
   s.point=null;s.opSite=null;s.holdTime=0;s.confirmed=false;s.markSite=null;s.markId=null;s.deployed=[];
   s.reserve=Math.min(2,s.reserve+1);
   const payment=balance[s.mode][1];g.campaign.ship.supply+=payment;
   if(s.index===s.hunt.length){s.finished=true;return}
   s.aboard=true;tell('Bulwark • +'+payment+' supply and one landing credit. Next • '+countText(s)+' '+(needsIntel(s)?'Meet Dahl':title(s)));
 }
 function launch(g,s){
   if(s.opening||s.finished||s.ending)return;
   if(!s.aboard||g.squad.some(v=>ground(g,v)))return tell('Extraction incomplete. Bring the last squad aboard.');
   if(!s.reserve)return tell('No landing credit available.');
   s.opening=true;attempts=0;phase='';busy=false;
   const d=D();if(d.active?.name!=='planet')d.go('planet');
   else if(!d.tr&&!d.queue?.length)landing(g,d,s);
 }
 // The choice stores a founding slot, never a mutable squad index.
 let curtain,screen,caption,stage,shot=-1,at=0,blackAt=null,owner=null;
 const lastWords=[
   ['Crown','I’ll draw his fire. Cross when I move.'],
   ['Anvil','That shield has a seam. I can open it.'],
   ['Echo','I’m behind him. Hold your fire.'],
   ['Beacon','Signal’s breaking up. I’m closing the distance.']
 ];
 const answers=[
   'You watched the rifle. You forgot the sidearm.',
   'There’s the seam.',
   'I was never where you heard my voice.',
   'That beacon wasn’t a distress call.'
 ];
 const fallNames=s=>[0,1,2,3].filter(i=>i!==s.pick);
 function script(s){
   const dead=fallNames(s),i=s.pick;
   return [
    ...dead.map(k=>[k,lastWords[k][0],lastWords[k][1],6200]),
    [i,'Cantor Selka','Four voices. And now, silence.',5200],
    [i,calls[i],answers[i],4800],
    [i,calls[i],dead.map(j=>calls[j]+'?').join('   ')+'   … Please, somebody answer.',7300],
    [i,'MSV BULWARK  /  HONOR DECK','Honor guard. Present arms.',6200],
    ...dead.map(k=>[k,'LAST ROLL CALL',names[k]+'   •   '+calls[k]+'     —     Killed in action.',4300]),
    [i,calls[i],'We came down together. I brought you home.',7200]
   ];
 }
 function dropStage(){
   try{stage?.dispose()}catch{}stage=null;
   curtain?.remove?.();curtain=null;screen=null;caption=null;shot=-1;blackAt=null;owner=null;
 }
 function closeFilm(){
   dropStage();if(D()?.hold==='photo')D().resume?.();
 }
 function choose(g,s,k){
   if(!s.ending||s.pick!=null||!Number.isInteger(k)||k<0||k>3)return;
   s.pick=k;s.beat=0;s.ending=2;shot=-1;
   curtain.innerHTML='';screen=document.createElement('canvas');caption=document.createElement('div');
   screen.style.cssText='width:100%;height:76vh;display:block';
   caption.style.cssText='position:absolute;bottom:3vh;left:5%;width:90%;text-align:center;font:clamp(16px,1.6vw,26px)/1.45 system-ui';
   curtain.append(screen,caption);
   try{stage=makeStage(g,s,screen)}catch(e){api.warn('Cinematic scene: '+e)}
 }
 function installFilm(g,s){
   dropStage();owner=g;blackAt=performance.now();
   curtain=document.createElement('section');curtain.id='dh-final';
   curtain.style.cssText='position:fixed;inset:0;display:grid;place-items:center;background:#000;color:#f1eddf;z-index:2147483646;text-align:center;font-family:system-ui';
   for(const e of ['pointerdown','mousedown','mouseup','wheel','contextmenu'])curtain.addEventListener(e,x=>x.stopPropagation());
   document.body.append(curtain);
   if(s.pick!=null){const k=s.pick;s.pick=null;const saved=s.beat;choose(g,s,k);s.beat=saved}
 }
 function casualty(g,u,attacker){
   if(!u||u.dead)return;
   Object.assign(u,{dead:true,downed:false,hp:0,order:null,path:null,target:null,selected:false});
   if(g.squad.includes(u)){u.extracted=true;u.boarded=true;g.party.delete(u.id)}
   if(u.mesh)u.mesh.visible=false;if(u.ring)u.ring.visible=false;
   try{api.emit('unitKilled',u,attacker,g)}catch(e){api.warn(String(e))}
 }
 function commitBeat(g,s,j){
   const cast=s.originals.map(id=>g.squad.find(u=>u.id===id)),winner=cast[s.pick];
   const enemy=g.enemies?.find(u=>u.id===s.markId);
   if(j<3)casualty(g,cast[fallNames(s)[j]],enemy);
   if(j===3&&winner)Object.assign(winner,{hp:1,downed:false,dead:false});
   if(j===4){
     casualty(g,enemy,winner);
     if(winner)winner.kills=(winner.kills||0)+1;
     s.index=s.hunt.length;s.confirmed=false;s.victor=names[s.pick];
   }
   if(j===5){
     for(const u of g.squad){
       if(!u.dead&&ground(g,u)){
         Object.assign(u,{extracted:true,boarded:false,selected:false,path:null,order:null,target:null});
         if(u.mesh)g.scene?.remove?.(u.mesh,u.ring);
         const k=g.units.indexOf(u);if(k!==-1)g.units.splice(k,1);
       }
     }
     g.select?.([]);g.ui?.refreshRoster?.();
     try{D()?.go?.('ship')}catch(e){api.warn(String(e))}
   }
 }
 function ending(g,s){
   panel.hidden=bar.hidden=true;
   if(!curtain||owner!==g)installFilm(g,s);
   const now=performance.now();
   if(!D()?.hold)D()?.pause?.('photo');
   if(s.pick==null){
     if(now-blackAt<1400||curtain.dataset.ready)return;
     curtain.dataset.ready='1';
     curtain.innerHTML='<div><div style="font:600 20px system-ui;letter-spacing:.36em;margin-bottom:5vh">CHOOSE ONE</div>'+names.map((name,k)=>'<button data-pick="'+k+'" style="cursor:pointer;background:#101418;color:white;padding:1vw;margin:.5vw;border:1px solid #697179;font:600 clamp(11px,1.4vw,20px) system-ui">'+face(k===3?8:k,Math.min(160,Math.floor(innerWidth*.17)))+'<br>'+name+'<br><small>'+calls[k]+'</small></button>').join('')+'</div>';
     curtain.onclick=e=>{e.stopPropagation();const b=e.target.closest('[data-pick]');if(b)choose(g,s,Number(b.dataset.pick))};return;
   }
   const seq=script(s),j=s.beat;
   if(j>=seq.length){
     s.finished=true;s.ending=0;closeFilm();
     bar.hidden=false;
     bar.innerHTML='<strong>MSV BULWARK   /   IN MEMORIAM</strong><p>'+fallNames(s).map(k=>names[k]+' “'+calls[k]+'”').join('   •   ')+'</p>'+btn('close','Dismiss');
     return;
   }
   const [k,speaker,line,length]=seq[j];
   if(shot!==j){
     shot=j;at=now;
     caption.innerHTML='<strong style="font:600 .72em monospace;letter-spacing:.22em;color:#dbb469">'+speaker.toUpperCase()+'</strong><div>'+line+'</div>';
     if(!stage){if(screen?.isConnected)screen.remove();let still=curtain.querySelector?.('.dhStill');if(!still){still=document.createElement('div');still.className='dhStill';curtain.append(still)}still.innerHTML='<div style="text-align:center">'+face(k===3?8:k,190)+'</div>';}
   }
   const t=Math.min(1,(now-at)/length);
   if(stage)try{stage.draw(j,k,t)}catch(e){api.warn(String(e));stage.dispose();stage=null}
   if(t>=1){s.beat++;commitBeat(g,s,j)}
 }
 // Isolated three-dimensional diorama. Share base mesh buffers, never move live units.
 function makeStage(g,s,canvas){
   if(!g.pr?.renderer||!g.pr.camera||!g.scene)return null;
   const cast=s.originals.map(id=>g.squad.find(u=>u.id===id));
   const boss=g.enemies.find(u=>u.id===s.markId);
   if(!boss?.mesh||cast.some(u=>!u?.mesh||!u.ring))return null;
   const ren=new g.pr.renderer.constructor({canvas,antialias:true,alpha:false});
   const scene=new g.scene.constructor(),cam=g.pr.camera.clone(),template=cast[0].ring;
   const aspect=innerWidth/(innerHeight*.76);
   ren.setSize(Math.min(1600,innerWidth),Math.round(Math.min(1600,innerWidth)/aspect),false);
   cam.near=.05;cam.far=240;
   g.scene.traverse(o=>{if(o.isLight&&!o.isPointLight){const l=o.clone();l.castShadow=false;scene.add(l)}});
   const mats=[],objects=[],models=[];
   const box=template.geometry.clone(),a=[],indices=[];
   for(let i=0;i<8;i++)a.push((i&1)-.5,((i>>1)&1)-.5,((i>>2)&1)-.5);
   for(const [i,j,k,l] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])indices.push(i,j,k,i,k,l);
   for(const key of Object.keys(box.attributes))if(key!=='position')box.deleteAttribute(key);
   box.setAttribute('position',new box.attributes.position.constructor(new Float32Array(a),3));box.setIndex(indices);box.computeVertexNormals();box.computeBoundingSphere();
   function block(x,y,z,w,h,d,color,deck=false){
     const m=template.clone(false);m.geometry=box;m.material=template.material.clone();m.material.color.set(color);
     Object.assign(m.material,{transparent:false,opacity:1,side:2,depthWrite:true,depthTest:true});
     m.scale.set(w,h,d);m.rotation.set(0,0,0);m.position.set(x,y,z);m.visible=true;scene.add(m);
     mats.push(m.material);objects.push([m,deck]);return m;
   }
   function model(u){
     const m=u.mesh.clone(true);m.visible=true;scene.add(m);m.traverse(n=>{if(n.name==='dhHalo')n.visible=false});
     const part=p=>m.children[u.mesh.children.indexOf(u.body?.[p])];
     const v={m,left:part('legL'),right:part('legR'),upper:part('upper')};models.push(v);return v;
   }
   const troops=cast.map(model),villain=model(boss),guard=g.squad.filter(u=>!u.dead&&u.role!=='leader'&&u.mesh).slice(0,6).map(model);
   block(0,-.18,0,60,.32,60,'#28292c');
   for(let i=-7;i<=7;i++){
     block(i*1.8,1.3,-4,1.72,2.6+Math.cos(i),1,'#38323a');
     block(i*1.8,2,-3.45,.065,4,.1,'#ad573a');
     block(i*1.4,0,0,.019,.025,25,'#8a6551');
     block(i*1.6,0,0,.024,.03,25,'#546570',true);
     block(i*1.6,3,-5,.14,6,.15,'#41535c',true);
     block(i*1.6,4,-4.9,.075,1.5,.08,'#c1eaff',true);
   }
   for(let i=0;i<34;i++){
     block(Math.sin(i*13)*12,3+Math.sin(i*2)*2,-7,.025,.025,.025,'#c8e3ff',true);
     block(Math.cos(i*3)*9,.11,Math.sin(i)*2.6,.3,.22,.4,'#493f3d');
   }
   block(0,-.16,0,60,.31,60,'#25323c',true);
   const dead=fallNames(s);
   for(let i=0;i<3;i++){
     const x=(i-1)*2;
     block(x,.36,0,1.26,.66,2.4,'#111a22',true);
     block(x,.73,0,1.29,.13,2.44,'#54636e',true);
     block(x,.81,0,1.31,.06,2.44,'#223952',true);
     block(x,.852,0,.14,.04,2.46,'#dbb665',true);
     block(x,.88,-.58,1.31,.035,.12,'#dbb665',true);
     block(x,.52,1.21,.66,.12,.04,colors[dead[i]],true);
   }
   const bolt=block(0,1,0,1,.05,.05,'#ffc27b');
   function pose(v,x,z,yaw,fall=0,stride=0,kneel=0){
     const m=v.m;m.visible=true;m.position.set(x,.12*fall,z);
     m.rotation.set(0,yaw,fall*1.52,'YXZ');
     if(v.left)v.left.rotation.x=stride+kneel*1.2;
     if(v.right)v.right.rotation.x=-stride-.75*kneel;
     if(v.upper){v.upper.rotation.x=.14+.35*kneel;v.upper.position.y=.82-.34*kneel}
   }
   const clamp=x=>Math.min(1,Math.max(0,x));
   return {draw(j,k,t){
     const funeral=j>=6;
     ren.setClearColor(funeral?'#080f1b':'#201925');
     for(const [m,f] of objects)m.visible=f===funeral;
     for(const v of models)v.m.visible=false;
     bolt.visible=false;
     let cx=0,cz=0,span=6,theta=.22+t*.25,high=.34;
     if(j===-1){
       pose(villain,.85,0,-1.5,0,0,.9);
       for(let i=0;i<4;i++)pose(troops[i],i===k?-.85:-1.95,i===k?.18:-2.5+i*1.4,1.55,0,0,0);
       cx=k<0?.65:-.45;span=3.9-.8*t;theta=(k<0?-.62:.54)+t*.23;high=.24;
     }else if(!funeral){
       const hit=clamp((t-.65)*6);
       pose(villain,1.4,-.4,-1.54,j===4?hit:j>4?1:0);
       for(let n=0;n<Math.min(j,3);n++)pose(troops[dead[n]],-1.95+n*1.12,.74-n*.82,1.58,1);
       if(j<3){
         const p=clamp(t*1.65),x=-4.3+4*p;
         pose(troops[k],x,k===2?-1:.15,1.58,hit,Math.sin(t*37)*.51*(1-p),k===0?.36:0);
         cx=(x+1.4)*.5;span=5.4-1.95*p;
         bolt.visible=(t>.31&&t<.56&&Math.sin(t*90)>0)||(t>.61&&t<.68);
         bolt.position.set((x+1.4)*.5,1.24,-.24);bolt.scale.x=1.4-x;bolt.material.color.set(t>.61?'#ff4d34':'#ffcf78');
       }else if(j===3){
         pose(troops[s.pick],-1,1,1.5,clamp((t-.4)*3),0,.28);
         bolt.visible=t>.36&&t<.43;bolt.position.set(.2,1,.3);bolt.scale.x=2.5;bolt.rotation.y=.5;
         span=4.2-t;theta=-.42+t*.5;
       }else if(j===4){
         pose(troops[s.pick],-1,1,1.6,1-clamp((t-.35)*4)*.8,0,.7);
         bolt.visible=t>.6&&t<.69;bolt.rotation.y=.5;bolt.position.set(.2,.97,.3);bolt.scale.x=2.8;
         bolt.material.color.set(colors[s.pick]);span=3.35+hit*1.3;theta=.22-t*.65;
       }else{pose(troops[s.pick],-.62,1.65,3.12,0,0,1);span=4+t*4;high=.4+t*.72}
     }else{
       pose(troops[s.pick],0,2.8,Math.PI,0,0,j===10?clamp(t*1.8):0);
       guard.forEach((v,n)=>pose(v,n%2?4.2:-4.2,Math.floor(n/2)*1.9-1.8,n%2?-1.57:1.57));
       theta=.3-t*.25;high=.56;
       if(j>=7&&j<=9){cx=(j-8)*2;span=3.8-.5*t;theta=-.23+.2*t}
       else span=j===6?9-2*t:6+5*t;
     }
     cam.top=span/2;cam.bottom=-span/2;cam.left=-span*aspect/2;cam.right=-cam.left;
     cam.position.set(cx+Math.sin(theta)*18,high*18,cz+Math.cos(theta)*18);
     cam.lookAt(cx,.75,cz);cam.updateProjectionMatrix();ren.render(scene,cam);
     canvas.style.opacity=String(Math.min(1,t*11,(1-t)*10));
   },dispose(){box.dispose();mats.forEach(m=>m.dispose());ren.dispose()}};
 }
 function targetText(g,s,u){
   if(s.finished)return 'Campaign complete • Four lost';
   const m=mark(s);if(!m)return 'No active targets';
   const b=person(g,s);
   const from=u?.pos||g.L?.pad;
   const dist=b&&from?' • '+Math.round(near(from,b.pos))+' m':'';
   const action=flights.get(g)?.moves&&holding(g,s)?btn('findLZ','Locate LZ'):s.confirmed?'Extract now':s.aboard?btn('launch','Land • 1 credit'):b?btn('locate','Locate'+dist):'Acquiring signal';
   return '<div class="dh-line"><strong>'+countText(s)+' • '+(s.index*5+s.op+1)+'/25</strong><small>Landing credits '+s.reserve+'/2</small></div><div class="dh-line"><span>'+(needsIntel(s)?'Astrid Dahl • Neutral':m[1]+' • '+orderText(s))+'</span>'+action+'</div>'+(needsIntel(s)?'Select Alpha leader • RMB within 8 m '+btn('talk','Talk'):'')+'<small>Kestrels ready '+(s.available??0)+'/3</small><hr>';
 }

 const types=['Commander','Vanguard','Pathfinder','Marshal'], skill=['Rally','Last stand','Field medicine','Muster'],
 colors=['#ffbf37','#ff4040','#28e4bf','#bd69ff'], art={gunner:3,medic:4,engineer:5,recon:6,rifleman:7};
 const extra=['Mara Rook','Tess Vale','Gideon Ward','Ash Bell','Kit York','Jin Reed','Lea Shaw','Kira May','Dan Ford','Sol Pike','Bo Lane','Nia West','Paz Wolf','Eva Kern','Omar Noor','Eli Ross'];
 const roles='leader leader leader gunner gunner gunner medic medic engineer recon rifleman rifleman rifleman rifleman rifleman rifleman'.split(' ');
 const base=['leader','gunner','medic','engineer','recon','rifleman'];
 const field=api.registerCampaignField('company',()=>({active:false,heroes:{},drops:[],tutorial:0,replacements:0}));
 const D=()=>globalThis.__director, state=g=>g?.campaign?.[field], $=s=>document.querySelector(s);
 let game,choice,film=0,msg='',last='',attempts=0,phase='',busy=false,activeSite;
 const level=h=>1+Math.floor(h.xp/100), rank=h=>Math.min(5,level(h));
 const ground=(g,u)=>!!u&&!u.dead&&!u.extracted&&!u.boarded&&!u.away&&g.units.includes(u);
 const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const tell=t=>{msg=t;last='';game?.alert?.(t,'info',4)};
 function hero(g,u){
   const s=state(g);if(!s?.active||u?.role!=='leader'||!g.squad.includes(u))return;
   return s.heroes[u.id]??={kind:g.squad.filter(x=>x.role==='leader').indexOf(u)%4,xp:0,bag:[],ready:0,regen:0};
 }
 function enlist(g,name,role){
   const u=g.addRecruit({name,role,rank:role==='leader'?'Lt.':'Pvt.',veteran:role==='leader',traits:[],history:'Bulwark • Dropnaut Heroes'});
   if(u)g.party.add(u.id);return u;
 }
 // Use the game's campaign team records without changing the deployment party.
 function organize(g,s){
   const c=g.campaign,old=c.teams?.list;
   if(s.formed&&old?.length)return;
   if(old?.length&&(old.length!==1||old[0].name!=='Alpha'||old[0].ids.length>6))return;
   const list=['Alpha','Bravo','Charlie','Delta'].map((name,i)=>({id:i+1,name,ids:[]}));
   const rolesByTeam=[['leader','leader','leader','leader'],
     ['medic','gunner','engineer','recon','rifleman','rifleman'],
     ['medic','gunner','engineer','rifleman','rifleman','rifleman'],
     ['medic','gunner','gunner','recon','rifleman','rifleman']];
   const rest=g.squad.filter(u=>!u.dead);
   s.assignment={};
   for(const [i,roles] of rolesByTeam.entries())for(const role of roles){
     const j=rest.findIndex(u=>u.role===role);if(j<0)continue;
     const [u]=rest.splice(j,1);
     list[i].ids.push(u.id);s.assignment[u.id]=list[i].id;
   }
   c.teams={v:1,seq:4,sel:null,list};s.formed=true;
   g.ui?.refreshRoster?.();
 }
 function assignReplacement(g,s,lost,v){
   const teams=g.campaign.teams?.list;if(!teams||!s.formed)return;
   for(const t of teams)t.ids=t.ids.filter(id=>id!==lost.id&&id!==v.id);
   const eligible=t=>t.ids.length<6&&(v.role==='leader'?t.id===1:t.id!==1);
   const t=teams.find(t=>t.id===s.assignment?.[lost.id]&&eligible(t))||teams.find(eligible);
   if(t){t.ids.push(v.id);(s.assignment??={})[v.id]=t.id;g.ui?.refreshRoster?.()}
 }
 function init(g){
   if(game)endFlight(game);
   closeDock();if(curtain)dropStage();hideQuick();silence();game=g;if(!g.campaign?.meta?.id)return;g.campaign[field]??={active:false,heroes:{},drops:[],tutorial:0,replacements:0};const s=state(g);choice=null;phase='';attempts=0;busy=false;film=0;msg='';last='';activeSite=null;
   if(!s||g.campaign.tutorial?.id||g.coopCaller)return;
   if(!s.active&&g.landings==null&&g.squad.length===6&&base.every((r,i)=>g.squad[i].role===r)&&typeof g.addRecruit==='function'){
     // The native intro checks origin.greeted after the loading curtain closes.
     // Keep the story kit, simulation and manually opened journal intact.
     if(g.campaign.origin)g.campaign.origin.greeted=true;
     if(g.campaign.scenario?.key&&document.head){
       const splash=document.createElement('style');
       splash.textContent='#m-curtain:is(.shut,.opening) .m-brief > p:nth-of-type(3):nth-last-of-type(2){display:none!important}';
       document.head.append(splash);
       const cleanup=setInterval(()=>{
         if(!$('#m-curtain')&&D()?.game===g&&g.site){splash.remove();clearInterval(cleanup)}
       },500);
       setTimeout(()=>{splash.remove();clearInterval(cleanup)},120000);
     }
     s.active=true;s.opening=true;g.squad[0].name=names[0];
     extra.forEach((n,i)=>enlist(g,n,roles[i]));
     g.ui?.refreshRoster?.();
   }
   if(s.active){prep(g,s);fleet(g,s);fitKites(g,s);hookTransports(g);reserveFuel(g,s);organize(g,s);g.squad.forEach(u=>hero(g,u))}
 }
 // Use the planet view's terrain query and normal held-party placement to bypass first-flight seat limits.
 function landing(g,d,s){
   if(!s.opening||busy||d.tr||d.queue?.length)return;
   if(d.paused){if(s.aboard){s.opening=false;tell('Resume gameplay and select Deploy Mission.')}return}
   if(g.site&&!s.aboard){s.opening=false;return}
   if(++attempts>65){s.opening=false;tell('Select clear land on the planet for deployment.');return}
   if(d.active?.name==='ship'&&!phase){phase='planet';d.go('planet');return}
   if(d.active?.name!=='planet')return;
   const v=d.views.planet,p=v.planet;
   if(!v.surface||!p?.sites)return;
   if(p.id!==g.campaign.ship.planet){if(s.aboard){s.opening=false;tell('Open the planet under the Bulwark to deploy.')}return}
   let site;
   for(let j=0;j<49;j++){
     const a=j*2.4,r=Math.sqrt(j)*.04;
     const t=j===0&&v.sel?.candidate?v.sel:v.lzAt(innerWidth*(.5+r*Math.cos(a)),innerHeight*(.5+r*Math.sin(a)));
     if(t?.candidate&&!t.water&&!t.megaland&&!p.sites.some(a=>a.id===t.id)&&(!v.authority||v.authority(t)?.kind==='unclaimed')){site=t;break}
   }
   if(!site){if(v.rig)v.rig.yawTarget=(v.rig.yawTarget??v.rig.yaw)+.35;return}
   const team=g.squad.filter(u=>!u.dead&&u.extracted&&!u.away);
   if(!team.length){s.opening=false;tell('No troops aboard. Finish extraction before deploying.');return}
   busy=true;delete site.candidate;site.mode='fob';p.sites.push(site);
   for(const u of team)u.away=site.id;
   const undo=()=>{for(const u of team)if(u.away===site.id)u.away=null;
     const idx=p.sites.indexOf(site);if(idx>=0&&!site.state)p.sites.splice(idx,1);site.candidate=true;busy=false};
   try {
     const ok=g.focusSite(site,p,{then:()=>{
       if(!busy)return;
       if(s.aboard){s.reserve=Math.max(0,s.reserve-1);s.aboard=false}busy=false;s.opening=false;g.landings=(g.landings||0)+1;
       v.sel=site;d.go('tactical');try{v.syncSite?.()}catch(e){api.warn(String(e))}film=performance.now()+7000;g.ui?.refreshRoster?.();
     }});
     if(!ok&&busy&&g.site!==site){undo();s.opening=false;tell('Landing unavailable. Select a different clear site and retry. No credit spent.')}
   } catch(err){if(g.site!==site)undo();s.opening=false;busy=false;tell('Could not complete landing. Check the active site.');api.warn(String(err))}
 }
 const fitted=new WeakSet();
 // Surface paint follows the stock twelve-sided dome and ten-sided headband.
 // Clip the panels at constant x so the stripe keeps its width over the top.
 function crown(top,halo,kind){
   const mesh=halo.clone(false),geo=halo.geometry.clone(),pos=[],rgb=[];
   const paint=halo.material.color.clone(),stripe=colors[kind];
   const clip=(poly,x,side)=>{
     const result=[];
     for(let i=0;i<poly.length;i++){
       const a=poly[i],b=poly[(i+1)%poly.length];
       const inside=(a[0]-x)*side>=0;
       if(inside)result.push(a);
       if(inside!==((b[0]-x)*side>=0)){
         const k=(x-a[0])/(b[0]-a[0]);
         result.push([x,a[1]+k*(b[1]-a[1]),a[2]+k*(b[2]-a[2])]);
       }
     }
     return result;
   };
   function face(poly,color,light){
     paint.set(color);
     for(let j=1;j+1<poly.length;j++)for(const p of [poly[0],poly[j],poly[j+1]]){
       pos.push(...p);rgb.push(paint.r*light,paint.g*light,paint.b*light);
     }
   }
   function point(j,i){
     const a=j*Math.PI/6,t=i*.55*Math.PI/6;
     return [-.16*Math.cos(a)*Math.sin(t),.69+.14*Math.cos(t),.17*Math.sin(a)*Math.sin(t)];
   }
   const edges=[-.17,-.112,-.104,-.044,-.032,.032,.044,.104,.112,.17];
   const inks=['#394032','#1a2325','#626746','#151c21',stripe,'#151c21','#626746','#1a2325','#394032'];
   for(let j=0;j<12;j++)for(let i=0;i<5;i++){
     const quad=[point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1)];
     const light=.96-.13*i+.07*Math.cos((j+.5)*Math.PI/6);
     for(let m=0;m<inks.length;m++){
       const tile=clip(clip(quad,edges[m],1),edges[m+1],-1);
       if(tile.length>=3)face(tile,inks[m],m===4?.98-.062*i:light);
     }
   }
   // Repaint the existing gold band in graphite with a colored brow.
   const bandPoint=(j,y)=>[.168*Math.sin(j*Math.PI/5),y,.178*Math.cos(j*Math.PI/5)];
   for(let j=0;j<10;j++){
     const a=bandPoint(j,.734),b=bandPoint(j+1,.734);
     for(const tile of [[a,b,bandPoint(j+1,.706),bandPoint(j,.706)],[[0,.734,0],a,b]]){
       face(clip(tile,-.032,-1),'#1b2225',.94);
       face(clip(tile,.032,1),'#1b2225',.94);
       face(clip(clip(tile,-.032,1),.032,-1),stripe,.81);
     }
   }
   for(const key of Object.keys(geo.attributes))if(key!=='position')geo.deleteAttribute(key);
   const Attr=geo.attributes.position.constructor;
   geo.setIndex(null);geo.setAttribute('position',new Attr(new Float32Array(pos),3));
   geo.setAttribute('color',new Attr(new Float32Array(rgb),3));
   geo.computeVertexNormals();geo.computeBoundingSphere();
   mesh.geometry=geo;mesh.name='dhCrown';mesh.material=halo.material.clone();
   Object.assign(mesh.material,{vertexColors:true,side:2,transparent:false,opacity:1,
     depthTest:true,depthWrite:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
   mesh.material.color.set('#ffffff');mesh.material.needsUpdate=true;
   mesh.position.set(0,0,0);mesh.rotation.set(0,0,0);mesh.scale.setScalar(1);top.add(mesh);
 }
 // The Drop Leader kit adds a second, shallow gold dome above the squad band.
 const cleanHelmets=new WeakMap();
 function removeLeaderGold(part){
   const q=part.scale,p=part.position;
   if(q&&p&&Math.abs(p.y-.75)<.001&&Math.abs(q.x-.165)<.001&&Math.abs(q.y-.05)<.001&&Math.abs(q.z-.175)<.001){
     part.visible=false;return;
   }
   // Batched uniforms store the dome in upper-body coordinates. Keep shared buffers intact.
   const geo=part.geometry,v=geo?.attributes?.position;
   if(!v?.getX||!geo.clone||part.isInstancedMesh)return;
   if(cleanHelmets.has(geo)){part.geometry=cleanHelmets.get(geo);return}
   const hits=[];
   for(let i=0;i<v.count;i++){
     const y=v.getY(i);
     if(y<.7419||y>.8001)continue;
     const d=(v.getX(i)/.165)**2+(v.getZ(i)/.175)**2+((y-.75)/.05)**2;
     if(Math.abs(d-1)<.001)hits.push(i);
   }
   if(hits.length<24)return;
   const copy=geo.clone(),a=copy.attributes.position;
   for(const i of hits)a.setXYZ(i,v.getX(i)*.68,.70+(v.getY(i)-.75)*.5,v.getZ(i)*.68);
   a.needsUpdate=true;
   cleanHelmets.set(geo,copy);part.geometry=copy;
 }
 function equip(u,h){
   const top=u.body?.upper;if(!top||!u.ring||fitted.has(top))return;
   fitted.add(top);
   top.traverse?.(removeLeaderGold);
   // Also hide the separate squad tint band.
   for(const part of top.children||[]){
     const q=part.scale,p=part.position;
     if(q&&p&&Math.abs(p.y-.75)<.002&&Math.abs(q.x-.134)<.002&&Math.abs(q.y-.024)<.002&&Math.abs(q.z-.139)<.002)part.visible=false;
     if(q&&p&&Math.abs(p.y-.72)<.002&&Math.abs(q.x-.168)<.002&&Math.abs(q.y-.028)<.002&&Math.abs(q.z-.178)<.002)part.visible=false;
   }
   const halo=u.ring.clone(false);
   halo.name='dhHalo';
   halo.material=u.ring.material.clone();halo.material.color.set(colors[h.kind]);
   halo.material.transparent=true;halo.material.opacity=.48;halo.material.depthWrite=false;
   halo.geometry=new u.ring.geometry.constructor(.604,.645,48).rotateX(-Math.PI/2);
   halo.position.set(0,.052,0);halo.scale.setScalar(1);halo.visible=true;u.mesh.add(halo);
   // Preserve the visor, shoulders, silhouette and ground ring.
   const lens=halo.clone(false),geo=halo.geometry.clone(),xyz=[],ix=[];
   for(let j=0;j<11;j++){
     const a=(j-5)*.145;
     for(const y of [-.025,.025])xyz.push(.148*Math.sin(a),y,.045*Math.cos(a));
     const n=j*2;if(j)ix.push(n-2,n-1,n,n,n-1,n+1);
   }
   for(const attr of Object.keys(geo.attributes))if(attr!=='position')geo.deleteAttribute(attr);
   geo.setAttribute('position',new geo.attributes.position.constructor(new Float32Array(xyz),3));
   geo.setIndex(ix);geo.computeVertexNormals();geo.computeBoundingSphere();
   lens.name='dhVisor';lens.geometry=geo;lens.material=halo.material.clone();
   lens.material.color.set(['#b18a43','#a34843','#41958b','#84609f'][h.kind]);
   lens.material.side=2;lens.material.opacity=.92;lens.material.depthWrite=true;
   lens.position.set(0,.672,.126);lens.rotation.set(0,0,0);top.add(lens);
   crown(top,halo,h.kind);
 }
 function xp(g,u,n){const h=hero(g,u);if(!h)return;const before=level(h);h.xp+=n;if(level(h)>before)tell(u.name+'  •  Level '+level(h))}
 api.on('unitKilled',(victim,from,g)=>{
   const s=state(g);if(!s?.active||!victim||victim.side!=='hostile'||!victim.pos||victim.isVehicle||victim.isDrone||victim.civilian)return;
   confirmTarget(g,victim);xp(g,from,20);
   s.drops.push({site:g.site?.id,x:victim.pos.x,z:victim.pos.z,id:victim.id,seq:s.count=(s.count||0)+1});
   if(s.drops.length>180)s.drops.shift();
 });
 function extract(g){if(!state(g)?.active)return;for(const u of g.squad){
   const h=hero(g,u);if(h?.deployed&&u.extracted&&!u.dead&&!u.away){h.deployed=false;xp(g,u,80)}
 }}
 api.on('extracted',g=>{extract(g);debrief(g)});api.on('partLifted',extract);
 const items={
   Medkit:['Field medkit','Use once to restore 40 HP. Cannot revive a downed leader.'],
   Regen:['Regenerator','Passive • Heals 1 HP per second while deployed and conscious. Never consumed.'],
   Scope:['Marksman scope','Passive • Multiplies this leader’s shooting accuracy by 1.15.'],
   Glass:['Binoculars','Scan • Reports contacts within 85 m and the nearest bearing. Reusable every 20 s.'],
   Relay:['Radio relay','Passive • Cuts the cooldown of newly activated hero skills by 20%.'],
   Patch:['Trauma patch','Automatic • Restores 30 HP once at or below 25% health. Cannot revive.']
 };
 let inspect=-1,discard=false;
 function packHTML(h,g,usable){
   const slots=Array.from({length:4},(_,i)=>{
     const item=h.bag[i],spec=items[item],index=Object.keys(items).indexOf(item);
     if(!spec)return '<span class="dh-empty">+</span>';
     const icon='<span style="display:block;margin:auto;width:38px;height:38px;image-rendering:pixelated;background:url(&quot;'+api.url+'portraits/items.png&quot;) '+(index%3*50)+'% '+(index<3?0:100)+'% / 300% 200% no-repeat"></span>';
     return '<button style="padding:2px;min-width:0;border-color:'+(i===inspect?'#edb958':'#42545b')+'" title="'+spec[0]+' — '+spec[1]+'" aria-label="'+spec[0]+'" data-dh="item'+i+'">'+icon+'</button>';
   });
   let detail='<small>Select an item to inspect it.</small>';
   const id=h.bag[inspect],data=items[id];
   if(data){
     const wait=Math.ceil((h.nextScan||0)-g.time);
     detail='<div><b>'+data[0]+'</b><br><small>'+data[1]+'</small><br>'+
       (id==='Medkit'?btn('use'+inspect,'Treat',!usable):id==='Glass'?btn('use'+inspect,wait>0?'Scan '+wait+'s':'Scan',!usable||wait>0):'')+
       btn('discard',discard?'Confirm discard':'Discard')+'</div>';
   }
   return '<div class="dh-slots">'+slots.join('')+'</div>'+detail;
 }
 function passives(g,u,h,dt){
   if(u.mods){
     const scoped=h.bag.includes('Scope');
     if(h.scopeValue!=null&&Math.abs(u.mods.acc-h.scopeValue)<.00001){
       if(!scoped){u.mods.acc=h.beforeScope;delete h.scopeValue;delete h.beforeScope}
     }else if(scoped&&Number.isFinite(u.mods.acc)){
       h.beforeScope=u.mods.acc;h.scopeValue=u.mods.acc=u.mods.acc*1.15;
     }else {delete h.scopeValue;delete h.beforeScope}
   }
   if(u.downed||u.hp<=0)return;
   const patch=h.bag.indexOf('Patch');
   if(patch!==-1&&u.hp<=u.maxHp*.25){h.bag.splice(patch,1);heal(u,30);tell('Trauma patch activated.');inspect=-1}
   if(h.bag.includes('Regen'))heal(u,dt);
 }
 function useGear(g,u,h,i){
   if(h.bag[i]==='Medkit'){
     if(u.hp>=u.maxHp)return tell('Already at full health.');
     h.bag.splice(i,1);heal(u,40);inspect=-1;
   }else if(h.bag[i]==='Glass'&&!(h.nextScan>g.time)){
     const foes=(g.enemies||[]).filter(v=>!v.dead&&!v.downed&&!v.civilian&&!v.calm&&!v.neutral&&v.pos&&near(u.pos,v.pos)<=85)
       .sort((a,b)=>near(a.pos,u.pos)-near(b.pos,u.pos));
     h.nextScan=g.time+20;
     if(!foes.length)return tell('No contacts within 85 m.');
     const p=foes[0].pos,angle=Math.atan2(p.x-u.pos.x,u.pos.z-p.z);
     const dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round(angle*4/Math.PI)+8)%8];
     tell(foes.length+' contacts • nearest '+Math.round(near(u.pos,p))+' m '+dir);
   }
 }
 function search(g,u,h){
   if(h.bag.length>=4)return tell('Inventory full.');
   const s=state(g),d=s.drops.findIndex(b=>b.site===g.site?.id&&near(b,u.pos)<=6);
   if(d<0)return tell('Move within 6 m of a fallen enemy.');
   const b=s.drops.splice(d,1)[0],roll=((Number(g.campaign.seed)||0)+b.seq*47)%100;
   if(roll>=50)return tell('No supplies recovered.');
   let key=roll<16?'Medkit':roll<25?'Regen':roll<32?'Scope':roll<38?'Glass':roll<43?'Relay':'Patch';
   if(!['Medkit','Patch'].includes(key)&&h.bag.includes(key))key='Medkit';
   h.bag.push(key);inspect=h.bag.length-1;discard=false;tell('Recovered '+items[key][0]);
 }
 const heal=(u,n)=>{u.hp=Math.min(u.maxHp,u.hp+n)};
 function power(g,u,h){
   if(h.ready>g.time)return;
   const n=rank(h),friends=g.squad.filter(v=>ground(g,v)&&!v.downed&&near(v.pos,u.pos)<12);
   if(h.kind===3){
     const sys=globalThis.__sys?.gfmarch;if(!sys?.spawn)return tell('Ground Forces unavailable here.');
     let count=0;
     for(let j=0;j<2*n;j++){
       const a=j*Math.PI/n,rec={name:'Ward Guard '+(j+1),maxHp:100,hp:100,kills:0,weapon:'rifle',downed:false,groundForces:true};
       try{const v=sys.spawn(g,rec,u.pos.x+5*Math.cos(a),u.pos.z+5*Math.sin(a));
         if(v){v.militiaHold=false;count++}else sys.spawned?.delete(rec)}
       catch(e){sys.spawned?.delete(rec);api.warn(String(e))}
     }
     if(!count)return tell('No clear ground for Muster.');
     tell(count+' Ground Forces deployed.');
   }else if(h.kind===0){for(const v of friends){v.suppressed=0;heal(v,4*n)}}
   else if(h.kind===1){heal(u,20*n);h.regen=8}
   else {for(const v of friends)heal(v,10*n)}
   h.ready=g.time+(h.kind===3?180:55)*(h.bag.includes('Relay')?.8:1);
 }
 function replace(g,s){
   const lost=g.squad.find(v=>v.dead&&!s.filled?.includes(v.id));
   if(!lost)return tell('No vacant squad positions.');
   const cost=balance[s.mode][2];if(g.campaign.ship.supply<cost)return tell('Need '+cost+' supply.');
   const v=enlist(g,'Relief '+(s.replacements+1),lost.role);
   if(v){assignReplacement(g,s,lost,v);(s.filled??=[]).push(lost.id);s.replacements++;g.campaign.ship.supply-=cost;hero(g,v);tell('Replacement assigned to the ship’s deployment party.')}
 }
 // Only supplement autonomous decisions. Native weapons, dressings and medic work still resolve normally.
 const caution=new WeakMap();
 function safety(g,u){
   if(!ground(g,u)||u.downed||u.mode==='manual'||u.mounted||u.indoors||u.carriedBy||u.carrying||!u.pos||!g.nav?.los||!g.nav.coverBetween||!g.findCover)return;
   const med=u.role==='medic',o=u.order,aid=med&&o?.type==='medTreat'&&o.auto&&!o.manual;
   if(o&&!aid)return;
   if(!med&&u.path)return;
   const now=g.time,mem=caution.get(u)||{next:0,hold:0,move:0};
   if(mem.next>now)return;
   mem.next=now+(med?.18:.65);caution.set(u,mem);
   const patient=aid?o.p:null;
   if(patient===u||patient?.carriedBy||o?.step==='haul'||o?.step==='drag')return;
   const hit=now-(u.lastHit??-100),weak=u.hp<u.maxHp*.68;
   if(!med&&hit>5&&!weak&&!(u.suppressed>.32))return;
   const exposed=(p,v)=>!g.nav.coverBetween(v.pos.x,v.pos.z,p.x,p.z)&&g.nav.los(v.pos.x,v.pos.z,p.x,p.z);
   const foes=(g.enemies||[]).filter(v=>v.pos&&!v.dead&&!v.downed&&!v.calm&&!v.neutral&&!v.civilian&&near(u.pos,v.pos)<=55&&(v.target||now-(v.lastShot??-100)<4||v===u.lastAttacker&&hit<5));
   const incoming=foes.filter(v=>exposed(u.pos,v));
   const threats=patient?foes.filter(v=>exposed(patient.pos,v)):incoming;
   const heavy=hit<2.4||u.suppressed>=.45||incoming.length>=2||threats.length>=2||incoming.some(v=>v.target===u&&near(v.pos,u.pos)<15);
   if(heavy)mem.hold=now+3;
   function travelToSafety(enemy,drag){
     if(!enemy||mem.move>now||!u.setPath||!g.nav.findPath)return false;
     mem.move=now+1;
     const dest=g.findCover(u,enemy,drag?9:6);
     if(!dest||near(u.pos,dest)<.55||foes.some(v=>exposed(dest,v)))return false;
     const path=g.nav.findPath(u.pos.x,u.pos.z,dest.x,dest.z);
     if(!path||path.length<2)return false;
     u.setPath(path);if(!u.path)return false;
     if(drag){u.carrying=patient;patient.carriedBy=u;o.step='drag';o.kneel=false;o.work=0;u.target=null}
     else{u.order={type:'move',cover:true};u.coverUntil=now+4}
     return true;
   }
   function defend(){
     if(aid){u.order=null;u.path=null;u.target=null}
     u._triT=Math.max(u._triT||0,.75);
     if(!u.path&&incoming.length&&!u.post?.exact)travelToSafety(incoming[0],false);
     // Leave target selection, ammunition and rules of engagement to the native combat AI.
   }
   if(med){
     if(mem.hold>now){defend();return}
     if(!patient)return;
     const dist=near(u.pos,patient.pos);
     if(dist>1.5){
       const route=u.path?.length?u.path:[{x:(u.pos.x+patient.pos.x)/2,z:(u.pos.z+patient.pos.z)/2}];
       if(dist>22||route.some(p=>foes.some(v=>exposed(p,v)))||(threats.length&&dist>4)){defend();return}
     }else if(patient.downed&&threats.length&&!travelToSafety(threats[0],true))defend();
     return;
   }
   if((weak||heavy)&&incoming.length&&!u.post?.exact)travelToSafety(incoming[0],false);
   else if(weak&&hit>4&&!incoming.length&&!u.target&&u.medkits>0&&!g.squad.some(m=>m.order?.p===u))u.order={type:'dress',t:0};
 }
 function update(g,dt){
   if(!state(g)?.active)return;
   const s=state(g);
   if(s.finished||s.ending||s.interview)return;
   fleet(g,s);coverLanding(g,s);
   if(s.dialog&&!g.squad.some(v=>ground(g,v))){s.dialog=null;film=0;bar.hidden=true}
   if(s.aboard&&!s.opening&&g.squad.some(u=>ground(g,u))){s.aboard=false;s.reserve=Math.max(0,s.reserve-1)}
   for(const u of g.squad){
     try{safety(g,u)}catch(err){if(!s.aiWarning){api.warn('Cover logic: '+err);s.aiWarning=true}}
     if(u.order?.type==='attack')betray(g,faction(u.order.target));
     if(ground(g,u)&&!(s.deployed??=[]).includes(u.id))s.deployed.push(u.id);
     const h=hero(g,u);if(!h||!ground(g,u))continue;
     if(h.recover){
       if(!u.downed)delete h.recover;
       else if(g.time>=h.recover){u.downed=false;u.hp=Math.max(1,Math.ceil(u.maxHp*.25));u._bleed=0;delete h.recover}
       else u._bleed=0;
     }
     passives(g,u,h,dt);h.deployed=true;
     if(!u.downed&&h.regen>0){const delta=Math.min(h.regen,dt);heal(u,delta*4);h.regen-=delta}
     try{equip(u,h)}catch(e){api.warn('Helmet: '+e)}
   }
   objective(g,s,dt);
 }
 api.registerSystem({name:'heroes',init,update,every:.2});

 const scenes=[
 [3,24,10,"Bulwark, this is Beacon. Radio check. Squad, count helmets. Alpha is the four of us. Bravo, Charlie and Delta have six troops each. Look for my violet ring."],
 [0,13,8,"Crown, gold visor. Elias Voss is your Commander. Select a leader, then use Rally to clear suppression and patch up nearby troops. Everyone else follows standard orders."],
 [1,12,9,"Anvil, red visor. Mara Rook is your Vanguard. Last Stand restores health and keeps it coming for eight seconds. Use it before you go down."],
 [2,13,9,"Echo, teal visor. Tess Vale is your Pathfinder. Field Medicine treats nearby friendlies. Move a leader within six metres of a fallen enemy and hit Search. Four slots. Pack what you can."],
 [3,10,15,"My call is Muster. Two Ground Forces at rank one, two more per rank, ten at rank five. Base cooldown is three minutes."],
 [3,16,23,"A leader earns twenty XP per kill and eighty for a successful extraction. Every hundred earns a level. The first five levels set skill strength."],
 [3,14,22,"Five targets. Five missions each. Twenty-five landings if we get it right. H is the hunt, M is the mission. Select a soldier, open Hunt and hit Locate."],
 [0,16,12,"Mission one is reconnaissance. Move a conscious Dropnaut within nine metres of the marker. On mission two, eliminate the marked officer."],
 [1,17,12,"Mission three is a hold. Keep someone conscious within nine metres of the uplink for twenty seconds. Leave the area and the timer resets."],
 [2,16,13,"Mission four takes out the second in command. On mission five we face the leader. Watch the interrogation for the next lead. The Choir is our last stop."],
 [3,16,24,"When the objective says Extract, bring every squad home. Partial lifts do not advance the hunt. Open Campaign under Politics on the planet screen. Deploy the next mission for one credit."],
 [3,18,14,"Three Kestrels land in a triangle when clear. Follow your ramp orders. Kites go first. If we divert, move to the blue pickup marker. Open Hunt and use Locate LZ."],
 [0,14,18,"At the start of Hunt Two, find Astrid Dahl. Do not fire. Move an Alpha leader within eight metres and right-click her, or use Hunt and Talk."],
 [2,20,25,"Frontier Compact and Colonial Authority are our allies. Don’t order an attack on their troops. You’ll lose that alliance for good."],
 [0,23,34,"Bulwark runs the ship. Request replacements here, or open Air for airstrikes and orbital fire. Use Extract to bring us home. Ground command is yours."]
 ];
 const panel=document.createElement('section'),bar=document.createElement('aside'),style=document.createElement('style');
 panel.id='dhPanel';bar.id='dhBrief';
 style.textContent=`
 .m-crew.dhCrew{max-height:clamp(180px,36vh,340px)!important;overflow-y:auto!important;display:block!important;scrollbar-color:#d8ad56 #151b20}
 .dhCrew .dz-row{min-height:40px;margin-bottom:3px}
 .dhArt{background-repeat:no-repeat!important;image-rendering:pixelated!important}
 .dhArt>.dz-art__c,.dhArt>.dz-art__i{opacity:0!important}
 canvas.dhArt{filter:none!important}
 #dhBrief{position:fixed;z-index:1100;color:#e5edf0;background:#121b22f5;border:1px solid #54616a;border-top:2px solid #d9a74c;box-shadow:0 8px 40px #0009;padding:12px;font:14px/1.4 system-ui;pointer-events:auto;text-align:left}
 #dhCampaign{position:fixed;z-index:21;display:flex;flex-direction:column;gap:4px;justify-content:center;align-items:center;background:#151f27;color:#cbd5dc;font:700 11px var(--font-head,system-ui);cursor:pointer;border:none;border-top:1px solid #45525b}
 #dhCampaign[hidden]{display:none}
 #dhCampaign:hover,#dhCampaign[aria-expanded=true]{color:#efc265;background:#323132;box-shadow:inset 2px 0 #edbc57}
 body:has(#dhCampaign:not([hidden])) #viewpanel .vp-rail{padding-bottom:58px;box-sizing:border-box}
 #dhPanel[data-orbit]:not([hidden]){display:block;position:fixed;z-index:21;overflow:auto;overscroll-behavior:contain;padding:12px;background:#1b252d;color:#d6e1e5;font-size:13px;border-left:1px solid #465461;pointer-events:auto}
 #dhPanel[data-orbit] h3{font:700 21px var(--font-head,system-ui);margin:7px 0 12px}
 #dhPanel .dh-step{padding:7px 8px;color:#9aa8b0;border-bottom:1px solid #35424a}
 #dhPanel .dh-step[data-status=now]{border-left:2px solid #e2ac50;background:#333132;color:#f6c86e}
 #dhPanel .dh-step[data-status=done]{color:#74b8ac}
 #dhPanel[data-orbit] button[data-dh=launch]{width:100%;padding:9px;background:#edbd64;color:#151b20;font-weight:700;margin:9px 0}
 #dhPanel{position:static;display:none;box-sizing:border-box;min-width:0;max-width:100%;flex:none;line-height:1.35;font-size:var(--fs-small,12px);color:var(--t1,#d8e3e7);overflow-wrap:anywhere}
 #card .dz-scroll.dh-open>#dhPanel:not([hidden]),#viewpanel .vp-body>#dhPanel:not([hidden]){display:block}
 #viewpanel .vp-body>#dhPanel{padding:var(--sp-3,9px);border-bottom:1px solid var(--bezel,#43545c)}
 #dhPanel .dh-line{display:flex;gap:4px;align-items:center;justify-content:space-between;flex-wrap:wrap}
 #dhPanel .dh-team{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}
 #dhPanel .dh-team button{padding:2px;margin:0;min-width:0}
 #dhPanel .dh-team button[aria-pressed=true]{border-color:var(--accent,#d9a74c)}
 #dhPanel button{cursor:pointer;font:inherit;font-weight:600;color:inherit;padding:4px 6px;min-height:25px;margin:2px 2px 2px 0;border:1px solid var(--bezel,#465660);background:linear-gradient(#30404a,#202b33)}
 #dhPanel strong{font:600 var(--fs-small,12px) var(--font-head,system-ui);color:var(--accent,#d9a74c);letter-spacing:.04em}
 #dhPanel small{font-size:var(--fs-fine,11px)}
 #dhBrief{bottom:10%;left:50%;transform:translateX(-50%);width:min(790px,90vw);padding:18px;font-size:17px}
 #dhBrief strong{font:700 14px Consolas,monospace;letter-spacing:1.3px;color:#e5b557}
 #dhBrief button{font:700 12px system-ui;padding:6px 9px;margin:3px 3px 3px 0;border:1px solid #596873;background:#293944;color:white;cursor:pointer}
 #dhBrief button:hover,#dhPanel button:hover{background:#d9a74c;color:black}
 #dhPanel button:disabled{opacity:.5;cursor:default}
 #dhPanel hr{border:0;border-bottom:1px solid #4b575e}
 .dh-slots{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin:3px 0}
 #dhPanel .dh-empty{display:grid;place-items:center;color:#647781;border:1px dashed #40545e;margin:3px 3px 3px 0;height:44px}
 #card .dz-scroll.dh-open>:not(#dhPanel){display:none!important}
 #card .dz-tabs.dh-active [data-dz-tab].is-active{color:var(--t2,#a4adb2);background:transparent;box-shadow:none;border-bottom-color:transparent}
 #card .dz-tabs .dh-tab.is-active{color:var(--accent,#d9a74c)}
 #dhBrief p{margin:8px 0}#dhPanel small{color:#bed4dc}
 #dhQuick{position:fixed;z-index:var(--z-hud,20);display:flex;flex-direction:column-reverse;box-sizing:border-box;background:var(--gm-2,#192229);border:1px solid var(--bezel,#48545c);border-radius:10px;overflow:hidden;box-shadow:0 2px 6px #0006;color:var(--t1,#e0e9ee);font:var(--fs-small,12px)/1.35 var(--font-body,system-ui);pointer-events:auto}
 #dhQuick .dh-line{display:flex;align-items:center;justify-content:space-between;gap:4px}
 #dhQuick .dh-quick-body{padding:8px;overflow-y:auto;overscroll-behavior:contain}
 #dhQuick button,#dhPanel button{border-radius:7px}
 #dhQuick button{font:inherit;font-weight:600;color:inherit;border:1px solid var(--bezel,#495861);background:linear-gradient(#303c45,#1b242a);padding:4px 6px;margin:2px 0;cursor:pointer}
 #dhQuick .dh-fold{display:flex;align-items:center;justify-content:space-between;gap:5px;flex:none;width:100%;height:var(--dh-h);margin:0;padding:0 8px 0 4px;font-family:var(--font-head,system-ui);letter-spacing:.06em;border:none}
 #dhQuick .dh-fold .dhArt{border-radius:5px}
 #dhQuick small{color:var(--t2,#b5c4cb);font-size:var(--fs-fine,11px)}
 #dhQuick button:hover:not(:disabled){background:#394954;border-color:var(--accent,#e6b75b)}
 #dhQuick button:disabled{opacity:.55;cursor:default}
 #dhQuick .dh-empty{display:grid;place-items:center;color:#718590;border:1px dashed #44565f;border-radius:7px;margin:2px 0}
 #dhQuick .dh-slots button span{width:32px!important;height:32px!important}
 #dhPanel .dh-empty{border-radius:7px}
 #dhQuick[hidden],#dhPanel[hidden],#dhBrief[hidden]{display:none!important}
 `;
 panel.hidden=bar.hidden=true;
 function mount(){if(document.body&&!bar.isConnected){document.head.append(style);document.body.append(bar)}}
 function artStyle(k){
   const idx=k===8?0:k;
   return 'background-image:url("'+api.url+'portraits/'+(k===8?'ward':'crew')+'.png")!important;background-size:'+(k===8?'100% 100%':'400% 200%')+'!important;background-position:'+((idx%4)*100/3)+'% '+(idx>=4?100:0)+'%!important;';
 }
 function face(k,size){return '<span class="dhArt" style=\'display:inline-block;vertical-align:middle;width:'+size+'px;height:'+size+'px;'+artStyle(k)+'\'></span>'}
 function paint(c,k){
   const box=c.closest('.dz-art')||c;
   if(box.dataset.dhIcon===String(k))return;
   box.dataset.dhIcon=k;box.classList.add('dhArt');
   if(box===c&&c.tagName==='CANVAS'){
     // Opaque game canvases need the portrait above the bitmap.
     const old=c.parentElement?.classList.contains('dhWrap')?c.parentElement:null;
     const wrap=old||document.createElement('span');
     if(!old){wrap.className='dhWrap dhArt';wrap.style.cssText='display:inline-grid;vertical-align:middle;flex:none';c.before(wrap);wrap.append(c);c.style.opacity='0'}
     wrap.style.cssText+=';'+artStyle(k);
   }else box.style.cssText+=';'+artStyle(k);
 }
 const kits={corp:'+20 supply',pilgrim:'1 regen gel per hero',merc:'+40 XP per hero',refugee:'1 medkit per hero'};
 const balance={recruit:[2,18,15],veteran:[3,12,20],ironclad:[4,8,25]};
 function settings(){
   const toggle=$('#nc-perma');
   if(!toggle)return;
   if(toggle.getAttribute('aria-checked')==='false'){toggle.click();return}
   toggle.disabled=true;toggle.style.opacity='1';
   const label=toggle.querySelector('small');
   if(label&&label.textContent!=='Locked on • Squad deaths are permanent')label.textContent='Locked on • Squad deaths are permanent';
   const ties=$('#nc-ties');if(!ties)return;
   const choice=type=>$('[data-act^="'+type+':"][aria-pressed="true"]')?.dataset.act.split(':')[1];
   const origin=choice('story')||'corp',difficulty=choice('preset')||'veteran';
   const b=balance[difficulty]||balance.veteran;
   const sig=origin+difficulty;if(ties.dataset.dh===sig)return;
   ties.dataset.dh=sig;
   ties.style.cssText='display:block;white-space:normal;line-height:1.5;font-size:12px;color:#b8cad2';
   ties.innerHTML='<strong style="color:#efbd62">STARTING KIT &nbsp; '+kits[origin]+'</strong><br>Allied with Colonial Authority and Frontier Compact';
   let desc=$('#dh-rules');
   if(!desc){desc=document.createElement('div');desc.id='dh-rules';$('.m-ncres')?.after(desc)}
   desc.style.cssText='font:12px/1.45 system-ui;margin-top:8px;white-space:normal;color:#cfdbdf';
   desc.textContent='Hunt reward +'+b[1]+' supply • Replacement '+b[2]+' • Final escort '+(4*b[0])+' troops. Founding heroes recover from combat wounds before the finale.';
   for(const button of document.querySelectorAll('[data-act^="story:"]')){
     const text=kits[button.dataset.act.split(':')[1]];
     if(text){button.removeAttribute('data-tip');button.title=text;button.setAttribute('aria-description',text)}
   }
 }
 function briefingPosition(){
   const rect=$('#buildbar')?.getBoundingClientRect?.();
   const bottom=rect?.height>0&&rect.top>innerHeight*.32?innerHeight-rect.top+18:Math.round(innerHeight*.26);
   bar.style.bottom=Math.min(Math.round(innerHeight*.55),bottom)+'px';
   bar.style.maxHeight=Math.max(115,innerHeight-bottom-30)+'px';bar.style.overflowY='auto';
 }
 // Independent, compact selected-leader controls. Never attach to the roster or replace its contents.
 let mini=null,expanded=false,miniId=null,miniHTML='';
 function hideQuick(){
   if(mini)mini.hidden=true;
   miniId=null;expanded=false;
 }
 function quickCard(g){
   const u=g.selected?.length===1?g.selected[0]:null;
   const h=hero(g,u),rail=$('#buildbar [data-cat="production"]');
   if(!h||!ground(g,u)||!rail||D()?.tr||$('#casPanel:not(.hidden)')?.offsetHeight||$('dialog[open], [aria-modal="true"]:not([hidden])')){hideQuick();return}
   const r=rail.getBoundingClientRect();
   if(!r.width||!r.height){hideQuick();return}
   const top=rail.closest('.hud-dock__top')?.getBoundingClientRect()||r;
   const edge=$('#buildbar .hud-dock__side')?.getBoundingClientRect();
   const block=$('#buildbar')?.getBoundingClientRect()||top;
   const gapLeft=Math.max(top.right,r.right)+7;
   const right=Math.min(edge?.width?edge.left-7:block.right-8,innerWidth-12);
   const available=right-gapLeft;
   const width=Math.min(244,Math.max(176,available));
   const x=available>=176?gapLeft:Math.min(Math.max(block.left,r.right-width),innerWidth-width-12);
   const bottom=available>=176?Math.min(top.bottom-2,r.bottom):Math.min(top.top,block.top)-6;
   const height=Math.min(34,Math.max(26,r.height));
   if(x<0||bottom<height+12){hideQuick();return}
   if(!mini){
     mini=document.createElement('aside');mini.id='dhQuick';mini.hidden=true;document.body.append(mini);
     for(const event of ['pointerdown','mousedown','mouseup','contextmenu','wheel'])mini.addEventListener(event,e=>e.stopPropagation());
     mini.onclick=e=>{
       e.stopPropagation();const a=e.target.closest('button')?.dataset.dh;
       if(!a||game.selected?.length!==1||game.selected[0].id!==miniId)return;
       if(a==='fold')expanded=!expanded;
       else {choice=miniId;command(a)}
       quickCard(game);
     };
   }
   if(miniId!==u.id){miniId=u.id;inspect=-1;discard=false}
   const k=h.kind,cd=Math.max(0,Math.ceil(h.ready-g.time));
   const count=state(g).drops.filter(b=>b.site===g.site?.id&&near(b,u.pos)<=6).length;
   const icon=k===3?8:k;
   let html='<button class="dh-fold" data-dh="fold" aria-expanded="'+expanded+'" title="'+(expanded?'Minimize':'Open')+' hero card">'+face(icon,height-6)+'<b style="color:'+colors[k]+'">'+calls[k].toUpperCase()+'</b><small>LV '+level(h)+'</small><span aria-hidden="true">'+(expanded?'⌄':'⌃')+'</span></button>';
   if(expanded){
     html+='<div class="dh-quick-body"><div class="dh-line"><b>'+names[k]+'</b><small>'+h.xp%100+'/100 XP</small></div><div class="dh-line">'+btn('skill',skill[k]+' '+rank(h)+(cd?' · '+cd+'s':''),u.downed||cd>0)+btn('search','Search '+count,u.downed||!count)+'</div>'+packHTML(h,g,!u.downed)+'</div>';
   }
   if(html!==miniHTML){mini.innerHTML=html;miniHTML=html}
   mini.style.cssText='left:'+Math.round(x)+'px;bottom:'+Math.round(innerHeight-bottom)+'px;width:'+Math.floor(width)+'px;--dh-h:'+height+'px;max-height:'+Math.floor(bottom-8)+'px';
   mini.hidden=false;
 }
 let dockOpen=false,hostTabs=null,hostScroll=null,hostTab=null,unitKey=null,priorScroll=0;
 function closeDock(clear=true){
   if(clear&&orbitTab)leaveOrbit();
   if(hostScroll?.classList.contains('dh-open')){
     hostScroll.classList.remove('dh-open');
     hostScroll.scrollTop=priorScroll;
   }
   hostTabs?.classList.remove('dh-active');
   hostTab?.classList.remove('is-active');
   hostTab?.setAttribute('aria-selected','false');
   panel.hidden=true;
   if(panel.parentNode)panel.remove();
   if(clear){
     hostTab?.remove();hostTab=hostTabs=hostScroll=null;
     dockOpen=false;unitKey=null;
   }
 }
 function showDock(){
   if(!hostScroll||!hostTabs||!hostTab)return;
   if(!hostScroll.classList.contains('dh-open')){
     priorScroll=hostScroll.scrollTop;
     hostScroll.classList.add('dh-open');hostScroll.scrollTop=0;
   }
   hostTabs.classList.add('dh-active');
   hostTab.classList.add('is-active');hostTab.setAttribute('aria-selected','true');
   if(panel.parentNode!==hostScroll)hostScroll.prepend(panel);
   panel.hidden=false;
 }
 function dock(g){
   const u=g.selected?.length===1?g.selected[0]:null;
   const tabs=$('#card .dz-card .dz-tabs'),scroll=$('#card .dz-card .dz-scroll');
   if(!u||!g.squad.includes(u)||u.dead||!tabs||!scroll){closeDock();return}
   if(unitKey!==u.id){closeDock();unitKey=u.id}
   if(hostTabs!==tabs||hostScroll!==scroll||hostTab?.parentNode!==tabs){
     closeDock(false);hostTab?.remove();hostTabs=tabs;hostScroll=scroll;
     const tab=document.createElement('button');hostTab=tab;
     tab.type='button';tab.className='ui-tab dz-itab dh-tab';tab.title='Hunt';
     tab.setAttribute('role','tab');tab.setAttribute('aria-label','Hunt');tab.setAttribute('aria-selected','false');
     tab.setAttribute('aria-controls','dhPanel');
     tab.innerHTML='<svg class="ui-icon" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M10 0v6m0 8v6M0 10h6m8 0h6"/><circle cx="10" cy="10" r="1"/></svg><span class="dz-itab__l">Hunt</span>';
     tab.onclick=e=>{
       e.stopPropagation();dockOpen=!dockOpen;
       if(dockOpen){showDock();drawPanel(g,state(g))}
       else closeDock(false);
     };
     tabs.append(tab);
   }
   if(dockOpen){showDock();drawPanel(g,state(g))}
 }
 function nativeTab(e){
   if(dockOpen&&e.target.closest?.('#card [data-dz-tab]')){dockOpen=false;closeDock(false)}
 }
 document.addEventListener?.('click',nativeTab,true);
 document.addEventListener?.('keydown',e=>{
   if(expanded&&e.key==='Escape'){e.preventDefault();e.stopPropagation();expanded=false;quickCard(game);return}
   if(dockOpen&&e.key==='Escape'){e.preventDefault();e.stopPropagation();dockOpen=false;closeDock(false)}
 },true);
let orbitTab,orbitOpen=false,orbitKey='',orbitPos='',orbitLast=0;
 function leaveOrbit(){
   if(orbitTab)orbitTab.hidden=true;
   orbitKey='';orbitOpen=false;orbitPos='';
   if(panel.dataset.orbit){delete panel.dataset.orbit;panel.style.cssText='';panel.hidden=true;panel.remove()}
 }
 function orbitMenu(g,s){
   const body=$('#viewpanel .vp-body'),rail=$('#viewpanel .vp-rail');
   if(!s.aboard||s.finished){closeDock();return}
   const main=body?.closest?.('.vp-main')||body;
   if(!main||!rail){
     if(performance.now()-orbitLast>350){if(orbitTab)orbitTab.hidden=true;panel.hidden=true}
     return;
   }
   const r=rail.getBoundingClientRect(),b=main.getBoundingClientRect();
   if(!r.width||!b.width||!b.height){if(orbitTab)orbitTab.hidden=true;panel.hidden=true;return}
   orbitLast=performance.now();
   if(!orbitTab){
     orbitTab=document.createElement('button');orbitTab.id='dhCampaign';orbitTab.type='button';
     orbitTab.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 22V3m0 1 7-2 7 3v10l-7-3-7 2"/></svg><span>CAMPAIGN</span>';
     orbitTab.setAttribute('aria-controls','dhPanel');
     for(const ev of ['mousedown','pointerdown','mouseup'])orbitTab.addEventListener(ev,e=>e.stopPropagation());
     orbitTab.onclick=e=>{e.stopPropagation();orbitOpen=!orbitOpen;orbitMenu(game,state(game))};
     document.body.append(orbitTab);
     document.addEventListener('pointerdown',e=>{
       if(orbitOpen&&!orbitTab.hidden&&e.target.closest?.('#viewpanel .vp-rail button')){orbitOpen=false;panel.hidden=true;orbitTab.setAttribute('aria-expanded','false')}
     },true);
   }
   const key=g.campaign.meta.id+'/'+s.index+'/'+s.op;
   if(orbitKey!==key){orbitKey=key;orbitOpen=true;last=''}
   if(panel.parentNode!==document.body){closeDock(false);document.body.append(panel);panel.dataset.orbit='1'}
   const tail=rail.querySelectorAll?.('.vp-rail__i'),edge=tail?.[tail.length-1]?.getBoundingClientRect?.().bottom;
   const ht=Math.max(40,Math.min(58,r.width*.79)),y=Math.min(r.bottom-ht,Math.max(r.top,edge||r.bottom-ht));
   const layout=[r.left,y,r.width,ht,b.left,b.top,b.width,b.height].map(Math.round).join('/');
   if(layout!==orbitPos){
     orbitPos=layout;
     orbitTab.style.cssText='left:'+r.left+'px;top:'+y+'px;width:'+r.width+'px;height:'+ht+'px;font-size:'+Math.min(12,r.width*.146)+'px';
     panel.style.cssText='left:'+b.left+'px;top:'+b.top+'px;width:'+b.width+'px;height:'+b.height+'px';
   }
   orbitTab.hidden=false;orbitTab.setAttribute('aria-expanded',String(orbitOpen));panel.hidden=!orbitOpen;
   if(!orbitOpen)return;
   const m=mark(s);if(!m)return;
   const num=s.index*5+s.op+1;
   const text=needsIntel(s)?'Find Astrid Dahl. Right-click her with a Drop Leader within 8 m.':orderText(s);
   const rows=['Scout the site','Defeat the officer','Hold the uplink','Defeat the deputy',m[2]].map((v,i)=>'<div class="dh-step" data-status="'+(i===s.op?'now':i<s.op?'done':'later')+'">'+(i<s.op?'✓':'0'+(i+1))+' &nbsp; '+v+'</div>').join('');
   const html='<div class="dh-line"><strong>CAMPAIGN</strong>'+btn('returnSite','Back to site')+'</div><hr><strong>HUNT '+(s.index+1)+' / 5 &nbsp; • &nbsp; MISSION '+num+' / 25</strong><h3>'+m[1]+'</h3>'+rows+'<hr><p>'+text+'</p><div class="dh-line">Landing credits '+s.reserve+'/2 <small>Kestrels '+(s.available??0)+'/3</small></div>'+btn('launch',s.opening?'Preparing landing…':'Deploy Mission '+num+' • 1 credit',s.opening||!s.reserve)+'<hr>'+btn('replace','Replace • '+balance[s.mode][2]+' supply')+'<p>'+msg+'</p>';
   if(last!==html){panel.innerHTML=html;last=html}
 }

 let ac,analyser,output,channel=0,radioOn=true,playing=[],cache=new Map(),lineIndex=-1;
 const comms=['tower_hail_1','tower_grant_1','tower_warn_1','tower_deny_1'];
 function silence(){
   channel++;lineIndex=-1;
   for(const source of playing)try{source.stop()}catch{}
   playing=[];
 }
 function soundReady(){
   if(!globalThis.AudioContext)return false;
   if(!ac){
     ac=new AudioContext();const band=ac.createBiquadFilter();
     band.type='bandpass';band.frequency.value=1320;band.Q.value=.95;
     output=ac.createGain();output.gain.value=.36;analyser=ac.createAnalyser();analyser.fftSize=256;
     band.connect(analyser);analyser.connect(output);output.connect(ac.destination);ac.dhBus=band;
   }
   if(ac.state==='suspended')ac.resume().catch(()=>{});
   return true;
 }
 // Cut up installed nonmusical radio recordings. Never play an intact voice sample.
 async function radioAsset(path,reverse){
   const url=new URL('./assets/sfx/'+path+'.mp3',document.baseURI).href;
   if(!cache.has(url))cache.set(url,fetch(url).then(r=>{
     if(!r.ok)throw Error('Radio asset unavailable');return r.arrayBuffer();
   }).then(bytes=>ac.decodeAudioData(bytes)).then(buf=>{
     if(reverse)for(let n=0;n<buf.numberOfChannels;n++)buf.getChannelData(n).reverse();
     return buf;
   }));
   return cache.get(url);
 }
 async function broadcast(i){
   silence();lineIndex=i;
   if(!radioOn)return;
   const id=channel;
   try{
     if(!soundReady())return;
     const [key,a,b]=await Promise.all([
       radioAsset('ui/radio_key_'+(1+i%4),false),
       radioAsset('voice/radio/'+comms[i%4],true),
       radioAsset('voice/radio/'+comms[(i+1)%4],true)
     ]);
     if(id!==channel||bar.hidden)return;
     const start=ac.currentTime+.035;
     const span=Math.min(10,Math.max(4,(film-performance.now())/1000-.42));
     const splice=(clip,t,offset,duration,rate,gain)=>{
       const node=ac.createBufferSource(),vol=ac.createGain();
       node.buffer=clip;node.playbackRate.value=rate;
       const when=start+t,end=when+duration;
       vol.gain.setValueAtTime(0,when);
       vol.gain.linearRampToValueAtTime(gain,when+.009);
       vol.gain.setValueAtTime(gain,end-.016);
       vol.gain.linearRampToValueAtTime(0,end);
       node.connect(vol);vol.connect(ac.dhBus);playing.push(node);
       node.start(when,offset,duration*rate);
     };
     splice(key,0,0,Math.min(.23,key.duration),1,.38);
     let t=.16,n=0;
     while(t<span-.24){
       const clip=(n+i)%3?a:b;
       const length=.078+((17*n+11*i)%7)*.014;
       const rate=.78+((n*3+i)%5)*.045;
       const pos=clip.duration*(.12+((n*37+i*13)%61)/100);
       splice(clip,t,Math.min(pos,Math.max(0,clip.duration-length*rate)),length,rate,.85);
       if(n%5===1)splice(key,t,0,.11,.72,.10);
       t+=length-.008;n++;
       if(n%4===0)t+=.08;
       if(n%11===0)t+=.32;
     }
     splice(key,span-.18,0,.17,.86,.28);
   }catch(e){api.warn('Briefing radio: '+e.message)}
 }
 function meter(){
   const c=$('#dhSignal');if(!c||!analyser||bar.hidden)return;
   const ctx=c.getContext('2d'),buf=new Uint8Array(256);
   analyser.getByteTimeDomainData(buf);ctx.clearRect(0,0,160,28);
   ctx.strokeStyle=radioOn?'#7ad9ca':'#566575';ctx.lineWidth=1.65;ctx.beginPath();
   for(let n=0;n<160;n++){const y=14+Math.max(-13,Math.min(13,(buf[n]-128)*.63));ctx.lineTo(n,y)}
   ctx.stroke();
 }
 document.addEventListener?.('pointerdown',()=>{if(!bar.hidden&&radioOn)soundReady()},true);
 function roster(){
   settings();
   const list=$('.m-crew');
   if(list&&!list.classList.contains('dhCrew')){
     const rows=[...list.querySelectorAll('.dz-row')];
     if(rows.length===6){
       list.classList.add('dhCrew');
       const newRows=roles.map((r,i)=>{
         const row=rows[base.indexOf(r)].cloneNode(true),nm=row.querySelector('.dz-nm'),sub=nm.querySelector('small');
         nm.textContent=extra[i];nm.append(sub);const key='c:'+extra[i]+':'+r;
         row.querySelector('[data-portrait]').dataset.portrait=key;
         const box=row.querySelector('[data-portrait-art]');if(box)box.dataset.portraitArt=key;
         return row;
       });
       const ordered=[rows[0],...newRows.slice(0,3),...rows.slice(1),...newRows.slice(3)];
       ordered.forEach((row,i)=>{
         if(i<4){const sub=row.querySelector('small'),nm=row.querySelector('.dz-nm');nm.textContent=names[i]+' “'+calls[i]+'”';nm.append(sub);sub.textContent=types[i]+' · '+skill[i]+' / LV 1';sub.style.color=colors[i]}
         const c=row.querySelector('canvas[data-portrait]');if(c)paint(c,i<4?(i===3?8:i):art[c.dataset.portrait.split(':').at(-1)]??7);
       });
       list.replaceChildren(...ordered);
       const label=list.parentElement.querySelector('span');if(label&&!list.contains(label))label.textContent='YOUR DROPNAUTS  /  22   •   4 HEROES';
     }
   }
   if(!state(game)?.active)return;
   for(const c of document.querySelectorAll('canvas[data-portrait],canvas[data-lo-pt]')){
     if(c.closest('.m-crew'))continue;
     const key=c.dataset.portrait||'u'+c.dataset.loPt;
     const u=game.squad.find(x=>'u'+x.id===key);
     if(u){const k=hero(game,u)?.kind;paint(c,k==null?art[u.role]??7:k===3?8:k)}
     else if(key.startsWith('c:'))paint(c,art[key.split(':').at(-1)]??0);
   }
 }
 function leaders(){return game.squad.filter(u=>u.role==='leader'&&!u.dead)}
 function chosen(){const a=leaders();return a.find(u=>u.id===choice)||a.find(u=>ground(game,u))||a[0]}
 const btn=(a,t,off=false)=>'<button data-dh="'+a+'" '+(off?'disabled':'')+'>'+t+'</button>';
 function drawPanel(g,s){
   const u=chosen(),h=hero(g,u),k=h?.kind,cd=h?Math.max(0,Math.ceil(h.ready-g.time)):0;
   let html=targetText(g,s,u);
   {
     html+='<div class="dh-team">'+leaders().map(v=>{const i=hero(g,v).kind;return '<button type="button" data-dh="pick'+v.id+'" title="'+calls[i]+'" aria-label="'+calls[i]+'" aria-pressed="'+(v===u)+'">'+face(i===3?8:i,30)+'</button>'}).join('')+'</div>';
     if(h){
       const usable=ground(g,u)&&!u.downed,range=s.drops.filter(b=>b.site===g.site?.id&&near(b,u.pos)<=6).length;
       html+='<strong style="color:'+colors[k]+'">'+calls[k]+'  /  LV '+level(h)+'</strong><br>'+String(u.name).replace(/[<>&]/g,'')+' • '+h.xp%100+'/100 XP<br>';
       html+=btn('skill',skill[k]+' '+rank(h)+(k===3?' • '+2*rank(h)+' troops':'')+(cd?' / '+cd+'s':''),!!cd||!usable);
       html+='<hr><small>PACK '+h.bag.length+'/4</small> '+btn('search','Search ('+range+')',!usable||!range);
       html+=packHTML(h,g,usable);
     }
     html+='<hr><strong>MSV BULWARK / AUTO</strong><br>'+btn('replace','Replace • '+balance[s.mode][2]+' supply')+btn('air','Air / Orbital')+btn('guide','Briefing')+'<div><small>'+msg+'</small></div>';
   }
   if(last!==html){panel.innerHTML=html;last=html}
 }
 function command(a){
   const g=game,s=state(g),u=chosen(),h=hero(g,u);
   if(a.startsWith('item')){inspect=+a.slice(4);discard=false}
   else if(a==='discard'&&h?.bag[inspect]){if(discard){h.bag.splice(inspect,1);inspect=-1;discard=false;passives(g,u,h,0)}else discard=true}
   else if(a==='returnSite'){orbitOpen=false;panel.hidden=true}
   else if(a==='findLZ'){const p=flights.get(g)?.pad,r=D().views.tactical?.rig;if(p&&r){r.x=r.xTarget=p.x;r.z=r.zTarget=p.z}}
   else if(a==='launch')launch(g,s);
   else if(a==='talk')talk(g,s);else if(a==='locate'){const v=person(g,s),r=D().views.tactical?.rig;if(v&&r){r.x=r.xTarget=v.pos.x;r.z=r.zTarget=v.pos.z}}
   else if(a==='guide'&&!s.finished){s.tutorial=0;film=0}
   else if(a==='replace'&&!s.finished)replace(g,s);
   else if(a==='air'){
     const air=$('[data-cmd="air"]');if(air)air.click();else{$('#buildbar [data-cat="actions"]')?.click();setTimeout(()=>{const b=$('[data-cmd="air"]');if(b)b.click();else tell('Open Actions → Air in the ground toolbar.')},150)}
   }else if(a.startsWith('pick')){
     const v=leaders().find(v=>String(v.id)===a.slice(4));if(v){choice=v.id;inspect=-1;discard=false;if(ground(g,v))g.select?.([v])}
   }else if(h&&ground(g,u)&&!u.downed){
     if(a==='skill')power(g,u,h);
     if(a==='search')search(g,u,h);
     if(a.startsWith('use'))useGear(g,u,h,+a.slice(3));
   }
   if(!panel.hidden){if(D()?.active?.name==='tactical')drawPanel(g,s);else orbitMenu(g,s)}
 }
 for(const box of [panel,bar])for(const event of ['pointerdown','mousedown','mouseup','wheel','contextmenu'])box.addEventListener(event,e=>e.stopPropagation());
 panel.onclick=e=>{e.stopPropagation();const a=e.target.closest('button')?.dataset.dh;if(a)command(a)};
 function advance(skip){silence();const s=state(game);s.tutorial=skip?scenes.length:s.tutorial+1;film=0;bar.hidden=true}
 bar.onclick=e=>{e.stopPropagation();const a=e.target.closest('button')?.dataset.dh;if(state(game)?.dialog){if(a==='intel'||a==='skipIntel')nextIntel(game,state(game),a==='skipIntel');return}if(a==='radio'){radioOn=!radioOn;e.target.textContent=radioOn?'Radio on':'Radio muted';if(!radioOn)silence();else broadcast(state(game).tutorial);return}if(a==='close'){bar.hidden=true;return}if(a)advance(a==='skip')};
 function cinematic(g,d,s){
   const i=s.tutorial,scene=scenes[i],now=performance.now();
   if(!scene)return;
   const [k,start,end,line]=scene;
   if(!film||bar.hidden){film=now+Math.max(7800,line.length*64);
     briefingPosition();bar.innerHTML='<div style="float:left;margin:0 18px 6px 0">'+face(8,96)+'</div><strong>MARSHAL GIDEON WARD &nbsp; / &nbsp; '+(i+1)+' OF '+scenes.length+'</strong> <canvas style="vertical-align:middle;width:105px;height:24px" width="160" height="28" id="dhSignal"></canvas><p>'+line+'</p>'+btn('next',i===scenes.length-1?'Take command':'Next')+btn('skip','Skip briefing')+btn('radio',radioOn?'Radio on':'Radio muted');
     bar.hidden=false;broadcast(i);
   }
   const t=Math.min(1,Math.max(0,1-(film-now)/Math.max(7800,line.length*64))),v=d.views.tactical,r=v?.rig;
   const subject=leaders().find(u=>hero(g,u).kind===k&&ground(g,u))||g.squad.find(u=>ground(g,u));
   if(subject&&r){
     const p=subject.pos;v.glide=null;
     for(const [key,value] of Object.entries({x:p.x,z:p.z,zoom:start+(end-start)*t*t*(3-2*t),yaw:.48+.29*i+t*.28})){
       r[key]=value;if(key+'Target' in r)r[key+'Target']=value;
     }
   }
   if(t>=1)advance(false);
 }
 // Ship upkeep is driven by campaign time, even away from the tactical map.
 function upkeep(c,dt,g){
   const s=state(g),ship=c?.ship;
   if(!s?.active||!ship||!(dt>0)||!(ship.hull>0))return;
   reserveFuel(g,s);fleet(g,s);ties(c,s);coalition(c,s);s.clock=(s.clock||0)+dt;
   if(s.clock>=30){
     s.clock%=30;
     if(ship.hull<100)ship.hull=Math.min(100,ship.hull+2);

   }
 }
 api.registerSystem({name:'bulwark',campaignUpdate:upkeep});
 const guarded=new WeakSet();
 function autopilot(d,g){
   if(guarded.has(d))return;guarded.add(d);
   const go=d.go;
   d.go=function(layer,...args){
     if(layer==='ship'&&state(g)?.active&&!state(g).ending&&!state(g).finished&&!g.campaign.ship?.crippled){
       layer=g.partyDown?.()?'tactical':'planet';
     }
     return go.call(this,layer,...args);
   };
 }
 let selectedId;
 // Animate the game camera every display frame while briefing.
 function animate(){
   const d=D(),s=state(game);
   if(s?.interview&&d?.game===game&&curtain&&!globalThis.__menus?.title){try{interview(game,s)}catch(e){api.warn(String(e))}}
   if(s?.ending&&d?.game===game&&curtain){try{ending(game,s)}catch(e){api.warn(String(e))}}
   if(bar.hidden&&lineIndex>=0)silence();
   if(!bar.hidden)meter();
   if(!bar.hidden&&!s?.ending&&!s?.finished&&s?.active&&d?.game===game&&d.active?.name==='tactical'&&!d.tr&&!d.paused&&s.tutorial<scenes.length){
     try{cinematic(game,d,s)}catch(err){bar.hidden=true;api.warn(String(err))}
   }
   requestAnimationFrame(animate);
 }
 requestAnimationFrame(animate);
 // Reapply only when the game replaces its title or restores its text.
 function brandMenu(){
   for(const word of document.querySelectorAll('.m-rail > .m-word:not(.small), .m-gate > .m-word:not(.small)')){
     const logo=word.querySelector('.m-logo'),tag=word.querySelector('.m-tag');
     if(!logo||!tag)continue;
     if(logo.textContent!=='DROPHEROES'||!logo.dataset.dhTitle){
       logo.innerHTML='<span style="color:#fff0ce">DROP</span><span style="color:#eab44e">HEROES</span>';
       logo.dataset.dhTitle='1';
       logo.setAttribute('aria-label','DropHeroes');
       logo.style.letterSpacing='.021em';
       logo.style.fontSize='min(6.6vw, var(--fs-display))';
       logo.style.width='max-content';
     }
     const line='MSV BULWARK · FIVE HUNTS / 25 MISSIONS';
     if(tag.textContent!==line){
       tag.textContent=line;
       tag.style.fontSize='min(.88vw, var(--fs-h4))';
       tag.style.letterSpacing='.28em';
     }
     const stripe=word.querySelector('.m-haz');
     if(logo.offsetWidth&&stripe){
       const width=logo.offsetWidth+'px';
       if(stripe.style.width!==width)stripe.style.width=width;
     }
   }
 }
 function frame(){
   brandMenu();
   mount();roster();
   const g=game,d=D(),s=state(g);
   tracker(g,s,s?.active&&d?.game===g&&g.site&&d?.active?.name==="tactical"&&!globalThis.__menus?.title);
   if(!s?.active||!d||d.game!==g||globalThis.__menus?.title||s.ending||s.finished||s.tutorial<scenes.length||d.active?.name!=='tactical'||!g.site)hideQuick();
   if(!s?.active||!d||d.game!==g||globalThis.__menus?.title){if(s?.interview&&curtain)dropStage();closeDock();bar.hidden=true;return}
   if(s.interview){closeDock();hideQuick();silence();interview(g,s);return}
   if(s.ending){closeDock();if(lineIndex>=0)silence();ending(g,s);return}
   autopilot(d,g);landing(g,d,s);
   const live=d.active?.name==='tactical'&&g.site&&g.squad.some(u=>ground(g,u));
   if(s.finished){closeDock();return}
   if(!live){hideQuick();if(s.aboard&&!s.opening&&d.active?.name==='tactical'&&!d.tr&&!d.queue?.length)d.go('planet');if(!s.opening&&d.active?.name==='ship'&&!d.tr&&!d.queue?.length&&!g.campaign.ship?.crippled)d.go('planet');bar.hidden=true;
     if(d.active?.name==='planet'||d.active?.name==='ship')orbitMenu(g,s);else closeDock();
     return}
   const id=g.selected?.length===1&&g.selected[0]?.role==='leader'?g.selected[0].id:null;
   if(id!=null&&id!==selectedId){choice=id;inspect=-1;discard=false;}selectedId=id;
   if(!s.finished&&s.tutorial<scenes.length){closeDock();if(!d.tr&&!d.paused)cinematic(g,d,s);briefingPosition();return}
   if(s.dialog){closeDock();hideQuick();exchange(g,s,d);return}
   bar.hidden=true;dock(g);quickCard(g);
 }
 let error='';
 setInterval(()=>{try{frame()}catch(e){if(error!==e.message){error=e.message;api.warn('Heroes UI '+e.stack)}}},100);
}


