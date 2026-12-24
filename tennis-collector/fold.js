// Each peg can travel from 4° to 45° relative to the neighboring hoop.
const slider = document.getElementById('fold');
const diagram = document.querySelector('.end-view');
const hoops = diagram.querySelectorAll('i');
const readout = document.getElementById('angle');

function showFold() {
  const outer = Number(slider.value);
  const third = Math.max(8, outer - 45);
  const second = Math.max(4, third - 45);
  [0, second, third, outer].forEach((angle, index) => {
    hoops[index].style.setProperty('--angle', angle + 'deg');
  });
  readout.value = outer + '°';
  const state = outer === 12 ? 'folded' : outer === 135 ? 'deployed' : 'partially open';
  slider.setAttribute('aria-valuetext', outer + ' degrees, ' + state);
  diagram.setAttribute('aria-label', 'End view of the ' + state + ' cage. Hoop angles in degrees: 0, ' + second + ', ' + third + ', ' + outer + '.');
}

showFold();
slider.addEventListener('input', showFold);
document.querySelector('.fold-controls').hidden = false;
