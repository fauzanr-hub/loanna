/**
 * One click on "Send" does eight jobs. The employee does not have to walk anywhere.
 * Everything is checked first, so a form with a problem leaves nothing behind.
 */
function sendForm(form) {
  const missing = stillMissing(form);
  if (missing.length) throw new Error(`Please fill in: ${missing.join(', ')}.`);
  const type = SETTINGS.loanTypes[form.loanType];
  const amount = Number(form.amount);
  const months = Number(form.months);
  if (!(amount > 0)) throw new Error('The amount must be more than zero.');
  if (!(months >= 1 && months <= type.maxMonths)) throw new Error(`Please choose 1 to ${type.maxMonths} months.`);

  // Job 1: find both bosses in the staff list.
  const { person, first, second } = findBosses_(form.staffId);
  if (cleanEmail_(person.email) !== signedInEmail_()) throw new Error('Please use your own staff number.');

  // Job 2: give the loan a number that nobody can guess.
  const loanNo = `LN-${Utilities.getUuid().slice(0, 13).toUpperCase()}`;

  // Job 3: open a folder for this loan.
  const folder = DriveApp.getFolderById(secret_('FOLDER_ID')).createFolder(loanNo);

  // Job 4: save her papers in the folder.
  const { texts, files } = splitForm_(form);
  Object.entries(files).forEach(([key, file]) => folder.createFile(file).setName(`${key} - ${file.getName()}`));

  const loan = {
    loanNo, amount, months,
    sentAt: new Date(),
    staffId: person.staffId, name: person.name, email: cleanEmail_(person.email),
    loanType: form.loanType,
    answers: JSON.stringify(texts),
    folderId: folder.getId(),
    firstBoss: cleanEmail_(first.email), firstAnswer: 'waiting',
    secondBoss: cleanEmail_(second.email),
    state: 'with first boss',
  };

  // Job 5: turn the answers into a PDF.
  loan.pdfId = makePdf_(loan);

  // Job 6: let both bosses read the folder. They cannot change anything.
  [loan.firstBoss, loan.secondBoss].forEach(email => letRead_(folder.getId(), email));

  // Job 7: write one row. Every other page reads this row, so nobody types it again.
  oneAtATime_(() => new Table('Loans').add(loan));

  // Job 8: email the first boss with a link to the approval page.
  sendMail_('pleaseDecide', loan.firstBoss, loan);

  return { loanNo };
}

/** Keeps only the answers that belong to the plan. Anything else is dropped. */
function splitForm_(form) {
  const texts = {};
  const files = {};
  planFor(form).forEach(part => part.fields.forEach(({ key, type }) => {
    if (type === 'file') files[key] = form[key];
    else texts[key] = String(form[key]).trim();
  }));
  return { texts, files };
}

function letRead_(folderId, email) {
  Drive.Permissions.create(
    { role: 'reader', type: 'user', emailAddress: email },
    folderId,
    { sendNotificationEmail: false }
  );
}
