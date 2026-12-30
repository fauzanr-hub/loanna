/**
 * Everything that changes from one company to another lives in this file.
 * All rates and names are made up for this sample.
 */
const SETTINGS = {
  // A monthly payment may use at most this part of the salary.
  payLimit: 0.35,

  loanTypes: {
    cash: { label: 'Cash', yearlyRate: 0.08, maxMonths: 36 },
    home: { label: 'A home', yearlyRate: 0.05, maxMonths: 180 },
    car: { label: 'A car', yearlyRate: 0.06, maxMonths: 60 },
  },

  // The staff list can be a live import that needs a moment to load.
  staffList: { tries: 3, waitMs: 4000 },

  lockWaitMs: 10000,
};

/** The columns of each sheet. The code finds columns by name, never by position. */
const COLUMNS = {
  Staff: ['staffId', 'name', 'email', 'bossId'],
  Loans: [
    'loanNo', 'sentAt', 'staffId', 'name', 'email', 'loanType', 'amount', 'months', 'answers',
    'folderId', 'pdfId',
    'firstBoss', 'firstAnswer', 'firstNote', 'firstDate',
    'secondBoss', 'secondAnswer', 'secondNote', 'secondDate',
    'state',
    'papersChecked', 'loanReviewed', 'itemValued', 'ownershipChecked',
    'committeeAgreed', 'signingDaySet', 'moneyPaid',
  ],
};

/** Values that must stay out of the code: file ids and the HR team's addresses. */
function secret_(name) {
  const value = PropertiesService.getScriptProperties().getProperty(name);
  if (!value) throw new Error(`Please add "${name}" to the script properties.`);
  return value;
}
