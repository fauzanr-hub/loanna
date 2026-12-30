const MAILS = {
  pleaseDecide: loan => ({
    subject: `${loan.name} needs your answer`,
    lines: [`${loan.name} asks for a loan.`, 'Please read the form and say yes or no.'],
    link: `${ScriptApp.getService().getUrl()}?page=approve&loan=${encodeURIComponent(loan.loanNo)}`,
  }),
  bothSaidYes: loan => ({
    subject: 'Both bosses said yes',
    lines: ['Your loan is now with HR.', `Your loan number is ${loan.loanNo}.`],
    link: `${ScriptApp.getService().getUrl()}?page=status`,
  }),
  stopped: loan => ({
    subject: 'Your loan was not approved',
    lines: [`Note from your boss: ${loan.secondNote || loan.firstNote || 'none'}`],
  }),
  paid: () => ({ subject: 'Your loan is paid', lines: ['All steps are done.'] }),
};

function sendMail_(kind, to, loan) {
  const { subject, lines, link } = MAILS[kind](loan);
  const body = lines.map(line => `<p>${safeHtml_(line)}</p>`).join('')
    + (link ? `<p><a href="${safeHtml_(link)}">Open the page</a></p>` : '');
  MailApp.sendEmail({ to, subject, htmlBody: body });
}

/** Makes the PDF again after every answer, so the file always shows both decisions. */
function makePdf_(loan) {
  const row = (label, value) => `<tr><td>${safeHtml_(label)}</td><td>${safeHtml_(value)}</td></tr>`;
  const answers = JSON.parse(loan.answers);
  const parts = planFor(answers).map(part => {
    const rows = part.fields.filter(field => field.type !== 'file').map(field => row(field.label, answers[field.key]));
    return rows.length ? `<h2>${safeHtml_(part.title)}</h2><table>${rows.join('')}</table>` : '';
  });
  const stamps = SEATS.map(({ key }) => row(loan[`${key}Boss`], loan[`${key}Answer`] || 'not yet'));

  const html = `<h1>Loan form ${safeHtml_(loan.loanNo)}</h1>${parts.join('')}<h2>Decisions</h2><table>${stamps.join('')}</table>`;
  const pdf = Utilities.newBlob(html, 'text/html', 'form.html').getAs('application/pdf').setName(`${loan.loanNo}.pdf`);
  const file = DriveApp.getFolderById(loan.folderId).createFile(pdf);
  if (loan.pdfId) DriveApp.getFileById(loan.pdfId).setTrashed(true);
  return file.getId();
}

function safeHtml_(text) {
  const signs = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text === undefined || text === null ? '' : text).replace(/[&<>"']/g, sign => signs[sign]);
}
