// The demo is self-contained. No repositories, credentials or user files are read.
const nav = document.querySelector('#navigation');
const menu = document.querySelector('.menu');

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
  if (!open) nav.querySelectorAll('details').forEach(item => item.open = false);
}

menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && (!nav.contains(event.target) || event.target.closest('a'))) {
    toggleMenu(false);
  }
});
nav.addEventListener('click', event => {
  const summary = event.target.closest('summary');
  if (!summary) return;
  nav.querySelectorAll('details').forEach(item => {
    if (!item.contains(summary)) item.open = false;
  });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const open = nav.querySelector('details[open]');
  if (nav.classList.contains('open')) menu.focus();
  else if (open) open.querySelector('summary').focus();
  toggleMenu(false);
});

// Each source sample contains a single small diff. The editor and panel share it.
const files = [
  {
    name: 'App.swift',
    lines: [
      ' import SwiftUI', ' ', ' @main', ' struct AtlasApp: App {',
      '     @State private var search = Search()', ' ',
      '     var body: some Scene {', '         WindowGroup {',
      '             ContentView()', '                 .environment(search)', '         }',
      '         .commands {', '             CommandMenu("Navigate") {',
      '                 Button("Search") {', '-                    showSearch = true',
      '+                    search.open()', '                 }', '+                .keyboardShortcut("k")',
      '             }', '         }', '     }', ' }'
    ]
  },
  {
    name: 'Toolbar.swift',
    lines: [
      ' import SwiftUI', ' ', ' struct Toolbar: View {', '     @Environment(Search.self) var search', ' ',
      '     var body: some View {', '         HStack {', '             Spacer()',
      '-            Text("Search")', '+            Button(action: search.open) {',
      '+                Image(systemName: "magnifyingglass")', '+            }',
      '         }', '     }', ' }'
    ]
  },
  {
    name: 'Search.swift',
    lines: [
      '+import SwiftUI', '+', '+@Observable', '+final class Search {',
      '+    var isPresented = false', '+', '+    func open() {',
      '+        isPresented = true', '+    }', '+}'
    ]
  }
];
const historyItems = [
  { title: 'Add search suggestions', hash: '52ff4a8', ref: 'feat/search', file: 'Results.swift', from: 'results = []', to: 'results = index.search(query)' },
  { title: 'Polish empty state', hash: '4eb964d', ref: 'origin/feat/search', file: 'Results.swift', from: 'Text("No items")', to: 'Text("No matches found")' },
  { title: 'Update sidebar icons', hash: '98b13fa', ref: 'main', file: 'Sidebar.swift', from: 'Image(systemName: "doc")', to: 'Image(systemName: "folder")' },
  { title: 'Group recent files', hash: 'bb58fa1', ref: '', file: 'Sidebar.swift', from: 'List(files)', to: 'List(recentFiles)' }
];
const requests = [
  { title: 'Add search suggestions', detail: '#48 · maya', state: 'review', checks: '6 passed' },
  { title: 'Handle empty workspaces', detail: '#47 · kai', state: 'approved', checks: '8 passed' },
  { title: 'Restore the last open tab', detail: '#45 · robin', state: 'review', checks: '1 failed' }
];

const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const escapeText = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const short = value => value.length > 46 ? value.slice(0, 45) + '…' : value;

function totals(items) {
  const lines = items.flatMap(file => file.lines);
  const added = lines.filter(line => line.startsWith('+')).length;
  const removed = lines.filter(line => line.startsWith('-')).length;
  return `<span class="totals">${added ? `<span class="plus">+${added}</span>` : ''}${added && removed ? ' ' : ''}${removed ? `<span class="minus">−${removed}</span>` : ''}</span>`;
}

function diffMarkup(index, staged) {
  const file = files[index];
  const first = file.lines.findIndex(line => line[0] !== ' ');
  const last = file.lines.findLastIndex(line => line[0] !== ' ');
  const lines = file.lines.slice(Math.max(0, first - 1), last + 2);
  const indent = Math.min(...lines.map(line => line.slice(1).search(/\S/)).filter(n => n >= 0));
  const code = lines.map(line => {
    const type = line[0] === '+' ? 'plus' : line[0] === '-' ? 'minus' : '';
    return `<span class="${type}">${line[0]} ${escapeText(line.slice(1 + indent))}</span>`;
  }).join('');
  return `<div class="diff-title"><b>${file.name}</b>${totals([file])}
    </div>
    <div class="path">Sources/Atlas</div>
    <pre class="patch" tabindex="0">${code}</pre>
    <div class="diff-actions">
      <button data-action="toggle" data-index="${index}">${staged ? 'Unstage' : 'Stage'} <kbd>S</kbd></button>
      <button data-action="previous" aria-label="Previous file">${icon('arrow')}</button>
      <button data-action="next" aria-label="Next file">${icon('arrow')}</button>
      <span>${index + 1} of ${files.length}</span>
    </div>`;
}

function requestList(filter = 'all') {
  let openHeading = false;
  return requests.map((pr, index) => {
    if (filter !== 'all' && filter !== pr.state) return '';
    const label = index === 0 ? 'This branch' : 'Open';
    const section = index === 0 || !openHeading;
    if (index > 0) openHeading = true;
    return `${section ? `<p class="group">${label}</p>` : ''}
      <div class="request"><b>${pr.title}</b>
        <small>${pr.detail} · ${pr.state === 'review' ? 'Needs review' : 'Approved'}</small>
        <span class="${pr.checks.includes('failed') ? 'minus' : 'plus'}">${pr.checks}</span>
      </div>`;
  }).join('');
}

function graph(items) {
  return items.map(commit => `<details class="revision ${commit.ref === 'main' ? 'mainline' : ''}">
    <summary><b>${escapeText(short(commit.title))}</b><small>${commit.hash} ${commit.ref}</small></summary>
    <div>${escapeText(commit.file)}</div>
    <code class="minus">− ${escapeText(commit.from)}</code>
    <code class="plus">+ ${escapeText(commit.to)}</code>
  </details>`).join('');
}

