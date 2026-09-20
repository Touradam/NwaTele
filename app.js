const ANCHOR_DATE = new Date(2025, 7, 1);
const MS_PER_DAY = 86400000;

const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

function hasGsap() {
  return typeof window.gsap !== "undefined";
}

function motionOK() {
  return !reduceMotionQuery.matches && hasGsap();
}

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

function diffYMD(from, to) {
  let start = stripTime(from);
  let end = stripTime(to);
  if (end < start) [start, end] = [end, start];

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    days += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

function formatBreakdown({ years, months, days }) {
  const parts = [];
  if (years) parts.push(`${years} year${years === 1 ? "" : "s"}`);
  if (months) parts.push(`${months} month${months === 1 ? "" : "s"}`);
  if (days || parts.length === 0) parts.push(`${days} day${days === 1 ? "" : "s"}`);
  return parts.join(", ");
}

function formatDate(date) {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/* ---------- motion layer ---------- */

function countUp(element, target) {
  element.setAttribute("aria-live", "off");
  const state = { value: 0 };
  gsap.to(state, {
    value: target,
    duration: 1.2,
    ease: "power2.out",
    onUpdate() {
      element.textContent = String(Math.round(state.value));
    },
    onComplete() {
      element.textContent = String(target);
      element.setAttribute("aria-live", "polite");
    },
  });
}

function animateValueChange(element) {
  if (!motionOK()) return;
  gsap.fromTo(
    element,
    { y: 14, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.55, ease: "power3.out" }
  );
}

function playEntrance(days) {
  const cards = document.querySelectorAll(".counter-card, .search-card");
  const dayEl = document.getElementById("day-count");
  const todayLabel = document.getElementById("today-label");
  const breakdownEl = document.getElementById("day-breakdown");

  gsap.set(cards, { opacity: 0, y: 26 });
  gsap.set([todayLabel, breakdownEl], { opacity: 0 });

  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.to(cards, { opacity: 1, y: 0, duration: 0.8, stagger: 0.14 })
    .to([todayLabel, breakdownEl], { opacity: 1, duration: 0.5 }, "-=0.35")
    .add(() => countUp(dayEl, days), "-=0.6");
}

function initTilt() {
  const MAX_DEG = 6;

  document.querySelectorAll(".counter-card, .search-card").forEach((card) => {
    if (!hasGsap()) card.classList.add("tilt-fallback");

    card.addEventListener("pointermove", (event) => {
      if (reduceMotionQuery.matches) return;

      const rect = card.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      const rotateX = (-py * MAX_DEG).toFixed(2);
      const rotateY = (px * MAX_DEG).toFixed(2);

      card.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`);

      if (hasGsap()) {
        gsap.to(card, {
          rotationX: rotateX,
          rotationY: rotateY,
          transformPerspective: 1000,
          duration: 0.5,
          ease: "power2.out",
        });
      } else {
        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
      }
    });

    card.addEventListener("pointerleave", () => {
      if (hasGsap()) {
        gsap.to(card, {
          rotationX: 0,
          rotationY: 0,
          duration: 0.7,
          ease: "elastic.out(1, 0.6)",
        });
      } else {
        card.style.transform = "";
      }
    });
  });
}

function initMagnetic() {
  const button = document.querySelector(".search-row button");
  if (!button) return;

  button.addEventListener("pointermove", (event) => {
    if (reduceMotionQuery.matches) return;

    const rect = button.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) * 0.25;
    const y = (event.clientY - rect.top - rect.height / 2) * 0.35;
    button.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  });

  button.addEventListener("pointerleave", () => {
    button.style.translate = "0px 0px";
  });
}

function initDetailsAnimation() {
  const details = document.querySelector(".search-toggle");
  if (!details) return;

  const summary = details.querySelector("summary");
  const panel = details.querySelector(".search-panel");
  let animating = false;

  summary.addEventListener("click", (event) => {
    event.preventDefault();
    if (animating) return;

    if (!motionOK()) {
      details.open = !details.open;
      return;
    }

    animating = true;

    if (details.open) {
      panel.style.height = `${panel.scrollHeight}px`;
      panel.style.overflow = "hidden";
      gsap.to(panel, {
        height: 0,
        opacity: 0,
        duration: 0.4,
        ease: "power2.inOut",
        onComplete() {
          details.open = false;
          panel.style.cssText = "";
          animating = false;
        },
      });
    } else {
      details.open = true;
      const targetHeight = panel.scrollHeight;
      panel.style.cssText = "height: 0px; opacity: 0; overflow: hidden;";
      gsap.to(panel, {
        height: targetHeight,
        opacity: 1,
        duration: 0.45,
        ease: "power2.out",
        onComplete() {
          panel.style.cssText = "";
          animating = false;
        },
      });
    }
  });
}

/* ---------- counter logic ---------- */

function updateCounter(animate) {
  const today = getToday();
  const days = daysSinceAnchor(today);

  const dayEl = document.getElementById("day-count");
  dayEl.textContent = String(days);
  document.getElementById("today-label").textContent = `Today: ${formatDate(today)}`;
  document.getElementById("day-breakdown").textContent = formatBreakdown(diffYMD(ANCHOR_DATE, today));

  if (animate) animateValueChange(dayEl);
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

  const countEl = document.getElementById("search-result-count");
  countEl.textContent = String(days);
  document.getElementById("search-result-breakdown").textContent = formatBreakdown(
    diffYMD(ANCHOR_DATE, selected)
  );

  const result = document.getElementById("search-result");
  result.hidden = false;

  animateValueChange(countEl);
}

function init() {
  const dayEl = document.getElementById("day-count");
  const days = daysSinceAnchor(getToday());
  lastKnownDays = days;

  document.getElementById("today-label").textContent = `Today: ${formatDate(getToday())}`;
  document.getElementById("day-breakdown").textContent = formatBreakdown(
    diffYMD(ANCHOR_DATE, getToday())
  );

  if (motionOK()) {
    playEntrance(days);
  } else {
    dayEl.textContent = String(days);
  }

  document.getElementById("date-search-form").addEventListener("submit", handleSearch);

  setInterval(() => {
    const today = getToday();
    const currentDays = daysSinceAnchor(today);
    if (currentDays !== lastKnownDays) {
      lastKnownDays = currentDays;
      updateCounter(true);
    }
  }, 60000);

  initDetailsAnimation();

  if (finePointerQuery.matches) {
    initTilt();
    initMagnetic();
  }
}

document.addEventListener("DOMContentLoaded", init);
