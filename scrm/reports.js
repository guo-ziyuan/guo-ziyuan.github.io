// Synthetic campaign counts for the seven days before Monday, July 20.
const samples = [
  {date:'2026-07-13', messages:[615,124], moments:[3700], groups:2450, tiers:[640,530,370,520]},
  {date:'2026-07-14', messages:[860], moments:[2800,2460], groups:3100, tiers:[860,700,400,610]},
  {date:'2026-07-15', messages:[790], moments:[4890], groups:2780, tiers:[690,510,450,550]},
  {date:'2026-07-16', messages:[360,580], moments:[3150,2760], groups:3320, tiers:[980,660,440,720]},
  {date:'2026-07-17', messages:[610], moments:[4200,1260], groups:3040, tiers:[740,525,615,820]},
  {date:'2026-07-18', messages:[470,285], moments:[3850], groups:2620, tiers:[620,440,385,720]},
  {date:'2026-07-19', messages:[750], moments:[2790,2410], groups:3210, tiers:[750,620,480,840]}
];
const sum = values => values.reduce((total,n) => total + n, 0);
const number = value => value.toLocaleString('en-US');
const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function reports(state, path) {
  const available = step => samples.filter(row => state.get(row.date) >= step);
  const summary = [['Date','Weekday','Direct messages','','','Group chats','','','Moments']];
  const groups = [['Date','Type','Store group','Coupon type','Reach']];
  for (const row of available(5)) {
    const weekday = days[new Date(row.date).getUTCDay()];
    summary.push([row.date,weekday,sum(row.messages),'','',row.groups,'','',sum(row.moments)]);
  }
  for (const row of available(6)) {
    row.tiers.forEach((count,i) => groups.push([row.date,'Group total','Tier ' + 'ABCS'[i],'Flexible',count]));
    groups.push([row.date,'Group total','–','Food',sum(row.tiers)]);
  }
  const notes = [
    ['SourceRoot',path],['DefaultRecentDays',7],
    ['Rule','Match delivered chat IDs to group IDs and sum group membership for each delivery.'],
    ['ReachSummarySheet','A/B/C/F/I hold date, weekday, direct messages, group chats and Moments.'],
    ['StoreGroupSheet','Only broadcast files tagged AFD, BFD, CFD or SFD count toward store tiers.'],
    ['StoreGroupFoodCoupon','Food coupon reach is the sum of tiers A, B, C and S for each date.'],
    ['Default behavior','Recalculate recent dates and keep older rows.'],
    ['Full rebuild','Run with --all to recalculate every date folder.']
  ];
  const paragraphs = [];
  for (const row of available(3).reverse()) {
    const day = Number(row.date.slice(-2));
    function line(label, counts) {
      const list = counts.map((n,i) => 'Task ' + (i+1) + ' reached ' + number(n)).join(', ');
      const total = counts.length > 1 ? ' · Total ' + number(sum(counts)) : '';
      return 'July ' + day + ' ' + label + ' · ' + counts.length + (counts.length === 1 ? ' task' : ' tasks') + ' · ' + list + total;
    }
    paragraphs.push('2026.7.' + day, line('direct messages',row.messages), line('Moments',row.moments), '');
  }
  return {sheets:[
    {name:'Reach summary', rows:summary, widths:[13,10,16,4,4,14,4,4,14]},
    {name:'Reach by store group', rows:groups, widths:[13,14,14,12,14]},
    {name:'Notes', rows:notes, widths:[22,120]}
  ], paragraphs};
}

function renderReports(container, state, path, word) {
  const data = reports(state, path);
  const names = data.sheets.map(sheet => sheet.name);
  container.innerHTML = `
    <div class="report-head">
      <div><button>Daily reach.xlsx</button><button>Customer reach.docx</button></div>
      <button class="download"></button>
    </div>
    <div class="paper" tabindex="0"></div>
    <div class="tabs">${names.map(name => '<button>' + name + '</button>').join('')}</div>`;
  const paper = container.querySelector('.paper');
  const tabs = container.querySelector('.tabs');
  const download = container.querySelector('.download');
  const files = container.querySelectorAll('.report-head div button');
  function view(index) {
    const doc = index === 3;
    files.forEach((button,i) => button.setAttribute('aria-pressed', String(i === Number(doc))));
    tabs.hidden = doc;
    [...tabs.children].forEach((button,i) => button.setAttribute('aria-pressed', String(i === index)));
    download.textContent = doc ? 'Download DOCX ↓' : 'Download XLSX ↓';
    download.onclick = () => saveOffice(data,doc);
    if (doc) {
      paper.innerHTML = '<article>' + data.paragraphs.map(line => '<p>' + (line || '<br>') + '</p>').join('') + '</article>';
    } else {
      const {rows,widths} = data.sheets[index];
      const letters = widths.map((width,i) => '<th style="min-width:' + width + 'ch">' + String.fromCharCode(65+i) + '</th>');
      const body = rows.map((row,r) => {
        const values = row.map((value,col) => {
          if (typeof value === 'number') return '<td class="numeric">' + number(value) + '</td>';
          if (col === 0 && r && index < 2) {
            const formatted = value.replaceAll('-', '/');
            return '<td class="numeric">' + (index ? formatted.replace('/07/', '/7/') : formatted) + '</td>';
          }
          return '<td>' + value + '</td>';
        });
        return '<tr><th>' + (r+1) + '</th>' + values.join('') + '</tr>';
      });
      paper.innerHTML = '<table aria-label="' + names[index] + '" class="sheet sheet' + index +
        '"><thead><tr><th></th>' + letters.join('') + '</tr></thead><tbody>' + body.join('') + '</tbody></table>';
    }
    paper.scrollTo(0,0);
  }
  files[0].onclick = () => view(0);
  files[1].onclick = () => view(3);
  [...tabs.children].forEach((button,i) => button.onclick = () => view(i));
  view(word ? 3 : 0);
}
