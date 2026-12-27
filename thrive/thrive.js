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
  // Keep direct links to individual findings and wireframe versions usable.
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

const viewer = document.querySelector('.screen-viewer');
const preview = viewer.querySelector('img');
const comparison = document.querySelector('.compare-viewer');
const pair = comparison.querySelector('.pair');

if (typeof viewer.showModal === 'function') {
  for (const link of document.querySelectorAll('.compare-link')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const finding = link.closest('.revision');
      const title = finding.querySelector('h3');
      comparison.querySelector('h3').replaceChildren(...title.cloneNode(true).childNodes);
      comparison.querySelector('p').textContent = finding.querySelector('.feedback').textContent;
      pair.dataset.example = finding.id;
      pair.replaceChildren();
      for (const source of finding.querySelectorAll('figure')) {
        const figure = source.cloneNode(true);
        figure.hidden = false;
        const label = document.createElement('h4');
        label.textContent = figure.classList.contains('before') ? 'Before' : 'Final';
        figure.prepend(label);
        pair.append(figure);
      }
      comparison.showModal();
      comparison.scrollTop = 0;
    });
  }

  // Screen links in the gallery and in the comparison both open the full frame.
  document.addEventListener('click', event => {
    const link = event.target.closest('.screen-link');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const image = link.querySelector('img');
    const crop = link.getBoundingClientRect();
    const full = image.getBoundingClientRect();
    // Center the excerpt in the full screen, even when the dialog changes scale.
    const focus = link.closest('.revision, .pair') && full.height
      ? (crop.top + crop.height / 2 - full.top) / full.height
      : 0;
    preview.onload = () => {
      viewer.scrollTop = focus * preview.clientHeight - (viewer.clientHeight - preview.offsetTop) / 2;
    };
    preview.alt = image.alt;
    preview.src = link.href;
    viewer.showModal();
  });
  for (const dialog of [comparison, viewer]) {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  }
}