// The small examples are independent of the desktop above.
const diffExample = document.querySelector('#diff-example');
const stagedExample = new Set([2]);
let exampleFile = 0;

function renderExample() {
  diffExample.querySelector('.switcher').innerHTML = files.map((file, i) =>
    `<button data-file="${i}" aria-pressed="${i === exampleFile}">${file.name}</button>`
  ).join('');
  diffExample.querySelector('.dark').innerHTML = diffMarkup(exampleFile, stagedExample.has(exampleFile));
}

function selectExample(action) {
  if (action === 'toggle') {
    const staged = stagedExample.has(exampleFile);
    if (staged) stagedExample.delete(exampleFile);
    else stagedExample.add(exampleFile);
    const next = files.findIndex((_, i) => stagedExample.has(i) === staged);
    if (next !== -1) exampleFile = next;
  } else {
    exampleFile = (exampleFile + (action === 'next' ? 1 : -1) + files.length) % files.length;
  }
  renderExample();
  diffExample.querySelector(`[data-action="${action}"]`).focus({ preventScroll: true });
}

diffExample.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.action) return selectExample(button.dataset.action);
  exampleFile = Number(button.dataset.file);
  renderExample();
  diffExample.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
});
diffExample.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const action = { ArrowLeft: 'previous', ArrowRight: 'next', s: 'toggle' }[event.key];
  if (action) {
    event.preventDefault();
    selectExample(action);
  }
});
renderExample();

const picker = document.querySelector('.picker');
const follow = picker.querySelector('input');
const repos = picker.querySelectorAll('button');
function pick(repo) {
  repos.forEach(item => item.setAttribute('aria-pressed', item === repo));
  document.querySelector('#current-repo').textContent = repo.querySelector('b').textContent;
}
repos.forEach(repo => repo.addEventListener('click', () => {
  pick(repo);
  if (repo !== repos[0]) follow.checked = false;
}));
follow.addEventListener('change', () => { if (follow.checked) pick(repos[0]); });

document.querySelector('#history-example').innerHTML = `<h4>Graph <span>All branches</span></h4>${graph(historyItems)}`;
const prExample = document.querySelector('#pr-example');
prExample.querySelector('.requests').innerHTML = requestList();
prExample.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
  prExample.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', item === button));
  prExample.querySelector('.requests').innerHTML = requestList(button.dataset.filter);
}));

// Interactive desktop. Only the working copy, staging area and outgoing commits change.
const demo = document.querySelector('#demo');
const get = selector => demo.querySelector(selector);
const views = {
  source: 'Source Control', files: 'Files', compare: 'Branch', branch: 'Graph', chat: 'Pull Requests'
};

function sample() {
  const history = historyItems.map((item, i) => ({
    ...item, author: ['maya', 'maya', 'kai', 'robin'][i], age: ['12m ago', '1h ago', '2d ago', '3d ago'][i],
    patches: [{ name: item.file, lines: ['-' + item.from, '+' + item.to] }]
  }));
  const atlasFiles = [...files,
    { name: 'Results.swift', lines: [' import SwiftUI', ' ', ' struct Results: View {', '     let results: [String]', '     var body: some View {', '         List(results, id: \\.self) { Text($0) }', '             .overlay {', '                 if results.isEmpty { Text("No matches found") }', '             }', '     }', ' }'] },
    { name: 'Sidebar.swift', lines: [' import SwiftUI', ' ', ' struct Sidebar: View {', '     var body: some View {', '         Label("Recent", systemImage: "folder")', '     }', ' }'] }
  ].sort((a, b) => a.name.localeCompare(b.name));
  const orbit = { name: 'Orbit.swift', lines: [' import SwiftUI', ' ', ' struct Orbit: View {', '     var body: some View {', '-        Text("Hello")', '+        Text("Welcome")', '     }', ' }'] };
  const docs = { name: 'README.md', lines: [' # Atlas', ' ', '-[Guide](guide.md)', '+[Guide](docs/guide.md)'] };
  const projects = [
    { name: 'atlas', branch: 'feat/search', path: 'Sources/Atlas', files: atlasFiles, changes: [...files], history, requests,
      message: 'Add a search shortcut', ahead: 1, staged: new Set([files[2]]) },
    { name: 'orbit', branch: 'main', path: 'Sources/Orbit', files: [orbit], history: [
      { title: 'Create Orbit', hash: '24a3dcc', author: 'kai', age: '1d ago',
        patches: [{ name: orbit.name, lines: orbit.lines.filter(l => !l.startsWith('+')).map(l => '+' + l.slice(1)) }] }
    ] },
    { name: 'docs', branch: 'fix/links', path: '', files: [docs], history: [
      { title: 'Add guide', hash: '7cafabe', author: 'robin', age: '2d ago',
        patches: [{ name: docs.name, lines: ['+# Atlas', '+', '+[Guide](guide.md)'] }] }
    ] }
  ].map(project => ({
    message: '', ahead: 0, staged: new Set(), requests: [], changes: [...project.files],
    base: 'origin/main', sequence: 0, ...project
  }));
  return {
    projects, repo: projects[0], active: files[0], editor: projects[0], app: 'terminal',
    open: true, pinned: true, follow: true, showTab: true, left: false, currentOnly: false,
    view: 'source', card: null, menu: '', notice: '', step: 'source', folded: new Set(['outgoing-files'])
  };
}
let state = sample();

const countLabel = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const pathOf = (repo, file) => [repo.path, file.name].filter(Boolean).join('/');
const isNew = file => file.lines.every(line => line.startsWith('+'));
const sourceGroups = ['Staged', 'Changes', 'Untracked'];
function groupFor(file) {
  if (state.repo.staged.has(file)) return 'Staged';
  return isNew(file) ? 'Untracked' : 'Changes';
}
function statusOf(file, working) {
  if (working && !state.repo.changes.includes(file)) return ['', 'No changes'];
  if (!isNew(file)) return ['M', 'Modified'];
  return working && !state.repo.staged.has(file) ? ['U', 'Untracked'] : ['A', 'Added'];
}

