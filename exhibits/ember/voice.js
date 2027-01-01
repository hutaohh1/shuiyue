// One channel for live dialogue and the journal. No synthesized or approximate fallback.
window.YuVoice=class {
  constructor(app){
    this.app=app;
    this.bed=1;
    this.current=null;
    window.addEventListener('pagehide',()=>this.stop());
  }
  available(line){
    return this.app.sound && this.app.input.volumes.voice>0 &&
      Object.hasOwn(window.YuVoiceMap??{},line);
  }
  fade(target,ms){
    cancelAnimationFrame(this.ramp);
    const start=performance.now(),from=this.bed;
    if(from===target)return;
    const step=now=>{
      const f=Math.max(0,Math.min(1,(now-start)/ms));
      this.bed=from+(target-from)*f;
      this.app.input.adjust();
      if(f<1)this.ramp=requestAnimationFrame(step);
    };
    this.ramp=requestAnimationFrame(step);
  }
  stop(){
    if(!this.current)return;
    const {clip,button}=this.current;
    this.current=null;
    button.classList.remove('playing');
    clip.onended=clip.onerror=clip.onplaying=null;
    clip.pause();
    clip.removeAttribute('src');
    clip.load();
    this.fade(1,320);
  }
  play(line,button){
    this.stop();
    if(!this.available(line)||document.hidden||this.app.gallery.active)return;
    const clip=new Audio();
    this.current={clip,button};
    // A skipped file can finish loading or reject after its replacement starts.
    const done=()=>{if(this.current?.clip===clip)this.stop();};
    clip.onended=clip.onerror=done;
    clip.onplaying=()=>{
      if(this.current?.clip!==clip)return;
      button.classList.add('playing');
      this.fade(.38,90);
    };
    clip.volume=this.app.input.volumes.voice/100;
    clip.src='assets/voice/'+window.YuVoiceMap[line]+'.mp3';
    clip.play().catch(done);
  }
};
