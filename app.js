const ANCHOR_DATE = new Date(2025, 7, 1);
const MS_PER_DAY = 86400000;

let lastKnownDays;

function stripTime(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function getToday() {
  return stripTime(new Date());
}

function daysSinceAnchor(date) {
  return Math.floor((stripTime(date) - ANCHOR_DATE) / MS_PER_DAY);
}

function formatDate(date) {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function updateCounter() {
  const today = getToday();
  const days = daysSinceAnchor(today);

  document.getElementById("day-count").textContent = String(days);
  document.getElementById("today-label").textContent = `Today: ${formatDate(today)}`;
}

function parseInputDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function handleSearch(event) {
  event.preventDefault();

  const input = document.getElementById("date-input");
  const selected = parseInputDate(input.value);
  const days = daysSinceAnchor(selected);

  document.getElementById("search-result-date").textContent = formatDate(selected);
  document.getElementById("search-result-count").textContent = String(days);

  const result = document.getElementById("search-result");
  result.hidden = false;
}

function init() {
  updateCounter();
  lastKnownDays = daysSinceAnchor(getToday());

  document.getElementById("date-search-form").addEventListener("submit", handleSearch);

  setInterval(() => {
    const today = getToday();
    const currentDays = daysSinceAnchor(today);
    if (currentDays !== lastKnownDays) {
      lastKnownDays = currentDays;
      updateCounter();
    }
  }, 60000);
}

document.addEventListener("DOMContentLoaded", init);
