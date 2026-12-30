'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startPortal } = require('./fake-google');

const FIRST = 'first.boss@example.com';
const SECOND = 'second.boss@example.com';

function cashForm(paper, more = {}) {
  return {
    staffId: '1001', startDate: '2020-01-01', phone: '000', address: 'Example Street 1', married: 'no',
    relativeName: 'A. Relative', relativePhone: '000', loanType: 'cash', amount: '5000000', months: '12',
    idCard: paper('id.png'), ...more,
  };
}

function send(more) {
  const start = startPortal();
  const { loanNo } = start.portal.sendForm(cashForm(start.paper, more && more(start.paper)));
  const row = () => new Map(start.world.sheets.Loans.cells[0].map((name, i) => [name, start.world.sheets.Loans.cells[1][i]]));
  const decideAs = (user, answer, note) => { start.world.user = user; return start.portal.decide(loanNo, answer, note); };
  return { ...start, loanNo, row, decideAs };
}

test('calculator: the payment follows the annuity formula', () => {
  const { portal } = startPortal();
  assert.equal(portal.monthlyPayment(1200, 0, 12), 100);
  // A known example: 100,000 at 6% for 360 months is 599.55 a month.
  assert.equal(portal.monthlyPayment(100000, 0.06, 360).toFixed(2), '599.55');
});

test('calculator: the largest amount is exactly at the limit', () => {
  const { portal } = startPortal();
  const { largestAmount } = portal.checkLoan(10000000, 1, 'home', 120);
  assert.equal(portal.checkLoan(10000000, largestAmount, 'home', 120).safe, true);
  assert.equal(portal.checkLoan(10000000, largestAmount + 1000, 'home', 120).safe, false);
  assert.throws(() => portal.checkLoan(10000000, 1000, 'cash', 999), /1 to 36 months/);
});

test('form: it only asks what fits', () => {
  const { portal } = startPortal();
  const titles = answers => [...portal.planFor(answers)].map(part => part.title);
  assert.equal(titles({ married: 'no', loanType: 'cash' }).includes('Your partner'), false);
  assert.equal(titles({ married: 'yes', loanType: 'home' }).includes('Your partner'), true);
  assert.equal(titles({ married: 'yes', loanType: 'home' }).includes('The house'), true);
  assert.equal(titles({ married: 'yes', loanType: 'home' }).includes('The car'), false);
});

test('form: a missing answer stops the form before anything is saved', () => {
  const { portal, world, paper } = startPortal();
  assert.throws(() => portal.sendForm(cashForm(paper, { address: ' ' })), /About you: Home address/);
  assert.throws(() => portal.sendForm(cashForm(paper, { married: 'yes' })), /Your partner: Name/);
  assert.equal(world.sheets.Loans.cells.length, 1);
  assert.deepEqual(world.files, {});
});

test('send: one click does all eight jobs', () => {
  const { world, loanNo, row } = send();
  assert.match(loanNo, /^LN-[0-9A-F]{8}-[0-9A-F]{4}$/);
  assert.equal(row().get('firstBoss'), FIRST);
  assert.equal(row().get('secondBoss'), SECOND);
  assert.equal(Object.values(world.files).length, 2);
  assert.deepEqual(world.readers.map(reader => [reader.emailAddress, reader.role]), [[FIRST, 'reader'], [SECOND, 'reader']]);
  assert.equal(world.mails.length, 1);
  assert.equal(world.mails[0].to, FIRST);
  assert.ok(world.mails[0].htmlBody.includes(loanNo));
});

test('send: nobody can use the staff number of someone else', () => {
  const { portal, world, paper } = startPortal();
  world.user = 'colleague@example.com';
  assert.throws(() => portal.sendForm(cashForm(paper)), /your own staff number/);
});

test('bosses: the code waits when the staff list is still loading', () => {
  const { portal, world, paper } = startPortal();
  const good = world.sheets.Staff.cells;
  world.sheets.Staff.cells = [good[0], ['Loading...', '', '', '']];
  world.onSleep = () => { world.sheets.Staff.cells = good; };
  portal.sendForm(cashForm(paper));
  assert.equal(world.slept, 4000);
});

