const P = {
  today: '<path d="M3 11 12 4l9 7v9H3z"/><path d="M9 20v-6h6v6"/>', plan: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cult: '<path d="M7 3h10M8 3v3l-2 3v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9l-2-3V3M6 13h12"/>', fin: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
  set: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', bin: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const L = '../logo/', pic = s => `<img src="../illustrations/${s}.svg" alt="">`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NAV = [['today', 'Today', 'today'], ['plan', 'Plan', 'plan'], ['cultures', 'Cultures', 'cult'], ['finished', 'Finished', 'fin']];
const nav = c => `<nav aria-label="Main"><a class="brand" href="#today"><img src="${L}soy-boys-bottle.svg" alt="">Soy Boys</a>${NAV.map(([h, t, i]) => `<a href="#${h}" ${c == h ? 'aria-current="page"' : ''}>${ic(i)}${t}</a>`).join('')}<a class="set" href="#settings" ${c == 'settings' ? 'aria-current="page"' : ''}>${ic('set')}Settings</a></nav>`;
const frame = (cur, body, act) => `<header class="top"><a class="brand" href="#today"><img src="${L}soy-boys-bottle.svg" alt="">Soy Boys</a><a class="iconbtn" href="#settings" aria-label="Settings">${ic('set')}</a></header>${nav(cur)}<main class="${act ? 'act' : ''}">${body}</main>`;
const page = (cur, title, sub, body, act = '') => frame(cur, `<div class="head"><div><h1>${title}</h1>${sub ? `<p class="quiet">${sub}</p>` : ''}</div>${act ? `<div class="action">${act}</div>` : ''}</div>${body}`, act);
const sw = (on, extra = '') => `<button class="switch" type="button" role="switch" aria-checked="${!!on}" ${extra}><i></i><span>Email me: <b class="st">${on ? 'On' : 'Off'}</b></span></button>`;
const seg = (l, o, s, k = '') => `<div class="seg" role="group" aria-label="${l}">${o.map((x, i) => `<button type="button" ${k ? `data-${k}="${i}"` : ''} aria-pressed="${i === s}">${x}</button>`).join('')}</div>`;
const opts = (o, v) => o.map(x => { const [k, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}" ${k == v ? 'selected' : ''}>${t}</option>`; }).join('');

const TODO = [
  ['Stir', 'House shoyu', '<span class="late">Overdue since yesterday, 10:00</span>', 1, 'Next one is Sunday at 10:00.'],
  ['Check the bottle', 'Party ginger beer', 'Due at 20:00', 0, 'Next one is tomorrow at 08:10.'],
  ['Mix the rice', 'Rice koji', 'Later, at 22:00', 0, 'Next one is tomorrow at 08:10.'],
];
const BATCHES = [
  ['House shoyu', 'shoyu', 'Shoyu, day 87', 'Press and bottle', 'Tuesday 4 May', 'Smells like bread', '8 days ago'],
  ['Party ginger beer', 'ginger', 'Ginger beer, day 5', 'Bottle it', 'Tomorrow, 18:00', 'Yeasty, not very sweet', 'yesterday'],
  ['Rice koji', 'koji', 'Koji, day 2', 'Harvest', 'Tomorrow, 12:00', '', ''],
  ['Mushroom garum', 'garum', 'Garum, day 59', 'You expected this to be done', 'Saturday', 'Darker than last time', '2 weeks ago'],
  ['Barley miso', 'miso', 'Miso, day 156', 'Expected done', 'Tuesday 1 June', 'Pooling a bit on top', '3 weeks ago'],
];
const card = b => `<li class="batch ${b[1]}"><div><h3><a href="#batch">${b[0]}</a></h3><p class="small">${b[2]}</p><p class="next">${b[3]}<b>${b[4]}</b></p></div>${pic(b[1])}<div class="foot"><p class="small">${b[5] ? `“${b[5]}”<br>${b[6]}` : ''}</p><button class="btn" data-go="note" aria-label="Add a note to ${b[0]}">Add a note</button></div></li>`;
const today = () => page('today', 'Today', 'Monday 25 January', `<div class="today"><section class="stack"><h2>To do</h2><ul class="todo">${TODO.map((t, i) => `<li data-i="${i}"><div><p class="t">${t[0]}</p><p>${t[1]}</p><p class="small">${t[2]}</p></div><button class="btn" data-done aria-label="Done: ${t[0]}, ${t[1]}">Done</button>${sw(t[3])}</li>`).join('')}</ul></section><section class="stack"><div class="between"><h2>Going now</h2><a class="btn" href="#new">Add a batch</a></div><ul class="cards">${BATCHES.map(card).join('')}</ul></section></div>`);

function cal() {
  const ev = { 0: [['Party ginger beer', 1, 6, 'ginger'], ['Rice koji', 1, 2, 'koji'], ['Amazake', 2, 2, 'plan']], 2: [['Blood orange ginger beer', 4, 7, 'plan']], 3: [['Blood orange ginger beer', 1, 6, 'plan']] };
  return `<div class="cal"><div class="dow">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span>${d}</span>`).join('')}</div>${[25, 1, 8, 15, 22].map((s, w) => `<div class="week">${[0, 1, 2, 3, 4, 5, 6].map(d => `<div class="day ${!w && !d ? 'now' : ''}" style="grid-column:${d + 1}"><span>${s + d}</span></div>`).join('')}${(ev[w] || []).map((e, i) => `<a class="bar ${e[3]}" href="#${e[3] == 'plan' ? 'new' : 'batch'}" aria-label="${e[0]}, ${e[3] == 'plan' ? 'planned' : 'going now'}" style="grid-column:${e[1]}/${e[2] + 1};grid-row:${i + 2}">${e[0]}</a>`).join('')}</div>`).join('')}</div>`;
}
const plan = () => page('plan', 'Plan', '25 January to 28 February', `<div class="two"><section class="stack">${cal()}<p class="small quiet">Solid bars are going now. Dashed ones are planned. House shoyu, Mushroom garum and Barley miso run all month.</p></section><section class="stack"><h2>Coming up</h2><ul class="when"><li><b>Tue 26 Jan</b><div><p><a href="#new">Amazake</a>, start at 09:00</p><p class="small">It needs Rice koji, which isn’t due to be harvested until 12:00.</p></div></li><li><span></span><p><a href="#batch">Rice koji</a>, harvest at 12:00</p></li><li><span></span><p><a href="#batch">Party ginger beer</a>, bottle at 18:00</p></li><li><b>Fri 29 Jan</b><p><a href="#batch">Party ginger beer</a>, put in the fridge at 18:00</p></li><li><b>Thu 11 Feb</b><p><a href="#new">Blood orange ginger beer</a>, start at 18:00</p></li></ul><h2 style="margin-top:12px">No date yet</h2><ul class="when"><li style="display:block"><a href="#new">Red miso</a></li><li style="display:block"><a href="#new">Shio koji</a></li></ul></section></div>`, '<a class="btn main" href="#new">Add a batch</a>');

/* Adding a batch */
const NAMES = { koji: 'Koji', amazake: 'Amazake', ginger: 'Ginger beer', miso: 'Miso', shoyu: 'Shoyu', garum: 'Garum', other: 'Other' };
const USUAL = { koji: ['Soak the rice', 'Steam it and add the spores', 'Harvest it'], amazake: ['Mix the rice and koji', 'Put it in the fridge'], ginger: ['Mix everything', 'Bottle it', 'Put it in the fridge', 'Drink it'], miso: ['Soak the beans', 'Cook, mash and mix', 'Open it up'], shoyu: ['Soak the beans', 'Steam, add wheat and spores', 'Add the brine', 'Press and bottle'], garum: ['Mix everything', 'Strain and bottle'], other: [''] };
const rep = (name, every, o = {}) => ({ name, every, n: 12, day: 'Sunday', date: 1, time: '10:00', email: false, ...o });
const step = (name, n = '', unit = 'days', reps = []) => ({ name, n, unit, reps, email: false });
const shoyu = () => ({
  style: 'shoyu', name: 'Spring shoyu', when: 0, open: '', start: '2027-01-30T10:00', want: '2027-08-07T18:00', emailDone: false,
  steps: [step('Soak the beans', 12, 'hours'), step('Steam, add wheat and spores', 3, 'days', [rep('Mix by hand', 'day', { time: '09:00' })]), step('Add the brine', 1, 'months', [rep('Stir', 'day', { time: '09:00' })]), step('Move it to the cupboard', 5, 'months', [rep('Stir', 'week')]), step('Press and bottle')],
  ing: [['Soybeans', 1000, 'g'], ['Wheat', 1000, 'g'], ['Water', 2500, 'ml'], ['Salt', 18, '%', 'Water']],
});
const blank = () => ({ style: 'ginger', name: '', when: 0, open: '', start: '2027-01-30T10:00', want: '2027-08-07T18:00', steps: USUAL.ginger.map(n => step(n)), ing: [['', '', 'g']] });
const S = shoyu();

/* Using a recipe. The mockup always gives back this one */
const LINK = 'https://example.com/ginger-beer';
const says = (s, words) => ({ ...s, says: words });
const recipe = () => ({
  style: 'ginger', name: 'Ginger beer', open: '',
  steps: [says(step('Make the syrup and mix it', 3, 'days', [rep('Stir', 'day')]), 'Leave at room temperature for 3 to 5 days.'), step('Bottle it', 2, 'days', [rep('Let the gas out', 'day')]), says(step('Put it in the fridge'), 'Chill until properly cold.'), step('Drink it')],
  ing: [['Water', 2000, 'ml'], ['Sugar', 200, 'g'], ['Ginger bug', '', '?'], ['Ginger', '', '?'], ['Lemon juice', '', '?']], ingSays: { 'Ginger bug': '1 cup', Ginger: 'a thumb of ginger', 'Lemon juice': 'juice of 2 lemons' },
});
const reset = (o, rec = '') => { for (const k in S) delete S[k]; Object.assign(S, o, { rec, box: '', err: '', from: '', before: null }); };
const fill = from => { const { rec, box, err, before, ...old } = S; S.before = structuredClone(old); Object.assign(S, recipe(), { rec: 'done', from, err: '' }); };
let reading;
const NOW = '2027-01-25T20:10';
const add = (d, n, u, sign = 1) => {
  d = new Date(d); n = Number(n) * sign;
  if (u == 'hours') d.setTime(d.getTime() + n * 36e5);
  else if (u == 'months') { const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  else d.setDate(d.getDate() + n * (u == 'weeks' ? 7 : 1));
  return d;
};
const part = (d, o) => new Intl.DateTimeFormat('en-GB', o).format(d).replace(',', '');
const dated = d => part(d, { weekday: 'short', day: 'numeric', month: 'short' }).replace('Sept', 'Sep'), clock = d => part(d, { hour: '2-digit', minute: '2-digit' });
const known = s => s.n !== '' && Number(s.n) > 0;
function times() {
  const gaps = S.steps.slice(0, -1);
  let d = new Date(S.when == 0 ? NOW : S.start);
  if (S.when == 2) { if (!gaps.every(known)) return null; d = new Date(S.want); [...gaps].reverse().forEach(s => { d = add(d, s.n, s.unit, -1); }); }
  const out = [d];
  for (const s of gaps) { d = d && known(s) ? add(d, s.n, s.unit) : null; out.push(d); }
  return out;
}
const often = r => ({ hours: `every ${r.n || '…'} hours`, day: `every day at ${r.time}`, week: `every ${r.day} at ${r.time}`, month: `on day ${r.date} of every month, at ${r.time}` }[r.every]);
const night = d => d && (d.getHours() >= 23 || d.getHours() < 7);
function dates() {
  const t = times();
  const gap = S.steps.slice(0, -1).find(s => !known(s)), missing = gap ? `<p class="small" style="padding-bottom:12px">There’s no wait after “${esc(gap.name) || 'the step with no name'}”, so ${t ? 'the dates stop there' : 'there’s no start date yet'}.</p>` : '';
  if (!t) return missing;
  return `${missing}<ol class="when">${S.steps.map((s, i) => `<li><div>${t[i] ? `<b>${dated(t[i])}</b><br><span class="small">${clock(t[i])}</span>` : '<span class="quiet">No date</span>'}</div><div><p>${esc(s.name) || '<span class="quiet">No name yet</span>'}</p>${night(t[i]) ? '<p class="small"><b>That’s in your quiet hours.</b></p>' : ''}${i || S.when ? sw(s.email, `data-es="${i}" aria-label="Email me: ${esc(s.name)}"`) : ''}${i < S.steps.length - 1 ? s.reps.map((r, j) => `<div class="again"><p>${said(r)}</p>${sw(r.email, `data-er="${i},${j}" aria-label="Email me: ${esc(r.name)}"`)}</div>`).join('') : ''}</div></li>`).join('')}</ol>`;
}
function summary() {
  const t = times(), a = t && t[0], z = t && t[t.length - 1], y = z && z.getFullYear() != 2027 ? ' ' + z.getFullYear() : '';
  return `<div><span class="small">${S.when == 2 ? 'Start by' : 'Starts'}</span><b>${a ? (S.when == 0 ? 'Now' : dated(a) + ', ' + clock(a)) : 'Not known yet'}</b></div><div><span class="small">Expected done</span><b>${z && S.steps.length > 1 ? dated(z) + y : 'Not known yet'}</b></div>`;
}
const REST = 'everything else';
const grams = x => { if (x[2] == '?' || x[1] === '') return NaN; if (x[2] != '%') return +x[1]; const of = x[3] == REST ? S.ing.filter(y => y != x) : S.ing.filter(y => y[0] == x[3] && y[2] != '%'); return of.length && of.every(y => y[3] != REST) ? of.reduce((t, y) => t + grams(y), 0) * x[1] / 100 : NaN; };
const salt = x => { if (x[2] != '%') return ''; const g = grams(x), gap = (x[3] == REST ? S.ing.filter(y => y != x) : S.ing.filter(y => y[0] == x[3])).find(y => Number.isNaN(grams(y))); return Number.isNaN(g) ? gap && gap[0] ? `${esc(gap[0])} is unknown.` : '' : `That’s ${Math.round(g).toLocaleString('en-GB')} g.`; };
const units = n => ['hours', 'days', 'weeks', 'months'].map(u => [u, Number(n) == 1 ? u.slice(0, -1) : u]);
const said = r => `${esc(r.name) || 'Something'} ${often(r)}`;
const repRow = (r, i, j) => S.open != `${i},${j}` ? `<div class="does"><p>${said(r)}</p><button type="button" class="link" data-open="${i},${j}" aria-label="Change ${esc(r.name)}">Change</button></div>` : `<div class="rep"><input aria-label="What do you repeat?" placeholder="Stir, feed, burp…" value="${esc(r.name)}" data-r="${i},${j},name"><div class="r2"><select aria-label="How often" data-r="${i},${j},every">${opts([['hours', 'Every few hours'], ['day', 'Once a day'], ['week', 'Once a week'], ['month', 'Once a month']], r.every)}</select>${r.every == 'hours' ? `<input aria-label="Number of hours" inputmode="numeric" value="${r.n}" data-r="${i},${j},n">` : ''}${r.every == 'week' ? `<select aria-label="Day" data-r="${i},${j},day">${opts(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], r.day)}</select>` : ''}${r.every == 'month' ? `<input aria-label="Day of the month" inputmode="numeric" value="${r.date}" data-r="${i},${j},date">` : ''}${r.every != 'hours' ? `<input aria-label="Time" type="time" value="${r.time}" data-r="${i},${j},time">` : ''}</div><div class="between"><button type="button" class="link" data-rmrep="${i},${j}">Remove</button><button type="button" class="btn" data-open="">OK</button></div></div>`;
const stepRow = (s, i, a) => `<li class="step"><input class="name" aria-label="Step ${i + 1}" placeholder="What do you do?" value="${esc(s.name)}" data-s="${i},name">${i < a.length - 1 ? `<div class="wait"><span>Then wait</span><input aria-label="How long to wait after step ${i + 1}" inputmode="decimal" value="${s.n}" data-s="${i},n"><select aria-label="Unit" data-s="${i},unit">${opts(units(s.n), s.unit)}</select></div>${quote(s.says)}${s.reps.map((r, j) => repRow(r, i, j)).join('')}` : ''}${i < a.length - 1 ? `<button type="button" class="link" data-addrep="${i}">${s.reps.length ? 'Add another' : 'Add something to repeat'}</button>` : ''}<div class="tools"><button type="button" aria-label="Move step ${i + 1} up" data-mv="${i},-1" ${i ? '' : 'disabled'}>${ic('up')}</button><button type="button" aria-label="Remove step ${i + 1}" data-rm="${i}" ${a.length > 1 ? '' : 'disabled'}>${ic('bin')}</button></div></li>`;
const ingRow = (x, i) => `<div class="ing"><input aria-label="Ingredient ${i + 1}" placeholder="Ingredient" value="${esc(x[0])}" data-g="${i},0"><input aria-label="Amount" inputmode="decimal" value="${x[1]}" data-g="${i},1"><select aria-label="Unit" data-g="${i},2">${opts([['g', 'g'], ['ml', 'ml'], ['%', '% of…'], ['?', 'Unknown']], x[2])}</select>${x[2] == '%' ? `<div class="of between"><select style="max-width:190px" aria-label="Percentage of" data-g="${i},3">${opts([...S.ing.filter(y => y != x && y[0] && y[2] != '%').map(y => y[0]), REST], x[3])}</select><span data-calc="${i}">${salt(x)}</span></div>` : ''}${S.ingSays && S.ingSays[x[0]] ? `<div class="of">${quote(S.ingSays[x[0]])}</div>` : ''}</div>`;
const quote = w => w ? `<p class="small">The recipe says “${esc(w)}”</p>` : '';
const useRecipe = () => S.rec == 'done' ? `<section role="status"><p>An AI model filled this in from ${S.from ? `<a href="${LINK}" target="_blank" rel="noreferrer">example.com</a>` : 'the recipe you pasted'}. Check it against the recipe before you start.</p><button type="button" class="link" data-undo>Undo</button></section>`
  : S.rec ? `<section class="stack" style="gap:12px"><h2>Use a recipe</h2><div class="f"><label for="rc">Paste a link or the recipe itself</label><textarea id="rc" aria-describedby="rm" ${S.rec == 'busy' ? 'readonly' : ''}>${esc(S.box)}</textarea></div><p id="rm" role="status" ${S.err ? 'class="late"' : ''}>${S.rec == 'busy' ? 'Reading it. This can take half a minute.' : S.err || 'It fills in the form below. Nothing is saved until you say so.'}</p><div class="row"><button type="button" class="btn" data-read ${S.rec == 'busy' ? 'disabled' : ''}>Fill in the steps</button><button type="button" class="link" data-norecipe>Cancel</button></div></section>` : '';
const build = () => page('plan', 'Add a batch', '', `<div class="build"><div class="stack" style="gap:34px">
${useRecipe()}<section class="stack">${S.rec ? '<h2>What are you making?</h2>' : '<div class="between"><h2>What are you making?</h2><button type="button" class="btn" data-recipe>Use a recipe</button></div>'}<div class="styles" role="group" aria-label="Style">${Object.entries(NAMES).map(([k, n]) => `<button type="button" class="${k}" data-style="${k}" aria-pressed="${S.style == k}">${pic(k)}${n}</button>`).join('')}</div><div class="f"><label for="nm">Name</label><input id="nm" value="${esc(S.name)}"></div></section>
<section class="stack"><h2>When?</h2>${seg('When', ['Start now', 'Start later', 'Have it by'], S.when, 'when')}${S.when ? `<div class="f"><label for="wh">${S.when == 1 ? 'Start' : 'Have it by'}</label><input id="wh" type="datetime-local" value="${S.when == 1 ? S.start : S.want}"></div>` : ''}</section>
<section class="stack"><h2>Steps</h2><ol class="steps">${S.steps.map(stepRow).join('')}</ol><button type="button" class="btn" data-addstep style="justify-self:start">Add a step</button></section>
<section class="stack" style="gap:8px"><h2>Ingredients</h2><div>${S.ing.map(ingRow).join('')}</div><button type="button" class="link" data-adding>Add an ingredient</button></section></div>
<aside class="side stack" style="gap:24px"><div class="sum" id="sum">${summary()}</div><div class="dates stack"><h2>Your dates</h2><div id="dates">${dates()}</div></div></aside></div>`, `<a class="btn" href="#plan">Save for later</a><a class="btn main" href="#batch">${S.when == 0 ? 'Start batch' : 'Save plan'}</a>`);

const batch = () => frame('today', `<div class="hero shoyu"><div><h1>House shoyu</h1><p>Day 87. Expected done Tuesday 4 May.</p><div class="action"><button class="btn main" data-go="note">Add a note</button><a class="btn" href="#finished">Finish</a></div></div>${pic('shoyu')}</div>
<div class="two"><div class="stack" style="gap:36px"><section class="stack"><h2>Steps</h2><ol class="line"><li><span>Sat 31 Oct</span><p>Soak the beans</p></li><li><span>Sun 1 Nov</span><div><p>Steam, add wheat and spores</p><p class="small quiet">Mix by hand every day at 09:00</p></div></li><li><span>Wed 4 Nov</span><div><p>Add the brine</p><p class="small quiet">Stir every day at 09:00</p></div></li><li class="now"><b>Fri 4 Dec</b><div><p><b>Move it to the cupboard</b></p><p>Stir every Sunday at 10:00</p><div class="between" style="flex-wrap:wrap;margin-top:6px"><p class="late" style="color:var(--burnt);font-weight:700">Overdue since yesterday</p><button class="btn" data-hide>Done</button></div>${sw(1)}</div></li><li><b>Tue 4 May</b><div><p>Press and bottle</p>${sw(0)}</div></li></ol><p><a href="#new">Change the steps</a></p></section>
<section class="stack"><h2>Notes</h2><ul class="notes"><li><p>Smells like bread.</p><p class="small quiet">Sun 17 Jan, 10:20</p></li><li><p>Much darker since it moved. Topped up with a splash of brine.</p><p class="small quiet">Sun 3 Jan, 11:05</p></li><li><p>Cupboard is <span class="about">about 14°C</span>.</p><p class="small quiet">Fri 4 Dec, 19:30</p></li></ul></section></div>
<div class="stack" style="gap:36px"><section class="stack"><h2>Ingredients</h2><ul class="kv"><li><span>Soybeans</span><b>1,000 g</b></li><li><span>Wheat</span><b><span class="about">about 1,000 g</span></b></li><li><span>Water</span><b>2,500 ml</b></li><li><span>Salt</span><b>450 g</b></li><li><span>Barley koji spores</span><span class="quiet">Unknown</span></li></ul><p class="small">The salt is 18% of the water.</p></section><section class="stack" style="gap:4px"><h2>Recipe</h2><p><a href="https://example.com/shoyu" target="_blank" rel="noreferrer">example.com/shoyu</a></p></section><section class="stack" style="gap:4px"><h2>Expected done</h2><p>Tuesday 4 May, from your steps.</p><button class="link">Choose another date</button></section></div></div>`, 1);
const sheet = `<div class="shade"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Add a note to House shoyu"><div class="between"><h2>House shoyu</h2><button class="iconbtn" data-go="batch" aria-label="Close">${ic('x')}</button></div><div class="f"><label for="nt">Note</label><textarea id="nt">Tastes salty, but it’s getting there. More like soy sauce than last week.</textarea></div><div id="extra" class="stack"><button class="link" data-num>Add a measurement</button></div><div class="f"><label for="nw">When</label><input id="nw" type="datetime-local" value="${NOW}"></div><button class="btn main" data-go="batch">Save note</button></div>`;
const numbers = `<div class="num"><div class="f"><label for="nk">Measurement</label><select id="nk"><option>Temperature</option><option>pH</option><option>Weight</option></select></div><div class="f"><label for="nv">Value</label><input id="nv" inputmode="decimal" placeholder="°C"></div><div class="f"><label for="np">Where</label><select id="np"><option>In the ferment</option><option>In the air around it</option><option>In the room</option></select></div><div class="f"><span class="lab">Is it exact?</span>${seg('Is it exact?', ['Exact', 'Roughly'], 0)}</div></div>`;

const cultures = () => page('cultures', 'Cultures', '', `<ul class="list narrow">${[['ginger', 'Ginger bug', 'Fed 3 days ago. Feed it every Friday at 18:00.', 'New Year ginger beer and Party ginger beer', 1], ['other', 'Champagne yeast', 'Best before March 2028', 'New Year ginger beer and Party ginger beer'], ['koji', 'Rice koji spores', 'No best-before date', 'Rice koji'], ['shoyu', 'Barley koji spores', 'Best before June 2027', 'House shoyu and Barley miso']].map(c => `<li>${pic(c[0])}<div><h3>${c[1]}</h3><p>${c[2]}</p><p class="small quiet">Used in ${c[3]}</p>${c[4] ? sw(0) : ''}</div>${c[4] ? '<div class="acts"><button class="btn" data-hide>Just fed it</button></div>' : ''}</li>`).join('')}</ul>`, '<button class="btn main">Add a culture</button>');
const FIN = [['ginger', 'New Year ginger beer', 'Finished Mon 4 January', '4', 'More ginger next time.'], ['garum', 'Shiitake garum', 'Thrown away Sat 12 December', '1', 'Use a jar with a proper lid.'], ['ginger', 'December ginger beer', 'Finished in December', '', ''], ['koji', 'November rice koji', 'Finished in November', '', ''], ['amazake', 'November amazake', 'Finished in November', '2', 'Measure the amazake, not the air.']];
const finished = () => page('finished', 'Finished', '', `<div class="stack narrow" style="gap:24px"><div class="filters"><div class="f"><label for="fs">Style</label><select id="fs"><option value="">All</option>${opts(Object.entries(NAMES).slice(0, 6), '')}</select></div><div class="f"><label for="fr">Rating</label><select id="fr"><option value="0">Any</option><option value="4">4 or more</option></select></div></div><ul class="list" id="fl">${FIN.map(f => `<li data-style="${f[0]}" data-rate="${f[3] || 0}">${pic(f[0])}<div><h3>${f[1]}</h3><p class="small quiet">${f[2]}. ${f[3] ? f[3] + ' out of 5' : 'Not rated'}</p>${f[4] ? `<p>“${f[4]}”</p>` : ''}</div><div class="acts"><a class="link" style="display:flex;align-items:center" href="#new">Make it again</a></div></li>`).join('')}</ul></div>`);
const settings = () => page('settings', 'Settings', '', `<div class="settings narrow"><section><h2>Emails</h2><p>You get no emails unless you turn one on. One is on now:</p><ul class="kv"><li><span>House shoyu: Stir every Sunday at 10:00</span>${sw(1)}</li></ul><p class="small quiet">They go to ben@example.com.</p></section><section><h2>Quiet hours</h2><p>Emails wait until these are over.</p><div class="filters"><div class="f"><label for="q1">From</label><input id="q1" type="time" value="23:00"></div><div class="f"><label for="q2">Until</label><input id="q2" type="time" value="07:00"></div></div></section><section><h2>Kitchen</h2><ul class="kv"><li><span>Ben</span><span class="quiet">Owner</span></li><li><span>Sam</span><span class="quiet">Can edit</span></li></ul></section><section><h2>Your data</h2><p>Download every batch, step and note. Photos aren’t included.</p><button class="btn">Download my data</button></section><section><button class="btn" data-go="signin">Sign out</button></section></div>`);
const signin = () => `<div class="sign"><img src="${L}soy-boys-badge.svg" alt="Soy Boys"><button class="btn" data-go="today">Sign in with Google</button></div>`;
const empty = () => page('today', 'Today', 'Monday 25 January', `<div class="empty"><img src="${L}soy-boys-mascot.svg" alt=""><h2>No batches yet</h2><p>What are you making, boys?</p></div>`, '<a class="btn main" href="#new">Add a batch</a>');
const mail = (s, a, b, c) => `<article class="mail"><header><b>${s}</b><p class="small quiet">Soy Boys, to you</p></header><div><img src="${L}soy-boys-badge-email.png" width="96" alt="Soy Boys"><h3>${a}</h3><p>${b}</p><button class="btn main" data-go="batch">${c}</button><p class="small"><a href="#settings">Stop emails about this</a></p></div></article>`;
const emails = () => `<div class="mails">${mail('House shoyu: Stir', 'Stir', 'House shoyu, due Sunday 24 January at 10:00.', 'Open House shoyu')}${mail('Barley miso: expected done today', 'Barley miso', 'You expected this to be done today. Have a look and decide. It’s been going for 282 days.', 'Open Barley miso')}</div>`;

const R = { signin, empty, today, plan, new: build, recipe: build, filled: build, batch, note: () => batch() + sheet, cultures, finished, settings, emails };
const $ = s => document.querySelector(s), framed = new URLSearchParams(location.search).has('gallery');
function draw() { const h = location.hash.slice(1) || 'today'; clearTimeout(reading); if (h == 'new') reset(shoyu()); if (h == 'recipe') { reset(blank(), 'open'); S.box = LINK; } if (h == 'filled') { reset(blank()); fill(LINK); } document.body.innerHTML = (R[h] || today)(); document.body.dataset.s = h; scrollTo(0, 0); if (h == 'note' && !framed) $('#nt').focus(); if (h == 'recipe' && !framed) $('#rc').focus(); }
const redraw = f => { const y = scrollY; document.body.innerHTML = build(); scrollTo(0, y); if (f && $(f)) $(f).focus({ preventScroll: true }); };
const results = () => { $('#sum').innerHTML = summary(); $('#dates').innerHTML = dates(); document.querySelectorAll('[data-calc]').forEach(e => { e.textContent = salt(S.ing[e.dataset.calc]); }); };
addEventListener('hashchange', draw);
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.s) { const [i, k] = d.s.split(','); S.steps[i][k] = t.value; if (k == 'n') units(t.value).forEach(([, w], x) => { t.nextElementSibling.options[x].textContent = w; }); results(); }
  if (d.r) { const [i, j, k] = d.r.split(','); S.steps[i].reps[j][k] = t.value; if (k == 'every') redraw(`[data-r="${d.r}"]`); else results(); }
  if (d.g) { const [i, k] = d.g.split(','), x = S.ing[i]; if (k == 0) S.ing.forEach(y => { if (y[3] == x[0]) y[3] = t.value; }); x[k] = t.value; if (k == 2) { if (t.value == '%') x[3] = (S.ing.find(y => y != x && y[0] && y[2] != '%') || [REST])[0]; if (t.value == '?') x[1] = ''; if (t.value != '%') x.length = 3; redraw(`[data-g="${d.g}"]`); } else results(); }
  if (t.id == 'nm') S.name = t.value;
  if (t.id == 'rc') S.box = t.value;
  if (t.id == 'wh' && t.value) { S[S.when == 1 ? 'start' : 'want'] = t.value; results(); }
  if (t.id == 'fs' || t.id == 'fr') document.querySelectorAll('#fl li').forEach(l => { l.style.display = (!$('#fs').value || l.dataset.style == $('#fs').value) && +l.dataset.rate >= +$('#fr').value ? '' : 'none'; });
});
document.addEventListener('keydown', e => { if (e.key == 'Escape' && document.body.dataset.s == 'note') location.hash = 'batch'; if (e.key == 'Escape' && $('[data-norecipe]')) $('[data-norecipe]').click(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) location.hash = d.go;
  if (b.classList.contains('switch')) { const on = b.getAttribute('aria-checked') != 'true'; b.setAttribute('aria-checked', on); b.querySelector('.st').textContent = on ? 'On' : 'Off'; if (d.er) { const [i, j] = d.er.split(','); S.steps[i].reps[j].email = on; } if (d.es) S.steps[d.es].email = on; if ('ed' in d) S.emailDone = on; }
  if ('done' in d) { const li = b.closest('li'), old = li.innerHTML, t = TODO[li.dataset.i]; li.innerHTML = `<div><p class="t">${t[0]}: done</p><p class="small">${t[4]}</p></div><button class="btn">Undo</button><button class="link" data-go="note">Add a note</button>`; const u = li.querySelector('.btn'); u.focus(); u.onclick = () => { li.innerHTML = old; }; }
  if ('hide' in d) b.textContent = 'Saved';
  if ('num' in d) { $('#extra').innerHTML = numbers; $('#nk').focus(); }
  if (b.closest('.seg') && !d.when) b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x == b));
  if (d.when) { S.when = +d.when; redraw(`[data-when="${d.when}"]`); }
  if (b.matches('[data-style]')) { S.style = d.style; S.name = ''; S.steps = USUAL[d.style].map(n => step(n)); S.ing = [['', '', 'g']]; S.open = ''; S.ingSays = null; if (S.rec == 'done') S.rec = ''; redraw(`[data-style="${d.style}"]`); }
  if ('recipe' in d) { S.rec = 'open'; redraw('#rc'); }
  if ('norecipe' in d) { clearTimeout(reading); S.rec = S.err = ''; redraw('[data-recipe]'); }
  if ('undo' in d) { const { before, box } = S; reset(before, 'open'); S.box = box; redraw('#rc'); }
  if ('read' in d) {
    const v = S.box.trim(), link = /^https?:\/\/\S+$/.test(v);
    if (!v) { S.err = 'Paste a link or a recipe first.'; return redraw('#rc'); }
    S.rec = 'busy'; S.err = ''; redraw('[data-norecipe]');
    reading = setTimeout(() => {
      if (link && v != LINK) { S.rec = 'open'; S.err = 'That page wouldn’t open. Copy the recipe from it and paste it here.'; return redraw('#rc'); }
      fill(link ? v : ''); redraw('[data-undo]');
    }, 1500);
  }
  if ('addstep' in d) { S.steps.push(step('')); redraw(`[data-s="${S.steps.length - 1},name"]`); }
  if (d.rm) { S.open = ''; S.steps.splice(d.rm, 1); redraw('[data-addstep]'); }
  if (d.mv) { S.open = ''; const [i, n] = d.mv.split(',').map(Number); [S.steps[i], S.steps[i + n]] = [S.steps[i + n], S.steps[i]]; redraw(`[data-s="${i + n},name"]`); }
  if ('open' in d) { const was = S.open || d.open; S.open = d.open; redraw(d.open ? `[data-r="${d.open},name"]` : `[data-open="${was}"]`); }
  if (d.addrep) { S.steps[d.addrep].reps.push(rep('', 'day')); S.open = `${d.addrep},${S.steps[d.addrep].reps.length - 1}`; redraw(`[data-r="${d.addrep},${S.steps[d.addrep].reps.length - 1},name"]`); }
  if (d.rmrep) { const [i, j] = d.rmrep.split(','); S.steps[i].reps.splice(j, 1); S.open = ''; redraw(`[data-addrep="${i}"]`); }
  if ('adding' in d) { S.ing.push(['', '', 'g']); redraw(`[data-g="${S.ing.length - 1},0"]`); }
});
draw();
