
/* ==========================================
   VENOM V3 — CUSTOM ARC REACTOR
   3D HOLOGRAPHIC CORE ENGINE
   ========================================== */

(() => {
"use strict";

if (window.VENOM_ARC_3D) return;

const ARC = {

  color: "#20dcff",
  shape: "triangle",
  glow: 22,
  speed: 1,
  ring: "triple",

  init() {

    const mount = document.getElementById("venom-arc-mount");

    if (!mount) {
      console.error("VENOM ARC: Mount element missing");
      return;
    }

    this.mount = mount;

    this.render();
    this.events();
    this.load();

  },

  render() {

    this.mount.innerHTML = `

    <style>

    #venom-arc-mount {
      width:100%;
      position:relative;
      color:#dffaff;
      font-family:Arial,sans-serif;
      overflow:hidden;
    }

    .va3 {
      width:100%;
      padding:14px 10px;
      box-sizing:border-box;
      text-align:center;
      background:
        radial-gradient(
          ellipse at 50% 48%,
          rgba(0,111,145,.13),
          transparent 68%
        );
    }

    .va3-heading {
      font-size:11px;
      letter-spacing:3px;
      color:#51dfff;
      margin-bottom:10px;
    }

    .va3-stage {
      width:100%;
      height:290px;
      display:flex;
      justify-content:center;
      align-items:center;
      perspective:900px;
      overflow:hidden;
      position:relative;
    }

    .va3-reactor {
      position:relative;
      width:210px;
      height:210px;
      transform-style:preserve-3d;
      transform:rotateX(13deg);
      animation:va3-float 4s ease-in-out infinite;
    }

    @keyframes va3-float {
      0%,100% {
        transform:rotateX(13deg) translateY(0);
      }
      50% {
        transform:rotateX(13deg) translateY(-7px);
      }
    }

    .va3-layer {
      position:absolute;
      inset:0;
      border-radius:50%;
      display:flex;
      justify-content:center;
      align-items:center;
      transform-style:preserve-3d;
    }

    .va3-back {
      inset:10px;
      border:8px solid #152c3b;
      box-shadow:
        0 0 0 3px #304d5d,
        0 0 25px var(--arc-glow);
      transform:translateZ(-18px);
    }

    .va3-ring {
      border:2px solid var(--arc-color);
      box-shadow:
        0 0 10px var(--arc-color),
        inset 0 0 12px var(--arc-glow);
    }

    .va3-ring-one {
      inset:5px;
      animation:va3-spin 12s linear infinite;
      border-style:dashed;
    }

    .va3-ring-two {
      inset:22px;
      animation:va3-spin-reverse 9s linear infinite;
      border-width:4px;
      border-style:double;
    }

    .va3-ring-three {
      inset:40px;
      border:3px solid #8cefff;
      box-shadow:0 0 15px var(--arc-color);
    }

    @keyframes va3-spin {
      to { transform:rotateZ(360deg); }
    }

    @keyframes va3-spin-reverse {
      to { transform:rotateZ(-360deg); }
    }

    .va3-core {
      width:105px;
      height:105px;
      display:flex;
      justify-content:center;
      align-items:center;
      background:
        radial-gradient(circle,#ffffff 0%,var(--arc-color) 20%,#07516d 65%,#03121e 100%);
      border:5px solid #a7f4ff;
      box-shadow:
        0 0 15px #fff,
        0 0 35px var(--arc-color),
        0 0 65px var(--arc-glow);
      transform:translateZ(15px);
      transition:all .3s;
    }

    .va3-core svg {
      width:70%;
      height:70%;
      filter:drop-shadow(0 0 8px white);
    }

    .va3-reactor.circle .va3-core {
      border-radius:50%;
    }

    .va3-reactor.triangle .va3-core {
      clip-path:polygon(50% 0%,100% 88%,0% 88%);
      border-radius:0;
    }

    .va3-reactor.hexagon .va3-core {
      clip-path:polygon(25% 0%,75% 0%,100% 50%,75% 100%,25% 100%,0% 50%);
    }

    .va3-reactor.diamond .va3-core {
      clip-path:polygon(50% 0%,100% 50%,50% 100%,0% 50%);
    }

    .va3-reactor.triangle .va3-core svg {
      transform:translateY(5px);
    }

    .va3-bottom {
      position:absolute;
      bottom:4px;
      font-size:9px;
      letter-spacing:3px;
      color:#5598b1;
    }

    .va3-panel {
      width:100%;
      max-width:420px;
      margin:0 auto;
      border:1px solid rgba(39,180,215,.23);
      border-radius:13px;
      background:rgba(4,17,29,.75);
      padding:13px;
      box-sizing:border-box;
      text-align:left;
    }

    .va3-panel-title {
      font-size:10px;
      color:#58dcff;
      letter-spacing:2px;
      margin-bottom:12px;
    }

    .va3-row {
      display:flex;
      align-items:center;
      gap:8px;
      flex-wrap:wrap;
      margin-bottom:13px;
    }

    .va3-row label {
      font-size:10px;
      color:#9bbbc9;
      width:75px;
    }

    .va3-btn {
      border:1px solid #244b60;
      color:#c4eafa;
      background:#081b2a;
      border-radius:7px;
      padding:8px 11px;
      font-size:10px;
      cursor:pointer;
    }

    .va3-btn.active {
      border-color:var(--arc-color);
      color:var(--arc-color);
      box-shadow:0 0 9px var(--arc-glow);
    }

    .va3-color {
      width:24px;
      height:24px;
      padding:0;
      border-radius:50%;
      border:2px solid #516477;
      background:var(--c);
      cursor:pointer;
    }

    .va3-color.active {
      outline:2px solid white;
      outline-offset:3px;
    }

    .va3-range {
      flex:1;
      min-width:100px;
      accent-color:#1bdcff;
    }

    .va3-actions {
      display:flex;
      gap:8px;
      margin-top:8px;
    }

    .va3-actions button {
      flex:1;
      padding:11px 5px;
      border-radius:8px;
      border:1px solid #1687a8;
      background:#092b40;
      color:#dffaff;
      font-size:10px;
      cursor:pointer;
    }

    .va3-actions .primary {
      background:#075477;
      border-color:#27dfff;
    }

    @media(max-width:400px) {
      .va3-stage { height:250px; }
      .va3-reactor {
        transform:scale(.9);
      }
      .va3-panel { padding:10px; }
    }

    @media(min-width:700px) {
      .va3-stage { height:320px; }
      .va3-reactor {
        width:235px;
        height:235px;
      }
    }

    </style>

    <section class="va3">

      <div class="va3-heading">
        ◈ VENOM ARC REACTOR
      </div>

      <div class="va3-stage">

        <div class="va3-reactor triangle" id="va3-reactor">

          <div class="va3-layer va3-back"></div>

          <div class="va3-layer va3-ring va3-ring-one"></div>

          <div class="va3-layer va3-ring va3-ring-two"></div>

          <div class="va3-layer va3-ring va3-ring-three"></div>

          <div class="va3-layer va3-core">

            <svg viewBox="0 0 100 100">
              <path
                d="M50 10 L90 82 L10 82 Z"
                fill="none"
                stroke="white"
                stroke-width="4"
                stroke-linejoin="round"
              />
              <path
                d="M50 25 L76 73 L24 73 Z"
                fill="white"
                opacity=".85"
              />
            </svg>

          </div>

        </div>

        <div class="va3-bottom">
          POWER CORE • ACTIVE
        </div>

      </div>

      <div class="va3-panel">

        <div class="va3-panel-title">
          ◈ CUSTOMIZATION
        </div>

        <div class="va3-row">
          <label>CORE</label>

          <button class="va3-btn active" data-shape="triangle">△</button>
          <button class="va3-btn" data-shape="circle">◉</button>
          <button class="va3-btn" data-shape="hexagon">⬡</button>
          <button class="va3-btn" data-shape="diamond">◇</button>
        </div>

        <div class="va3-row">
          <label>COLOR</label>

          <button class="va3-color active" data-color="#20dcff" style="--c:#20dcff"></button>
          <button class="va3-color" data-color="#ff304f" style="--c:#ff304f"></button>
          <button class="va3-color" data-color="#a855f7" style="--c:#a855f7"></button>
          <button class="va3-color" data-color="#ffc247" style="--c:#ffc247"></button>
          <button class="va3-color" data-color="#00ffa6" style="--c:#00ffa6"></button>
          <button class="va3-color" data-color="#ffffff" style="--c:#ffffff"></button>
        </div>

        <div class="va3-row">
          <label>GLOW</label>
          <input class="va3-range" id="va3-glow" type="range" min="0" max="60" value="22">
        </div>

        <div class="va3-row">
          <label>RING</label>
          <button class="va3-btn" data-ring="single">1X</button>
          <button class="va3-btn active" data-ring="triple">3X</button>
        </div>

        <div class="va3-row">
          <label>ROTATION</label>
          <input class="va3-range" id="va3-speed" type="range" min="0" max="3" step=".1" value="1">
        </div>

        <div class="va3-actions">
          <button id="va3-reset">↻ RESET</button>
          <button id="va3-save">▣ SAVE</button>
        </div>

      </div>

    </section>
    `;

    this.apply();
  },

  apply() {

    const reactor = this.mount.querySelector("#va3-reactor");

    reactor.className = "va3-reactor " + this.shape;

    this.mount.style.setProperty("--arc-color",this.color);

    this.mount.style.setProperty(
      "--arc-glow",
      `0 0 ${this.glow}px ${this.color}`
    );

    reactor.querySelectorAll(".va3-ring").forEach(r => {
      r.style.display = this.ring === "single" &&
        r.classList.contains("va3-ring-two") ? "none" : "";

      if (this.ring === "single" &&
          r.classList.contains("va3-ring-three")) {
        r.style.display = "none";
      }
    });

    const spin = this.mount.querySelectorAll(".va3-ring");

    spin.forEach(el => {
      el.style.animationDuration =
        this.speed === 0 ? "0s" : (12 / this.speed) + "s";
    });

    reactor.style.animationPlayState =
      this.speed === 0 ? "paused" : "running";
  },

  events() {

    this.mount.querySelectorAll("[data-shape]").forEach(btn => {

      btn.onclick = () => {

        this.shape = btn.dataset.shape;
        this.select("[data-shape]",btn);
        this.apply();

      };

    });

    this.mount.querySelectorAll("[data-color]").forEach(btn => {

      btn.onclick = () => {

        this.color = btn.dataset.color;
        this.select("[data-color]",btn);
        this.apply();

      };

    });

    this.mount.querySelectorAll("[data-ring]").forEach(btn => {

      btn.onclick = () => {

        this.ring = btn.dataset.ring;
        this.select("[data-ring]",btn);
        this.apply();

      };

    });

    this.mount.querySelector("#va3-glow").oninput = e => {

      this.glow = Number(e.target.value);
      this.apply();

    };

    this.mount.querySelector("#va3-speed").oninput = e => {

      this.speed = Number(e.target.value);
      this.apply();

    };

    this.mount.querySelector("#va3-save").onclick = () => {

      const data = {
        color:this.color,
        shape:this.shape,
        glow:this.glow,
        speed:this.speed,
        ring:this.ring
      };

      localStorage.setItem(
        "VENOM_ARC_3D",
        JSON.stringify(data)
      );

      alert("VENOM ARC DESIGN SAVED");

    };

    this.mount.querySelector("#va3-reset").onclick = () => {

      this.color = "#20dcff";
      this.shape = "triangle";
      this.glow = 22;
      this.speed = 1;
      this.ring = "triple";

      this.mount.querySelector("#va3-glow").value = 22;
      this.mount.querySelector("#va3-speed").value = 1;

      this.select(
        "[data-shape]",
        this.mount.querySelector('[data-shape="triangle"]')
      );

      this.select(
        "[data-color]",
        this.mount.querySelector('[data-color="#20dcff"]')
      );

      this.select(
        "[data-ring]",
        this.mount.querySelector('[data-ring="triple"]')
      );

      this.apply();

    };

  },

  select(selector,selected) {

    this.mount.querySelectorAll(selector).forEach(b => {
      b.classList.remove("active");
    });

    selected.classList.add("active");

  },

  load() {

    const saved = localStorage.getItem("VENOM_ARC_3D");

    if (!saved) return;

    try {

      const data = JSON.parse(saved);

      if (data && typeof data === "object") {

        if (["triangle","circle","hexagon","diamond"].includes(data.shape))
          this.shape = data.shape;

        if (/^#[0-9a-f]{6}$/i.test(data.color))
          this.color = data.color;

        if (Number.isFinite(data.glow))
          this.glow = Math.max(0,Math.min(60,data.glow));

        if (Number.isFinite(data.speed))
          this.speed = Math.max(0,Math.min(3,data.speed));

        if (["single","triple"].includes(data.ring))
          this.ring = data.ring;

        this.mount.querySelector("#va3-glow").value = this.glow;
        this.mount.querySelector("#va3-speed").value = this.speed;

        this.select(
          "[data-shape]",
          this.mount.querySelector(`[data-shape="${this.shape}"]`)
        );

        this.select(
          "[data-color]",
          this.mount.querySelector(`[data-color="${this.color}"]`)
        );

        this.select(
          "[data-ring]",
          this.mount.querySelector(`[data-ring="${this.ring}"]`)
        );

        this.apply();

      }

    } catch(error) {
      console.warn("ARC saved design could not be loaded",error);
    }

  }

};

window.VENOM_ARC_3D = ARC;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded",()=>ARC.init());
} else {
  ARC.init();
}

})();
