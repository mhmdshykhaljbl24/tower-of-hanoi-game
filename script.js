const diskColor = ["#fbcfe8", "#fddc58ff", "#69fa9cff", "#4c9afaff", "#8a71f8ff", "#f87575ff", "#73ebf6ff", "#ad67f7ff", "#f8b970ff", "#4a669eff"];
const diskHeigh = 20;
const minDiskWidth = 80;
const diskWidthStep = 18;
const pegA = document.getElementById('pega');
const pegB = document.getElementById('pegb');
const pegC = document.getElementById('pegc');
const winMessage = document.getElementById('winMessage');
const btnNext = document.getElementById('btnnext');
const btnReset = document.getElementById('btnReset');
const btnSolve = document.getElementById('btnSolve');
const disksCountInput = document.getElementById('disksCountInput');
const disksCountSpan = document.getElementById('disksCountSpan');
const moveCounter = document.getElementById('movecounter');
const SolutionSteps = document.getElementById("Solution Steps");
let moves = [];       //total number of steps//
let currentMove = 0;  //number of steps completed so far//
let autoTimer = null;
let n = 3;
let isAutoSolving = false;
let isMoving = false;

/* Helpers*/

function peg_center(pegEl) {
  const r = pegEl.getBoundingClientRect();
  return r.left + r.width / 2;
}

function diskRect(diskEl) {
  return diskEl.getBoundingClientRect();
}

function set_nextEnablod(enabled) {
  btnNext.disabled = !enabled;
  if (enabled) {
    btnNext.removeAttribute("disabled");
    btnNext.style.pointerEvents = "auto";
  }
  else {
    btnNext.setAttribute("disabled", "disabled");
    btnNext.style.pointerEvents = "none";
  }
}

function updatediskscount() {
  n = Number(disksCountInput.value);
  disksCountSpan.textContent = String(n);
}

function updatemovecounter() {
  moveCounter.textContent = "move" + currentMove + "/" + moves.length;
}

function update_solve_buttomtext() {
  btnSolve.textContent = isAutoSolving ? "stop" : "solve";
}


/* Layout*/

function layoutpeg(peg) {
  const disks = Array.from(peg.children);
  for (let i = 0; i < disks.length; i++) {
    const disk = disks[i];
    const levelfrombottom = disks.length - 1 - i;
    disk.style.bottom = (levelfrombottom * diskHeigh) + "px";
  }
}

function layoutallpeg() {
  layoutpeg(pegA);
  layoutpeg(pegB);
  layoutpeg(pegC);
}

/*build / reset  */

function builddisk(count) {
  pegA.innerHTML = '';
  pegB.innerHTML = '';
  pegC.innerHTML = '';

  for (let i = 1; i <= count; i++) {
    const disk = document.createElement("div");
    disk.className = 'disk';
    disk.style.backgroundColor = diskColor[(i - 1) % diskColor.length];
    disk.id = "disk" + i;
    disk.style.width = (minDiskWidth + (i - 1) * diskWidthStep + "px");
    pegA.appendChild(disk);
  }
  layoutallpeg();
  winMessage.style.display = 'none';
}

function reset_game() {
  stop_auto_solve();
  updatediskscount();
  builddisk(n);
  moves = [];
  currentMove = 0;
  winMessage.style.display = 'none';
  hanoi(n, 'pega', 'pegc', 'pegb');
  renderSolutionSteps();
  highlightCurrentStep();
  updatemovecounter();
  set_nextEnablod(true);
  isMoving = false;
}
/*hanoi solve*/
function hanoi(n, from, to, aux) {
  if (n === 1) {
    moves.push([from, to]);
    return;
  }
  hanoi(n - 1, from, aux, to);
  moves.push([from, to]);
  hanoi(n - 1, aux, to, from);
}

function solve() {
  updatediskscount();
  builddisk(n);
  moves = [];
  currentMove = 0;
  hanoi(n, 'pega', 'pegc', 'pegb');
  renderSolutionSteps();
  highlightCurrentStep();
  updatemovecounter();
}
/*******
 * Animation (3 steps)
 * 1) lift up
 * 2) move horizontally
 * 3) drop handled
 ********/