test('bosses: it gives up after three tries and saves nothing', () => {
  const { portal, world, paper } = startPortal();
  world.sheets.Staff.cells = [world.sheets.Staff.cells[0], ['#REF!', '', '', '']];
  assert.throws(() => portal.sendForm(cashForm(paper)), /still loading/);
  assert.equal(world.slept, 8000);
  assert.equal(world.sheets.Loans.cells.length, 1);
});

test('approval: only the right boss, and only in the right order', () => {
  const { decideAs, portal, world, loanNo, row } = send();
  assert.throws(() => decideAs('colleague@example.com', 'yes'), /Locked/);
  assert.throws(() => decideAs(SECOND, 'yes'), /Locked/);
  assert.equal(portal.loanToDecide(loanNo).locked, true);

  assert.equal(decideAs('First.Boss@Example.com', 'yes', 'Good plan').state, 'with second boss');
  assert.throws(() => decideAs(FIRST, 'yes'), /Locked/);
  assert.equal(decideAs(SECOND, 'yes').state, 'with HR');
  assert.throws(() => decideAs(SECOND, 'yes'), /not waiting/);
  assert.equal(row().get('firstNote'), 'Good plan');
  assert.ok(row().get('secondDate'));
  assert.equal(world.mails.at(-1).to, 'loanna@example.com');
  assert.equal(world.locked, false);
});

test('approval: a no stops the loan', () => {
  const { decideAs, world } = send();
  assert.equal(decideAs(FIRST, 'no', 'Not this year').state, 'stopped');
  assert.throws(() => decideAs(SECOND, 'yes'), /not waiting/);
  assert.ok(world.mails.at(-1).htmlBody.includes('Not this year'));
});

test('approval: two clicks at the same time do not both count', () => {
  const { decideAs, world } = send();
  world.locked = true;
  assert.throws(() => decideAs(FIRST, 'yes'), /Someone else is saving/);
});

test('HR: the steps go in order, and a cash loan skips two', () => {
  const { decideAs, portal, world, loanNo, row } = send();
  decideAs(FIRST, 'yes'); decideAs(SECOND, 'yes');
  assert.throws(() => portal.hrList(), /only for the HR team/);
  world.user = 'hr@example.com';
  assert.throws(() => portal.finishStep(loanNo, 'moneyPaid'), /The next step is: HR checked the papers/);
  let done = 0;
  for (let list = portal.hrList(); list.length; done++) list = portal.finishStep(loanNo, list[0].nextKey);
  assert.equal(done, 5);
  assert.equal(row().get('state'), 'paid');
  assert.equal(row().get('itemValued'), '');
});

test('HR: a home loan has all seven steps', () => {
  const { decideAs, portal, world, loanNo } = send(paper => ({
    loanType: 'home', houseAddress: 'Example Street 2', housePrice: '1', housePaper: paper('house.png'),
  }));
  decideAs(FIRST, 'yes'); decideAs(SECOND, 'yes');
  world.user = 'hr@example.com';
  let done = 0;
  for (let list = portal.hrList(); list.length; done++) list = portal.finishStep(loanNo, list[0].nextKey);
  assert.equal(done, 7);
});

test('status: both numbers must match, and the answer holds no names', () => {
  const { portal, loanNo } = send();
  assert.throws(() => portal.whereIsMyLoan(loanNo, '2001'), /No loan fits/);
  const answer = portal.whereIsMyLoan(loanNo, '1001');
  assert.equal(answer.state, 'with first boss');
  assert.equal(JSON.stringify(answer).includes('Loanna'), false);
});

test('safety: formulas and page code in an answer stay plain text', () => {
  const { portal, world } = send(() => ({ relativeName: '<b>x</b>' }));
  assert.equal(portal.asCell_('=1+1'), "'=1+1");
  const pdf = Object.values(world.files).find(file => file.name.endsWith('.pdf'));
  assert.ok(pdf.data.includes('&lt;b&gt;'));
  assert.equal(pdf.data.includes('<b>x</b>'), false);
});
