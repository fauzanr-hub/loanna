/**
 * The loan form as data. A part, or a single field, with "onlyIf" appears only when the answers match.
 * The page and the server read this same plan, so they can never disagree.
 */
const FORM_PLAN = [
  { key: 'job', title: 'Your job', fields: [
    { key: 'staffId', label: 'Staff number' },
    { key: 'startDate', label: 'First working day', type: 'date' },
  ] },
  { key: 'person', title: 'About you', fields: [
    { key: 'phone', label: 'Phone number', type: 'tel' },
    { key: 'address', label: 'Home address' },
    { key: 'married', label: 'Married?', options: ['no', 'yes'] },
  ] },
  { key: 'partner', title: 'Your partner', onlyIf: { married: 'yes' }, fields: [
    { key: 'partnerName', label: 'Name' },
    { key: 'partnerJob', label: 'Job' },
  ] },
  { key: 'relative', title: 'A close relative', fields: [
    { key: 'relativeName', label: 'Name' },
    { key: 'relativePhone', label: 'Phone number', type: 'tel' },
  ] },
  { key: 'loan', title: 'The loan', fields: [
    { key: 'loanType', label: 'Loan for', options: ['cash', 'home', 'car'] },
    { key: 'amount', label: 'Amount', type: 'number' },
    { key: 'months', label: 'Months to pay back', type: 'number' },
  ] },
  { key: 'house', title: 'The house', onlyIf: { loanType: 'home' }, fields: [
    { key: 'houseAddress', label: 'Address of the house' },
    { key: 'housePrice', label: 'Price', type: 'number' },
  ] },
  { key: 'car', title: 'The car', onlyIf: { loanType: 'car' }, fields: [
    { key: 'carModel', label: 'Brand and model' },
    { key: 'carPrice', label: 'Price', type: 'number' },
  ] },
  { key: 'papers', title: 'Papers to add', fields: [
    { key: 'idCard', label: 'ID card', type: 'file' },
    { key: 'marriagePaper', label: 'Marriage paper', type: 'file', onlyIf: { married: 'yes' } },
    { key: 'housePaper', label: 'Ownership paper', type: 'file', onlyIf: { loanType: 'home' } },
    { key: 'carOffer', label: 'Offer from the seller', type: 'file', onlyIf: { loanType: 'car' } },
  ] },
];

function fits_(item, answers) {
  return Object.entries(item.onlyIf || {}).every(([key, value]) => answers[key] === value);
}

/** Only the parts and fields that fit these answers. */
function planFor(answers) {
  return FORM_PLAN
    .filter(part => fits_(part, answers))
    .map(part => ({ ...part, fields: part.fields.filter(field => fits_(field, answers)) }));
}

/** The labels of everything that still needs an answer. */
function stillMissing(answers) {
  return planFor(answers)
    .flatMap(part => part.fields.map(field => ({ part, field })))
    .filter(({ field }) => {
      const value = answers[field.key];
      if (field.type === 'file') return !isFile_(value);
      if (field.options) return !field.options.includes(value);
      return String(value === undefined ? '' : value).trim() === '';
    })
    .map(({ part, field }) => `${part.title}: ${field.label}`);
}

function isFile_(value) {
  return Boolean(value && typeof value.getName === 'function' && value.getName());
}
