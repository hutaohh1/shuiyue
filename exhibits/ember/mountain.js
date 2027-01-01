(function(){
  'use strict';
  const {sin,PI}=Math;
  const unit=k=>Math.max(0,Math.min(k,1));
  const ease=k=>unit(k)**2*(3-2*unit(k));
  const fract=k=>k-Math.floor(k);
  const moves=mountainCels['mountain-moves'],gear=mountainCels['mountain-gear'];
  const gold='255,172,63',jade='134,255,228';

  function fx(r,id,x,y,w,h,alpha,face=1,angle=0){
    if(alpha<=.004||w<1||h<1)return;
    r.c.save();r.c.globalAlpha*=unit(alpha);
    r.mountainCel(id,x,y,h,face,w,angle);
    r.c.restore();
  }
  function chain(r,x1,y1,x2,y2,slack=0,size=10){
    const count=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/(size*7.4)));
    let x=x1,y=y1;
    for(let i=1;i<=count;i++){
      const k=i/count,dx=x1+(x2-x1)*k-x,dy=y1+(y2-y1)*k+4*slack*k*(1-k)-y;
      const c=r.c;
      c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
      const span=Math.hypot(dx,dy);
      r.mountainCel('chain',span*.5,size*.5,size,1,span+3);
      c.restore();
      x+=dx;y+=dy;
    }
  }
  function bracket(r,g,x,y){
    const mine=g.room==='S06',tower=g.room==='T08',slope=g.room==='S03';
    const pin=tower?312:mine?901:slope?405:428;
    const sign=pin>x?-1:1;
    const hookX=x+(g.boss?37:0),hookY=y-170;
    const w=Math.abs(hookX-pin)*1.34;
    r.mountainCel('hook',pin+sign*w*.411,hookY+17,48,sign,w);
    if(g.boss)chain(r,hookX,hookY,x,hookY+3,6,5);
    if(g.task.key==='E'&&g.task.x===x)r.glow(x,hookY,28,gold,.26);
  }

  // The burn reaches the real hit limits from the first frame. A second,
  // denser trail converges as the enemy commits to the strike.
  function warning(r,g,x,y,w,k,kind,face=1,style=0){
    const wind=unit(k),locked=wind>.43;
    const hot=locked?.83+.17*ease((wind-.62)/.38):.63;
    const bird=kind==='wing',soil=kind==='burrow',stone=kind==='stone';
    const id=bird?'feathers':soil||stone?'dirt':'crack';
    r.glow(x,y,w*.59,'255,84,18',.23+.23*wind,Math.min(.21,38/w));
    fx(r,id,x,y+5,w,12+14*wind,hot,face);
    if(id!=='crack')fx(r,'crack',x,y+4,w,12+6*wind,hot*.88);
    for(const sign of [-1,1]){
      const edge=x+sign*w*.46;
      r.glow(edge,y,18+wind*7,gold,hot,.43);
      if(!g.lowMotion){
        const d=sign*w*.43*(1-ease((wind-.12)/.88));
        fx(r,style===1?'arc':'crack',x+d,y+3,w*.23,9+10*wind,wind*.86,sign);
      }
    }
    if(g.lowMotion||!locked)return;
    if(soil||stone)chips(r,x,y,w*.83,wind,style===2?33:17);
    else if(!bird)r.embers(x,y,Math.min(49,w*.32),wind,11,'#ffbd6b');
  }
  function chips(r,x,y,w,k,h){
    for(let i=0;i<8;i++){
      const u=unit((k-.23-.035*(i%4))/.63);
      const z=4*u*(1-u),s=3+fract(i*.62)*6;
      if(z>0)fx(r,'rock',x+w*((i+.37)/8-.5),y-z*h*(.4+fract(i*.87)),s,s,z,.5+i%2,u*4+i);
    }
  }
  function impact(r,e,k,still){
    const {x,y,h,style,kind}=e,w=e.r*2,face=-(e.face||-1);
    const metal=kind==='tower'||kind==='lock',bird=kind==='wing',dig=kind==='burrow';
    const out=1-(1-unit(k*2.6))**3,fade=(1-k)**1.7;
    const low=style===1,high=style===2;
    const plume=bird?'feathers':dig?'soil':metal?'sparks':'shards';
    const height=(low?55:high?143:h+24)*(e.heavy?1.15:1);
    if(still){
      fx(r,plume,x,y+4,w,height*.48,fade,face);return;
    }
    fx(r,plume,x,y+5,w*(.6+.49*out),height*(.22+.8*out),fade,face);
    if(bird||metal&&style!==2){
      const v=low?13:high?height*.39:30;
      fx(r,bird?'talons':'arc',x+face*w*(.25-.39*out),y+3-v*(1-out),w*.98,height*(low?.82:.92),fade,face);
    }
    if(dig||!bird&&!metal)chips(r,x,y,w*1.18,.3+k*.74,height*.83);
    if(high&&metal)fx(r,'blaze',x,y+4,w*.9,height*(1-.3*k),fade*.85,face);
    for(const d of [-1,1])fx(r,'dust',x+w*d*.4*out,y+5,w*.58,32+19*out,.77*fade,d);
  }
  // Register the sternum, not the outline: the position of the wing tips
  // changes much faster than the body or the encounter's target point.
  const chest=[[83,139],[92,131],[105,115],[104,95],[109,70],[105,74],[90,73],[92,69],
    [92,120],[83,102],[82,130],[107,116],[112,71],[119,78],[111,94],[96,102]];
  const flap=[0,1,2,3,4,5,6,7,6,5,3,2,1];
  function raven(r,n,x,y,face){
    const [,,w,h]=moves['wing'+n],z=.414;
    r.tile('mountain-moves','wing'+n,x+face*(w*.5-chest[n][0])*z,y+(h-chest[n][1])*z,h*z,face);
  }
  function animal(r,n,x,y,face){
    const [,,w,h]=moves['wild'+n],z=n>=8?.437:.438;
    const pivot=[161,172,160,151,92,177,126,160,151,123,112,191,183,142,126,118][n];
    r.tile('mountain-moves','wild'+n,x+face*(w/2-pivot)*z,y+1,h*z,face);
  }
  const waist=[119,133,235,177,96,146,246,176,120,159,98,136];
  function brass(r,n,x,y,face,heavy){
    const [,,w,h]=gear['brass'+n],z=heavy?.865:.544;
    r.mountainCel('brass'+n,x+face*(w/2-waist[n])*z,y+1,h*z,face);
    return h*z;
  }
  function march(r,d,x,y,face,heavy){
    const a=actionSheets['puppet-charge'],n=Math.floor(fract(d/(heavy?236:155))*a.count);
    const f=a.frames[n],z=(heavy?1.6:1.02)*a.scale;
    r.mountainCel('march'+n,x+face*(f.w/2-f.anchor)*z,y-f.lift*z,f.h*z,face);
  }
  function foe(r,g){
    const {x,y}=g.task,f=g.fight,state=f?.state||'chase',clock=f?.clock||0;
    const kind=f?.kind||g.task.foe||({S03:'wing',S05:'wing',S06:'burrow',S01:'stone'}[g.room]||'lock');
    const face=-(f?.face||Math.sign(g.player.x-x)||-1),style=f?.style||0;
    const warm=state==='wind',hit=state==='hit',rest=state==='rest',chase=state==='chase';
    const wind=warm?unit(f.progress):0,t=g.lowMotion?0:g.roomTime;
    const bird=kind==='wing',dig=kind==='burrow',metal=kind==='tower'||kind==='lock';
    const reaction=f?.reaction,age=reaction?g.roomTime-reaction.at:Infinity;
    const recoil=state==='recoil',span=reaction?.strong?.36:.24;
    const stunned=recoil||g.foeStun>0||age<span&&!hit&&(!warm||wind<.76);
    const phase=unit(recoil?clock/.46:age/span);
    const push=stunned&&!g.lowMotion&&!recoil?(reaction?.dir||face)*sin(PI*phase)*(metal?9:16):0;
    const commit=ease((wind-.74)/.26),load=ease(wind/.68)*(1-commit);
    let dx=g.lowMotion?0:face*(load*12-commit*10-(hit?10*(1-ease(clock/.18)):0));
    if(stunned)dx=push;
    const base=f?.zone?.y??y,alt=f?.altitude??y-113;
    if(bird){
      const deck=g.solids().filter(s=>x>=s.x&&x<=s.x+s.w&&s.y>alt)
        .sort((a,b)=>Math.abs(a.y-base)-Math.abs(b.y-base))[0];
      if(deck)r.shadow(x,deck.y,49,.4);
    }else r.shadow(x+dx,y,g.heavy?103:69,.64);
    if(!g.foeStun&&(warm||hit)){
      const zone=f.zone;
      warning(r,g,zone.x,zone.y,zone.r*2,f.progress,kind,face,style);
    }
    if(bird){
      let n=flap[Math.floor(fract(t/.61)*flap.length)];
      if(warm)n=[8,9,10,style===1?12:11][Number(wind>.31)+Number(wind>.64)+Number(wind>.91)];
      if(hit)n=style===0?11:style===1?12:13;
      if(rest&&clock<.29)n=clock<.11?13:15;
      if(stunned)n=phase<.68?14:15;
      const rise=g.lowMotion?0:stunned?13*sin(PI*phase):chase?6*sin(t*10.3):13*load;
      raven(r,n,x+dx,alt-rise,face);
      return;
    }
    if(metal){
      if(chase&&f?.distance>0&&!stunned){
        march(r,f.distance,x,y,face,g.heavy);
        return;
      }
      let n=0;
      if(warm)n=[[0,1,1,2],[4,4,5,6],[0,8,8,9]][style][Number(wind>.18)+Number(wind>.56)+Number(wind>.93)];
      if(hit)n=[clock<.09?2:3,6,9][style];
      if(rest)n=clock<.25?[3,7,9][style]:clock<.58?11:0;
      if(stunned)n=phase<.54?10:11;
      const h=brass(r,n,x+dx,y,face,g.heavy);
      if(g.heavy&&g.openGuard)r.flare(x+dx-face*12,y-h*.53,35,jade,.68);
      if(recoil)fx(r,'sparks',f.from,y-23,146,94,1-phase,face);
      return;
    }
    if(chase&&!stunned){
      const speed=(f?.distance||0)/(dig?87:117);
      r.motion(dig?'burrow-strike':'ridge-strike',(Math.floor(fract(speed)*8)+.5)/16,x,y,face);
      if(!g.lowMotion&&speed>0)fx(r,'dust',x+face*58,y+3,93,18+5*sin(t*11),.52,face);
    }else{
      const poses=dig?[[8,9,10,11],[8,9,12,12],[9,10,10,11]]:[[0,3,2,1],[0,4,4,5],[3,0,3,1]];
      let n=poses[style][Number(wind>.31)+Number(wind>.63)+Number(wind>.87)];
      if(hit)n=dig?(clock<.09&&style!==1?11:12):style===1?5:clock<.11?1:2;
      if(rest)n=dig?(clock<.23?13:8):clock<.23?3:0;
      if(stunned)n=(dig?8:0)+(phase<.61?6:7);
      const lift=g.lowMotion?0:stunned?8*sin(PI*phase):style===1?0:
        (style===2?30:16)*(hit?1-ease(clock/.13):commit);
      animal(r,n,x+dx,y-lift,face);
    }
    if(dig)fx(r,'dirt',x,y+7,139,15+8*load,.89,face);
  }
  function retreat(r,e,u){
    const face=-e.face,away=e.x+face*18*sin(PI*u);
    if(e.kind==='wing'){
      raven(r,u<.28?14:flap[Math.floor(fract((u-.28)*1.43)*flap.length)],
        away+face*63*ease(u),e.altitude-143*ease(u),u<.28?face:-face);
    }else if(e.kind==='burrow'){
      const k=ease((u-.22)/.78);
      r.c.save();r.c.translate(away,e.y);r.c.scale(1-.29*k,1-.84*k);
      animal(r,u<.27?14:15,0,0,face);r.c.restore();
      fx(r,'soil',away,e.y+4,163,17+53*sin(PI*u),.86);
    }else if(e.kind==='stone'){
      if(u<.35)animal(r,u<.19?6:7,away,e.y-9*sin(u/.35*PI),face);
      else{
        const d=99*ease((u-.35)/.65);
        r.motion('ridge-strike',fract(d/117)*.5,e.x+face*(16+d),e.y,-face);
      }
    }else{
      brass(r,u<.27?10:11,away,e.y,face,e.heavy);
      fx(r,'sparks',away,e.y,134,74,1-u);
    }
  }
  // During a contact cel the torso keeps travelling. Shear only the lower
  // leg, keeping the painted hoof fixed at the sampled world-space print.
  function planted(r,image,[u,v,w,h],x,y,z,correction){
    const c=r.c,leg=Math.round(h*.27),top=h-leg;
    c.save();c.translate(x-w*z/2,y-h*z);
    c.drawImage(r.images[image],u,v,w,top,0,0,w*z,top*z+.4);
    c.translate(0,top*z);c.transform(1,0,correction/(leg*z),1,0,0);
    c.drawImage(r.images[image],u,v+top,w,leg,0,0,w*z,leg*z);
    c.restore();
  }
  // Distance at the keyed pose, sprite index and clearance. In particular
  // 164+126 and 230+60 are the same front print; 277-51 and 293-67 the rear.
  const gallop=[[0,12,0],[44,13,6],[84,14,20],[124,15,32],[164,8,0],[230,9,0],[277,11,0],[293,10,0],[330,12,0]];
  const charge=[[0,0,0],[23,1,0],[48,2,0],[69,3,5],[95,4,12],[117,5,24],[143,6,19],
    [170,7,0],[212,8,0],[261,9,0],[285,10,0],[306,11,0],[327,12,0]];
  function stride(r,x,y,free){
    const d=free?(x-865)%330:1014-x,keys=free?gallop:charge;
    const [center,n,rise]=keys.find(([at],i)=>!keys[i+1]||d<(at+keys[i+1][0])/2);
    const f=actionSheets['beast-run'].frames[n];
    const box=free?moves['ox'+n]:[f.x,f.y,f.w,f.h],z=free?1.27:actionSheets['beast-run'].scale*.635;
    const correction=rise?0:(free?1:-1)*(center-d);
    r.shadow(x,y,free?171:204,.78-rise*.011);
    planted(r,free?'mountain-moves':'beast-run',box,x,y-rise,z,correction);
    return box[3]*z+rise;
  }
  function print(r,x,y,age,face){
    if(age<0||age>1.36)return;
    const u=unit(age/.53);
    r.shadow(x,y,18,.6*(1-ease((age-.7)/.64)));
    fx(r,'dust',x+face*52*u,y+5,72+84*u,19+28*u,.91*(1-u),face);
  }
  function depart(r,g){
    const t=g.timer,x=g.oxX,y=522,still=g.lowMotion;
    const fall=still?1:ease(t/.29),rebound=still?0:sin(PI*unit((t-.29)/.19));
    const base=478-181*(1-fall)-8*rebound;
    r.shadow(966,478,124,.8);
    r.mountainCel('kiln',891+75*fall,base,127,1,258,.11*(1-fall));
    if(!still){
      print(r,986,475,t-.29,1);print(r,878,475,t-.29,-1);
      print(r,812,y,t-1.26,-1);
      for(const d of [18,164,275,494,605]){
        const at=2.46+(d<81.9?Math.sqrt(.72*d/455):.18+d/455);
        print(r,865+d+(d===18?-45:d%330===164?126:-49),y,t-at,-1);
      }
    }
    if(x>=1490)return;
    if(t<1.04){
      const n=[0,.09,.16,.24,.48,.58,.69,.78,.87,.96].findLastIndex(v=>t>=v);
      r.shadow(x,y,179,.8);
      r.motion('beast-free',(n+.5)/16,x,y,1,.806);
    }else if(t<2.46){
      const turn=[[1.04,0],[1.26,1],[1.52,2],[1.68,3],[1.82,6],[1.98,4],[2.11,5],[2.22,3,-1],[2.32,7]];
      const [,n,face=1]=turn.findLast(([at])=>t>=at);
      const [,,w,h]=moves['ox'+n];
      r.shadow(x,y,w*.6,.8);
      r.tile('mountain-moves','ox'+n,x,y,h*1.27,face);
    }else stride(r,x,y,true);
  }
  function rig(r,g,h){
    const high=g.step===8,open=g.kilnOpen,y=high?411:474;
    const anchor=g.oxX+73,strap=522-h*.59;
    const slack=open?39:high?9:27;
    r.shadow(415,522,76,.72);
    r.mountainCel('winch',415,524,57,1,139);
    chain(r,441,493,676,y,high?12:24);
    chain(r,676,y,anchor,strap,slack);
    if(high)r.mountainCel('winch',650,445,61,1,141);
    else r.mountainCel('lever',673,522,74);
    r.mountainCel('buckle',676,y+14,30,1,43);
    r.mountainCel('buckle',anchor,strap+13,29,1,39);
    r.flare(676,y,open?46:28,open?jade:gold,open?.88:.48);
  }
  function kilnAttack(r,g,a){
    const {x,w,y,h,k,name}=a,end=x+w,mid=x+w*.5,floor=y+h;
    const roll=name==='滚火砖',sweep=name==='岩甲横扫',fire=name==='窑火喷涌',tiles=name==='飞瓦';
    if(k>1.48&&!roll)return;
    const wind=unit(k),after=unit((k-1)/.43),fade=1-after;
    if(g.step===8){
      const pull=ease((wind-.36)/.64),slack=(1-pull)*32+after*17;
      const c=r.c;c.save();c.globalAlpha*=fade;
      chain(r,x,y+11,end,y+11,slack,g.lowMotion?12:9+5*pull);
      fx(r,'sparks',end,y+19,57,44,pull);
      for(let i=0;i<4;i++)r.glow(x+w*(i+.5)/4,y+11,79,gold,.16+.48*pull,.19);
      c.restore();
      return;
    }
    if(roll){
      const angle=g.lowMotion?0:-Math.max(0,k-1)*8;
      r.shadow(mid,floor,35,.75);r.glow(mid,floor-21,64,gold,.41+.44*wind);
      fx(r,'blaze',mid+32,floor,105,34,wind*.88);
      r.c.save();r.c.translate(mid,floor-22);r.c.rotate(angle);
      r.mountainCel('brick',0,17,34,1,50);r.c.restore();
      return;
    }
    if(k<1)warning(r,g,mid,floor,w,k,tiles?'stone':'kiln',1,sweep?1:0);
    if(g.waiting)return;
    if(tiles){
      for(let i=0;i<5;i++){
        const dx=x+24+i*46,dy=floor-(282+i%3*54)*(1-wind**3);
        fx(r,'tile',dx,dy,38,23,fade*ease(wind/.2),1,(1-wind)*(-4+i*2));
        if(k>=1)fx(r,'dust',dx,floor,80,51,fade);
      }
    }else if(fire){
      const span=w*(.13+.87*ease((wind-.45)/.55));
      fx(r,'blaze',end-span*.5,floor,span,h*(.4+.6*wind),fade*wind);
      r.glow(end-39,410,119,gold,wind*fade);
    }else{
      const p=ease((k-.72)/.28),height=sweep?72:51;
      fx(r,sweep?'armor':'dirt',end-w*p*.5,floor+4,w*p,height*(.54+.46*p),fade);
      if(k>=1){
        for(let j=0;j<4;j++){
          const u=unit(after*(1.26+j*.12)),z=sin(Math.sqrt(u)*PI);
          fx(r,sweep?'shards':'soil',x+w*(j+.5)/4-32*u,floor+5,w*.39,25+z*(sweep?62:44),1-u);
        }
      }
    }
  }
  function beast(r,g){
    if(g.step===9)return depart(r,g);
    const t=g.lowMotion?0:r.time,x=g.oxX,y=522,a=g.kilnStrike;
    const run=g.waiting&&g.elapsed>0||g.stunned&&g.timer<.38;
    const stomp=a&&(a.name==='裂地重踏'||a.name==='连续震踏');
    let h;
    if(g.stunned||g.step===8)r.ledge(g);
    if(run){
      h=stride(r,x,y,false);
      if(!g.lowMotion)for(const d of [0,170,285])print(r,1014-d+(d===0?111:d===170?-181:-66),y,(1014-x-d)/355,1);
    }else{
      r.shadow(x,y,205,.84);
      if(stomp){
        const k=a.k<=1?.658*a.k:.658+.342*unit((a.k-1)/(a.name==='连续震踏'?.32:.52));
        h=r.motion('beast-turn',r.timed('beast-turn',k),x,y,1,.635);
      }else{
        const lunge=a?.name==='岩甲横扫'||a?.name==='窑火喷涌';
        const lean=lunge?sin(PI*ease((a.k-.49)/.9)):0;
        const phase=g.waiting?unit(g.timer/g.windup):g.stunned?.5:.41+.09*sin(t*3);
        r.c.save();r.c.translate(x,y);r.c.transform(1,0,.13*lean,1-.05*lean,-x-.13*lean*y,-y+.05*lean*y);
        h=r.motion('beast-load',phase,x,y,1,.635)*(1-.05*lean);
        r.c.restore();
      }
    }
    const chimney=x+24+(stomp?31*unit((h-330)/75):0);
    r.flame(chimney,y-h+17,62,4,1.9);
    if(!g.lowMotion)r.embers(chimney,y-h+10,65,t,18,'#ffad46',.62);
    if(g.step>=6)rig(r,g,h);
    else if(g.stunned){
      const ax=g.task.x,ay=g.task.y-54;
      chain(r,ax,ay,x-51,335,25,9);
      r.mountainCel('buckle',ax,ay+12,30,1,46);
      r.flare(ax,ay,44,gold,.7+.1*sin(t*7));
    }else{
      for(let i=0;i<9;i++)r.line([[707-i,505+4*i],[704-i,510+4*i]],'#efe2bd',2.5+i%3,.75);
      if(g.ready)r.flare(705,519,84,gold,1);
    }
    if(a)kilnAttack(r,g,a);
  }
  window.YuMountain={fx,chain,bracket,warning,impact,foe,retreat,beast};
})();