function syntax(line) {
  return escapeText(line).replace(/"[^"]*"|@\w+|\b(?:import|struct|private|var|some|let|final|class|func|true|false)\b|\b[A-Z]\w*/g, word => {
    const tag = word.startsWith('"') ? 'i' : /^[A-Z]/.test(word) ? 'b' : 'em';
    return `<${tag}>${word}</${tag}>`;
  });
}

function renderEditor() {
  const { active: file, editor, app } = state;
  const terminal = app === 'terminal';
  const window = get('.workspace');
  window.hidden = !app;
  window.classList.toggle('terminal-only', terminal);
  window.setAttribute('aria-label', terminal ? 'Sample terminal' : 'Sample editor');
  get('.window-repo').textContent = terminal ? 'atlas' : editor.name;
  get('.menubar b').textContent = terminal ? 'Terminal' : app ? 'Editor' : 'Finder';
  get('.menubar span').textContent = terminal ? 'Shell' : 'File';
  for (const name of ['terminal', 'editor']) {
    get(`.dock [data-action="${name}"]`).setAttribute('aria-pressed', name === app);
  }
  // The terminal always shows the original edit in atlas.
  get('.change-summary').innerHTML = `${files.length} files (${totals(files)})`;
  get('.edited-files').innerHTML = files.map((item, i) =>
    `<button data-action="transcript" data-index="${i}">
      <span>Sources/Atlas/</span>${item.name}${totals([item])}</button>`
  ).join('');
  get('aside .group').innerHTML = icon('down') + editor.name;
  const dirs = editor.path ? editor.path.split('/') : [];
  get('.tree').innerHTML = dirs.map(dir => `<div class="directory">${icon('down')}${icon('folder')} ${dir}</div>`).join('') +
    editor.files.map((item, i) =>
      `<button data-action="file" data-index="${i}" aria-pressed="${file === item}">
        ${icon('code')}${item.name}${editor.changes.includes(item) ? `<small>${isNew(item) ? 'A' : 'M'}</small>` : ''}
      </button>`
    ).join('');
  get('.tabbar span').textContent = file.name;
  get('.crumbs').innerHTML = [editor.name, ...dirs, `<span>${file.name}</span>`].join(' <i>›</i> ');
  get('.statusbar').innerHTML = `${icon('branch')} ${editor.branch} <span>${file.name.endsWith('.md') ? 'Markdown' : 'Swift'}</span> UTF-8 <b>Sample repository</b>`;
  get('.code').innerHTML = file.lines.filter(line => line[0] !== '-').map((line, i) =>
    `<span class="${line[0] === '+' && editor.changes.includes(file) ? 'edit' : ''}"><small>${i + 1}</small>${syntax(line.slice(1))}</span>`
  ).join('');
}

// Source Control, Files, Branch and Graph use the same file and commit rows.
function historyFor(view) {
  const { history, ahead, branch, base } = state.repo;
  if (view === 'source') return history.slice(0, ahead);
  if (view === 'branch') return state.currentOnly ? history.filter(c => c.ref !== 'main') : history;
  if (base === 'origin/' + branch) return history.slice(0, ahead);
  const fork = history.findIndex(c => c.ref === 'main');
  return history.slice(0, fork < 0 ? ahead : fork);
}

function patchesFor(view) {
  const byName = new Map();
  // Combine edits to the same file across the selected commits, oldest first.
  for (const commit of historyFor(view).reverse()) {
    for (const file of commit.patches) {
      const prior = byName.get(file.name);
      byName.set(file.name, prior ? { name: file.name, lines: [...prior.lines, ' ', ...file.lines] } : file);
    }
  }
  return [...byName.values()];
}

function section(key, label, count, body, extra = '') {
  const open = !state.folded.has(key);
  return `<div class="list-head">
    <button data-action="fold" data-key="${key}" aria-expanded="${open}">${icon('down')}${label} <span>${count}</span></button>
    ${extra}</div>${open ? body : ''}`;
}

function fileRow(file, index, list) {
  const working = list === 'changes';
  const [letter, status] = statusOf(file, working);
  const selected = state.card?.kind === list && state.card.file.name === file.name;
  const staged = state.repo.staged.has(file);
  const label = `${staged ? 'Unstage' : 'Stage'} ${file.name}`;
  return `<div class="file${selected ? ' selected' : ''}">
    <button data-action="${list}" data-index="${index}" title="${pathOf(state.repo, file)}">
      <b class="status-${letter}" aria-label="${status}">${letter}</b>${file.name}
      <small>${state.repo.path}</small>${totals([file])}
    </button>
    ${working ? `<button data-action="toggle" data-index="${index}" title="${label}" aria-label="${label}">${staged ? '−' : '+'}</button>` : ''}
  </div>`;
}

function commitRow(commit, index) {
  const { repo, view } = state;
  const selected = state.card?.commit === commit;
  const graph = view === 'branch';
  const ref = index === 0 ? repo.branch : index === repo.ahead ? 'origin/' + repo.branch : commit.ref === 'main' ? 'main' : '';
  const detail = view === 'compare' ? commit.age : commit.author + ' · ' + commit.age;
  return `<button data-action="revision" data-index="${index}" class="commit-row${selected ? ' selected' : ''}${graph && commit.ref === 'main' ? ' fork' : ''}">
    <span class="node"></span><span class="subject">${escapeText(commit.title)}
      <small><code>${commit.hash}</code> · ${detail}</small></span>
    ${view === 'compare' ? `<small>${countLabel(commit.patches.length, 'file')}</small>` : ''}
    ${graph && ref ? `<span class="ref">${ref}</span>` : ''}
  </button>`;
}

