/** The two seats at the approval desk, in order. */
const SEATS = [
  { key: 'first', state: 'with first boss' },
  { key: 'second', state: 'with second boss' },
];

/** Saves a yes or a no, but only from the boss whose turn it is. */
function decide(loanNo, answer, note) {
  if (!['yes', 'no'].includes(answer)) throw new Error('Please answer yes or no.');

  // Google tells the server who is signed in.
  // A name sent by the browser is never trusted.
  const visitor = signedInEmail_();

  return oneAtATime_(() => {
    const loans = new Table('Loans');
    const loan = loans.find(row => row.loanNo === loanNo);
    const seat = loan && SEATS.find(({ state }) => state === loan.state);
    if (!seat) throw new Error('This loan is not waiting for an answer.');

    const rightBoss = loan[`${seat.key}Boss`];
    if (visitor !== rightBoss) {
      throw new Error('Locked: it is not your turn to decide.');
    }

    // Every answer keeps its date and its note.
    loans.change(loan, {
      [`${seat.key}Answer`]: answer,
      [`${seat.key}Note`]: String(note || '').trim(),
      [`${seat.key}Date`]: new Date(),
      ...nextState_(seat, answer),
    });
    loans.change(loan, { pdfId: makePdf_(loan) });
    tellTheNextPerson_(loan);
    return { state: loan.state };
  });
}

function nextState_(seat, answer) {
  if (answer === 'no') return { state: 'stopped' };
  if (seat.key === 'first') return { state: 'with second boss', secondAnswer: 'waiting' };
  return { state: 'with HR' };
}

function tellTheNextPerson_(loan) {
  if (loan.state === 'with second boss') return sendMail_('pleaseDecide', loan.secondBoss, loan);
  if (loan.state === 'with HR') return sendMail_('bothSaidYes', loan.email, loan);
  return sendMail_('stopped', loan.email, loan);
}

/** What the approval page shows. Everyone except the right boss gets a locked page. */
function loanToDecide(loanNo) {
  const visitor = signedInEmail_();
  const loan = new Table('Loans').find(row => row.loanNo === loanNo);
  const seat = loan && SEATS.find(({ state }) => state === loan.state);
  if (!seat || visitor !== loan[`${seat.key}Boss`]) return { locked: true };

  return {
    locked: false,
    loanNo,
    name: loan.name,
    loanFor: SETTINGS.loanTypes[loan.loanType].label,
    amount: loan.amount,
    months: loan.months,
    firstNote: loan.firstNote,
  };
}

function signedInEmail_() {
  const email = cleanEmail_(Session.getActiveUser().getEmail());
  if (!email) throw new Error('Please sign in with your work account.');
  return email;
}

function cleanEmail_(email) {
  return String(email || '').trim().toLowerCase();
}
