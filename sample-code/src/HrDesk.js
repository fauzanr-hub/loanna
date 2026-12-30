/** The seven steps at HR. A cash loan has nothing to value, so it skips two of them. */
const HR_STEPS = [
  { key: 'papersChecked', label: 'HR checked the papers' },
  { key: 'loanReviewed', label: 'HR reviewed the loan' },
  { key: 'itemValued', label: 'The house or car was valued', skipFor: ['cash'] },
  { key: 'ownershipChecked', label: 'The ownership papers are valid', skipFor: ['cash'] },
  { key: 'committeeAgreed', label: 'The loan committee agreed' },
  { key: 'signingDaySet', label: 'The signing day is set' },
  { key: 'moneyPaid', label: 'Signed, and the money is paid' },
];

function stepsFor_(loan) {
  return HR_STEPS.filter(step => !(step.skipFor || []).includes(loan.loanType));
}

/** Puts a date on the next step. Steps cannot be skipped or done twice. */
function finishStep(loanNo, stepKey) {
  onlyHr_();
  return oneAtATime_(() => {
    const loans = new Table('Loans');
    const loan = loans.find(row => row.loanNo === loanNo && row.state === 'with HR');
    if (!loan) throw new Error('This loan is not with HR.');

    const next = stepsFor_(loan).find(step => !loan[step.key]);
    if (!next || next.key !== stepKey) throw new Error(`The next step is: ${next ? next.label : 'none'}.`);

    const isLast = stepsFor_(loan).slice(-1)[0].key === stepKey;
    loans.change(loan, { [stepKey]: new Date(), ...(isLast ? { state: 'paid' } : {}) });
    if (isLast) sendMail_('paid', loan.email, loan);
    return hrList();
  });
}

/** The loans that wait for HR. The rows are already complete, so HR types nothing again. */
function hrList() {
  onlyHr_();
  return new Table('Loans').records
    .filter(loan => loan.state === 'with HR')
    .map(loan => {
      const next = stepsFor_(loan).find(step => !loan[step.key]);
      return {
        loanNo: loan.loanNo, name: loan.name, amount: loan.amount,
        loanFor: SETTINGS.loanTypes[loan.loanType].label,
        nextKey: next.key, nextLabel: next.label,
      };
    });
}

function onlyHr_() {
  const team = secret_('HR_TEAM').split(',').map(cleanEmail_);
  if (!team.includes(signedInEmail_())) throw new Error('This page is only for the HR team.');
}
