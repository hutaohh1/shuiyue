const scenery = (() => {
  const canvas = document.querySelector("#scenery");
  const ctx = canvas.getContext("2d");
  let width = canvas.width, height = canvas.height;
  const TAU = Math.PI * 2;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.parentElement.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize, {passive:true});
  resize();

  function roundRect(x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function glow(x, y, radius, color) {
    const gradient = ctx.createRadialGradient(x, y, 2, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "transparent");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }
  function grain(time) {
    ctx.globalAlpha = .045;
    for (let n = 0; n < 75; n++) {
      const x = ((n * 193 + Math.floor(time / 150) * 23) % 997) / 997 * width;
      const y = ((n * 317 + Math.floor(time / 190) * 31) % 991) / 991 * height;
      ctx.fillStyle = n % 2 ? "#f9f0d6" : "#343e36";
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  function project(time) {
    ctx.save();
    ctx.globalAlpha = .58;
    ctx.strokeStyle = "#f5cd82";
    ctx.shadowColor = "#edb664";
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.moveTo(width * .14, height * .39);
    ctx.lineTo(width * .74, height * .66 + Math.sin(time / 1400) * 2);
    ctx.stroke();
    ctx.restore();
  }
  function bobbin(x, y, radius, time, spinning = true) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spinning ? time / 850 : -.2);
    const g = ctx.createRadialGradient(-radius * .23, -radius * .32, 1, 0, 0, radius);
    g.addColorStop(0, "#ccb98d");
    g.addColorStop(.23, "#6e715f");
    g.addColorStop(.7, "#343a34");
    g.addColorStop(1, "#171d1a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#aca181";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * .34, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius * .64, Math.sin(a) * radius * .64, radius * .12, 0, TAU);
      ctx.fillStyle = "#202622";
      ctx.fill();
    }
    ctx.restore();
  }
  function silhouette(x, y, scale, look = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#101614";
    ctx.beginPath();
    ctx.ellipse(0, -93, 19, 23, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, -73); ctx.lineTo(-26, -10); ctx.lineTo(-37, 0);
    ctx.lineTo(-8, 4); ctx.lineTo(0, -27); ctx.lineTo(10, 4);
    ctx.lineTo(39, 0); ctx.lineTo(24, -11); ctx.lineTo(15, -73);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#bd8050";
    ctx.fillRect(10, -56, 3, 32);
    ctx.strokeStyle = "#536056";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-21, -68); ctx.lineTo(-39, -34 + look * 2);
    ctx.moveTo(20, -68); ctx.lineTo(30, -37);
    ctx.stroke();
    ctx.restore();
  }
  function cabinet(useKey) {
    const x = width * .12, y = height * .14, w = width * .76, h = height * .71;
    roundRect(x, y, w, h, 6, "#555749", "#88806a");
    roundRect(x + w * .045, y + h * .07, w * .91, h * .86, 2, "#252b24", "#887457");
    ctx.fillStyle = "#655849";
    ctx.fillRect(x + w * .045, height * .72, w * .91, height * .037);
    glow(width * .55, height * .35, width * .54, "rgba(243,210,154,.21)");
    ctx.fillStyle = "#aaaa85";
    ctx.font = `${Math.max(13, height * .037)}px monospace`;
    ctx.fillText("03", x + w * .08, y + h * .17);

    if (useKey) {
      roundRect(width * .19, height * .49, width * .1, height * .21, 12, "#8b7153", "#b09565");
      ctx.strokeStyle = "#b09565";
      ctx.beginPath(); ctx.arc(width * .292, height * .57, height * .055, -1.6, 1.6); ctx.stroke();
      ctx.fillStyle = "#425d54";
      ctx.beginPath();
      ctx.moveTo(width * .76, height * .31); ctx.lineTo(width * .68, height * .4);
      ctx.lineTo(width * .7, height * .65); ctx.lineTo(width * .82, height * .65);
      ctx.lineTo(width * .84, height * .4); ctx.closePath(); ctx.fill();
    } else {
      ctx.save();
      ctx.translate(width * .24, height * .58);
      ctx.rotate(-.24);
      roundRect(-width * .07, -height * .06, width * .14, height * .17, 9, "#773e33", "#936145");
      roundRect(-width * .017, -height * .1, width * .05, height * .24, 5, "#a06345", "#a97b56");
      ctx.restore();
      ctx.strokeStyle = "#bbab87";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(width * .76, height * .33); ctx.lineTo(width * .76, height * .46);
      ctx.quadraticCurveTo(width * .76, height * .52, width * .79, height * .46); ctx.stroke();
      ctx.lineWidth = 1;
    }
    roundRect(width * .37, height * .56, width * .32, height * .18, 6, "#88806a", "#b8a780");
    roundRect(width * .38, height * .55, width * .3, height * .072, 4, "#a0957a", "#dfc796");
    roundRect(width * .5, height * .61, width * .065, height * .05, 2, "#5b584a", "#e1cba7");
    if (useKey) {
      ctx.fillStyle = "#355b7a";
      ctx.beginPath(); ctx.ellipse(width * .615, height * .585, width * .022, height * .016, -.4, 0, TAU); ctx.fill();
    }
  }
  function frame(room, t) {
    ctx.clearRect(0, 0, width, height);
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, room === "theater" ? "#1c211e" : "#222823");
    sky.addColorStop(.65, "#111815");
    sky.addColorStop(1, "#080c0b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    glow(width * .53, height * .16, width * .46, "rgba(220,173,106,.13)");
    if (room.startsWith("cabinet-")) {
      cabinet(room === "cabinet-manager");
    } else if (room === "booth") {
      ctx.fillStyle = "#30362e";
      ctx.fillRect(0, 0, width, height * .72);
      ctx.fillStyle = "#1e2723";
      for (let i = 0; i < 4; i++) ctx.fillRect(width * (.12 + i * .19), height * .17, width * .145, height * .34);
      ctx.strokeStyle = "rgba(195,222,205,.18)";
      for (let i = 0; i < 9; i++) {
        const x = width * (.14 + i * .025);
        ctx.beginPath(); ctx.moveTo(x, height * .18); ctx.lineTo(x - 13 - (i % 3) * 4, height * .48); ctx.stroke();
      }
      roundRect(width * .11, height * .45, width * .78, height * .29, 5, "#171d19", "#56513e");
      roundRect(width * .19, height * .47, width * .6, height * .22, 3, "#252b26", "#625a44");
      bobbin(width * .33, height * .53, height * .15, t);
      bobbin(width * .65, height * .52, height * .125, t * .72, false);
      roundRect(width * .44, height * .51, width * .16, height * .14, 4, "#3b4036", "#b3a47b");
      ctx.fillStyle = "#d9b36f";
      ctx.fillRect(width * .485, height * .537, width * .07, height * .042);
      glow(width * .54, height * .57, width * .45, "rgba(242,190,112,.15)");
      project(t);
      silhouette(width * .81, height * .76, height / 540, Math.sin(t / 900));
    } else if (room === "hall") {
      ctx.fillStyle = "#34352b";
      ctx.fillRect(0, 0, width, height * .68);
      ctx.fillStyle = "#151a17";
      ctx.beginPath(); ctx.moveTo(width * .7, height * .16); ctx.lineTo(width, height * .04);
      ctx.lineTo(width, height * .82); ctx.lineTo(width * .68, height * .68); ctx.closePath(); ctx.fill();
      for (let row = 0; row < 4; row++) {
        const y = height * (.52 + row * .085);
        ctx.fillStyle = row % 2 ? "#564135" : "#47352d";
        ctx.fillRect(width * (.11 + row * .03), y, width * (.59 - row * .065), height * .05);
        ctx.fillStyle = "#1c211e";
        for (let n = 0; n < 6 - row; n++) {
          const x = width * (.16 + row * .03 + n * .08);
          ctx.beginPath(); ctx.arc(x, y - 5, 5, 0, TAU); ctx.fill();
        }
      }
      glow(width * .83, height * .27, width * .28, "rgba(232,182,108,.24)");
      silhouette(width * .38, height * .81, height / 650);
    } else if (room === "reel") {
      ctx.fillStyle = "#44483b";
      ctx.fillRect(0, 0, width, height * .73);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? "#222921" : "#282d24";
        ctx.fillRect(width * (i * .13), height * .14, width * .11, height * .47);
      }
      roundRect(width * .12, height * .56, width * .75, height * .2, 3, "#20251e", "#696347");
      bobbin(width * .5, height * .51, height * .23, 0, false);
      roundRect(width * .38, height * .47, width * .24, height * .08, 2, "#a28650", "#e1c58f");
      ctx.fillStyle = "#e2d2af";
      ctx.fillRect(width * .43, height * .49, width * .14, height * .025);
      glow(width * .5, height * .49, width * .26, "rgba(240,189,112,.16)");
      silhouette(width * .77, height * .82, height / 590);
    } else {
      ctx.fillStyle = "#171d1b";
      ctx.fillRect(0, 0, width, height);
      const screen = ctx.createLinearGradient(0, height * .15, 0, height * .75);
      screen.addColorStop(0, "#d9c7a0"); screen.addColorStop(1, "#897a5f");
      roundRect(width * .18, height * .1, width * .64, height * .53, 3, screen, "#9e8d69");
      glow(width * .5, height * .42, width * .65, "rgba(232,206,160,.23)");
      for (let row = 0; row < 4; row++) {
        const y = height * (.68 + row * .085);
        ctx.fillStyle = row % 2 ? "#563d32" : "#704d39";
        ctx.fillRect(width * (.02 + row * .06), y, width * (.96 - row * .12), height * .05);
        ctx.fillStyle = "#1a201c";
        for (let n = 0; n < 10 - row * 2; n++) {
          const x = width * (.055 + row * .055 + n * (.095 - row * .006));
          ctx.beginPath(); ctx.arc(x, y - 5, 5, 0, TAU); ctx.fill();
        }
      }
      silhouette(width * .5, height * .76, height / 720);
    }
    const fade = ctx.createLinearGradient(0, 0, 0, height);
    fade.addColorStop(0, "rgba(0,0,0,.12)");
    fade.addColorStop(.55, "transparent");
    fade.addColorStop(1, "rgba(0,0,0,.47)");
    ctx.fillStyle = fade; ctx.fillRect(0, 0, width, height);
    grain(t);
  }

  let current = "booth", time = performance.now();
  function set(room) { current = room; }
  function render(now) { frame(current, now - time); requestAnimationFrame(render); }
  requestAnimationFrame(render);
  return {set};
})();
