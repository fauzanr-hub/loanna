/** The same amount every month: the usual annuity formula. */
function monthlyPayment(amount, yearlyRate, months) {
  const rate = yearlyRate / 12;
  if (rate === 0) return amount / months;
  return (amount * rate) / (1 - Math.pow(1 + rate, -months));
}

/** The same formula, turned around: which amount fits this payment? */
function largestAmount(payment, yearlyRate, months) {
  const rate = yearlyRate / 12;
  if (rate === 0) return payment * months;
  return (payment * (1 - Math.pow(1 + rate, -months))) / rate;
}

/** Answers "how much can I borrow?" without asking HR. */
function checkLoan(salary, amount, loanType, months) {
  const type = SETTINGS.loanTypes[loanType];
  if (!type) throw new Error('Please choose a type of loan.');
  if (!(salary > 0) || !(amount > 0)) throw new Error('Salary and amount must be more than zero.');
  if (!(months >= 1 && months <= type.maxMonths)) {
    throw new Error(`Please choose 1 to ${type.maxMonths} months.`);
  }

  const payment = monthlyPayment(amount, type.yearlyRate, months);
  const limit = salary * SETTINGS.payLimit;
  return {
    payment: Math.round(payment),
    partOfSalary: payment / salary,
    safe: payment <= limit,
    largestAmount: Math.floor(largestAmount(limit, type.yearlyRate, months)),
  };
}
