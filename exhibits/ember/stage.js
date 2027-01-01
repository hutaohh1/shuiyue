(function(){
  'use strict';
  const {sin,cos,PI}=Math,tau=PI*2;
  const unit=x=>Math.max(0,Math.min(x,1));
  const ease=x=>unit(x)**2*(3-2*unit(x));
  const fract=x=>x-Math.floor(x);
  const frames=Object.fromEntries(YuCharacterArt.frames.map(f=>[f.id,f]));
  const actions=YuCharacterArt.animations;
  for(const a of Object.values(actions))a.total=a.durationMs.reduce((u,v)=>u+v,0);
  const tiles={props:propsRects,actors:actorsRects,'river-cels':riverCels,...mountainCels};
  const widths={M01:139,M02:130,M03:125,M11:329,M12:329,M21:250,M22:250,M31:164,M32:164,M41:150,M42:150};
  const origin={
    M01:[8,6,7,15,15,18,18,17,6,7,5,3],
    M02:[2,6,8,10,12,11,11,11,9,8,8,7],
    M03:[0,1,1,1,1,0,0,0,0,0,0,0]
  };
  const cues={
    M01:[0,.09,.15,.21,.26,.31,.37,.44,.54,.62,.72,.87],
    M02:[0,.10,.22,.37,.55,.59,.63,.67,.72,.78,.84,.91],
    M03:[0,.05,.11,.16,.22,.30,.42,.54,.66,.76,.84,.92],
    M11:[0,.13,.23,.30,.39,.49,.60,.71,.80,.86,.91,.96],
    M12:[0,.07,.13,.21,.29,.36,.43,.50,.56,.64,.74,.88]
  };
  const gold='255,170,50', jade='131,235,223';
  const push=[0,8,16,24,28,34,39,44];
  const plant=[0,.035,.065,.1,.134,.168,.205,.245];
  const dash=[0,.019,.04,.06,.081,.106,.143,.174,.201,.226,.25,.273,.298,.322,.346,.373];
  const knock=[0,.04,.078,.11,.143,.17,.229,.265,.318,.369,.412,.452,.495,.531];
  const knockFrames=[0,1,2,3,4,5,4,3,2,13,14,15,17,19];

  class Stage extends MinePainting{
    constructor(canvas,images){
      super(canvas,images);
      this.bursts=[];
      this.time=0;
    }
    tile(group,id,x,y,h,face=1,width,angle=0){
      const c=this.c,[u,v,w,b]=tiles[group][id],d=width||w*h/b;
      c.save();c.translate(x,y);c.scale(face,1);c.rotate(angle);
      c.drawImage(this.images[group],u,v,w,b,-d/2,-h,d,h);c.restore();
    }
    prop(id,...params){this.tile('props',id,...params);}
    mountainCel(id,...params){this.tile('mountain-gear',id,...params);}
    actor(id,...params){this.tile('actors',id,...params);}
    atFeet(x,y,z){
      const c=this.c;
      c.save();
      c.imageSmoothingQuality='high';
      c.transform(z,0,0,z,x*(1-z),y*(1-z));
    }
    body(g,p,x,y,z){
      const slope=g.area.slope;
      if(slope&&p.onGround&&x>slope[0]-67*z&&x<slope[2]+67*z){
        if(!this.ramp){
          const buffer=document.createElement('canvas');
          buffer.width=384;buffer.height=256;
          this.ramp=buffer.getContext('2d');
        }
        this.sceneContext=this.c;
        this.c=this.ramp;
        this.c.clearRect(0,0,384,256);
        this.c.save();this.c.translate(192-x,214-y);
      }
      this.atFeet(x,y,z);
    }
    finishBody(g,x,y,z){
      this.c.restore();
      if(!this.sceneContext)return;
      this.c.restore();
      const image=this.c.canvas,c=this.c=this.sceneContext;
      this.sceneContext=null;
      // Warp only the lower legs. Each boot meets the board under its own
      // column, including when the other foot is still on level ground.
      const split=214-Math.round(58*z),left=Math.round(x)-192,top=Math.round(y)-214;
      c.drawImage(image,0,0,384,split,left,top,384,split);
      for(let i=0;i<384;i++){
        const height=214-split,shift=g.floorY(left+i+.5)-y;
        const bottom=Math.max(12,height+shift);
        c.drawImage(image,i,split,1,height,left+i,top+split,1,bottom);
      }
    }
    footShadow(g,x,y,w,alpha){
      const slope=g.area.slope;
      if(!slope||x+w<=slope[0]||x-w>=slope[2])return this.shadow(x,y,w,alpha);
      const c=this.c;
      for(const [l,r] of [[x-w,slope[0]],[slope[0],slope[2]],[slope[2],x+w]]){
        if(r<=l||r<x-w||l>x+w)continue;
        const m=(g.floorY(r)-g.floorY(l))/(r-l);
        c.save();c.beginPath();c.rect(l,0,r-l,720);c.clip();
        c.transform(1,m,0,1,0,g.floorY(l)-l*m-y);
        this.shadow(x,y,w,alpha);
        c.restore();
      }
    }
    garment(c,id,x,y,w,h,season=this.season){
      if(!season||!dyedRects[id])return;
      const [u,v,tw,th]=dyedRects[id];
      c.drawImage(this.images.dyed,u+(tw+4)*(season-1),v,tw,th,x,y,w,h);
    }
    cast(id,x,y,face=1,clock=0,scale=1){
      const a=actions[id],c=this.c;
      if(a){
        let ms=clock*1000;
        if(a.loop)ms%=a.total;
        let i=0;
        while(i<a.frames.length-1 && ms>=a.durationMs[i])ms-=a.durationMs[i++];
        id=a.frames[i];
      }
      const {rect:[u,v,w,h],pivot:[px,py],displayHeight}=frames[id];
      const f=displayHeight/h*scale;
      c.save();c.translate(x,y);c.scale(face,1);
      c.drawImage(this.images.cast,u,v,w,h,-px*f,-py*f,w*f,h*f);
      this.garment(c,id,-px*f,-py*f,w*f,h*f);
      c.restore();
    }
    pose(c,id,k,x,y,face,size,season=this.season){
      const a=actionSheets[id],n=Math.min(a.count-1,Math.floor(unit(k)*a.count));
      const f=a.frames[n],s=a.scale*size,w=f.w*s,h=f.h*s;
      c.save();c.translate(x,y);c.scale(face,1);
      const left=-f.anchor*s,top=-h-(f.lift||0)*size;
      c.drawImage(this.images[id],f.x,f.y,f.w,f.h,left,top,w,h);
      if(season)this.garment(c,id+n,left,top,w,h,season);
      c.restore();return h;
    }
    motion(id,k,x,y,face=1,size=1,uniform=false){
      const c=this.c;
      if(actionSheets[id])return this.pose(c,id,k,x,y,face,size);
      const n=!uniform && cues[id]?cues[id].findLastIndex(v=>v<=unit(k)):Math.min(11,Math.floor(unit(k)*12));
      const w=widths[id]*size;
      c.save();c.translate(x,y);c.scale(face,1);
      const left=-w/2+(origin[id]?.[n]||0)*size;
      c.drawImage(this.images[id],384*(n%4),384*Math.floor(n/4),384,384,left,-w,w,w);
      if(this.season)this.garment(c,id+n,left,-w,w,w);
      c.restore();
      return w*motionData[id].heights[n]/384;
    }
    timed(id,phase){
      const a=actionSheets[id];
      return (a.beats.findLastIndex(t=>t<=unit(phase))+.5)/a.count;
    }
    walk(id,p,y){
      const a=actionSheets[id],step=a.stride/a.count;
      const frame=(p.stride||0)/(p.cycle||a.stride)*a.count;
      const nearest=Math.round(frame+1e-7),index=nearest%a.count;
      // Shift the entire drawing by the fractional advance since foot contact.
      const dx=a.frames[index].lift?0:(nearest-frame)*step;
      this.motion(id,(index+.5)/a.count,p.x+dx*p.face,y,p.face);
    }
    changePace(p,y,z){
      const m=p.paceChange,d=(p.x-m.x)*p.face/z;
      let index,dx=0;
      if(m.stop){
        index=8+plant.findLastIndex(t=>t<=m.time);
        if(index===8)dx=-d;
      }else{
        index=push.findLastIndex((v,i)=>!i||d>=(push[i-1]+v)/2);
        if(!actionSheets['azhao-pace'].frames[index].lift)dx=push[index]-d;
      }
      this.motion('azhao-pace',(index+.5)/16,p.x+dx*p.face,y,p.face);
    }
    lampPart(n,x,y,angle,px,py,face=1){
      const c=this.c;
      c.save();c.translate(x,y);c.rotate(angle);c.scale(face*129/252,129/252);
      c.drawImage(this.images['art-home-lamp'],164*n,0,164,252,-px,-py,164,252);
      c.restore();
    }
    handoff(g){
      const {end:x,approach}=g.area.home,y=g.area.y,k=g.embrace;
      const reach=g.step===1?ease((g.timer/approach-.12)/.69):g.step?1:0;
      const lean=ease(k/.28),release=unit((k-.25)/.32),drop=release*release;
      const bounce=g.lowMotion?0:sin(PI*unit((k-.57)/.082));
      const base=x+14+7*reach-9*lean-24*drop;
      const angle=-.096-.57*reach-.12*lean-.934*drop+.023*bounce;
      const top=y-2.5;
      const point=(dx,dy)=>[base+(dx*cos(angle)-dy*sin(angle))*129/252,top+(dx*sin(angle)+dy*cos(angle))*129/252];
      const [eyeX,eyeY]=point(58,-236),[handX,handY]=point(24,-145);
      this.lampPart(2,base,top,angle,80,247);
      const swing=g.lowMotion?0:.16*sin(PI*reach*2)+.04*sin(g.timer*3)*(1-drop);
      const roll=ease((release-.71)/.27);
      const turn=swing+.24*drop+1.33*roll-.09*bounce;
      const center=eyeX+4*cos(turn)-22*sin(turn);
      this.shadow(center,y,29,drop*.55);
      this.glow(center,eyeY+4*sin(turn)+22*cos(turn),69,gold,.3);
      this.lampPart(3,eyeX,eyeY,turn,138,11);
      if(g.step===1&&k<.24){
        const rear=handX<x;
        this.lampPart(1,handX,handY,rear?-.24-.46*lean:angle*.41,104,102,rear?-1:1);
      }
    }
    catchHome(g){
      const {end:x}=g.area.home,y=g.area.y,k=g.embrace;
      const a=actionSheets['home-catch'],frame=a.beats.findLastIndex(t=>t<=k);
      this.shadow(x+12,y,61,.78);
      this.motion('home-catch',(frame+.5)/a.count,x,y);
    }
    rescue(g){
      const {x,face}=g.az,y=g.feetY(g.az),t=g.roomTime-g.releasedAt[10],z=g.scaleAt(x);
      const k=unit(t/1.21);
      const frame=Math.round(9*(ease(k/.38)-ease((k-.64)/.36)));
      this.shadow(x+23*face,y,63*z,.68);
      const c=this.c,turn=g.mine.arrivalFace===-face;
      const aside=(turn?.6:0)+(turn?.4:1)*ease(k/.24)-ease((k-.8)/.2);
      const base=16-36*aside,angle=-.12-.53*aside;
      const hookX=base+(58*cos(angle)+236*sin(angle))*129/252;
      const hookY=-2.5+(58*sin(angle)-236*cos(angle))*129/252;
      c.save();c.translate(x,y);c.scale(face*z,z);
      this.lampPart(2,base,-2.5,angle,80,247);
      this.glow(hookX+4,hookY+22,74,gold,.24);
      this.lampPart(3,hookX,hookY,g.lowMotion?0:.16*sin(5*PI*k),138,11);
      c.restore();
      this.motion('home-catch',(frame+.5)/actionSheets['home-catch'].count,x,y,face,z);
    }
    shadow(x,y,w,alpha=.67){
      const c=this.c;
      c.save();c.translate(x,y);c.scale(1,.12);
      const g=c.createRadialGradient(0,0,1,0,0,w);
      g.addColorStop(0,'#070a10');g.addColorStop(.58,'#100f14b8');g.addColorStop(1,'#090d1000');
      c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(-w,-w,2*w,2*w);c.restore();
    }
    wellShadows(g){
      const age=g.mine.echoAge(2);
      if(age<=0)return;
      if(!this.silhouette){
        const mask=document.createElement('canvas');
        mask.width=256;mask.height=208;
        this.silhouette=mask.getContext('2d');
      }
      const c=this.c,b=this.silhouette;
      const lean=g.lowMotion?1:ease(age/.29)*(1-ease((age-.49)/.45));
      for(const p of [g.qiBody,g.az]){
        const qi=p===g.qiBody;
        b.clearRect(0,0,256,208);
        this.pose(b,qi?'qiliang-rest':'azhao-rest',g.lowMotion?0:qi?this.timed('qiliang-rest',fract(this.time/3.6)):fract(this.time/2.4),128,208,p.face,g.scaleAt(p.x));
        b.save();b.globalCompositeOperation='source-in';
        b.fillStyle='#090e19';b.fillRect(0,0,256,208);b.restore();
        c.save();c.translate(p.x,g.feetY(p));
        c.transform(1,0,-.17-.64*lean,-.19,0,0);
        c.globalAlpha=.7*lean;
        c.drawImage(b.canvas,-128,-208);c.restore();
      }
    }
    flare(x,y,r,tint=gold,alpha=1){
      this.glow(x,y,r,tint,alpha);
      this.glow(x,y,r*1.27,tint,alpha,.056);
      this.glow(x,y,r*.071,'255,247,205',alpha,8);
    }
    embers(x,y,r,k=0,n=22,tint='#ffd783',wind=0){
      for(let i=0;i<n;i++){
        const a=i*2.4,p=fract(i*.63+k),dx=(cos(a)+wind)*r,dy=-(.19+fract(i*.371))*r;
        const u=x+dx*p,v=y+dy*p+sin(a+6*p)*3;
        this.line([[u,v],[u+dx*.052,v+dy*.052]],tint,i%4===1?2.3:1.25,sin(p*PI));
      }
    }
    burst(e){
      this.bursts.push({...e,start:this.time});
    }
    ink(tile,x,y,w,h,opacity,angle=0,dir=1){
      if(opacity<=0||!w||!h)return;
      const c=this.c;
      c.save();c.globalAlpha*=unit(opacity);c.globalCompositeOperation='screen';
      c.translate(x,y);c.scale(dir,1);c.rotate(angle);
      c.drawImage(this.images[tile<4?'art-surge':'art-spark'],tile%2*384,Math.floor(tile%4/2)*384,384,384,-w/2,-h/2,w,h);
      c.restore();
    }
    shock(e,k,still){
      if(e.kind==='tide'||e.kind==='river')YuTide.impact(this,e,k,still);
      else YuMountain.impact(this,e,k,still);
    }
    effects(still){
      this.bursts=this.bursts.filter(e=>this.time-e.start<.64);
      for(const e of this.bursts){
        const {x,y,start,type}=e;
        const k=unit((this.time-start)/.64),r=1-(1-k)**3,cool=type==='stepLight';
        if(type==='impact'){this.shock(e,k,still);continue;}
        const col=cool||type==='parry'?'#ccfffb':'#ffdf92';
        if(still){this.ring(x,y,37,26,col,1-k,2.5);continue;}
        if(type==='guard'||type==='parry'){
          const perfect=type==='parry',d=(perfect?142:97)*(.46+.54*r);
          this.ink(5,x,y,d,d,(1-k)**(perfect?1.4:3),.66*r);
          if(perfect)this.ink(4,x,y,d*1.61,d,.74*(1-k),-.3);
          this.ink(7,x,y,161,158,(1-k)**5);
          continue;
        }
        if(type==='strike'){
          const d=(e.power?229:148)*(.54+.46*r);
          this.ink(7,x,y,d,d,(1-k)**3);
          if(e.stroke===1)this.ink(1,x+e.dir*48*r,y,192*r,86,(1-k)**2,.13,e.dir);
          if(e.stroke===2)this.ink(4,x+e.dir*17*r,y-55*r,142,211*r,(1-k)**2,-.98,e.dir);
          if(e.power)this.ink(4,x,y,d,d*.89,1-r,-.49,e.dir);
        }
        this.ink(3,x,y,138*r,cool?58*r:138*r,.82*(1-k)**2,k*1.7);
        this.ink(1,x,y,155*r,112*r,(1-k)**3,-.7+1.9*k);
        this.flare(x,y,92,cool?jade:gold,.76*(1-k)**4);
        for(let i=0;i<34;i++){
          const a=i*2.399,dx=cos(a)*(44+fract(i*.429)*98),dy=sin(a)*(37+fract(i*.743)*76);
          const u=x+dx*r,v=y+dy*r+83*k*k;
          this.line([[u,v],[u+dx*.19*(1-k),v+dy*.19*(1-k)]],col,1+i%3,1-k);
        }
        for(let i=0;i<3;i++){
          const d=Math.max(0,r-.15*i);
          this.ring(x,y,d*115,d*(cool?21:87),col,1-r,3-i,.68+i*2+k,3+i*2+k);
        }
      }
    }
    villagers(g){
      const s=g.step,t=g.lowMotion?0:this.time,rt=g.roomTime,z=g.personScale;
      const since=n=>s<=n?0:rt-(g.releasedAt[n]??-100);
      const knock=k=>[0,0,1,8,9,10,10,9,8,11,11,12,12,13,14,15,15,0][Math.floor(fract(k/2.16)*18)]/16;
      if(g.area.chapter!==2){
        const resident=(id,x,y=g.area.y,distance=null,dir=-1)=>{
          if(x< -70||x>1350)return;
          const size=g.scaleAt(x);
          const moving=distance!==null,walk=id+'_walk';
          const pace=id==='old_man'?78:id==='child'?88:110;
          const clock=moving?distance/(size*pace)*actions[walk].total/1000:0;
          this.shadow(x,y,34*size,.5);
          this.cast(moving?walk:id,x,y,dir,clock,moving?size:size*(1+sin(2*t+x*.02)*.006));
        };
        if(g.area.npc&&g.area.chapter===4){
          const [id,base]=g.area.npc;
          const jobs={F01:[209,644,447,169],F02:[267,843,449,320],F03:[371,768,288,974],
            F04:[339,875,519,175],F05:[280,867,587,181],F07:[261,869,389,281],
            F08:[195,463,320,138],F09:[108,889,489,293],F10:[1070,586,947,325]};
          const route=jobs[g.room],phase=g.patrol.clock%4;
          const from=route?.[(phase+3)%4]??base,to=route?.[phase]??base;
          const dx=to-from,duration=Math.abs(dx)/(id==='child'?102:78);
          const u=g.lowMotion||!duration?1:unit((rt-.4)/duration);
          resident(id,from+dx*u,g.area.y,u>0&&u<1?Math.abs(dx)*u:null,dx>0?1:-1);
        }else if(g.area.npc)resident(...g.area.npc);
        if(g.room==='R01'&&s>=2)resident('child',126,g.area.y,null,1);
        if(g.room==='R02'&&s<3)resident('child',945);
        if(g.room==='R13'){
          const walk=unit(since(0)/4.3),run=unit(since(1)/1.25);
          const d=336*walk,child=207*run,x=397+d;
          const tread=g.area.platforms.find(a=>a.y<479&&x>=a.x&&x<a.x+a.w);
          resident('old_man',x,tread?.y??479,walk>0&&walk<1?d:null,1);
          const drop=unit((child-60)/87),ground=drop>=1?479:369;
          if(drop>0&&drop<1){
            this.shadow(964+child,479,27*z,.37);
            this.cast('child_walk',964+child,369+110*drop*drop-25*sin(PI*drop),1,.49,z);
          }else resident('child',964+child,ground,run>0&&run<1?child:null,1);
        }
        if(g.room==='R14'){resident('old_man',1098);resident('child',984);}
        if(g.room==='R21')resident('grain_keeper',870);
        if(g.room==='T04')for(const [i,id] of ['old_man','boat_hand','child'].entries()){
          const distance=Math.max(0,since(i)-.22)*[117,169,192][i];
          const x=[392,725,948][i]-distance;
          resident(id,x,539-(i%2)*7,distance||null);
        }
        if(g.room==='T07'){
          for(const [i,id] of ['child','old_man','teacher','tea_woman'].entries()){
            const x=g.escort+(-310+i*74)*z;
            if(x< -48*z)continue;
            const y=g.area.y-(i%2)*6*z;
            this.shadow(x,y,32*z,.45);
            const walk=id+'_walk',clock=(g.escort/z+i*27)/108*actions[walk].total/1000;
            this.cast(g.marching?walk:id,x,y,1,clock,z);
          }
        }
        if(g.room==='T11'){
          const u=ease(rt/1.43),leave=since(1)*171;
          resident('boat_hand',196+112*u-leave,554,leave||u<1?112*u+leave:null,leave?-1:1);
          if(s>=2&&s<4)resident(g.record.aid==='boat'?'ferryman':'tea_woman',1144);
          if(s>=3){this.shadow(815,554,35*z);this.actor('A06_0',815,554,129*z,-1);}
        }
        if(g.area.handover){
          resident(g.record.grain==='fast'?'ferryman':'grain_keeper',398);
          const {elder,take,duration}=g.area.handover,k=unit(g.shiftTime/take);
          this.shadow(elder,g.area.y,38*z,.5);
          this.motion('elder',this.timed('elder',g.shiftTime/duration),elder,g.area.y,1,z);
          // The pole is painted into the receiving pose from cel five onwards.
          if(k<cues.M02[4]){
            const reach=ease((k-.25)/.30),base=1068-45*reach,angle=-.325+.36*reach;
            const eyeX=base+(58*cos(angle)+236*sin(angle))*129/252;
            const eyeY=g.area.y-2+(58*sin(angle)-236*cos(angle))*129/252;
            this.lampPart(2,base,g.area.y-2,angle,80,247);
            this.glow(eyeX+4,eyeY+20,65,gold,.23);
            this.lampPart(3,eyeX,eyeY,g.lowMotion?0:.039*sin(t*3)-.19*sin(PI*reach),138,11);
          }
        }
        return;
      }
      const npc=(n,x,y,h=122,face=1)=>{
        this.shadow(x,y,35*z,.49);this.actor('A06_'+n,x,y,(h+sin(t*2+n)*.75)*z,face);
      };
      switch(g.room){
        case 'S01':
          this.shadow(447,485,40*z);this.cast('ferryman',447,485,1,t,.89*z);
          {
            const k=unit(since(3)/2.72),x=936-409*k,y=511-26*k;
            this.shadow(x,y,35*z);
            const clock=409*k/(108*z)*actions.boat_hand_walk.total/1000;
            this.cast(k>0&&k<1?'boat_hand_walk':'boat_hand',x,y,-1,clock,(.95-.06*k)*z);
          }
          break;
        case 'S02':npc(3,373,515,118);break;
        case 'S03':npc(2,1100,425);break;
        case 'S04':if(s===9)npc(0,140,453,101,1);break;
        case 'S05':if(s>=3)npc(1,1103,389,115);break;
        case 'S06':if(s>2)npc(2,1161,631);break;
        case 'S07':npc(2,900,504);break;
        case 'S08':if(s>=7)npc(1,167,522);break;
        case 'S09':if(s>=11)npc(2,1185,502);break;
        case 'S10':npc(1,224,524,118,-1);break;
        case 'S11':npc(0,364,543);npc(1,1057,545,117);break;
        case 'S12':npc(0,945,538);break;
        case 'S13':npc(0,330,579);break;
        case 'S15':npc(0,1062,515);break;
        case 'S16':npc(0,994,567);break;
      }
      if(g.room==='S10' || g.room==='S14'){
        const wall=g.room==='S10';
        let x=wall?521:323,y=wall?524:449;
        let motion='deer-tap',phase=knock(g.lowMotion?0:rt);
        if(wall && s>0){
          const dt=rt-g.leapStart,flight=unit((dt-.13)/.61),walk=unit((dt-1.06)/1.35);
          x+=342*flight+260*walk;
          y-=67*ease(flight)+89*4*flight*(1-flight);
          if(dt<1.06){motion='deer-vault';phase=this.timed(motion,dt/1.06);}
          else if(walk<1){motion='deer-walk';phase=fract(walk*2);}
          else{motion='deer-look';phase=this.timed(motion,g.lowMotion?.6:fract((dt-2.41)/2.65));}
        }else if(!wall){
          const walk=unit(rt/2.17);
          x+=257*walk;
          if(walk<1){motion='deer-walk';phase=fract(walk*2);}
          else if(rt<4.33)phase=knock(g.lowMotion?0:rt-2.17);
          else{motion='deer-look';phase=this.timed(motion,g.lowMotion?.6:fract((rt-4.33)/2.65));}
        }
        const floor=wall?(x<645?524:x<683?495:x<719?475:457):449;
        this.shadow(x,floor,65,.53-.34*unit((floor-y)/99));
        this.motion(motion,phase,x,y,1,.94);
        if(motion==='deer-tap'&&!g.lowMotion&&phase===11/16)this.glow(x+33,y,34,jade,.21,.18);
      }
    }
    beast(g){YuMountain.beast(this,g);}
    foe(g){
      const kind=g.task.foe;
      if(kind!=='river'&&kind!=='tide')return YuMountain.foe(this,g);
      const f=g.fight;
      if(!g.foeStun&&f?.zone&&(f.state==='wind'||g.attacking))YuTide.warning(this,g);
      if(kind==='river')this.riverBeast(g,f?.face||Math.sign(g.player.x-g.task.x)||-1);
    }
    riverBeast(g,face){
      const {x,y}=g.task,f=g.fight,style=f?.style||0;
      const reaction=f?.reaction,age=reaction?g.roomTime-reaction.at:Infinity;
      const flinch=reaction?.strong?.34:.23;
      let n=Math.floor((f?.distance||0)/34)%4,reach=0,lift=n===2?7:0;
      // A flinch can interrupt the preparation, but never obscure the locked attack.
      if(age<flinch&&f.state!=='hit'&&!(f.state==='wind'&&f.progress>.77&&!g.foeStun)){
        const k=unit(age/flinch);
        n=[13,12,14,15][Math.min(3,Math.floor(4*k))];
        reach=reaction.dir*(reaction.strong?22:12)*sin(PI*k);
        lift=(reaction.strong?10:4)*sin(PI*unit(k/.57));
      }else if(g.foeStun){
        n=14;lift=0;
      }else if(f?.state==='wind'){
        const k=unit(f.progress);
        const move=style===1?[8,9,9,10]:style===2?[11,5,4,6]:[4,5,6,7];
        n=move[Number(k>.32)+Number(k>.72)+Number(k>.89)];
        reach=face*(-24*ease(k/.7)+(style===1?25:39)*ease((k-.77)/.23));
        lift=style===1?0:(style===2?32:17)*ease((k-.78)/.22);
      }else if(f?.state==='hit'){
        const k=unit(f.clock/.18);
        n=style===1?(k<.53?10:11):k<.64?7:11;
        reach=face*(style===1?4:17)*(1-ease(k));
        lift=style===1?0:(style===2?32:17)*(1-ease(k/.69));
      }else if(f?.state==='rest'){
        n=f.clock<.17?11:f.clock<.36?15:0;lift=0;
      }
      if(g.lowMotion)lift=reach=0;
      // Leave the snout in front of the guard even when a parry stops the lunge.
      const gap=(g.player.x-x)*face;
      if(gap>0&&gap<109){
        const clearance=Math.max(-32,gap-109)*ease(gap/50);
        reach+=face*clearance*(1-ease((y-g.player.y)/92));
      }
      this.shadow(x+reach,y,75-lift*.6,.68-lift*.008);
      this.riverCel(n,x+reach,y-lift,face);
    }
    riverCel(n,x,y,face){
      const key='beast'+n,[,,w,h]=riverCels[key];
      // Register at the rib cage, so curling the tail doesn't slide the paws.
      const chest=[199,198,209,192,186,181,176,205,179,144,193,170,165,158,181,173][n];
      this.tile('river-cels',key,x+face*(w*.5-chest)*.49,y+1,h*.49,face);
    }
    retreat(g){
      const e=g.defeated;
      if(!e)return;
      const u=unit((g.roomTime-e.at)/.56);
      if(u>=1||g.lowMotion)return;
      const x=e.x-e.face*74*(1-(1-u)**2),y=e.y-17*sin(u*PI),c=this.c;
      c.save();c.globalAlpha=1-ease((u-.44)/.56);
      if(e.kind==='river'){
        this.shadow(x,e.y,55,.4);
        this.riverCel(u<.16?13:u<.42?12:14,x,y,e.face);
        this.tile('river-cels','wave2',x,e.y+8,65*sin(PI*u)+2,-e.face,168+86*u);
      }else YuMountain.retreat(this,e,u);
      c.restore();
    }
    ledge(g){
      const c=this.c,y=g.ledgeY,rock=g.boss,floor=rock?522:555,x=rock?602:760;
      c.save();c.beginPath();c.rect(0,0,1280,floor+3);c.clip();
      this.shadow(x,floor,rock?146:173,.81);
      if(rock)this.mountainCel('ledge',x,y+83,88,1,254);
      else this.mountainCel('root',x-24,y+84,114,1,370);
      if(g.timer<.85 && (rock || g.step===2)){
        const fade=sin(PI*g.timer/.85);
        for(let i=0;i<6;i++){
          const px=x+(i-2.5)*(43+g.timer*16);
          this.mist(1,px,floor-g.timer*45,97,63,fade*.47);
          YuMountain.fx(this,'rock',px,floor-39*fade,8,6,fade,1,i+g.timer*5);
        }
      }
      c.restore();
    }
    fixtures(g){
      const s=g.step,t=this.time;
      for(const x of g.area.posts||[]){
        const y=g.boss?522:g.room==='S03'?555:450;
        YuMountain.bracket(this,g,x,y);
      }
      if(g.room==='S03' && s>=2)this.ledge(g);
      if(g.room==='R10')YuTide.titan(this,g);
      if(g.boss)this.beast(g);
      if(g.room==='S08')this.copperTrain(g);
      if(g.room==='S09')this.lockWheel(g);
      this.retreat(g);
      if(g.activeEnemy)this.foe(g);
      if(g.rumble){
        const x=g.task.x;
        this.shadow(x,520,56,.72);
        this.mountainCel('lever',x+7,520,84);
        this.glow(x,495,34,g.dangerTime>1.16?gold:'255,91,33',.66);
      }
      if(g.room==='S15'){
        for(const x of [532,717])this.glow(x,512,63,jade,.53,.32);
      }
      if(g.seat&&!g.mine.inner&&g.room!=='S09'){
        this.flame(g.seat.x,g.seat.y-53,87,4,1.4);
        this.embers(g.seat.x,g.seat.y,83,t,27,'#82fff7');
      }
    }
    companion(g){
      if(g.solo&&!g.qi)return;
      const p=g.az,f=g.qiBody,seat=g.seat,t=this.time,c=this.c;
      if(g.room==='S09'&&g.step<=10&&!g.mine.inner)return;
      const {x,y:base}=seat&&!g.mine.inner?seat:f;
      const y=seat&&!g.mine.inner?base:g.feetY(f);
      const z=g.scaleAt(x);
      if(!g.solo&&!g.mine.apart&&(seat||g.area.chapter===2&&g.room>='S09'||g.room==='T10')){
        const a=[p.x,p.y-55*g.scaleAt(p.x)],b=[x,y-50*z],path=[];
        const tug=g.area.home&&!g.lowMotion?sin(g.tugGlow/.26*PI):0;
        const sag=Math.max(4,34-Math.abs(x-p.x)*.081)-tug*18;
        for(let i=0;i<=20;i++){
          const k=i/20;
          path.push([a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])+(sag+sin(6*t+k*5)*1.6)*sin(PI*k)]);
        }
        this.line(path,'#3b1011',3.3,.8);
        this.line(path,g.strain>.5?'#ffac54':'#ee3f32',1.8);
        if(tug)this.glow(...path[4],22,gold,tug);
        if(seat)this.glow(...path[Math.floor(fract(t*.88)*20)],14,gold,1);
      }
      if(f.onGround&&(!seat||g.mine.inner))this.footShadow(g,x,y,35*z,.6);
      this.body(g,f,x,y,z);
      // Keep the planted foot and the horizontal stride unchanged after the fitting.
      if(g.area.chapter===4&&(g.patrol.work.F10>0||g.patrol.completed===15)){
        this.c.transform(1,0,0,1.06,0,-.06*y);
      }
      if(f.invincible>0&&!f.dodge&&!g.lowMotion)this.c.globalAlpha=.73+.24*sin(38*t);
      if(g.mine.inner)c.globalAlpha=.84+.12*sin(3*t);
      if(seat&&!g.mine.inner)c.globalAlpha=g.mine.data.caught?.18:.95-.57*g.strain;
      if(g.area.handover&&g.shiftTime>=g.area.handover.give){
        const {give,duration}=g.area.handover;
        this.motion('qiliang-gift',this.timed('qiliang-gift',(g.shiftTime-give)/(duration-give)),x,y,1);
      }
      else if(g.area.handover&&g.shiftTime>g.area.handover.take)this.walk('qiliang-walk',f,y);
      else if(g.boss&&g.step===8)this.motion('qiliang-pull',.72,x,y,1);
      else if(g.mine.pushing&&g.mine.pushAge>=0){
        const u=g.mine.pushAge;
        if(u>=.2&&u<=.98)this.walk('qiliang-push',f,y);
        else{
          const n=Math.min(2,Math.floor((u<.2?u:1.2-u)*15));
          this.motion('qiliang-pull',(n+.5)/16,x+[0,3,9][n],y,1);
        }
      }
      else if(g.qi&&g.charge)this.motion('qiliang-pull',g.progress,x,y,f.face);
      else if(f.hp<=0)this.cast('qiliang_rest',x,y,f.face);
      else if(f.pull>0)this.motion('qiliang-pull',1-f.pull/.78,x,y,f.face);
      else if(seat&&!g.mine.inner)this.cast('qiliang_channel',x,y-4+sin(4*t)*3,p.x>x?1:-1);
      else if(f.climbing)this.cast('qiliang_follow_jump',x,y,f.face,.46);
      else if(f.prepare||!f.onGround||f.landing){
        const k=f.prepare?f.prepare*3:!f.onGround?3+12.95*unit((f.vy+820)/1690):16+8*(1-f.landing/.15);
        this.motion('qiliang-leap',k/24,x,y,f.face);
      }
      else if(f.dodge>0&&!f.dashRunning)this.motion('qiliang-slide',this.timed('qiliang-slide',1-f.dodge/.4),x,y,f.dashDir);
      else if(Math.abs(f.vx)>10)this.walk(g.gait(f),f,y);
      else this.motion('qiliang-rest',g.lowMotion?0:this.timed('qiliang-rest',fract(t/3.6)),x,y,f.face);
      this.finishBody(g,x,y,z);
    }
    escort(g,y){
      const p=g.az,{x,face}=p;
      if(p.attack){
        const phase=unit(1-p.attack/p.span);
        this.motion('shen-strike',phase,x,y,face);
        const sweep=unit((phase-.42)/.33);
        if(sweep>0&&sweep<1&&!g.lowMotion){
          const c=this.c;
          c.save();c.translate(x,y-63);c.scale(face,1);
          const a=-1.27+2.04*sweep,glint=sin(PI*sweep);
          this.ink(1,51,0,116,132,glint,a+.57);
          for(let i=0;i<3;i++)this.ring(0,0,77-i*6,65-i*5,i?'#ffbd5c':'#fff5cb',glint*(1-i*.27),3-i*.7,a-1.22,a);
          this.flare(cos(a)*76,sin(a)*62,42,gold,glint*.86);
          c.restore();
        }
      }else if(p.dodge>0)this.motion('shen-run',.14,x,y,p.dashDir);
      else if(!p.onGround)this.motion('shen-run',p.vy< -140?.36:p.vy>180?.46:.41,x,y,face);
      else if(p.landing)this.motion('shen-run',.13,x,y,face);
      else if(Math.abs(p.vx)>1)this.walk('shen-run',p,y);
      else if(g.held.guard)this.motion('shen-strike',.21,x,y,face);
      else this.actor('A06_0',x,y,129,-face);
    }
    hero(g){
      if(g.mine.inner||g.solo&&g.qi)return;
      const p=g.az,{x,face}=p,t=this.time,m=g.motion;
      const shift=g.area.handover;
      const back=shift?unit((g.shiftTime-shift.take)/(shift.give-shift.take)):0;
      const depth=sin(back*PI);
      const y=g.feetY(p)-20*depth;
      const z=g.scaleAt(x)*(1-.046*depth);
      const mode=g.lamp?'azhao_unlit_':'azhao_carry_';
      const air=!p.onGround,run=Math.abs(p.vx)>1;
      const floor=g.solids().filter(a=>x>=a.x && x<=a.x+a.w && a.y>=p.y-2).sort((a,b)=>a.y-b.y)[0];
      if(floor||p.onGround)this.footShadow(g,x,p.onGround?y:g.area.slope?g.floorY(x):floor.y,46*z,p.onGround?.76:Math.max(.1,.76-(floor.y-p.y)/237));
      this.body(g,p,x,y,z);
      const c=this.c,empty=g.room==='R01'&&g.step===0||shift&&g.shiftTime<shift.take;
      if(!empty&&!g.working&&!g.knocking&&!g.lamp&&g.role!=='shen'&&!g.area.home)this.glow(x+face*(run?59:36),y-(run?102:91),103,gold,.16+.03*sin(t*9));
      if(p.invincible>0&&!p.recoil&&!p.dodge&&!g.lowMotion)c.globalAlpha=.7+.27*sin(42*t);
      if(g.area.home&&g.step===1)this.lampPart(0,x,y,0,46,252);
      else if(g.role==='shen')this.escort(g,y);
      else if(p.hp<=0)this.cast('azhao_hurt',x,y,face,.31);
      else if(p.recoil&&!p.attack){
        const phase=1-p.recoil/.27;
        if(g.lamp||empty)this.cast('azhao_hurt',x,y,face,phase*actions.azhao_hurt.total/1000);
        else this.motion('azhao-recoil',phase,x,y,face);
      }
      else if(p.dodge>0&&!p.dashRunning&&!air&&!p.attack){
        const elapsed=.4-p.dodge;
        if(g.lamp||empty)this.cast('azhao_dodge',x,y,p.dashDir,elapsed*1.35);
        else this.motion('azhao-dash',(dash.findLastIndex(v=>v<=elapsed)+.5)/16,x,y,p.dashDir);
      }
      else if(g.mine.bridge&&g.mine.release){
        const u=g.step===1?1-g.mine.release/.42:unit((1-g.mine.release/1.64)/.29);
        const frame=u<1?6+11*u:18+5*(1-p.landing/.15);
        this.motion('azhao-leap',frame/24,x,y,face);
      }
      else if(g.room==='S08'&&g.step===1)this.motion('azhao-leap',.04,x,y,face);
      else if(shift&&back>0&&back<1)this.walk('azhao-walk',p,y);
      else if(shift&&back===1)this.motion('azhao-rest',fract((g.shiftTime-shift.give)/2.4),x,y,face);
      else if(m&&g.working){
        const k=m.time/(shift?shift.take:m.duration);
        this.motion(m.id==='handover'?'M02':'azhao-'+m.id,k,x,y,m.face);
        if(m.id==='retrieve'&&k>=9/16){
          const rise=ease((k-.56)/.39);
          this.glow(x-39+18*rise,y-12-71*rise,48,gold,.29);
        }
      }else if(g.knocking&&p.attack>0){
        const frame=knockFrames[knock.findLastIndex(v=>v<=p.span-p.attack)];
        this.motion('azhao-staff',(frame+.5)/20,x,y,face);
      }else if(p.attack>0){
        const k=unit(1-p.attack/(p.span||.36));
        const n=g.lamp?0:p.stroke||0;
        const clip=['azhao-staff','azhao-sweep','azhao-rise'][n];
        if(!g.lamp)this.motion(clip,n?this.timed(clip,k):k,x,y,face);
        else this.cast(mode+'attack',x,y,face,k*.36);
        const sweep=unit((k-[.21,.246,.195][n])*[3.3,3.12,3.48][n]);
        const turn=n===2?1.22-2.62*sweep:n===1?-.63+1.04*sweep:-1.6+2.4*sweep;
        c.save();c.translate(x,y-57);c.scale(face,1);
        if(!g.lowMotion){
          this.ink(1,n===1?77:59,2,n===1?188:152,n===1?94:148,.89*sin(sweep*PI),turn+.65,n===2?-1:1);
          if(n)this.flare(93*cos(turn),63*sin(turn),62,n===2?jade:gold,sin(PI*sweep)*.83);
          if(p.wind&&g.hitDelay)this.ink(5,24,-38,83,83,.7*unit(p.wind/.3),p.wind*3.5);
          if(p.power||p.counter)this.ink(4,54,-6,204,221,sin(sweep*PI),-1.33+2.38*sweep);
        }
        for(let i=0;i<4;i++){
          const a=turn-.08*i;
          this.ring(10,0,(n===1?121:103)-i*6,(n===1?39:72)-i*3,n===2?'#a6fff2':'#ffcf74',
            sin(sweep*PI)*(.86-.13*i),3-i*.5,n===2?a:a-1.26,n===2?a+1.26:a);
        }
        c.restore();
      }else if(p.climbing)this.cast('azhao_climb',x,y,face,(700-y)/131);
      else if(m?.id.startsWith('M'))this.motion(m.id,m.time/m.duration,x,y,m.face);
      else if(m)this.cast('azhao_'+m.id,x,y,face,m.time*1.4);
      else if(!g.qi&&g.charge)this.cast('azhao_pull',x,y,g.task.x<x?-1:1,g.progress*.69);
      else if(air || p.landing){
        const k=air?.13+unit((820+p.vy)/1810)*.61:1-p.landing/.15*.25;
        if(empty)this.cast('azhao_unlit_jump',x,y,face,k*actions.azhao_unlit_jump.total/1000);
        else if(!g.lamp)this.motion('azhao-leap',k,x,y,face);
        else this.cast(mode+'jump',x,y,face,k*actions[mode+'jump'].total/1000);
      }else if(!g.qi&&!g.lamp&&!run&&(p.blockHit||g.held.guard)){
        const brace=p.blockHit?.5+.29*(1-p.blockHit/.25):.46*unit(p.guardTime/.18);
        this.motion('azhao-guard',brace,x,y,face);
      }
      else if(p.paceChange&&!g.qi&&g.gait(p)==='azhao-run')this.changePace(p,y,z);
      else if((run||g.area.home&&!g.step)&&actionSheets[g.gait(p)])this.walk(g.gait(p),p,y);
      else if(g.carryGrain&&actionSheets['azhao-grain'])this.motion('azhao-grain',.265,x,y,face);
      else if(empty)this.cast('azhao_unlit_idle',x,y,face,t,1.035);
      else if(!g.lamp)this.motion('azhao-rest',fract(t/2.4),x,y,face);
      else this.cast(mode+'idle',x,y,face,t);
      this.finishBody(g,x,y,z);
      if(g.lamp && !g.area.home && !g.area.paintedLamp && !(g.flight?.delay>0)){
        const l=g.lampPoint(),f=g.flight;
        if(f){
          const points=[],to=f.back?g.handPoint():f.to;
          for(let i=12;i>=0;i--){
            const k=unit(f.time/f.duration-i*.043);
            points.push([f.from.x+(to.x-f.from.x)*k,f.from.y+(to.y-f.from.y)*k-(f.back?58*sin(PI*k):0)]);
          }
          for(let j=1;j<points.length;j++)this.line([points[j-1],points[j]],'#ffe29c',j*.51,j*.076);
          this.embers(l.x,l.y,40,t*2,18);
          if(f.back && f.time>.2)this.flare(to.x,to.y,56*z,jade,1);
        }
        const lampSize=g.lamp.free?z:1;
        this.prop('lantern_on',l.x,l.y+14*lampSize,40*lampSize,1,undefined,.09*sin(t*6));
        this.flame(l.x,l.y,127,5,1.83);
        if(g.ready)this.flare(l.x,l.y,50,gold,.83);
      }
    }
    target(g,aim){
      const c=this.c,task=g.task,t=this.time;
      if(g.mine.release||g.knocking||g.mine.pending||g.working)return;
      if(g.post!=null&&g.command!=='free'){
        c.drawImage(this.images['art-signals'],0,160,160,160,g.post-10,g.follower.y-48,48,48);
      }
      const available=g.canReach() && (!g.waiting || g.ready) && (!g.rumble || g.dangerTime>1.16) && (!g.onCart || g.mine.braking);
      if(g.area.home)return;
      const x=task.markX??task.x,high=g.activeEnemy || g.waiting || g.stunned;
      const hang=task.key==='E'&&g.area.posts?.includes(task.x);
      const buckle=g.boss&&task.key==='J';
      const offset=Math.max(g.heavy?281:high?202:0,129*g.scaleAt(x)+46,
        hang?248:0,buckle?task.y-212:0);
      const top=task.x===g.area.hook&&g.area.paintedLamp?Math.min(task.y-offset,g.area.paintedLamp-77):task.y-offset;
      const y=Math.max(93,g.fight?.kind==='wing'?Math.min(top,g.fight.altitude-91):top);
      if(g.task.key==='W' && g.room==='S13' && g.player.climbing)return;
      c.save();
      c.translate(x,y);
      const key=task.need&&g.qi!==(task.need==='qi')?'Tab':task.key;
      const label=this.keyLabel?.(key)||key,w=Math.max(36,16+label.length*10);
      c.drawImage(this.images[available?'prop-ready':'prop-unlit'],-w*.5,-18,w,36);
      c.font='bold 18px Georgia';c.textAlign='center';c.fillStyle=available?'#31200d':'#ffeab3';
      if(label.length>1)c.font='bold 13px Georgia';
      c.fillText(label,0,5);
      if(g.charge)this.ring(0,0,26,26,'#b3ffdd',1,3,-PI/2,tau*g.progress-PI/2);
      if(g.waiting)this.ring(0,0,26,26,g.ready?'#baffa7':'#ffa966',1,3,-PI/2,tau*unit(g.timer/(g.windup+.52))-PI/2);
      c.restore();
      if(aim && !g.lamp){
        const from=g.lampPoint(),to=g.aim(aim,false),color=to.blocked?'#ff8060':'#ffdc84';
        c.save();c.setLineDash([3,8]);this.line([[from.x,from.y],[to.x,to.y]],color,2);c.restore();
        this.ring(to.x,to.y,13,13,color,1,2);
      }
    }
    paint(g,time,aim,mark=true){
      this.time=time;
      this.season=g.area.chapter===4?g.area.season??g.patrol.season:0;
      if(g.area.home){
        const zoom=g.lowMotion?1:1+.68*ease(g.roomTime/1.12)+.53*ease(g.step?g.step===1?g.timer:2:0);
        const cx=g.az.x*.54+g.qiBody.x*.46;
        this.c.save();
        this.c.translate(640,365);
        this.c.scale(zoom,zoom);
        this.c.translate(-Math.min(1280-640/zoom,cx),-Math.min(720-355/zoom,427));
      }
      if(g.mine.bridge||g.mine.inner){
        if(g.lowMotion)this.time=0;
        if(g.mine.bridge)this.shaft(g);
        else this.wick(g);
        this.time=time;
      }
      else {
        this.scenery(g,time);
        this.villagers(g);
        this.fixtures(g);
      }
      if(g.room==='S08')this.railStrike(g);
      if(g.area.home)this.handoff(g);
      if(g.room==='S07'&&g.mine.echo)this.wellShadows(g);
      if(g.embrace>0&&this.images['home-catch'])this.catchHome(g);
      else if(g.room==='S09'&&g.step===11&&this.images['home-catch']&&!g.qi&&g.roomTime-g.releasedAt[10]<1.21&&
        g.az.onGround&&!g.az.vx&&!g.az.attack&&!g.az.dodge&&Math.abs((g.qiBody.x-g.az.x)*g.az.face-54)<.01)this.rescue(g);
      else if(g.area.handover){
        this.hero(g);
        this.companion(g);
      }else{
        this.companion(g);
        this.hero(g);
      }
      this.effects(g.lowMotion);
      if(g.mine.bridge)this.shaftFront(g);
      if(g.inMine)this.mineEffects(g);
      if(mark&&g.focusTime>0&&!g.lowMotion&&!g.area.home&&(!g.mine.apart||g.mine.bridge)&&!(g.area.slope&&g.player.x>g.area.slope[0]&&g.player.x<g.area.slope[2])){
        const p=g.player;
        const y=g.feetY(p),z=g.personScale;
        this.ring(p.x,y+1,(29+10*ease(g.focusTime*4))*z,(g.room==='R01'?4:6)*z,g.qi?'#91f9eb':'#ffd886',.84,1.8);
      }
      if(g.area.art==='quay')RiverScene.foreground(this,g);
      if(g.room==='R13')RiverScene.flood(this,g,true);
      if(mark&&!g.cleared)this.target(g,aim);
      if(g.area.home)this.c.restore();
      this.season=0;
    }
  }
  window.MountainStage=Stage;
})();