function sourceControl() {
  const { changes, staged, ahead } = state.repo;
  const all = !staged.size && changes.length;
  const groups = sourceGroups.map(label => {
    const items = changes.filter(file => groupFor(file) === label);
    if (!items.length) return '';
    const unstage = label === 'Staged';
    const title = unstage ? 'Unstage All' : 'Stage All ' + label;
    return section(label, label, items.length,
      items.map(file => fileRow(file, changes.indexOf(file), 'changes')).join(''),
      `<button data-action="stage-group" data-key="${label}" aria-label="${title}" title="${title}">${unstage ? '−' : '+'}</button>`);
  }).join('');
  const outgoing = patchesFor('source');
  const expanded = !state.folded.has('outgoing-files');
  const remote = ahead ? section('outgoing', 'Outgoing', '↑' + ahead,
    historyFor('source').map(commitRow).join('') +
    `<button class="commit-files" data-action="fold" data-key="outgoing-files" aria-expanded="${expanded}">
      ${icon('down')}${countLabel(outgoing.length, 'file')} changed</button>` +
    (expanded ? outgoing.map((f, i) => fileRow(f, i, 'patch')).join('') : '')) : '';
  return `<div class="commit-box">
    <textarea aria-label="Commit message" placeholder="Message (⌘↩ to commit${all ? ' all' : ''})" maxlength="120"></textarea>
    <div class="split">
      <button data-action="commit" ${changes.length ? '' : 'disabled'}>${all ? 'Commit All' : 'Commit'}</button>
      <button data-action="options" aria-expanded="${state.menu === 'options'}" aria-label="Commit options" title="Commit options">${icon('down')}</button>
    </div>
    <div class="sync">
      <button data-action="pull">${icon('arrow')}Pull</button>
      <button data-action="push" ${ahead ? '' : 'disabled'}>${icon('arrow')}Push${ahead ? ' ' + ahead : ''}</button>
      <button data-action="fetch" aria-label="Fetch" title="Fetch">${icon('fetch')}</button>
    </div>
  </div><div class="panel-list">${groups || '<p class="clean">No local changes</p>'}${remote}</div>`;
}

function filesView() {
  const { repo, folded, card } = state;
  const folders = repo.path ? repo.path.split('/') : [];
  let body = '';
  for (const [depth, dir] of folders.entries()) {
    body += `<button class="tree-row" data-action="fold" data-key="${dir}" aria-expanded="${!folded.has(dir)}" style="--level: ${depth}">
      ${icon('down')}${icon('folder')}${dir}${repo.changes.length ? '<i></i>' : ''}</button>`;
    if (folded.has(dir)) return body;
  }
  return body + repo.files.map((file, i) => {
    const [letter] = statusOf(file, true);
    return `<button class="tree-row status-${letter}${card?.file === file ? ' selected' : ''}" data-action="browse" data-index="${i}" style="--level: ${folders.length + 1}">
      ${icon('code')}${file.name}<b class="status-${letter}">${letter}</b></button>`;
  }).join('');
}

function branchView() {
  const { branch, base } = state.repo;
  const commits = historyFor('compare');
  const patches = patchesFor('compare');
  const upstream = 'origin/' + branch;
  const options = [...new Set(['origin/main', upstream])];
  const summary = branch === 'main' ? 'This is the base branch.' : 'From the merge base';
  return `<div class="comparison">
    <div><b>${branch}</b>${icon('arrow')}<select aria-label="Base branch" data-setting="base">
      ${options.map(b => `<option ${base === b ? 'selected' : ''}>${b}</option>`).join('')}
    </select></div>
    <p>${summary}</p><div><span>${countLabel(commits.length, 'commit')}</span><span>${countLabel(patches.length, 'file')}</span>${totals(patches)}</div>
  </div><div class="panel-list">${commits.length
    ? section('commits', 'Commits', commits.length, commits.map(commitRow).join('')) +
      section('files', 'Files', patches.length, patches.map((f, i) => fileRow(f, i, 'patch')).join(''))
    : '<p class="clean">Nothing new</p>'}</div>`;
}

function pullRequestsView() {
  const items = state.repo.requests.map((pr, i) => {
    const approved = pr.state === 'approved';
    const failed = pr.checks.includes('failed');
    return `<div class="pr-row" title="${pr.checks}">${icon('pr')}<span class="subject">${pr.title}
      <small>${pr.detail} · ${['12m', '1h', '4h'][i]} · <span class="${approved ? 'plus' : 'pending'}">${approved ? 'Approved' : 'Needs review'}</span></small></span>
      <span class="${failed ? 'minus' : 'plus'}" aria-label="${pr.checks}">${icon(failed ? 'cross' : 'check')}</span></div>`;
  });
  if (!items.length) return '<p class="clean">No open pull requests</p>';
  return section('mine', 'This Branch', 1, items[0]) + section('others', 'Open', items.length - 1, items.slice(1).join(''));
}

function viewMarkup() {
  const { view, repo, currentOnly } = state;
  let control = '';
  let body;
  switch (view) {
    case 'source':
      if (repo.changes.length) control = totals(repo.changes);
      body = sourceControl();
      break;
    case 'files':
      if (repo.path && !state.folded.has('Sources')) control = `<button data-action="collapse" aria-label="Collapse All Folders" title="Collapse All Folders">${icon('collapse')}</button>`;
      body = `<div class="panel-list">${filesView()}</div>`;
      break;
    case 'compare': body = branchView(); break;
    case 'branch': {
      const commits = historyFor(view);
      control = `<div class="scope"><button data-action="all" aria-pressed="${!currentOnly}">All branches</button><button data-action="current" aria-pressed="${currentOnly}">Current</button></div>`;
      body = `<div class="panel-list lanes">${commits.map(commitRow).join('')}<p class="clean">${countLabel(commits.length, 'commit')}</p></div>`;
      break;
    }
    case 'chat':
      control = `<button data-action="refresh" aria-label="Refresh" title="Refresh">${icon('reload')}</button>`;
      body = `<div class="panel-list">${pullRequestsView()}</div>`;
      break;
  }
  return `<div class="view-title"><span>${views[view]}</span>${control}</div>${body}`;
}

