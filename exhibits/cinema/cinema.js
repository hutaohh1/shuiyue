(() => {
  const still = document.querySelector("#scene-still");
  const stage = document.querySelector("#stage");
  const footage = document.querySelector("#footage");
  const dialogue = new Audio();
  const ui = Object.fromEntries([
    "start","pause","restart","fullscreen","sound","screen","interaction","prompt","options","feedback",
    "hotspots","subtitles","speaker","line","progress","track","clock","location","chapters","clues"
  ].map(key => [key, document.querySelector(`#${key}`)]));
  ui.clueCount = document.querySelector("#clue-count");
  ui.kicker = document.querySelector("#kicker");
  ui.keys = document.querySelector("#keys");
  ui.notice = document.querySelector("#notice");
  ui.screenBody = document.querySelector("#screen-body");
  ui.screenNext = document.querySelector("#screen-next");
  const media = {
    prelude: "assets/video/prelude.mp4",
    opening: "assets/video/opening.mp4",
    machine: "assets/video/machine.mp4",
    manager: "assets/video/manager-retake.mp4",
    retrieval: "assets/video/retrieval.mp4",
    discovery: "assets/video/discovery-retake.mp4",
    archive: "assets/video/archive.mp4",
    public: "assets/video/public-ending-cut.mp4",
    private: "assets/video/private-ending-cut.mp4",
    publicTail: "assets/video/public-tail.mp4",
    privateTail: "assets/video/private-tail.mp4"
  };
  const stills = {
    prelude: "assets/video/prelude-final.jpg",
    opening: "assets/video/opening-poster.jpg",
    machine: "assets/video/machine-final.jpg",
    manager: "assets/video/manager-final.jpg",
    retrieval: "assets/video/retrieval-final.jpg",
    discovery: "assets/video/discovery-final.jpg",
    archive: "assets/video/archive-final.jpg",
    public: "assets/video/public-final.jpg",
    publicTail: "assets/video/public-blackout.jpg",
    private: "assets/video/private-final.jpg",
    privateTail: "assets/video/private-tail-final.jpg",
    cabinet: "assets/video/cabinet.jpg"
  };
  const icons = {
    play: '<path fill="currentColor" stroke="none" d="M8 5v14l11-7z"/>',
    pause: '<path fill="currentColor" stroke="none" d="M7 5h4v14H7zm6 0h4v14h-4z"/>',
    sound: '<path d="M11 5 6 9H3v6h3l5 4V5zM15 9a4 4 0 0 1 0 6m3-9a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M11 5 6 9H3v6h3l5 4V5zM16 9l5 6m0-6-5 6"/>'
  };
  let queue = [], queueIndex = 0, queueDone = null, current = null, currentName = "";
  let paused = true, accumulated = 0, clipElapsed = 0, clipStartedAt = 0;
  let clipTimer = null, playbackFrame = null, clueNames = [], ambience = null, soundOn = true;
  let afterClip = null, lastCaption = null, uiTimer = 0, noticeTimer = 0;
  const leadIn = ["prelude", "opening"];
  const recovered = ["retrieval", "discovery", "archive"];
  const durationOf = clips => clips.reduce((seconds, name) => seconds + story.clips[name].length, 0);
  const investigationTime = durationOf(leadIn);
  const searchTime = investigationTime + story.clips.machine.length;
  const decisionTime = searchTime + durationOf(recovered);
  const maxDuration = decisionTime + Math.max(...story.choices.decide.options.map(choice => durationOf([choice.next, choice.tail])));
  let total = maxDuration;
  const setIcon = (button, name) => {
    button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">${icons[name]}</svg>`;
  };

  const format = value => {
    const s = Math.max(0, Math.floor(value));
    return `${String(Math.floor(s / 60)).padStart(2,"0")}:${String(s % 60).padStart(2,"0")}`;
  };
  const currentElapsed = () => clipElapsed + (!paused && current ? performance.now() - clipStartedAt : 0);
  function updateProgress() {
    const value = Math.min(total, accumulated + currentElapsed() / 1000);
    ui.progress.style.width = `${value / total * 100}%`;
    ui.track.setAttribute("aria-valuenow", String(Math.floor(value)));
    ui.clock.textContent = `${format(value)} / ${format(total)}`;
  }
  function setDuration(seconds) {
    total = seconds;
    ui.track.setAttribute("aria-valuemax", String(total));
    const chapterTimes = [investigationTime, searchTime, decisionTime];
    ui.track.querySelectorAll("i").forEach((marker, index) => {
      marker.style.left = `${chapterTimes[index] / total * 100}%`;
    });
    updateProgress();
  }
  function updateCaption() {
    if (!current) return;
    const seconds = currentElapsed() / 1000;
    const latest = current.captions.findLast(caption => caption.at <= seconds);
    const item = latest && (latest.until === undefined || seconds < latest.until) ? latest : undefined;
    if (item === lastCaption) return;
    lastCaption = item;
    if (item) {
      ui.subtitles.hidden = false;
      ui.speaker.textContent = item.speaker;
      ui.line.textContent = item.text;
    } else ui.subtitles.hidden = true;
  }
  function renderPlayback() {
    updateCaption();
    updateProgress();
    playbackFrame = requestAnimationFrame(renderPlayback);
  }
  function addClue(name) {
    if (!name || clueNames.includes(name)) return;
    clueNames.push(name);
    ui.clueCount.textContent = `${clueNames.length} / 3`;
    ui.clues.querySelector(".empty")?.remove();
    const li = document.createElement("li");
    li.className = "fresh";
    li.textContent = name;
    ui.clues.append(li);
    ui.notice.hidden = false;
    ui.notice.textContent = `线索 · ${name}`;
    clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => { ui.notice.hidden = true; }, 2800);
  }
  function setMode(mode) {
    stage.classList.toggle("choosing", mode === "choosing");
    stage.classList.toggle("searching", mode === "searching");
  }
  function later(fn, ms) {
    clearTimeout(uiTimer);
    uiTimer = window.setTimeout(fn, ms);
  }
  function bindPair(a, b) {
    const on = () => { a.classList.add("is-hot"); b.classList.add("is-hot"); };
    const off = () => { a.classList.remove("is-hot"); b.classList.remove("is-hot"); };
    a.addEventListener("mouseenter", on);
    b.addEventListener("mouseenter", on);
    a.addEventListener("mouseleave", off);
    b.addEventListener("mouseleave", off);
    a.addEventListener("focus", on);
    b.addEventListener("focus", on);
    a.addEventListener("blur", off);
    b.addEventListener("blur", off);
  }
  function markChapter(step) {
    ui.chapters.querySelectorAll("li").forEach((item, index) => {
      if (index === step) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
      item.classList.toggle("complete", index < step);
    });
  }
  function setPauseButton(isPaused) {
    paused = isPaused;
    stage.classList.toggle("is-paused", isPaused);
    const action = isPaused ? "继续播放" : "暂停";
    ui.pause.disabled = !current;
    ui.pause.setAttribute("aria-label", action);
    ui.pause.title = action;
    setIcon(ui.pause, isPaused ? "play" : "pause");
    syncAmbience();
  }
  function showChoice(key, handler) {
    setPauseButton(true);
    const data = story.choices[key];
    setMode("choosing");
    ui.interaction.hidden = false;
    ui.kicker.textContent = "你来决定";
    ui.prompt.textContent = data.title;
    ui.feedback.textContent = "";
    ui.feedback.removeAttribute("data-tone");
    ui.keys.textContent = "按 1 或 2 选择";
    ui.options.replaceChildren();
    ui.subtitles.hidden = true;
    let locked = false;
    data.options.forEach((option, index) => {
      const button = document.createElement("button");
      button.className = "option";
      button.setAttribute("aria-keyshortcuts", String(index + 1));
      const letter = document.createElement("span");
      letter.textContent = String(index + 1).padStart(2, "0");
      const copy = document.createElement("span");
      copy.className = "option-copy";
      const label = document.createElement("strong");
      label.textContent = option.label;
      copy.append(label);
      if (option.hint) {
        const hint = document.createElement("em");
        hint.textContent = option.hint;
        copy.append(hint);
      }
      button.append(letter, copy);
      button.addEventListener("click", () => {
        if (locked) return;
        locked = true;
        button.classList.add("is-chosen");
        ui.options.querySelectorAll("button").forEach(item => {
          if (item !== button) item.disabled = true;
        });
        later(() => {
          ui.interaction.hidden = true;
          setMode("");
          handler(option);
        }, 340);
      });
      ui.options.append(button);
    });
    ui.prompt.focus({preventScroll:true});
  }
  function showEnding(key) {
    setPauseButton(true);
    footage.pause();
    ui.screen.hidden = false;
    ui.screen.querySelector(".scene-lede").textContent = "第一章结局";
    ui.screen.querySelector(".screen-title").textContent = story.endings[key].title;
    ui.screenBody.hidden = false;
    ui.screenBody.textContent = story.endings[key].text;
    ui.screenNext.hidden = false;
    ui.screenNext.textContent = "第二章 · 七排十二座";
    ui.screen.querySelector(".primary").hidden = true;
    stage.classList.add("is-ending");
    setMode("");
    ui.interaction.hidden = true;
    let replay = ui.screen.querySelector(".secondary");
    if (!replay) {
      replay = document.createElement("button");
      replay.className = "secondary";
      replay.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 12a9 9 0 1 1 3 6.7M3 12V5m0 7h7"/></svg>再看另一种选择';
      replay.addEventListener("click", replayDecision);
      ui.screen.querySelector(".screen-content").append(replay);
    }
    ui.options.replaceChildren();
    ui.restart.hidden = false;
    ui.subtitles.hidden = true;
    markChapter(3);
    replay.focus({preventScroll:true});
  }
  function search(name) {
    const data = story.search[name];
    setPauseButton(true);
    setMode("searching");
    showStill(stills.cabinet);
    ui.location.textContent = "三号储物柜";
    ui.subtitles.hidden = true;
    ui.interaction.hidden = false;
    ui.kicker.textContent = "检查柜子";
    ui.prompt.textContent = data.title;
    ui.feedback.textContent = "点画面里的物件，或按下面的名字。";
    ui.feedback.removeAttribute("data-tone");
    ui.keys.textContent = "按 1、2 或 3 检查";
    ui.options.replaceChildren();
    ui.hotspots.replaceChildren();
    let resolved = false;
    data.options.forEach((item, index) => {
      const mark = String(index + 1).padStart(2, "0");
      const button = document.createElement("button");
      button.className = "hotspot";
      button.style.left = `${item.x}%`;
      button.style.top = `${item.y}%`;
      button.setAttribute("aria-label", item.label);
      button.setAttribute("aria-keyshortcuts", String(index + 1));
      const badge = document.createElement("span");
      badge.textContent = mark;
      const name = document.createElement("strong");
      name.textContent = item.label;
      button.append(badge, name);
      const option = document.createElement("button");
      option.className = "option";
      option.setAttribute("aria-keyshortcuts", String(index + 1));
      const label = document.createElement("strong");
      label.textContent = item.label;
      option.innerHTML = `<span>${mark}</span>`;
      option.append(label);
      const inspect = () => {
        if (resolved) return;
        if (!item.found) {
          ui.feedback.dataset.tone = "miss";
          ui.feedback.textContent = item.feedback;
          button.classList.remove("is-miss");
          void button.offsetWidth;
          button.classList.add("is-miss");
          option.classList.add("seen");
          return;
        }
        resolved = true;
        ui.feedback.dataset.tone = "found";
        ui.feedback.textContent = item.foundNote;
        button.classList.add("is-found");
        option.classList.add("is-chosen");
        ui.hotspots.querySelectorAll("button").forEach(other => {
          if (other !== button) other.disabled = true;
        });
        ui.options.querySelectorAll("button").forEach(other => {
          if (other !== option) other.disabled = true;
        });
        later(() => {
          ui.hotspots.replaceChildren();
          ui.interaction.hidden = true;
          setMode("");
          playClips(recovered, () => {
            addClue("原版片尾 · 椅子底下的片盒");
            waitForDecision();
          });
        }, 880);
      };
      button.addEventListener("click", inspect);
      option.addEventListener("click", inspect);
      bindPair(button, option);
      ui.hotspots.append(button);
      ui.options.append(option);
    });
    ui.prompt.focus({preventScroll:true});
  }

  function waitForDecision() {
    setDuration(maxDuration);
    showChoice("decide", choice => {
      const clips = [choice.next, choice.tail];
      setDuration(decisionTime + durationOf(clips));
      playClips(clips, () => {
        addClue(choice.clue);
        showEnding(choice.tail);
      });
    });
  }
  function replayDecision() {
    accumulated = decisionTime;
    clipElapsed = 0;
    clueNames = clueNames.slice(0, 2);
    ui.clues.lastElementChild?.remove();
    ui.clueCount.textContent = `${clueNames.length} / 3`;
    ui.screen.hidden = true;
    ui.screenBody.hidden = true;
    ui.screenNext.hidden = true;
    ui.restart.hidden = true;
    stage.classList.remove("is-ending");
    ui.location.textContent = story.clips.archive.location;
    stage.classList.remove("ending-shot", "private-shot");
    showStill(stills.archive);
    markChapter(2);
    updateProgress();
    waitForDecision();
  }
  function finishClip() {
    clearTimeout(clipTimer);
    cancelAnimationFrame(playbackFrame);
    footage.pause();
    dialogue.pause();
    clipTimer = null;
    accumulated = Math.min(total, accumulated + current.length);
    clipElapsed = 0;
    current = null;
    setPauseButton(true);
    updateProgress();
    afterClip();
  }
  function showStill(src) {
    footage.pause();
    const next = new URL(src, window.location.href).href;
    const reveal = () => {
      stage.classList.toggle("wide-still", src === stills.cabinet);
      footage.classList.remove("is-on");
    };
    if (still.src !== next) {
      still.addEventListener("load", reveal, {once: true});
      still.addEventListener("error", reveal, {once: true});
      still.src = src;
    } else reveal();
  }
  function showVideo(name, src) {
    const reveal = () => {
      if (!current || currentName !== name) return;
      const rate = Math.min(1, footage.duration / current.length || 1);
      footage.playbackRate = rate;
      const videoTime = Math.min(currentElapsed() / 1000 * rate, Math.max(0, footage.duration - 0.05));
      if (Number.isFinite(videoTime) && Math.abs(footage.currentTime - videoTime) > 0.08) {
        try { footage.currentTime = videoTime; } catch {}
      }
      footage.classList.add("is-on");
      if (!paused && videoTime < footage.duration - 0.08) footage.play().catch(() => {});
      else footage.pause();
    };
    const load = () => {
      footage.dataset.clip = name;
      footage.src = src;
      footage.load();
    };
    footage.onloadeddata = reveal;
    footage.onerror = () => {
      if (currentName === name) showStill(stills[name]);
    };
    if (footage.dataset.clip === name && footage.readyState >= 2) reveal();
    else if (footage.classList.contains("is-on") && footage.dataset.clip && stills[footage.dataset.clip]) {
      const bridge = new URL(stills[footage.dataset.clip], window.location.href).href;
      const handoff = () => {
        footage.classList.remove("is-on");
        load();
      };
      if (still.src !== bridge) {
        still.addEventListener("load", handoff, {once: true});
        still.src = bridge;
      } else handoff();
    } else load();
  }
  function playDialogue() {
    if (!current || paused) return;
    if (dialogue.readyState >= 1) {
      const seconds = currentElapsed() / 1000;
      if (seconds >= dialogue.duration) return;
      dialogue.currentTime = seconds;
    }
    dialogue.play().catch(() => {});
  }
  dialogue.addEventListener("loadedmetadata", playDialogue);
  dialogue.addEventListener("playing", () => {
    if (!current || paused) return;
    const seconds = currentElapsed() / 1000;
    if (seconds < dialogue.duration && Math.abs(dialogue.currentTime - seconds) > 0.12) {
      dialogue.currentTime = seconds;
    }
  });

  function playClip(name, after) {
    currentName = name;
    current = story.clips[name];
    afterClip = after;
    clipElapsed = 0;
    clipStartedAt = performance.now();
    lastCaption = null;
    stage.classList.remove("cover", "is-ending");
    setMode("");
    ui.notice.hidden = true;
    stage.classList.toggle("ending-shot", name.endsWith("Tail"));
    stage.classList.toggle("private-shot", name === "privateTail");
    ui.screen.hidden = true;
    setPauseButton(false);
    markChapter(current.step);
    ui.location.textContent = current.location;
    if (media[name]) showVideo(name, media[name]);
    else showStill(stills[name]);
    dialogue.src = `assets/voice/${name}.mp3`;
    playDialogue();
    renderPlayback();
    clipTimer = window.setTimeout(finishClip, current.length * 1000);
  }
  function playNext() {
    if (queueIndex >= queue.length) {
      current = null;
      setPauseButton(true);
      const done = queueDone;
      queueDone = null;
      if (done) done();
      return;
    }
    playClip(queue[queueIndex++], playNext);
  }
  function playClips(names, afterLast) {
    queue = names;
    queueIndex = 0;
    queueDone = afterLast;
    playNext();
  }
  function startStory() {
    playClips(leadIn, () => showChoice("investigate", option => {
      playClips([option.next], () => {
        addClue(option.clue);
        search(option.next);
      });
    }));
  }
  function reset() {
    clearTimeout(clipTimer);
    clearTimeout(uiTimer);
    clearTimeout(noticeTimer);
    cancelAnimationFrame(playbackFrame);
    dialogue.pause();
    current = null; currentName = ""; queue = []; queueIndex = 0; queueDone = null;
    accumulated = 0; clipElapsed = 0; clueNames = [];
    setPauseButton(true);
    ui.pause.disabled = true;
    ui.clues.innerHTML = '<li class="empty">待发现</li>';
    ui.clueCount.textContent = "0 / 3";
    setDuration(maxDuration);
    markChapter(0);
    showStill(stills.opening);
    stage.classList.remove("ending-shot", "private-shot", "is-ending");
    setMode("");
    stage.classList.add("cover");
    ui.location.textContent = story.clips.opening.location;
    ui.hotspots.replaceChildren();
    ui.interaction.hidden = true;
    ui.subtitles.hidden = true;
    ui.restart.hidden = true;
    ui.screen.hidden = false;
    ui.screen.querySelector(".scene-lede").textContent = "雨夜。观众已经入场。";
    ui.screen.querySelector(".screen-title").textContent = "最后一场，即将开映。";
    ui.screenBody.hidden = true;
    ui.screenNext.hidden = true;
    ui.notice.hidden = true;
    ui.screen.querySelector(".primary").hidden = false;
    ui.screen.querySelector(".secondary")?.remove();
    ui.start.focus({preventScroll:true});
  }
  ui.start.addEventListener("click", startStory);
  ui.pause.addEventListener("click", () => {
    if (!current) return;
    if (paused) {
      clipStartedAt = performance.now();
      setPauseButton(false);
      if (footage.classList.contains("is-on") && !footage.ended) footage.play().catch(() => {});
      playDialogue();
      clipTimer = window.setTimeout(finishClip, Math.max(0, current.length * 1000 - clipElapsed));
      renderPlayback();
    } else {
      clipElapsed = currentElapsed();
      clearTimeout(clipTimer);
      cancelAnimationFrame(playbackFrame);
      if (footage.classList.contains("is-on")) footage.pause();
      dialogue.pause();
      setPauseButton(true);
      updateCaption();
      updateProgress();
    }
  });
  ui.restart.addEventListener("click", reset);
  ui.fullscreen.addEventListener("click", async () => {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
    else await document.exitFullscreen?.();
  });
  function makeAmbience() {
    const context = new AudioContext();
    const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1250;
    const gain = context.createGain();
    gain.gain.value = .022;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
    return context;
  }
  function syncAmbience() {
    if (soundOn && current && !paused) {
      ambience ||= makeAmbience();
      ambience.resume().catch(() => {});
    } else if (ambience) ambience.suspend().catch(() => {});
  }
  function updateSound() {
    footage.muted = !soundOn;
    dialogue.muted = !soundOn;
    ui.sound.setAttribute("aria-pressed", String(soundOn));
    ui.sound.setAttribute("aria-label", soundOn ? "关闭声音" : "开启声音");
    ui.sound.title = soundOn ? "关闭声音" : "开启声音";
    setIcon(ui.sound, soundOn ? "sound" : "mute");
    syncAmbience();
  }
  ui.sound.addEventListener("click", () => {
    soundOn = !soundOn;
    updateSound();
    if (soundOn && dialogue.paused) playDialogue();
  });
  document.addEventListener("keydown", event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
    if (typing) return;
    if (event.key === " ") {
      if (!ui.interaction.hidden || event.target instanceof HTMLButtonElement) return;
      if (!current) return;
      event.preventDefault();
      ui.pause.click();
      return;
    }
    if (ui.interaction.hidden) return;
    const index = {1:0, 2:1, 3:2, a:0, b:1, c:2}[event.key.toLowerCase()];
    if (index === undefined) return;
    const button = [...ui.options.querySelectorAll(".option")][index];
    if (!button || button.disabled) return;
    event.preventDefault();
    button.click();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !paused && current) ui.pause.click();
  });
  if (!document.fullscreenEnabled) ui.fullscreen.hidden = true;
  footage.volume = .24;
  updateSound();
  setPauseButton(true);
  setDuration(maxDuration);
})();
