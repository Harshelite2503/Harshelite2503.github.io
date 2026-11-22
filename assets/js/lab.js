/* =========================================================
   The "Foam" chapter — the loading slider and its density/buoyancy readout.
   strings.js reads window.LAB_STATE.vf to pick the harmonic the strings ring at.
   ========================================================= */
(function () {
  "use strict";

  // Illustrative constants: epoxy matrix, K46-class hollow glass microspheres, seawater.
  const RHO_MATRIX = 1.18, RHO_SPHERE = 0.46, RHO_SEA = 1.025; // g/cm³ (= kg/L)

  const state = (window.LAB_STATE = { vf: 0.4 });

  const range = document.getElementById("vfRange");
  const vfOut = document.getElementById("vfOut");
  const rhoOut = document.getElementById("rhoOut");
  const liftOut = document.getElementById("liftOut");

  function update() {
    const pct = Number(range.value);
    const vf = pct / 100;
    state.vf = vf;
    const rho = vf * RHO_SPHERE + (1 - vf) * RHO_MATRIX; // rule of mixtures, no voids
    const lift = RHO_SEA - rho;
    vfOut.textContent = pct + " vol%";
    rhoOut.textContent = rho.toFixed(2);
    const floats = lift > 0;
    liftOut.textContent = (floats ? "floats · +" : "sinks · −") + Math.abs(lift).toFixed(2) + " kg/L";
    liftOut.classList.toggle("is-float", floats);
    liftOut.classList.toggle("is-sink", !floats);
    range.style.setProperty("--fill", ((pct - range.min) / (range.max - range.min) * 100).toFixed(1) + "%");
  }
  if (range && vfOut && rhoOut && liftOut) {
    range.addEventListener("input", update);
    update();
  }
})();
