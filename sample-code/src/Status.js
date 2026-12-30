/**
 * "Where is my loan?" Employees look for themselves instead of asking around.
 * Both numbers must match, and the answer holds only steps and dates.
 */
function whereIsMyLoan(loanNo, staffId) {
  const loan = new Table('Loans')
    .find(row => row.loanNo === String(loanNo).trim() && sameId_(row.staffId, staffId));
  if (!loan) throw new Error('No loan fits these two numbers.');

  const day = date => (date ? Utilities.formatDate(new Date(date), Session.getScriptTimeZone(), 'd MMM yyyy') : '');
  return {
    state: loan.state,
    steps: [
      { label: 'Your boss answered', date: day(loan.firstDate) },
      { label: 'Your boss’s boss answered', date: day(loan.secondDate) },
      ...stepsFor_(loan).map(step => ({ label: step.label, date: day(loan[step.key]) })),
    ],
  };
}
