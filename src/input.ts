export function controls(
  canvas: HTMLCanvasElement,
  stick: HTMLElement,
  run: HTMLElement,
  jump: HTMLElement,
) {
  const keys = new Set<string>(),
    abort = new AbortController(),
    opts = { signal: abort.signal };
  let left = -1,
    right = -1,
    lx = 0,
    ly = 0,
    rx = 0,
    ry = 0;
  const state = {
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    run: false,
    jump: false,
    pending: false,
    enabled: true,
  };
  const stop = () => {
    keys.clear();
    left = right = -1;
    Object.assign(state, {
      x: 0,
      y: 0,
      dx: 0,
      dy: 0,
      jump: false,
      pending: false,
      run: false,
    });
    stick.style.setProperty("--knob", "translate(0,0)");
    run.classList.remove("on");
    run.setAttribute("aria-pressed", "false");
  };
  window.addEventListener("blur", stop, opts);
  document.addEventListener("visibilitychange", stop, opts);
  window.addEventListener(
    "keydown",
    (e) => {
      if (state.enabled && !e.metaKey && !e.ctrlKey) {
        keys.add(e.code);
        if (e.code === "Space") {
          e.preventDefault();
          if (!e.repeat) state.pending = true;
        }
      }
    },
    opts,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), opts);
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (right >= 0 || !state.enabled) return;
      right = e.pointerId;
      rx = e.clientX;
      ry = e.clientY;
      canvas.setPointerCapture(right);
    },
    opts,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerId === right) {
        state.dx += e.clientX - rx;
        state.dy += e.clientY - ry;
        rx = e.clientX;
        ry = e.clientY;
      }
    },
    opts,
  );
  canvas.addEventListener(
    "lostpointercapture",
    (e) => {
      if (e.pointerId === right) right = -1;
    },
    opts,
  );
  const drag = (e: PointerEvent) => {
    if (e.pointerId !== left) return;
    const x = e.clientX - lx,
      y = e.clientY - ly,
      l = Math.max(34, Math.hypot(x, y));
    state.x = x / l;
    state.y = -y / l;
    stick.style.setProperty(
      "--knob",
      "translate(" + state.x * 34 + "px," + -state.y * 34 + "px)",
    );
  };
  stick.addEventListener(
    "pointerdown",
    (e) => {
      if (left >= 0) return;
      left = e.pointerId;
      const b = stick.getBoundingClientRect();
      lx = b.left + b.width / 2;
      ly = b.top + b.height / 2;
      stick.setPointerCapture(left);
      drag(e);
    },
    opts,
  );
  stick.addEventListener("pointermove", drag, opts);
  stick.addEventListener(
    "lostpointercapture",
    (e) => {
      if (e.pointerId === left) {
        left = -1;
        state.x = state.y = 0;
        stick.style.setProperty("--knob", "translate(0,0)");
      }
    },
    opts,
  );
  const toggleRun = () => {
    state.run = !state.run;
    run.classList.toggle("on", state.run);
    run.setAttribute("aria-pressed", String(state.run));
  };
  run.addEventListener("pointerdown", toggleRun, opts);
  run.addEventListener(
    "click",
    (e) => {
      if (!e.detail) toggleRun();
    },
    opts,
  );
  jump.addEventListener(
    "pointerdown",
    (e) => {
      jump.setPointerCapture(e.pointerId);
      state.jump = true;
      state.pending = true;
    },
    opts,
  );
  jump.addEventListener("lostpointercapture", () => (state.jump = false), opts);
  const descend = document.getElementById("descend")!;
  descend.addEventListener(
    "pointerdown",
    (e) => {
      descend.setPointerCapture(e.pointerId);
      keys.add("KeyX");
    },
    opts,
  );
  descend.addEventListener(
    "lostpointercapture",
    () => keys.delete("KeyX"),
    opts,
  );
  const down = (k: string) => Number(keys.has(k));
  return {
    state,
    stop,
    dispose: () => abort.abort(),
    read() {
      return {
        x: state.x + down("KeyD") - down("KeyA"),
        y: state.y + down("KeyW") - down("KeyS"),
        run: state.run || keys.has("ShiftLeft") || keys.has("ShiftRight"),
        jump: state.pending || state.jump || keys.has("Space"),
        descend: keys.has("KeyX"),
        pan: down("ArrowRight") - down("ArrowLeft"),
      };
    },
  };
}