function patchLines(file, unchanged) {
  const source = unchanged
    ? file.lines.filter(line => line[0] !== '-').map(line => ' ' + line.slice(1)) : file.lines;
  const start = unchanged ? 0 : Math.max(0, source.findIndex(line => line[0] !== ' ') - 3);
  const end = unchanged ? source.length : source.findLastIndex(line => line[0] !== ' ') + 4;
  const lines = source.slice(start, end);
  let old = start + 1, next = start + 1;
  const body = lines.map(line => {
    const add = line[0] === '+', del = line[0] === '-';
    return `<span class="line${add ? ' added' : del ? ' deleted' : ''}"><i>${add || unchanged ? '' : old++}</i><i>${del ? '' : next++}</i><i>${line[0]}</i>${escapeText(line.slice(1))}</span>`;
  }).join('');
  const hunk = unchanged ? '' : `<span class="hunk">@@ -${isNew(file) ? 0 : start + 1},${old - start - 1} +${start + 1},${next - start - 1} @@</span>`;
  return `<pre tabindex="0" class="native-patch" aria-label="${file.name}"><code>${hunk}${body}</code></pre>`;
}

function cardMarkup() {
  const { kind, file, list, commit } = state.card;
  const working = kind === 'changes' || kind === 'browse';
  const staged = state.repo.staged.has(file);
  const [letter, status] = statusOf(file, working);
  const position = list.indexOf(file);
  const close = `<button data-action="close" aria-label="Close diff" title="Close diff (Esc)">${icon('cross')}</button>`;
  const hints = `<div class="hints" aria-hidden="true">
    ${list.length > 1 ? '<span><kbd>←</kbd><kbd>→</kbd> Files</span>' : ''}
    ${kind === 'changes' ? `<span><kbd>S</kbd> ${staged ? 'Unstage' : 'Stage'}</span>` : ''}
    ${commit ? '' : '<span><kbd>O</kbd> Open</span>'}<span><kbd>esc</kbd> Close</span></div>`;
  if (commit) {
    return `<div class="card-header"><span class="subject">${escapeText(commit.title)}
        <small>${commit.hash} · ${commit.author} · ${commit.age}</small></span>
        <span class="file-count">${countLabel(list.length, 'file')}</span>${totals(list)}${close}</div>
      <div class="commit-path"><select aria-label="Commit file" data-setting="patch">
        ${list.map((item, i) => `<option value="${i}" ${item === file ? 'selected' : ''}>${statusOf(item, false)[0]}  ${pathOf(state.repo, item)}</option>`).join('')}
      </select>${totals([file])}${list.length > 1 ? `<div class="commit-pages">
        <button data-action="previous" aria-label="Previous file" ${position === 0 ? 'disabled' : ''}>${icon('down')}</button>
        <small>${position + 1} of ${list.length}</small>
        <button data-action="next" aria-label="Next file" ${position === list.length - 1 ? 'disabled' : ''}>${icon('down')}</button>
      </div>` : ''}</div>
      ${patchLines(file, false)}${hints}`;
  }
  const comparison = kind === 'patch' ? 'Since ' + (state.view === 'compare' ? state.repo.base : 'origin/' + state.repo.branch)
    : !letter || letter === 'U' ? '' : kind === 'browse' ? 'Uncommitted' : staged ? 'Staged' : 'Unstaged';
  const subtitle = [state.repo.path, status, comparison].filter(Boolean).join(' · ');
  return `<div class="card-header">
      <b class="status-${letter}">${letter || icon('code')}</b>
      <span class="subject">${file.name}<small>${subtitle}</small></span>
      ${letter ? totals([file]) : ''}${close}
    </div>
    ${patchLines(file, !letter)}
    <div class="card-footer">
      <div class="dots">${list.map((item, i) => `<button data-action="page" data-index="${i}" aria-label="${item.name}" title="${item.name}" aria-pressed="${item === file}"></button>`).join('')}</div>
      <small>${position + 1} of ${list.length}</small>
      ${kind === 'changes' ? `<button data-action="toggle" data-index="${state.repo.changes.indexOf(file)}"><span>${staged ? '−' : '+'}</span> ${staged ? 'Unstage' : 'Stage'}</button>` : ''}
      <button data-action="open-file">${icon('open')}Open in IDE</button>
    </div>${hints}`;
}