function animateMove3Steps(disk, fromPegEl, toPegEl, liftY = 250, stepTime = 80) {
  return new Promise((resolve) => {

    const start = diskRect(disk);
    const startX = start.left + start.width / 2;
    const startY = start.top;

    const targetX = peg_center(toPegEl);
    disk.classList.add("flying");
    disk.style.width = start.width + "px";
    disk.style.height = start.height + "px";
    disk.style.left = startX + "px";
    disk.style.transform = "translateX(-50%)";
    disk.style.top = startY + "px";
    disk.style.transform = "none";
    setTimeout(() => {
      disk.style.transition = `top ${stepTime}ms ease`;

      disk.style.top = (startY - liftY) + "px";
    }, 0);

    setTimeout(() => {
      disk.style.transition = `left ${stepTime}ms ease`;
      disk.style.left = targetX + "px";
    }, stepTime);

    setTimeout(() => {
      resolve();
    }, stepTime * 2);
  });
}
/*move disk(with validation)*/
async function movedisk(frompeg, topeg) {
  const from = document.getElementById(frompeg);
  const to = document.getElementById(topeg);
  const disk = from.firstElementChild;
  if (!disk) return;
  const topDisk = to.firstElementChild;

  if (topDisk && topDisk.offsetWidth < disk.offsetWidth) {
    window.alert("لا يمكن وضع قرص كبير فوق صغير");
    return;
  }

  await animateMove3Steps(disk, from, to);
  to.insertBefore(disk, to.firstElementChild);
  layoutallpeg();
  const end = diskRect(disk);
  const flyingTop = parseFloat(disk.style.top);
  disk.style.transition = "top 220ms ease ";
  disk.style.top = end.top + "px";

  setTimeout(() => {
    disk.classList.remove("flying");
    disk.style.transition = "";
    disk.style.left = "";
    disk.style.top = "";
    disk.style.transform = "";
  }, 240);

  return true;
}
/*next move(manual)*/
async function doNextMove() {
  if (isMoving) return false;
  if (currentMove >= moves.length) {
    updatemovecounter();
    winMessage.style.display = 'block';
    return false;
  }
  isMoving = true;
  set_nextEnablod(false);
  const [frompeg, topeg] = moves[currentMove];
  const ok = await movedisk(frompeg, topeg);
  if (!ok) {
    isMoving = false;
    set_nextEnablod(true);
    return false;
  }
  currentMove++;
  renderSolutionSteps();
  highlightCurrentStep();
  updatemovecounter();
  isMoving = false;
  if (!isAutoSolving && currentMove < moves.length) {
    set_nextEnablod(true);
  }
  return true;
}

/*auto solve*/
function stop_auto_solve() {
  if (autoTimer) clearTimeout(autoTimer);
  autoTimer = null;
  isAutoSolving = false;
  update_solve_buttomtext();
  set_nextEnablod(true);
  isMoving = false;
}

function start_auto_solve() {
  winMessage.style.display = "none";
  stop_auto_solve();

  const has_solution = moves.length > 0;
  const at_end = currentMove >= moves.length;
  if (!has_solution || at_end) {
    solve();
    renderSolutionSteps();
  }
  isAutoSolving = true;
  update_solve_buttomtext();
  set_nextEnablod(false);

  async function tick() {
    if (!isAutoSolving) return;

    const moved = await doNextMove();
    if (!moved) {
      stop_auto_solve();
      return;
    }

    autoTimer = setTimeout(tick, 600);
  }

  tick();
}

function toggle_autosolve() {
  if (isAutoSolving) {
    stop_auto_solve();
  }
  else {
    start_auto_solve();
  }
}
/*events*/
disksCountInput.addEventListener('input', () => {
  updatediskscount();
  builddisk(n);
  moves = [];
  currentMove = 0;
  hanoi(n, 'pega', 'pegc', 'pegb');
  renderSolutionSteps();
  highlightCurrentStep();
  updatemovecounter();
  stop_auto_solve();
});

document.addEventListener("DOMContentLoaded", () => {
  updatediskscount();
  builddisk(n);
  hanoi(n, 'pega', 'pegc', 'pegb');
  updatediskscount();
  update_solve_buttomtext();
  btnNext.addEventListener('click', doNextMove);
  btnSolve.addEventListener('click', toggle_autosolve);
  btnReset.addEventListener('click', reset_game);
});

function pegLabel(Id) {
  if (Id === "pegA") return "pegA";
  if (Id === "pegB") return "pegB";
  if (Id === "pegC") return "pegC";
  return Id;
}

function renderSolutionSteps() {
  if (!SolutionSteps)
    return;
  SolutionSteps.innerHTML = "";
  for (let i = 0; i < moves.length; i++) {
    const [from, to] = moves[i];
    const li = document.createElement("li");
    li.textContent = "move disk from" + "  " + pegLabel(from) + "  " + "to" + "  " + pegLabel(to);
    SolutionSteps.appendChild(li);
  }
}

function highlightCurrentStep() {
  if (!SolutionSteps)
    return;
  if (!SolutionSteps.children.length)
    return;
  const items = SolutionSteps.children;

  for (let i = 0; i < items.length; i++) {
    items[i].classList.remove("active-step");
  }

  if (items[currentMove]) {
    items[currentMove].classList.add("active-step");
  }
}