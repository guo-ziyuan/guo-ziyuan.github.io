const get = id => document.getElementById(id);
const panel = get('panel');
const content = get('content');
const taskNames = [
  'Undelivered broadcasts', 'Group analytics by chat', 'Direct message and Moments reach',
  'Customer group broadcasts', 'Reach summary', 'Reach by store group', 'Sync to Feishu Sheets'
];
const folders = ['Documents', 'Desktop', 'Downloads'].map(folder => 'C:\\Users\\Demo\\' + folder + '\\Daily Exports');
const dates = samples.map(row => row.date);
const yesterday = dates.at(-1);
let completed, syncedThrough, directory, signedIn, sync, globalStart;
let queue, timer, busy;
const taskRows = taskNames.map(name => {
  const row = document.createElement('div');
  row.innerHTML = '<span>' + name + '</span><span></span><span></span>';
  get('tasks').append(row);
  return row.children;
});

function show(title, html) {
  get('panel-title').textContent = title;
  content.innerHTML = html;
  panel.classList.remove('wide');
  if (!panel.open) panel.showModal();
}
function notice(title, message) {
  show(title, '<p>' + message + '</p><div class="dialog-actions"><button id="ok">OK</button></div>');
  get('ok').onclick = () => panel.close();
}
get('close').onclick = () => panel.close();
function status(state, message) {
  get('state').textContent = state;
  get('message').textContent = message;
}
function setTask(index, state, detail) {
  const [, label, info] = taskRows[index];
  label.textContent = state;
  label.dataset.state = state;
  info.textContent = detail;
}
function lock(value) {
  busy = value;
  for (const id of ['login','run','from','save','choose','config','expire']) get(id).disabled = value;
}
function log(event, details) {
  const box = get('log');
  const bottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 8;
  box.textContent += '@@SCRM_STATUS ' + JSON.stringify({event, ...details}) + '\n';
  if (bottom) box.scrollTop = box.scrollHeight;
}
function updatePath() {
  get('path').textContent = 'Export folder: ' + directory;
}
function reset() {
  clearTimeout(timer);
  queue = [];
  completed = new Map(dates.map(date => [date, date <= '2026-07-16' ? 6 : 0]));
  syncedThrough = '2026-07-16';
  signedIn = true;
  sync = false;
  directory = folders[0];
  globalStart = '';
  get('global').value = get('start').value = '';
  get('app').classList.remove('expanded');
  get('app').hidden = false;
  get('reopen').hidden = true;
  lock(false);
  updatePath();
  status('OK', 'Exported task runs through 2026-07-16.');
  taskRows.forEach((row, i) => setTask(i, i === 6 ? 'Not started' : 'Success',
    i === 6 ? 'Feishu sync disabled' : 'Last success: 2026-07-16'));
  get('log').textContent = '';
  log('RUN_OK', {date:'2026-07-16', message:'Exported task runs through 2026-07-16.'});
  log('SCHEDULE', {daily:'09:40', next_run:'2026-07-20'});
}
function login(resume) {
  show('WeCom sign-in', '<div class="login"><div class="qr" aria-hidden="true"></div>' +
    '<b>Scan with WeCom</b><p>Demo only · No phone required</p><button id="scan">Simulate QR scan</button></div>');
  if (resume) {
    panel.onclose = () => {
      panel.onclose = null;
      if (signedIn) return advance();
      lock(false);
      status('FAILED', 'Sign-in cancelled. Run again to resume.');
      setTask(queue[0].index, 'Failed', 'Sign-in cancelled');
      log('TASK_FAILED', queue[0]);
    };
  }
  get('scan').onclick = () => {
    signedIn = true;
    status('OK', 'WeCom session refreshed.');
    log('LOGIN_OK', {message:'Session refreshed'});
    panel.close();
  };
}
get('login').onclick = () => login(false);
get('expire').onclick = () => {
  signedIn = false;
  status('Signed out', 'Refresh your session or start a pending export to sign in.');
};
function advance() {
  if (!queue.length) {
    lock(false);
    const message = 'Exported task runs through ' + yesterday + '.';
    status('OK', message);
    log('RUN_OK', {message});
    return;
  }
  const {date, index} = queue[0];
  const folder = directory + '\\Tasks ' + date.slice(5).replace('-', '');
  const details = {date, task:taskNames[index], output_dir:folder};
  if (!signedIn && index < 4) {
    setTask(index, 'Waiting for QR', date);
    status('WAITING', 'WeCom sign-in required.');
    log('WAITING_LOGIN', details);
    login(true);
    return;
  }
  status('RUNNING', date + ' · ' + taskNames[index] + ' · ' + queue.length + ' remaining');
  setTask(index, 'Running', date + '  ' + folder);
  log('TASK_START', details);
  timer = setTimeout(() => {
    if (index === 6) {
      syncedThrough = date;
      log('FEISHU_SYNC', {date, summary_rows_appended:1, store_group_rows_appended:5});
    } else {
      completed.set(date, index + 1);
    }
    setTask(index, 'Success', date + '  ' + folder);
    log('TASK_OK', details);
    queue.shift();
    advance();
  }, 370);
}
function run(start) {
  if (busy) return;
  queue = [];
  for (const date of dates) {
    if (date < start) continue;
    for (let index = completed.get(date); index < 6; index++) queue.push({date,index});
    if (sync && date > syncedThrough) queue.push({date,index:6});
  }
  if (!queue.length) {
    const message = 'No pending export tasks. Completed tasks skipped.';
    status('OK', message);
    log('RUN_OK', {message});
    return;
  }
  lock(true);
  get('log').scrollTop = get('log').scrollHeight;
  log('RUN_PENDING', {count:queue.length});
  advance();
}
function valid(date) {
  return /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0,10) === date;
}
get('run').onclick = () => run(globalStart || dates[0]);
get('from').onclick = () => {
  const date = get('start').value.trim();
  if (!valid(date)) return notice('Invalid date', 'Enter a date in YYYY-MM-DD format.');
  if (date > yesterday || date < dates[0]) return notice('Date out of range', 'Sample dates run from July 13 through July 19, 2026.');
  run(date);
};
get('save').onclick = () => {
  const date = get('global').value.trim();
  if (date && !valid(date)) return notice('Invalid date', 'Enter YYYY-MM-DD or clear the field.');
  globalStart = date;
  status('OK', date ? 'Auto catch-up starts on ' + date + '.' : 'Auto catch-up restored to the last 7 days.');
};
get('choose').onclick = () => {
  show('Choose export folder', '<div class="files">' + folders.map(path => '<button>' + path + '</button>').join('') + '</div>');
  content.querySelectorAll('button').forEach((button, i) => button.onclick = () => {
    directory = folders[i];
    updatePath();
    status('OK', 'Export folder saved. Scheduled launcher updated.');
    panel.close();
  });
};
get('config').onclick = () => {
  show('Feishu sync settings', `
    <label><input id="enable" type="checkbox"> Enable Feishu sync</label>
    <div class="settings">
      <label>App ID<input readonly value="demo-app"></label>
      <label>App secret<input readonly type="password" value="sample"></label>
      <label>Reach summary URL<input readonly value="https://example.invalid/sheets/summary"></label>
      <label>Store group URL<input readonly value="https://example.invalid/sheets/groups"></label>
    </div>
    <p id="connection" role="status">Sample credentials · Simulated connection</p>
    <div class="dialog-actions"><button id="test">Test connection</button><button id="apply">Save</button><button id="cancel">Cancel</button></div>`);
  get('enable').checked = sync;
  get('test').onclick = () => get('connection').textContent = 'Connected to both sample sheets.';
  get('apply').onclick = () => {
    sync = get('enable').checked;
    if (!sync) setTask(6, 'Not started', 'Feishu sync disabled');
    else if (syncedThrough === yesterday) setTask(6, 'Success', 'Last success: ' + yesterday);
    else setTask(6, 'Ready', 'Append new dates only');
    status('OK', 'Feishu settings saved.');
    panel.close();
  };
  get('cancel').onclick = () => panel.close();
};
function schedule(enable) {
  const message = enable ? 'Scheduled task installed. Daily at 09:40.' : 'Scheduled task removed. Manual exports are available.';
  status(busy ? 'RUNNING' : 'OK', message);
  log('SCHEDULE', {enabled:enable});
  notice('Schedule', message);
}
get('install').onclick = () => schedule(true);
get('uninstall').onclick = () => schedule(false);
get('logs').onclick = () => {
  show('Logs · 2026-07-20.log', '<pre tabindex="0"></pre>');
  content.querySelector('pre').textContent = get('log').textContent;
};
function exportsFolder() {
  show(directory, '<div class="files"><button id="excel">Daily reach.xlsx</button><button id="word">Customer reach.docx</button></div>');
  for (const date of dates.filter(day => completed.get(day))) {
    const folder = document.createElement('button');
    folder.textContent = 'Tasks ' + date.slice(5).replace('-', '') + '  ›';
    folder.onclick = () => {
      const files = ['Broadcast AFD','Broadcast BFD','Broadcast CFD','Broadcast SFD','Broadcast D1','Broadcast D2'];
      if (completed.get(date) >= 2) files.push('Group directory');
      if (completed.get(date) >= 4) files.push('Group broadcast D');
      show('Tasks · ' + date, '<button id="up">↑ Exports</button><ul>' +
        files.map(name => '<li>' + name + '.xlsx</li>').join('') + '</ul>');
      get('up').onclick = exportsFolder;
    };
    content.firstElementChild.append(folder);
  }
  function openReport(word) {
    show(word ? 'Customer reach.docx' : 'Daily reach.xlsx', '<button id="up">↑ Exports</button><div id="preview"></div>');
    panel.classList.add('wide');
    get('up').onclick = exportsFolder;
    renderReports(get('preview'), completed, directory, word);
  }
  get('excel').onclick = () => openReport(false);
  get('word').onclick = () => openReport(true);
}
get('exports').onclick = exportsFolder;
get('max').onclick = () => get('app').classList.toggle('expanded');
get('min').onclick = get('exit').onclick = () => {
  get('app').classList.remove('expanded');
  get('app').hidden = true;
  get('reopen').hidden = false;
};
get('reopen').onclick = () => {
  get('app').hidden = false;
  get('reopen').hidden = true;
};
get('reset').onclick = reset;
reset();
renderReports(get('viewer'), new Map(dates.map(date => [date,6])), folders[0], false);
const deliveries = [...document.querySelectorAll('#deliveries input')];
function calculate() {
  let total = 0;
  deliveries.forEach((box, i) => {
    const count = box.checked ? Number(box.value) : 0;
    total += count;
    const bar = document.querySelectorAll('.exposures span')[i];
    bar.style.flexGrow = box.value;
    bar.textContent = count || '';
    box.nextElementSibling.textContent = box.checked ? 'Delivered +' + count : 'Undelivered';
  });
  get('total').value = total;
}
deliveries.forEach(box => box.onchange = calculate);
calculate();
