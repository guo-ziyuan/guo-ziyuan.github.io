// Keep every comparison readable when scripts are unavailable.
for (const section of document.querySelectorAll('[data-switcher]')) {
  const controls = section.querySelector('.choices');
  const buttons = controls.querySelectorAll('button');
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
  selectPanel(controls.querySelector('[aria-pressed="true"]'));
  controls.hidden = false;
}

const viewer = document.querySelector('.screen-viewer');
const preview = viewer.querySelector('img');
if (typeof viewer.showModal === 'function') {
  for (const link of document.querySelectorAll('.screen-link')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      preview.src = link.href;
      preview.alt = link.querySelector('img').alt;
      viewer.showModal();
      viewer.scrollTop = 0;
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
}
