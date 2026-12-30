const PAGES = {
  calculator: 'How much can I borrow?',
  form: 'Ask for a loan',
  approve: 'A loan needs your answer',
  hr: 'Loans at HR',
  status: 'Where is my loan?',
};

/** One address, five pages: ?page=calculator, form, approve, hr or status. */
function doGet(event) {
  const wanted = event && event.parameter && event.parameter.page;
  const page = Object.keys(PAGES).includes(wanted) ? wanted : 'calculator';
  const template = HtmlService.createTemplateFromFile(`pages/${page}`);
  template.loanNo = (event && event.parameter && event.parameter.loan) || '';
  template.title = PAGES[page];
  return template.evaluate()
    .setTitle(PAGES[page])
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include(file) {
  return HtmlService.createHtmlOutputFromFile(file).getContent();
}

function formPlan() {
  return FORM_PLAN;
}

function loanTypes() {
  return SETTINGS.loanTypes;
}

/** Run this once by hand. It makes the two sheets and adds three example people. */
function setUpSample() {
  const book = SpreadsheetApp.openById(secret_('SHEET_ID'));
  Object.entries(COLUMNS).forEach(([name, headers]) => {
    if (book.getSheetByName(name)) return;
    book.insertSheet(name).appendRow(headers);
  });
  const staff = new Table('Staff');
  if (staff.records.length) return;
  [
    ['1001', 'Loanna Example', 'loanna@example.com', '2001'],
    ['2001', 'First Boss', 'first.boss@example.com', '3001'],
    ['3001', 'Second Boss', 'second.boss@example.com', ''],
  ].forEach(([staffId, name, email, bossId]) => staff.add({ staffId, name, email, bossId }));
}