function popover() {
  const { repo, menu, projects } = state;
  const option = (action, label, disabled = false) =>
    `<button data-action="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  switch (menu) {
    case 'options':
      return option('commit-push', repo.staged.size ? 'Commit and Push' : 'Commit All and Push', !repo.changes.length) +
        option('amend', repo.message.trim() ? 'Amend Last Commit with Message' : 'Amend Last Commit', !repo.ahead);
    case 'more':
      return option('fetch', 'Fetch') + '<hr>' + option('open-repo', 'Open in Editor') + '<hr>' + option('tab', 'Hide Panel');
    case 'settings':
      return `<label>Edge <select data-setting="edge"><option>Right</option><option ${state.left ? 'selected' : ''}>Left</option></select></label>
        <label>Show Tab <input type="checkbox" data-setting="tab" role="switch" ${state.showTab ? 'checked' : ''}></label>
        <hr>${option('reset', 'Reset demo')}`;
    case 'repos': {
      const row = (project, i) => `<button data-action="repo" data-index="${i}" aria-pressed="${project === repo}">
        ${project.name}<small>${project.branch}</small>${project === repo ? icon('check') : ''}</button>`;
      return `<input type="search" aria-label="Filter repositories" placeholder="Filter repositories" autocomplete="off">
        <div class="results"><p>This pane</p>${row(projects[0], 0)}</div>
        <div class="results"><p>Other panes</p>${projects.slice(1).map((project, i) => row(project, i + 1)).join('')}</div>
        <p class="no-matches" hidden>No matches.</p><hr>
        <label>Follow focused pane <input type="checkbox" data-setting="follow" role="switch" ${state.follow ? 'checked' : ''}></label>`;
    }
  }
}

function panelMarkup() {
  const { repo, pinned, menu } = state;
  const pinLabel = pinned ? 'Unpin Panel (P)' : 'Pin Panel (P)';
  return `<div class="panel-header">
    <div class="repo">
      <button data-action="repos" aria-label="Repository, ${repo.name}" aria-expanded="${menu === 'repos'}">${repo.name}${icon('down')}</button>
      <button data-action="pin" title="${pinLabel}" aria-label="${pinLabel}" aria-pressed="${pinned}">${icon('pin')}</button>
      <button data-action="more" aria-expanded="${menu === 'more'}" aria-label="More" title="More">${icon('more')}</button>
    </div>
    <div class="branch">${icon('branch')}${repo.branch}<span class="${repo.ahead ? 'ahead' : ''}">↑${repo.ahead}</span><span>↓0</span></div>
  </div>
  ${viewMarkup()}
  ${menu ? `<div class="popover" data-menu="${menu}">${popover()}</div>` : ''}`;
}

function renderPanel() {
  const { repo, open, view, card, notice } = state;
  const counts = { source: repo.changes.length, compare: historyFor('compare').length, chat: repo.requests.length };
  const tab = get('.edge-tab');
  demo.classList.toggle('left', state.left);
  tab.hidden = open || !state.showTab;
  tab.setAttribute('aria-label', `Open ${repo.name} on ${repo.branch}, ${repo.changes.length} changed files, ${repo.ahead} outgoing commits`);
  const local = repo.changes.length ? `<i></i><b>${repo.changes.length}</b>` : '<b class="plus">✓</b>';
  tab.innerHTML = `${local}<hr>${repo.ahead ? `<small>↑${repo.ahead}</small>` : ''}<span><b>${repo.name}</b> · ${repo.branch}</span>`;
  get('.hot-zone').hidden = tab.hidden;
  get('.panel').hidden = !open;
  get('.fetch-status').textContent = notice || 'origin · fetched just now';
  const content = get('.content');
  const scroll = content.dataset.view === view && content.dataset.repo === repo.name ? get('.panel-list')?.scrollTop : 0;
  content.dataset.view = view;
  content.dataset.repo = repo.name;
  content.innerHTML = panelMarkup();
  if (get('textarea')) get('textarea').value = repo.message;
  const list = get('.panel-list');
  list.scrollTop = scroll || 0;
  get('.rail').innerHTML = Object.entries(views).map(([name, label], i) =>
    `<button data-action="${name}" title="${label} (${i + 1})" aria-label="${label}" aria-pressed="${name === view}">
      ${icon(name)}${counts[name] ? `<b>${counts[name]}</b>` : ''}
    </button>`
  ).join('') + `<button data-action="settings" title="Settings" aria-label="Settings" aria-expanded="${state.menu === 'settings'}">${icon('settings')}</button>`;
  const popup = get('.diff-card');
  popup.hidden = !card;
  popup.innerHTML = card ? cardMarkup() : '';
  if (card) {
    const row = get('.panel-list .selected');
    if (row) {
      const offset = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (offset < 0) list.scrollTop += offset;
      if (offset + row.offsetHeight > list.clientHeight) list.scrollTop += offset + row.offsetHeight - list.clientHeight;
    }
    positionDiff();
  }
  demo.querySelectorAll('figcaption button').forEach(button => {
    button.setAttribute('aria-pressed', button.dataset.action === state.step);
  });
  get('[role="status"]').textContent = notice || (card ? `Diff for ${card.file.name}` : open ? views[view] : 'Panel collapsed');
}

function commit(mode) {
  const { repo } = state;
  const amend = mode === 'amend';
  if (amend ? !repo.ahead : !repo.changes.length || !repo.message.trim()) return;
  const included = repo.staged.size || amend ? [...repo.staged] : [...repo.changes];
  const last = amend ? repo.history.shift() : null;
  repo.history.unshift({
    title: repo.message.trim() || last.title, hash: (0xe90a380 + ++repo.sequence).toString(16),
    author: 'maya', age: 'just now', patches: [...(last?.patches || []), ...included]
  });
  repo.changes = repo.changes.filter(file => !included.includes(file));
  repo.staged.clear();
  if (!amend) repo.ahead++;
  if (mode === 'commit-push') repo.ahead = 0;
  repo.message = '';
  state.notice = amend ? 'Amended last commit.' : mode === 'commit-push' ? 'Committed and pushed to origin.' : `Committed ${countLabel(included.length, 'file')}.`;
  renderEditor();
}

function showCard(kind, index) {
  const { repo, view } = state;
  const commit = kind === 'revision' ? historyFor(view)[index] : null;
  const items = commit ? commit.patches : kind === 'patch' ? patchesFor(view)
    : kind === 'browse' ? repo.files : repo.changes;
  const file = items[commit ? 0 : index];
  const list = kind === 'changes'
    ? sourceGroups.flatMap(label => items.filter(item => groupFor(item) === label)) : items;
  if (kind === 'changes') state.folded.delete(groupFor(file));
  state.card = { kind, list, file, commit };
  state.step = 'review';
}

function stageFile(file, staged) {
  const { repo, card } = state;
  const siblings = card?.list.filter(item => item !== file && groupFor(item) === groupFor(file)) || [];
  if (staged) repo.staged.add(file);
  else repo.staged.delete(file);
  state.folded.delete(groupFor(file));
  state.card = null;
  if (card?.file === file && siblings.length && card.kind === 'changes') {
    const next = siblings.find(item => repo.changes.indexOf(item) > repo.changes.indexOf(file)) || siblings.at(-1);
    showCard('changes', repo.changes.indexOf(next));
  }
  state.notice = `${staged ? 'Staged' : 'Unstaged'} ${file.name}.`;
  state.step = 'stage';
}

function openEditor(repo, file) {
  state.editor = repo;
  state.active = repo.files.find(item => item.name === file.name) || file;
  state.app = 'editor';
  state.step = 'tab';
  state.card = null;
  state.open = false;
  get('.workspace').style.translate = '';
  get('.workspace').classList.remove('zoom');
  renderEditor();
}

function selectRepo(project) {
  state.repo = project;
  state.follow = project === state.projects[0] && state.follow;
  state.folded = new Set(['outgoing-files']);
  state.view = 'source';
  state.step = 'source';
  state.card = null;
  state.menu = '';
}

function act(action, index, key) {
  const { repo, card, menu } = state;
  state.notice = '';
  state.menu = '';
  state.card = null;
  if (Object.hasOwn(views, action)) {
    state.view = action;
    state.open = true;
    state.step = 'source';
  } else switch (action) {
    case 'reset':
      state = sample();
      get('.workspace').classList.remove('zoom', 'no-sidebar');
      get('.workspace').style.translate = '';
      renderEditor();
      break;
    case 'hide':
      state.app = null;
      renderEditor();
      break;
    case 'terminal':
      state.app = 'terminal';
      if (state.follow && state.repo !== state.projects[0]) selectRepo(state.projects[0]);
      get('.workspace').style.translate = '';
      get('.workspace').classList.remove('zoom');
      renderEditor();
      if (matchMedia('(max-width: 860px)').matches) return act('tab');
      break;
    case 'editor': openEditor(state.editor, state.active); break;
    case 'sidebar': get('.workspace').classList.toggle('no-sidebar'); break;
    case 'zoom':
      get('.workspace').classList.toggle('zoom');
      get('.workspace').style.translate = '';
      break;
    case 'file': openEditor(state.editor, state.editor.files[index]); break;
    case 'open-file': openEditor(repo, card.file); break;
    case 'open-repo': openEditor(repo, repo.files[0]); break;
    case 'pin':
      state.pinned = !state.pinned;
      state.card = card;
      break;
    case 'panel':
      if (state.open) return act('tab');
      state.open = true;
      state.pinned = true;
      state.step = 'source';
      break;
    case 'tab':
      state.open = false;
      state.step = 'tab';
      break;
    case 'repos':
    case 'settings':
    case 'options':
    case 'more':
      state.menu = menu === action ? '' : action;
      break;
    case 'dismiss': break;
    case 'repo': selectRepo(state.projects[index]); break;
    case 'fold':
      if (state.folded.has(key)) state.folded.delete(key);
      else state.folded.add(key);
      break;
    case 'collapse':
      for (const dir of repo.path.split('/')) state.folded.add(dir);
      break;
    case 'all':
    case 'current': state.currentOnly = action === 'current'; break;
    case 'transcript':
      if (repo !== state.projects[0]) selectRepo(state.projects[0]);
      if (!state.repo.changes.includes(files[index])) openEditor(state.repo, files[index]);
      else return act('review', state.repo.changes.indexOf(files[index]));
      break;
    case 'review':
    case 'stage': {
      state.open = true;
      state.view = 'source';
      if (!repo.changes.length) {
        if (action === 'review') {
          state.view = 'branch';
          showCard('revision', 0);
        } else {
          state.notice = 'No local changes. Reset the demo to start again.';
          state.step = 'source';
        }
        break;
      }
      const list = state.repo.changes;
      const target = index ?? (list.includes(card?.file) ? list.indexOf(card.file) : list.findIndex(file => !state.repo.staged.has(file)));
      if (action === 'review') showCard('changes', Math.max(target, 0));
      else stageFile(list[Math.max(target, 0)], true);
      break;
    }
    case 'changes':
    case 'browse':
    case 'patch':
    case 'revision':
      if (action === 'revision' && card?.commit === historyFor(state.view)[index]) state.step = 'source';
      else showCard(action, index);
      break;
    case 'close': state.step = 'source'; break;
    case 'next':
    case 'previous':
    case 'page': {
      const { list, file } = card;
      const offset = action === 'next' ? 1 : -1;
      const page = action === 'page' ? index : list.indexOf(file) + offset;
      const next = list[page] || file;
      if (card.kind === 'changes') state.folded.delete(groupFor(next));
      state.card = { ...card, file: next };
      break;
    }
    case 'toggle': {
      const file = repo.changes[index];
      state.card = card;
      stageFile(file, !repo.staged.has(file));
      break;
    }
    case 'stage-group': {
      const group = repo.changes.filter(file => groupFor(file) === key);
      for (const file of group) stageFile(file, key !== 'Staged');
      state.notice = `${key === 'Staged' ? 'Unstaged' : 'Staged'} ${countLabel(group.length, 'file')}.`;
      break;
    }
    case 'commit':
    case 'commit-push':
    case 'amend':
      commit(action);
      state.step = 'source';
      break;
    case 'push':
      repo.ahead = 0;
      state.notice = `Pushed to origin/${repo.branch}.`;
      break;
    case 'pull': state.notice = 'Already up to date.'; break;
    case 'fetch': state.notice = 'origin · fetched just now'; break;
    case 'refresh': state.notice = 'Pull requests · refreshed just now'; break;
  }
  renderPanel();
  if (['commit', 'commit-push'].includes(action) && !state.notice) get('textarea')?.focus();
}

demo.addEventListener('input', event => {
  const field = event.target;
  if (field.matches('textarea')) state.repo.message = field.value;
  if (field.matches('[type=search]')) {
    const text = field.value.trim().toLowerCase();
    demo.querySelectorAll('.results button').forEach(row => row.hidden = !row.textContent.toLowerCase().includes(text));
    demo.querySelectorAll('.results').forEach(section => section.hidden = !section.querySelector('button:not([hidden])'));
    get('.no-matches').hidden = !!get('.results button:not([hidden])');
  }
});

demo.addEventListener('change', event => {
  const field = event.target;
  switch (field.dataset.setting) {
    case 'follow':
      state.follow = field.checked;
      if (state.follow) selectRepo(state.projects[0]);
      break;
    case 'tab': state.showTab = field.checked; break;
    case 'edge': state.left = field.value === 'Left'; break;
    case 'base':
      state.repo.base = field.value;
      state.card = null;
      break;
    case 'patch':
      act('page', Number(field.value));
      get('[data-setting="patch"]').focus({ preventScroll: true });
      return;
    default: return;
  }
  renderPanel();
  get(`[data-setting="${field.dataset.setting}"]`)?.focus({ preventScroll: true });
});

function focusPanel() {
  const element = state.menu ? get('.popover :is(input, button:enabled, select)')
    : state.card ? get('.diff-card [data-action="toggle"]') || get('.diff-card .native-patch')
    : state.open ? get('.rail [aria-pressed=true]') : get(state.showTab ? '.edge-tab' : '.menubar button');
  element?.focus({ preventScroll: true });
}

document.addEventListener('click', event => {
  if (state.menu && !demo.contains(event.target)) act('dismiss');
}, true);
demo.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    if (state.menu && !event.target.closest('.popover')) act('dismiss');
    return;
  }
  const { action, index, key } = button.dataset;
  act(action, index === undefined ? undefined : Number(index), key);
  if (state.menu || state.card) return focusPanel();
  if (document.activeElement !== document.body) return;
  const selector = `[data-action="${action}"]` + (index === undefined ? '' : `[data-index="${index}"]`) + (key ? `[data-key="${key}"]` : '');
  const target = state.open && get('.panel ' + selector);
  if (target) target.focus({ preventScroll: true });
  else focusPanel();
});

demo.addEventListener('keydown', event => {
  if (event.key === 'Escape' && state.open) {
    event.preventDefault();
    act(state.menu ? 'dismiss' : state.card ? 'close' : 'tab');
    return focusPanel();
  }
  if (event.target.matches('textarea')) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      act('commit');
      if (state.notice) focusPanel();
    }
    return;
  }
  if (state.menu === 'repos' && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
    const matches = [...demo.querySelectorAll('.results button:not([hidden])')];
    const current = matches.indexOf(event.target);
    const next = current + (event.key === 'ArrowDown' ? 1 : -1);
    event.preventDefault();
    if (next < 0) get('.popover input[type=search]').focus({ preventScroll: true });
    else matches[next]?.focus({ preventScroll: true });
    return;
  }
  if (event.target.matches('[type=search]') && event.key === 'Enter') {
    const match = get('.results button:not([hidden])');
    if (match) {
      act('repo', Number(match.dataset.index));
      focusPanel();
    }
    return;
  }
  if (state.menu || event.target.matches('select, input') || event.metaKey || event.ctrlKey || event.altKey) return;
  if (state.open && !state.card && /^[1-5]$/.test(event.key)) {
    act(Object.keys(views)[Number(event.key) - 1]);
    focusPanel();
  } else if (state.open && event.key === 'p') {
    act('pin');
    get('[data-action="pin"]').focus({ preventScroll: true });
  } else if (state.card) {
    const action = { ArrowLeft: 'previous', ArrowRight: 'next', ArrowUp: 'previous', ArrowDown: 'next', s: 'toggle', o: 'open-file' }[event.key];
    if (!action || action === 'open-file' && state.card.commit) return;
    const index = state.repo.changes.indexOf(state.card.file);
    if (action === 'toggle' && (index < 0 || state.card.kind !== 'changes')) return;
    event.preventDefault();
    act(action, index);
    focusPanel();
  }
});

document.querySelectorAll('[data-show]').forEach(link => {
  link.addEventListener('click', () => {
    act(link.dataset.show);
    focusPanel();
  });
});

// The card follows the selected row, even when the list scrolls under the commit box.
function positionDiff() {
  if (!state.card) return;
  const card = get('.diff-card');
  const row = get('.panel-list .selected');
  if (!row) return;
  const desktop = get('.desktop').getBoundingClientRect();
  const list = get('.panel-list').getBoundingClientRect();
  const middle = row.getBoundingClientRect().top + row.offsetHeight / 2;
  const y = Math.max(list.top, Math.min(middle, list.bottom)) - desktop.top;
  const bottom = desktop.height - card.offsetHeight - 54;
  const top = Math.max(44, Math.min(y - card.offsetHeight / 2, bottom));
  card.style.setProperty('--card-y', top + 'px');
  card.style.setProperty('--arrow-y', Math.min(card.offsetHeight - 36, Math.max(18, y - top - 10)) + 'px');
}
get('.content').addEventListener('scroll', positionDiff, true);
new ResizeObserver(positionDiff).observe(get('.desktop'));
let collapseTimer;
get('.panel').addEventListener('pointerenter', () => clearTimeout(collapseTimer));
get('.panel').addEventListener('pointerleave', event => {
  if (event.pointerType !== 'mouse') return;
  collapseTimer = setTimeout(() => {
    if (!state.pinned && state.open && !state.card && !state.menu && !get('textarea:focus')) act('tab');
  }, 320);
});

let hoverTimer;
for (const target of demo.querySelectorAll('.edge-tab, .hot-zone')) {
  target.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') hoverTimer = setTimeout(() => {
      if (!state.open && state.showTab) {
        state.pinned = false;
        act(state.view);
      }
    }, 140);
  });
  target.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
}

// Move the front window within the desktop, keeping the window controls in reach.
const titlebar = get('.titlebar');
const workspace = get('.workspace');
titlebar.addEventListener('pointerdown', event => {
  if (event.target.closest('button') || event.button || workspace.classList.contains('zoom')) return;
  const area = get('.desktop').getBoundingClientRect();
  const rect = workspace.getBoundingClientRect();
  const offsetX = rect.left - area.left - event.clientX;
  const offsetY = rect.top - area.top - event.clientY;
  titlebar.setPointerCapture(event.pointerId);
  titlebar.onpointermove = move => {
    const left = Math.max(0, Math.min(area.width - 120, move.clientX + offsetX));
    const top = Math.max(get('.menubar').offsetHeight, Math.min(area.height - 80, move.clientY + offsetY));
    workspace.style.translate = `${left - workspace.offsetLeft}px ${top - workspace.offsetTop}px`;
  };
  titlebar.onlostpointercapture = () => titlebar.onpointermove = null;
});
window.addEventListener('resize', () => workspace.style.translate = '');
renderEditor();
renderPanel();
