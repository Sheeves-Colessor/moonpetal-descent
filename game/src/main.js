// Moonpetal Descent — boot: fit the 1280x720 stage to the window, read the
// seed from the URL (?seed=1234 shares a tower), and start at the title.
import { boot, stageShot } from "./ui.js";

const stage = document.getElementById("stage");
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener("resize", fitStage);
fitStage();

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get("seed"));
const seed = Number.isInteger(seedParam) && seedParam > 0
  ? seedParam
  : Math.floor(Math.random() * 900000) + 1000;

const shot = params.get("shot");
if (shot) stageShot(shot, seed);
else boot(seed);
