(function(){
  'use strict';
  const alias={lantern_hang:'挂灯',lantern_ignite:'点火',lever_pull:'拉闸',staff_hit:'命中',staff_swing:'轻挥',
    return_bell:'敲钟',ui_confirm:'铜钱',ui_back:'纸页',quest_complete:'交灯'};
  const clues=[
    [/灯油|铜钱|早饭|米糕/,'铜钱'],[/敲|叩/,'叩门'],[/钟/,'敲钟'],[/门|窗/,'开门'],[/旗/,'旗帜'],
    [/契|手印|签下|印|验单/,'盖印'],[/纸鸢/,'纸鸢'],[/账箱/,'账箱'],[/身高|刻痕|炭痕/,'刻痕'],
    [/账|图|文书|信|拓|名册|回执|核|册|查阅|证/,'纸页'],[/粮|米|秤/,'过秤'],[/销|卡扣|钉/,'穿销'],
    [/水|渡|船|泉|沟|湿|缸/,'送水'],[/推|推起|木|梁|棚|板|凳|砖|轮轴/,'移木'],[/闸/,'拉闸'],[/解|松|降|放下/,'松索'],
    [/索|绳|缆|提|拉/,'紧索'],[/轮|升|转|摇|吊|车/,'摇轮'],[/拆|罩|栅|锁|扣/,'铜锁'],[/接|交/,'交灯'],
    [/灯芯|灯纸/,'灯芯'],[/点|亮|火|燃/,'点火'],[/灯/,'借火']
  ];
  function ground(room){
    if(room==='F10')return '雪步';
    if(['S08','S09','S13','T07','T08','T09','F03'].includes(room))return '铁步';
    if(['R07','R08','R13','R18','T04','F07'].includes(room))return '涉水';
    if(['S03','S04','S06','S07','S15','S16','T05','F02'].includes(room))return '碎石';
    return ['R03','R09','R10','R11','R12','R16','R20','S02','S10','S12','T03','T06','T10','T11','F06'].includes(room)?'石步':'木步';
  }
  class Mix{
    constructor(app){this.app=app;this.n=0;this.shots=new Set();this.target='';this.clips=new Map();}
    get enabled(){const a=this.app;return a.sound&&a.unlocked&&!a.gallery.active&&!document.hidden&&a.journal.type!=='prologue';}
    stop(){
      cancelAnimationFrame(this.ramp);this.target='';
      for(const el of Object.values(this.app.audio))el.pause();
      this.shots.clear();this.warn=null;
      for(const id of Object.keys(this.app.audio))delete this.app.audio[id];
    }
    score(){
      if(!this.enabled){if(this.target||this.shots.size)this.stop();return;}
      const a=this.app,g=a.g,id=g.room;
      const fight=!a.lines&&!a.journal.type&&(g.activeEnemy||(g.boss&&g.step<9)||g.rumble||
        id==='S08'&&[0,1,3,8].includes(g.step));
      const key=id+(fight?'!':'');
      if(this.target===key)return;
      this.target=key;
      const want={['amb_'+id]:g.area.home?.057:fight?.118:.19};
      if(fight)want['music_'+id]=.205;
      else if(!g.area.home)want.music_theme=.095;
      const aa=a.audio;
      for(const name in want){
        if(aa[name])continue;
        const url=name==='music_theme'?'assets/music_river_sketch_loop.wav':
          'assets/sfx/'+(name.startsWith('amb')?'amb':'war')+id+'.mp3';
        const el=aa[name]=new Audio(url);
        el.loop=true;el.volume=0;el.dataset.level='0';
        el.play().catch(()=>{if(aa[name]===el){delete aa[name];}});
      }
      const ramps=Object.entries(aa).filter(([k])=>!k.startsWith('fx_')).map(([k,el])=>[k,el,+el.dataset.level,want[k]||0]);
      const at=performance.now();
      cancelAnimationFrame(this.ramp);
      const tick=now=>{
        const u=Math.min(1,Math.max(0,(now-at)/480));
        for(const [k,el,from,to] of ramps){
          const gain=from+(to-from)*u;
          el.dataset.level=gain;el.volume=a.input.mix(k,gain);
          if(!to&&u===1){el.pause();delete aa[k];}
        }
        if(u<1)this.ramp=requestAnimationFrame(tick);
      };
      this.ramp=requestAnimationFrame(tick);
    }
    warm(g){
      if(!this.enabled)return;
      const names=g.room==='S04'?['裂地重踏','岩甲横扫','飞瓦','负窑冲锋','窑火喷涌','回撞','滚火砖','连续震踏','绷链上','绷链中','绷链下']:
        g.room==='S08'?['碾轨冲撞','铁足扫台','翻上天顶','倒挂落矿','岩足穿梁','尾钩横拖','合罩','追灯','车节分离','岔口抢轨','制动火带','重载倒滑']:[];
      const foe={R03:0,R07:0,R18:0,R10:3,S10:6,S13:6,T07:6,T08:9,S01:12,S03:15,S05:15,S06:18}[g.room];
      const moves=foe==null?names.map(n=>YuSfx[n]):[0,1,2].map(i=>'hit'+(foe+i));
      this.clips.clear();
      for(const name of [YuSfx[ground(g.room)],YuSfx['格挡'],YuSfx['轻挥'],YuSfx['命中'],YuSfx['受伤'],YuSfx['弹反'],...moves,...moves.map(s=>s.replace('hit','warn'))]){
        const a=new Audio('assets/sfx/'+name+'.mp3');a.preload='auto';this.clips.set(name,a);
      }
    }
    play(id,level=.23,rate=1){
      const a=this.app,g=a.g;
      if(!this.enabled||!a.input.volumes.fx)return;
      let name=alias[id]||id;
      const foot=id.startsWith('footstep_');
      if(foot)name=ground(g.room);
      if(id==='footstep_wood'&&!g.player.onGround&&g.player.vy<0)name='跃起';
      const warning=name.startsWith('预警');
      const file=warning?YuSfx[name.slice(2)]?.replace('hit','warn'):YuSfx[name]||(/^tug[123]$/.test(name)?name:null);
      if(!file)return;
      const hit=file.startsWith('hit');
      const key='fx_'+(++this.n),el=this.clips.get(file)||new Audio('assets/sfx/'+file+'.mp3');
      this.clips.delete(file);
      const drop=()=>{
        if(this.warn===el)this.warn=null;
        this.shots.delete(key);
        delete a.audio[key];el.onended=el.onerror=null;
        if(this.clips.size<34&&!el.error&&el.ended)this.clips.set(file,el);
      };
      if(this.shots.size>=10){
        const first=this.shots.values().next().value;
        a.audio[first].pause();a.audio[first].onended();
      }
      if(hit&&this.warn){this.warn.pause();this.warn.onended?.();this.warn=null;}
      if(warning)this.warn=el;
      a.audio[key]=el;this.shots.add(key);
      el.onended=el.onerror=drop;
      if(foot)rate*=.94+.12*Math.random();
      if(hit||warning||/命中|重击|横扫|轻挥|重挥|格挡/.test(name))rate*=.94+parseInt(g.room.slice(1),10)%6*.019;
      if(el.ended)el.currentTime=0;
      el.preservesPitch=false;el.playbackRate=rate;
      el.dataset.level=level;
      el.volume=a.input.mix(key,level);
      el.play().catch(drop);
    }
    interaction(label){return clues.find(([re])=>re.test(label))?.[1]||'纸页';}
  }
  window.YuSound=Mix;
})();
