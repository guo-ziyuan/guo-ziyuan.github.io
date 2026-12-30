const get = id => document.getElementById(id);
const tasks = [...document.querySelectorAll('#tasks li')];
const names = tasks.map(task => task.textContent);
const scenario = get('scenario');
const sync = get('sync');
const run = get('run');
const panel = get('panel');
const days = [
  { day: 14, messages: 860, groups: 3100, moments: 5260, tiers: [860, 700, 400, 610] },
  { day: 15, messages: 790, groups: 2780, moments: 4890, tiers: [690, 510, 450, 550] },
  { day: 16, messages: 940, groups: 3320, moments: 5910, tiers: [980, 660, 440, 720] }
];
let batch;
let position;
let timer;
let phase;
let byTier = false;

function log(message) {
  get('latest').textContent = message;
  const row = document.createElement('div');
  row.textContent = message;
  get('history').append(row);
  get('history').scrollTop = get('history').scrollHeight;
}

function updateTasks() {
  const count = sync.checked ? 7 : 6;
  const max = count * batch.length;
  const index = Math.min(Math.floor(position / count), batch.length - 1);
  const step = position - index * count;
  get('date').textContent = 'July ' + batch[index].day +
    (batch.length > 1 ? ' · Day ' + (index + 1) + ' of 3' : '');
  get('progress').textContent = {
    idle: 'Ready',
    running: position + ' of ' + max + ' done',
    paused: 'Sign-in required',
    done: 'Complete · ' + max + ' of ' + max
  }[phase];
  get('meter').max = max;
  get('meter').value = position;
  tasks.forEach((task, i) => {
    let state = 'Pending';
    if (i >= count) state = 'Off';
    else if (i < step) state = 'Done';
    else if (i === step && phase === 'running') state = 'Running';
    else if (i === step && phase === 'paused') state = 'Paused';
    task.dataset.state = state;
    task.lastElementChild.textContent = state;
  });
  run.textContent = {
    idle: '▶ Run now', running: 'Running…', paused: 'Simulate login', done: 'Open report'
  }[phase];
  run.disabled = phase === 'running';
  scenario.disabled = phase === 'running' || phase === 'paused';
  sync.disabled = phase !== 'idle';
  get('demo').querySelector('.report-link').textContent =
    phase === 'done' ? 'Download CSV ↓' : 'View sample report →';
}

function reset() {
  clearTimeout(timer);
  phase = 'idle';
  position = 0;
  batch = scenario.value === 'missed' ? days : days.slice(-1);
  get('history').replaceChildren();
  log({
    daily: 'Ready to export yesterday’s campaigns.',
    missed: 'July 14–16 pending. Earlier dates skipped.',
    expired: 'Run to try a session timeout during step 3.'
  }[scenario.value]);
  updateTasks();
}

function advance() {
  const count = sync.checked ? 7 : 6;
  updateTasks();
  const day = batch[Math.floor(position / count)].day;
  const step = position % count;
  log('Jul ' + day + ' · ' + names[step]);
  timer = setTimeout(() => {
    position++;
    if (position === count * batch.length) {
      phase = 'done';
      log(sync.checked ? 'Reports saved. New dates appended to both sheets.' : 'Reports saved locally. Feishu sync is off.');
      updateTasks();
    } else if (scenario.value === 'expired' && position === 2) {
      phase = 'paused';
      log('Session expired. Simulate login to resume at step 3.');
      updateTasks();
      run.focus({ preventScroll: true });
    } else {
      advance();
    }
  }, batch.length === 1 ? 600 : 330);
}

tasks.forEach(task => task.append(document.createElement('span')));
run.addEventListener('click', () => {
  if (phase === 'done') return showReport();
  if (phase === 'paused') log('Session refreshed. Steps 1 and 2 already complete.');
  phase = 'running';
  advance();
});
scenario.addEventListener('change', reset);
sync.addEventListener('change', updateTasks);
get('reset').addEventListener('click', () => {
  scenario.value = 'daily';
  sync.checked = false;
  reset();
});
get('logs').addEventListener('click', () => {
  get('panel-title').textContent = 'Run log';
  get('history').hidden = false;
  get('report').hidden = true;
  panel.showModal();
});
get('close').addEventListener('click', () => panel.close());

function renderReport() {
  get('channels').setAttribute('aria-pressed', String(!byTier));
  get('tiers').setAttribute('aria-pressed', String(byTier));
  const labels = byTier ? ['Tier A', 'Tier B', 'Tier C', 'Tier S'] :
    ['Direct messages', 'Group chats', 'Moments'];
  const totals = labels.map((label, i) => batch.reduce((sum, row) => {
    const values = byTier ? row.tiers : [row.messages, row.groups, row.moments];
    return sum + values[i];
  }, 0));
  const chart = get('chart');
  chart.replaceChildren();
  labels.forEach((label, i) => {
    const line = document.createElement('div');
    line.className = 'line';
    const value = document.createElement('b');
    value.textContent = totals[i].toLocaleString('en-US');
    line.append(label, value);
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.width = (100 * totals[i] / Math.max(...totals)) + '%';
    chart.append(line, bar);
  });
  const tierSum = totals.reduce((sum, value) => sum + value, 0);
  get('note').textContent = byTier ?
    'Food coupon reach: ' + tierSum.toLocaleString('en-US') + '. Only campaigns tagged A, B, C or S count here.' :
    'Group reach counts repeat deliveries. A customer can appear in several channels.';
}

function showReport() {
  get('panel-title').textContent = 'Daily reach';
  get('range').textContent = (batch.length === 1 ? 'July 16' : 'July 14–16 combined') + ' · Sample data';
  get('history').hidden = true;
  get('report').hidden = false;
  byTier = false;
  renderReport();
  panel.showModal();
}

function download() {
  const rows = batch.map(row => [
    '2026-07-' + row.day, row.messages, row.groups, row.moments, ...row.tiers,
    row.tiers.reduce((sum, n) => sum + n, 0)
  ]);
  const csv = ['Date,Direct messages,Group chats,Moments,Tier A,Tier B,Tier C,Tier S,Food coupon reach',
    ...rows.map(row => row.join(','))].join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.download = 'sample-reach-july-' + (batch.length === 1 ? '16' : '14-16') + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

get('channels').onclick = () => { byTier = false; renderReport(); };
get('tiers').onclick = () => { byTier = true; renderReport(); };
get('download').onclick = download;
document.querySelector('.book button').onclick = showReport;
document.querySelector('.tray .report-link').onclick = () => {
  if (phase === 'done') download();
  else showReport();
};

const deliveries = [...document.querySelectorAll('#deliveries input')];
function calculate() {
  let total = 0;
  deliveries.forEach((box, i) => {
    const count = box.checked ? Number(box.value) : 0;
    const bar = document.querySelectorAll('.exposures span')[i];
    bar.style.flexGrow = box.value;
    bar.textContent = count || '';
    total += count;
    const status = box.parentElement.lastElementChild;
    status.textContent = box.checked ? 'Delivered +' + count : 'Undelivered';
  });
  get('total').value = total;
}
deliveries.forEach(box => {
  box.parentElement.append(document.createElement('b'));
  box.onchange = calculate;
});
calculate();
reset();
