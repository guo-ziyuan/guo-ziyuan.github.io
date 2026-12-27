// Keep every comparison readable when scripts are unavailable.
for (const section of document.querySelectorAll('[data-switcher]')) {
  const controls = section.querySelector('.choices');
  const buttons = Array.from(controls.querySelectorAll('button'));
  function selectPanel(selected) {
    for (const button of buttons) {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      panel.hidden = button !== selected;
      button.setAttribute('aria-pressed', String(button === selected));
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => selectPanel(button));
  }
  // Keep direct links to wireframe versions usable.
  function linkedButton() {
    return buttons.find(button => button.getAttribute('aria-controls') === location.hash.slice(1));
  }
  selectPanel(linkedButton() || controls.querySelector('[aria-pressed="true"]'));
  window.addEventListener('hashchange', () => {
    const button = linkedButton();
    if (button) {
      selectPanel(button);
      controls.scrollIntoView({ block: 'start' });
    }
  });
  controls.hidden = false;
}

const carousel = document.querySelector('.carousel');
const track = carousel.querySelector('.findings');
const topics = Array.from(carousel.querySelectorAll('.choices button'));
const cards = topics.map(button => document.getElementById(button.getAttribute('aria-controls')));
let current = 0;

function selectFinding(index) {
  const count = cards.length;
  const next = (index + count) % count;
  const distance = Math.abs(next - current);
  // Fade directly to a distant topic instead of sliding across several cards.
  track.classList.toggle('is-jumping', distance > 1 && distance < count - 1);
  if (distance && track.contains(document.activeElement)) {
    topics[next].focus({ preventScroll: true });
  }
  current = next;

  // Use the shortest circular distance so the last and first cards are neighbors.
  cards.forEach((card, i) => {
    let offset = i - current;
    if (offset > count / 2) offset -= count;
    if (offset < -count / 2) offset += count;
    const active = offset === 0;
    card.style.setProperty('--offset', offset);
    card.dataset.position = active ? 'current' : Math.abs(offset) === 1 ? 'neighbor' : 'outside';
    card.inert = !active;
    card.setAttribute('aria-hidden', String(!active));
    topics[i].setAttribute('aria-pressed', String(active));
  });
}

function linkedFinding() {
  return cards.findIndex(card => card.id === location.hash.slice(1));
}

selectFinding(Math.max(0, linkedFinding()));
carousel.querySelector('.carousel-nav').hidden = false;
window.addEventListener('hashchange', () => {
  const index = linkedFinding();
  if (index < 0) return;
  selectFinding(index);
  carousel.scrollIntoView({ block: 'start' });
});

topics.forEach((button, index) => button.addEventListener('click', () => selectFinding(index)));
carousel.querySelector('.previous').addEventListener('click', () => selectFinding(current - 1));
carousel.querySelector('.next').addEventListener('click', () => selectFinding(current + 1));
carousel.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  selectFinding(current + (event.key === 'ArrowLeft' ? -1 : 1));
  topics[current].focus({ preventScroll: true });
});

// Leave vertical scrolling and pinch zoom to the browser. Only a horizontal
// drag moves the cards, so tapping either image can still open the full frame.
let pointer = null;
let dragged = false;
track.addEventListener('dragstart', event => event.preventDefault());
track.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  dragged = false;
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  event.target.setPointerCapture(event.pointerId);
});
track.addEventListener('pointermove', event => {
  if (event.pointerId !== pointer?.id) return;
  const dx = event.clientX - pointer.x;
  if (!dragged) {
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - pointer.y)) return;
    dragged = true;
    track.classList.add('is-dragging');
  }
  const limit = track.clientWidth * .75;
  track.style.setProperty('--drag', Math.max(-limit, Math.min(dx, limit)) + 'px');
});

function finishDrag(event) {
  if (event.pointerId !== pointer?.id) return;
  const dx = event.clientX - pointer.x;
  pointer = null;
  track.classList.remove('is-dragging');
  track.style.removeProperty('--drag');
  if (dragged && event.type === 'pointerup' && Math.abs(dx) > Math.min(72, track.clientWidth * .13)) {
    selectFinding(current - Math.sign(dx));
  }
}
track.addEventListener('pointerup', finishDrag);
track.addEventListener('pointercancel', finishDrag);
track.addEventListener('lostpointercapture', finishDrag);
track.addEventListener('click', event => {
  if (dragged && event.detail) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);

// A trackpad sends a burst of wheel events for one swipe, including momentum.
let wheelDistance = 0;
let wheelEnd;
track.addEventListener('wheel', event => {
  if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
  event.preventDefault();
  clearTimeout(wheelEnd);
  wheelEnd = setTimeout(() => { wheelDistance = 0; }, 180);
  if (Math.abs(wheelDistance) >= 40) return;
  wheelDistance += event.deltaX;
  if (Math.abs(wheelDistance) >= 40) selectFinding(current + Math.sign(wheelDistance));
}, { passive: false });

const viewer = document.querySelector('.screen-viewer');
const preview = viewer.querySelector('img');
if (typeof viewer.showModal === 'function') {
  document.addEventListener('click', event => {
    const link = event.target.closest('.screen-link');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const image = link.querySelector('img');
    const crop = link.getBoundingClientRect();
    const full = image.getBoundingClientRect();
    // Center the excerpt in the full screen, even when the dialog changes scale.
    const focus = link.closest('.revision') && full.height
      ? (crop.top + crop.height / 2 - full.top) / full.height
      : 0;
    preview.onload = () => {
      viewer.scrollTop = focus * preview.clientHeight - (viewer.clientHeight - preview.offsetTop) / 2;
    };
    preview.alt = image.alt;
    preview.src = link.href;
    viewer.showModal();
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
}
