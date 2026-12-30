/**
 * Reads and writes one sheet as a list of records.
 * Columns are found by their header, so people can move them without breaking the code.
 */
class Table {
  constructor(name) {
    this.sheet = SpreadsheetApp.openById(secret_('SHEET_ID')).getSheetByName(name);
    if (!this.sheet) throw new Error(`The sheet "${name}" is missing. Run setUpSample first.`);
    this.reload();
  }

  reload() {
    const [headers, ...rows] = this.sheet.getDataRange().getValues();
    this.headers = headers.map(String);
    this.records = rows.map((cells, i) => {
      const record = { rowNumber: i + 2 };
      this.headers.forEach((header, c) => { record[header] = cells[c]; });
      return record;
    });
  }

  find(test) {
    return this.records.find(test) || null;
  }

  add(record) {
    this.sheet.appendRow(this.headers.map(header => asCell_(record[header])));
    this.reload();
  }

  change(record, changes) {
    Object.entries(changes).forEach(([header, value]) => {
      const column = this.headers.indexOf(header) + 1;
      if (!column) throw new Error(`The column "${header}" is missing.`);
      this.sheet.getRange(record.rowNumber, column).setValue(asCell_(value));
    });
    return Object.assign(record, changes);
  }
}

/** Text that starts like a formula is stored as plain text, so nobody can send a formula. */
function asCell_(value) {
  if (value === undefined || value === null) return '';
  return typeof value === 'string' && /^[=+\-@]/.test(value) ? `'${value}` : value;
}

/** Lets only one person write at a time, so a double click can never count twice. */
function oneAtATime_(work) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(SETTINGS.lockWaitMs)) throw new Error('Someone else is saving. Please try again.');
  try {
    const result = work();
    SpreadsheetApp.flush();
    return result;
  } finally {
    lock.releaseLock();
  }
}
