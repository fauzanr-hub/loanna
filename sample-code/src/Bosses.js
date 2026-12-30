/**
 * Finds the employee, the boss, and the boss's boss.
 * The staff list may still be loading, so the code waits and tries again before it gives up.
 */
function findBosses_(staffId) {
  const { tries, waitMs } = SETTINGS.staffList;
  let problem = '';

  for (let turn = 1; turn <= tries; turn++) {
    const staff = new Table('Staff');
    const byId = id => staff.find(row => sameId_(row.staffId, id));

    if (staff.records.some(row => isLoading_(row.staffId))) {
      problem = 'The staff list is still loading. Please try again in a minute.';
    } else {
      const person = byId(staffId);
      if (!person) throw new Error('This staff number is not in the staff list.');
      const first = byId(person.bossId);
      const second = first && byId(first.bossId);
      if (first && second) return { person, first, second };
      throw new Error('One of your bosses is missing in the staff list. Please ask HR.');
    }
    if (turn < tries) Utilities.sleep(waitMs);
  }
  throw new Error(problem);
}

function isLoading_(value) {
  return /^(loading|#ref!|#n\/a|#error!)/i.test(String(value).trim());
}

function sameId_(a, b) {
  const clean = value => String(value === undefined ? '' : value).replace(/^'/, '').trim();
  return clean(a) !== '' && clean(a) === clean(b);
}
