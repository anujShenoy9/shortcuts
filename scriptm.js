// ---------- State ----------
let allShortcuts = [];          // every record loaded from JSON
let activeSoftware = "All";     // current software filter
const practice = new Map();     // Map keeps the practice list: key = "software|action", no duplicates

// ---------- DOM references ----------
const tbody = document.getElementById("tbody");
const searchBox = document.getElementById("search");
const sortSelect = document.getElementById("sort");
const filtersDiv = document.getElementById("filters");
const message = document.getElementById("message");
const tipBox = document.getElementById("tip");
const practiceList = document.getElementById("practice-list");
const practiceEmpty = document.getElementById("practice-empty");
const clearBtn = document.getElementById("clear-practice");

// ---------- 1. Load data with fetch + async/await ----------
async function loadData() {
  try {
    const response = await fetch("shortcuts.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    allShortcuts = await response.json();
    buildFilterButtons();
    render();
  } catch (error) {
    // Simple message when data cannot be loaded
    message.textContent = "Could not load shortcuts.json. Run the page with VS Code Live Server and check the file name.";
    console.error(error);
  }
}

// ---------- 2. Software buttons (unique names via Map) ----------
function buildFilterButtons() {
  const names = new Map();
  allShortcuts.forEach(item => names.set(item.software, true));
  ["All", ...names.keys()].forEach(name => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = name;
    if (name === activeSoftware) btn.classList.add("active");
    btn.addEventListener("click", () => {
      activeSoftware = name;
      document.querySelectorAll(".filters button").forEach(b => b.classList.toggle("active", b === btn));
      render();
    });
    filtersDiv.appendChild(btn);
  });
}

// ---------- 3. Filter (software button + search) then sort ----------
function getVisibleRecords() {
  const q = searchBox.value.trim().toLowerCase();
  let list = allShortcuts
    .filter(s => activeSoftware === "All" || s.software === activeSoftware)
    .filter(s => s.software.toLowerCase().includes(q) || s.action.toLowerCase().includes(q));

  const key = sortSelect.value;
  if (key) list = [...list].sort((a, b) => a[key].localeCompare(b[key]));
  return list;
}

// Turn "Ctrl + Shift + T" into <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>T</kbd>
function keysToHtml(text) {
  return text.split(" + ")
    .map(k => `<kbd>${k}</kbd>`)
    .join('<span class="plus">+</span>');
}

// ---------- 4. Draw the table ----------
function render() {
  const list = getVisibleRecords();
  tbody.innerHTML = "";
  tipBox.hidden = true;
  message.textContent = list.length === 0 ? "No records found" : "";

  list.forEach(item => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${item.software}</td>
      <td>${item.action}</td>
      <td>${keysToHtml(item.windows)}</td>
      <td>${keysToHtml(item.mac)}</td>`;

    // Click: show a short tip
    row.addEventListener("click", () => {
      document.querySelectorAll("tbody tr.selected").forEach(r => r.classList.remove("selected"));
      row.classList.add("selected");
      tipBox.textContent = "Tip: " + item.tip;
      tipBox.hidden = false;
    });

    // Double-click: add to practice list
    row.addEventListener("dblclick", () => addToPractice(item));
    tbody.appendChild(row);
  });
}

// ---------- 5. Practice list ----------
function addToPractice(item) {
  practice.set(item.software + "|" + item.action, item);   // same key twice = no duplicate
  renderPractice();
}

function renderPractice() {
  practiceList.innerHTML = "";
  practice.forEach(item => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${item.software}</strong>: ${item.action}<small>Win ${item.windows} | Mac ${item.mac}</small>`;
    practiceList.appendChild(li);
  });
  practiceEmpty.hidden = practice.size > 0;
  clearBtn.hidden = practice.size === 0;
}

clearBtn.addEventListener("click", () => { practice.clear(); renderPractice(); });

// ---------- Events ----------
searchBox.addEventListener("input", render);     // live search while typing
sortSelect.addEventListener("change", render);   // sort when dropdown changes

loadData();
