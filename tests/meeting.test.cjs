const test = require('node:test');
const assert = require('node:assert/strict');

global.chrome = {
  runtime: {
    id: 'charlie',
    getURL: page => 'chrome-extension://charlie/' + page,
    onConnect: { addListener() {} }
  }
};
global.location = { pathname: '/c/demo' };
global.document = { documentElement: { setAttribute() {}, removeAttribute() {} } };

require('../extension/meeting-format.js');
require('../extension/meeting-host.js');
const api = global[Object.keys(global).find(name => /^CharlieMeeting\d+$/.test(name))];

function row(role, id, text, live = false) {
  return { role, id, text, live, read() { return this; } };
}

function openMeeting(privateRows = []) {
  const host = new api.MeetingHost({ onState() {}, onTick() {} });
  host.begin({
    users: privateRows.filter(r => r.role === 'user'),
    answers: privateRows.filter(r => r.role === 'assistant'),
    mainRowsAtStart: privateRows.length
  }, 'meeting');
  return host;
}

function projector(host) {
  const messages = [];
  let disconnect;
  host.connect({
    name: 'charlie-projector:meeting',
    sender: { id: 'charlie', url: chrome.runtime.getURL('reunion.html') },
    onDisconnect: { addListener(fn) { disconnect = fn; } },
    onMessage: { addListener() {} },
    postMessage(message) { messages.push(structuredClone(message)); },
    disconnect() { disconnect(); }
  });
  return { messages, disconnect };
}

test('les transcriptions partielles complètent une seule question', () => {
  const host = openMeeting();
  const screen = projector(host);
  host.setCaptions(true);
  const question = 'Bonjour Charlie, tu es là ?';
  const fragments = ['Bonjour Charlie', question, 'Bonjour', 'Bonjour Charlie, tu', question];
  fragments.forEach((text, i) => host.capture([[], [row('user', 'node-' + i, text, true)]]));
  host.capture([[row('assistant', 'a', 'Oui, je suis là.')], []]);
  assert.equal(host.turns.length, 1);
  const view = screen.messages.findLast(m => m.kind === 'view');
  assert.equal(view.question, question);
  assert.equal(view.answer.blocks[0].text, 'Oui, je suis là.');
  const lines = screen.messages.filter(m => m.kind === 'caption-turn');
  assert.equal(new Set(lines.map(m => m.number)).size, 1);
  assert.equal(lines.at(-1).assistant, 'Oui, je suis là.');
});

test('deux questions identiques séparées par une réponse restent distinctes', () => {
  const host = openMeeting();
  const first = [row('user', 'u1', 'Prêt ?'), row('assistant', 'a1', 'Oui.')];
  host.capture([first, []]);
  host.capture([[...first, row('user', 'u2', 'Prêt ?'), row('assistant', 'a2', 'Toujours.')], []]);
  assert.deepEqual(host.turns.map(t => t.assistant), ['Oui.', 'Toujours.']);
});

test('les messages antérieurs à la réunion restent exclus de la projection', () => {
  const before = [row('user', 'private', 'Question antérieure'), row('assistant', 'old', 'Réponse antérieure')];
  const host = openMeeting(before);
  const screen = projector(host);
  host.capture([[...before, row('user', 'current', 'La suite ?'), row('assistant', 'new', 'Voici la suite.')], []]);
  assert.equal(host.turns.length, 1);
  assert.doesNotMatch(JSON.stringify(screen.messages), /antérieure/);
});

test('la fenêtre retrouve le dernier échange et les sous-titres après 20 coupures', () => {
  const host = openMeeting();
  let screen = projector(host);
  host.setCaptions(true);
  host.capture([[row('user', 'u', 'Question'), row('assistant', 'a', 'Réponse')], []]);
  for (let i = 0; i < 20; i++) {
    screen.disconnect();
    assert.equal(host.active, true);
    screen = projector(host);
    const lines = screen.messages.filter(m => m.kind === 'caption-turn');
    assert.equal(lines.length, 1);
    assert.equal(lines[0].assistant, 'Réponse');
    assert.equal(screen.messages.find(m => m.kind === 'captions').enabled, true);
  }
  host.stop();
  assert.equal(host.active, false);
  assert.equal(screen.messages.at(-1).kind, 'end');
});
