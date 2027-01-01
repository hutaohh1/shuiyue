(function(){
  'use strict';
  const {sin,cos,PI}=Math;
  const unit=v=>Math.max(0,Math.min(1,v));
  const ease=v=>unit(v)**2*(3-2*unit(v));
  const fract=v=>v-Math.floor(v);
  const cel=(r,id,...args)=>r.tile('river-cels',id,...args);
  function wave(r,n,x,y,w,h,alpha,dir=1){
    if(alpha<.005||h<1)return;
    const c=r.c;
    c.save();c.globalAlpha*=unit(alpha);
    cel(r,'wave'+n,x,y,h,dir,w);
    c.restore();
  }
  // A breaker grows at the head of the current, overturns, then leaves a
  // slower-moving foamy trail. Each band has its own speed and wavelength.
  function breaker(r,x,y,width,h,p,dir,alpha,still=false){
    const lift=sin(p*PI),curl=ease((p-.15)/.34),crash=ease((p-.49)/.18),wash=ease((p-.68)/.3);
    const a=alpha*ease(p/.21)*(1-ease((p-.75)/.25));
    const crest=x+dir*width*(.53*(p-.5)+.06*crash-.27*wash);
    const floor=y-18*lift+26*wash;
    wave(r,0,crest-dir*width*.1,floor,width,h*(.36+.51*lift),a*(1-curl),dir);
    wave(r,1,crest,floor,width*(.97-.16*curl),h*(.5+.68*lift),a*curl*(1-crash),dir);
    wave(r,2,crest+dir*width*.045,floor,width*(.83+.26*wash),h*(1.18-.77*wash),a*crash*(1-wash),dir);
    wave(r,3,crest+dir*width*.08,floor,width*(.82+.28*wash),h*(.38+.36*wash),a*crash,dir);
    if(!still&&p>.47&&p<.81){
      const k=(p-.47)/.34;
      spray(r,crest+dir*width*.13,floor-h*(.84-.47*k),width*.24,h*.46,k*1.6,a*sin(PI*k),dir);
    }
  }
  function spray(r,x,y,radius,h,t,alpha,dir){
    if(alpha<.03)return;
    const c=r.c;
    c.save();c.fillStyle='#e0f6ff';
    for(let i=0;i<29;i++){
      const k=fract(t+i*.382),s=fract(i*.7148+.15),z=.53+s*1.38;
      const dx=dir*radius*((.26+.74*s)*k-.46+fract(i*.327)*.54);
      const dy=4*k*(1-k)*h*(.24+.76*fract(i*.638));
      c.globalAlpha=alpha*sin(PI*k)*(.48+.49*s);
      c.beginPath();c.ellipse(x+dx,y-dy,z*.69,z*(1.06+Math.abs(2*k-1)),dir*(1.57+2.3*(k-.5)),0,2*PI);c.fill();
    }
    c.restore();
  }
  function water(g,t){
    // Impact outlives the lock it breaks. A restored checkpoint has no pending dive.
    const age=g.roomTime-(g.tideImpact?.at??-10);
    const since=g.step<5?0:g.roomTime-(g.releasedAt[4]??-10);
    const wind=g.fight?.state==='wind'?ease((g.fight.progress-.42)/.58):0;
    const surge=g.lowMotion?0:Math.max(wind,1-ease(age/.83));
    const ebb=g.lowMotion?Number(g.step>=5):ease((since-.53)/1.83);
    const level=31*ebb-(1-.48*ebb)*(10*sin(2.22*t)+5*sin(3.63*t))-17*surge;
    return {age,since,surge,ebb,level};
  }
  function braces(r,g){
    for(const [i,x] of [231,1045].entries()){
      const u=2*i-1,k=g.step>i?1:g.step===i?ease(g.progress):0;
      const foot=x-41*u;
      r.shadow(foot,414,39,.83);
      const angle=-.045-.8*k;
      // The sprite origin is bottom centre. Mirror both timbers about the pin.
      cel(r,'beam',foot+u*(cos(angle)*33-sin(angle)*8),402+sin(angle)*33+cos(angle)*8,16,u,69,angle);
      cel(r,'foot',foot,417,23,1,46);
      if(k>0&&k<1)r.glow(foot,400,33,'255,186,93',.53*sin(PI*k));
    }
  }
  function banks(bg){
    const canvas=document.createElement('canvas');
    canvas.width=942;canvas.height=229;
    const c=canvas.getContext('2d');
    const sides=c.createLinearGradient(0,0,942,0);
    for(const [k,a] of [[0,0],[.063,1],[.937,1],[1,0]])sides.addColorStop(k,`rgba(0,0,0,${a})`);
    c.fillStyle=sides;c.fillRect(0,0,942,229);
    c.globalCompositeOperation='destination-in';
    const lintel=c.createLinearGradient(0,6,0,37);
    lintel.addColorStop(0,'transparent');lintel.addColorStop(1,'white');
    c.fillStyle=lintel;c.fillRect(0,0,942,229);
    c.globalCompositeOperation='source-out';
    c.drawImage(bg,-169,-491);
    return canvas;
  }
  function underpass(r,g,bg){
    const c=r.c,t=g.lowMotion?0:r.time;
    braces(r,g);
    if(g.lowMotion)return;
    const {level,surge,ebb}=water(g,t);
    if(r.rapids?.source!==bg)r.rapids={source:bg,banks:banks(bg)};
    c.save();c.beginPath();c.rect(169,491,942,229);c.clip();
    // Displace the painted current locally; the distant valley stays in place.
    for(let x=169;x<1111;x+=3){
      const dx=4*sin(.012*x-2.1*t)+2*sin(.032*x+3.6*t);
      const dy=level*.61+8*sin(.017*x-3.3*t)+3*sin(.042*x+4.7*t);
      c.drawImage(bg,x+dx,497,3,223,x,491,3,262+dy);
    }
    for(let i=0;i<4;i++){
      const p=fract(t*.29+i*.25);
      wave(r,0,-71+p*1390,634+level+16*sin(8*p+t),612,111+surge*27-29*ebb,.84*sin(PI*p),1);
    }
    breaker(r,338,666+level,580,125+15*surge-25*ebb,fract(t*.36+.16),1,.95);
    breaker(r,915,668+level,638,131+16*surge-29*ebb,fract(t*.31+.62),-1,.92);
    c.drawImage(r.rapids.banks,169,491);
    c.restore();
  }
  function chain(r,x1,y1,x2,y2){
    const length=Math.hypot(x2-x1,y2-y1),angle=Math.atan2(y2-y1,x2-x1);
    const c=r.c;
    c.save();c.translate(x1,y1);c.rotate(angle);
    c.beginPath();c.rect(0,-7,length,14);c.clip();
    for(let u=0;u<length;u+=85)cel(r,'chain',u+43,6,12,1,88);
    c.restore();
    for(const [x,y] of [[x1,y1],[x2,y2]])cel(r,'hoop',x,y+10,22,1,22);
  }
  function lock(r,g,x){
    const open=g.activeEnemy&&g.openGuard;
    const k=g.fight?.reaction?unit((g.roomTime-g.fight.reaction.at)/.25):1;
    const y=418+(g.lowMotion?0:4*sin(k*PI));
    r.shadow(x,416,63,.88);
    cel(r,open?'open':'shut',x,y,open?67:75,1,86);
    if(g.activeEnemy)r.glow(x,378,46,open?'103,255,232':'255,149,40',open?.52:.19);
  }
  // Centre, crown height and half-spacing of the brass straps in each cel.
  const shell=[[402,0,59],[400,0,55],[367,0,59],[405,35,56],[337,0,59],[345,0,60]];
  function titan(r,g){
    const f=g.fight,s=g.step,t=g.lowMotion?0:r.time,c=r.c;
    const {age:slam,since,surge,ebb,level}=water(g,t);
    const dive=g.lowMotion?ebb:ease(since/1.66);
    const travel=s<4?0:g.lowMotion?1:ease((g.roomTime-(g.releasedAt[3]??-10))/.75);
    const anchor=s<4?736:473;
    const x=736-263*travel-205*dive;
    const line=581+level;
    if(dive<1){
      const k=f?.state==='wind'?f.progress:0;
      const strike=slam<.39||g.foeStun>0;
      let pose=0;
      if(s===5)pose=since<.16?4:5;
      else if(strike)pose=4;
      else if(k>.17)pose=k<.46?2:k<.64?1:k<.90?3:k<.96?1:0;
      else if(travel>0&&travel<1)pose=2;
      const toss=g.lowMotion?0:sin(PI*unit(slam/.45));
      const top=468+level*.66+167*dive-3*surge+18*toss;
      const [ox,oy,half]=shell[pose],[,,w,h]=riverCels['titan'+pose];
      const scale=.675,tilt=g.lowMotion?0:.03*sin(t*2.04)+.019*surge-.095*toss-.12*dive;
      c.save();c.beginPath();
      c.moveTo(0,0);c.lineTo(1280,0);
      for(let u=1280;u>=0;u-=8)c.lineTo(u,line+7*sin(u*.037-4*t)+3*sin(u*.097+3.5*t));
      c.closePath();c.clip();
      c.translate(x,top);c.rotate(tilt);
      cel(r,'titan'+pose,(w*.5-ox)*scale,(h-oy)*scale,h*scale);
      c.restore();
      if(s<5){
        for(const side of [-1,1]){
          const dx=side*half*scale,dy=62*scale;
          chain(r,anchor+side*31,425,x+dx*cos(tilt)-dy*sin(tilt),top+dx*sin(tilt)+dy*cos(tilt));
        }
        lock(r,g,anchor);
      }
      const wake=1-ease((dive-.54)/.46);
      wave(r,3,x-42,line+35,567,82,.97*wake);
      if(!g.lowMotion){
        for(const side of [-1,1]){
          const k=fract(t*.9+(side<0?.57:0));
          const px=x+side*(104+116*k),rise=sin(PI*k);
          wave(r,2,px,line+28,259,56+rise*(41+48*surge),rise*.88*wake,side);
          spray(r,x+side*147,line-9,114,44+72*surge,t*1.7+side*.3,.66*wake,side);
        }
      }
    }
    if(!g.lowMotion&&since>0&&since<2.1){
      const k=since/2.1;
      breaker(r,379,line+98,616,159,k,-1,1);
      wave(r,3,475+139*k,line+45,270+578*k,81,sin(PI*k),1);
    }
    // At the piers spray comes off the stone as the wave recedes.
    for(const side of [-1,1]){
      const p=fract(t*(side<0?.48:.56)+side*.24);
      const strength=sin(PI*p)**2;
      const base=665+level+12*sin(p*PI*2);
      const edge=640+side*(533+74*p);
      wave(r,2,edge,base,344,72+(54+surge*31)*strength,.82*strength,side);
      if(!g.lowMotion)spray(r,edge,base-73,104,58+47*surge,p*1.44,strength*.85,-side);
    }
    for(let i=0;i<5;i++){
      const p=fract(i*.2+t*.133);
      wave(r,3,-159+p*1610,694+.76*level+19*sin(19*p+t*2),590,126+24*cos(12*p-t*3),.94*sin(PI*p)**.55);
    }
    for(let i=0;i<3;i++){
      const dir=i===2?-1:1;
      const h=[145,139,155][i]+20*surge-34*ebb;
      breaker(r,[140,565,1080][i],760+level*.73,747,h,fract(.54+.37*i+t*(.32+.04*i)),dir,.96,g.lowMotion);
    }
    if(!g.lowMotion&&slam<.9){
      const k=slam/.9,rise=ease(k/.115);
      for(const side of [-1,1]){
        const head=g.tideImpact.x+side*(115+453*k);
        wave(r,2,head,647+36*k,446,75+119*rise-79*k,(1-ease(k))*.93*rise,side);
        spray(r,head,579,132,112,t*2,(1-k)*rise,side);
      }
    }
  }
  function warning(r,g){
    const f=g.fight,{x,y,r:radius,h}=f.zone,k=unit(f.progress);
    const col=f.style===1?'255,64,22':f.locked?'255,146,45':'255,206,119';
    r.glow(x,y,radius*1.15,col,.52+.37*k,.17);
    wave(r,3,x,y+9,radius*2,14+20*k,.74);
    for(const side of [-1,1]){
      const edge=x+side*radius;
      r.glow(edge,y-h*.38,12,col,.84,h/22);
      const crest=g.lowMotion?k:k*(.85+.15*sin(12*r.time));
      wave(r,1,edge-side*radius*.44,y+5,radius*.88,h*(.31+.69*crest),.5+.42*k,side);
      r.glow(edge,y-2,17,col,.91,.31);
      if(!g.lowMotion)spray(r,edge-side*12,y,35,h*.8,r.time*1.75,.8*k,-side);
    }
  }
  function impact(r,e,k,still){
    const {x,y,r:radius,h}=e,move=still?1:1-(1-unit(k*1.6))**3;
    for(const side of [-1,1]){
      const pos=x+side*radius*(.13+.5*move);
      wave(r,2,pos,y+11,radius*1.61,(h+32)*(.63+.68*move),.97*(1-k)**1.5,side);
      wave(r,3,pos,y+9,radius*1.8,55,(1-k)*.86,side);
      if(!still)spray(r,pos,y,radius*.98,h*1.24,k,1-k,side);
    }
  }
  window.YuTide={underpass,titan,warning,impact};
})();
