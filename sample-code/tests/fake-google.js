'use strict';
// A tiny stand-in for the Google services, so the code can be tested on any computer.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class FakeSheet {
  constructor() { this.cells = []; }
  appendRow(row) { this.cells.push([...row]); return this; }
  getDataRange() { return { getValues: () => this.cells.map(row => [...row]) }; }
  getRange(row, column) { return { setValue: value => { this.cells[row - 1][column - 1] = value; } }; }
}

function startPortal() {
  const world = { user: 'loanna@example.com', mails: [], files: {}, readers: [], slept: 0, locked: false, sheets: {} };
  let nextId = 1;

  const blob = (name, type, data) => ({
    getName: () => name, getAs: newType => blob(name, newType, data), setName(newName) { return blob(newName, type, data); }, data,
  });
  const makeFile = (item, folderId) => {
    const file = { id: `file-${nextId++}`, folderId, name: item.getName(), data: item.data, trashed: false };
    world.files[file.id] = file;
    const api = { getId: () => file.id, setName(name) { file.name = name; return api; }, setTrashed(yes) { file.trashed = yes; return api; } };
    return api;
  };
  const folder = id => ({
    getId: () => id,
    createFolder: name => folder(`folder-${name}`),
    createFile: item => makeFile(item, id),
  });
  const book = {
    getSheetByName: name => world.sheets[name] || null,
    insertSheet: name => (world.sheets[name] = new FakeSheet()),
  };

  const services = {
    console,
    SpreadsheetApp: { openById: () => book, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: name => ({ SHEET_ID: 'sheet', FOLDER_ID: 'root', HR_TEAM: 'hr@example.com' })[name] }) },
    LockService: { getScriptLock: () => ({ tryLock: () => !world.locked && (world.locked = true), releaseLock: () => { world.locked = false; } }) },
    Session: { getActiveUser: () => ({ getEmail: () => world.user }), getScriptTimeZone: () => 'UTC' },
    DriveApp: {
      getFolderById: folder,
      getFileById: id => ({ setTrashed: yes => { world.files[id].trashed = yes; } }),
    },
    Drive: { Permissions: { create: (access, folderId) => world.readers.push({ ...access, folderId }) } },
    MailApp: { sendEmail: mail => world.mails.push(mail) },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://portal.example.com' }) },
    Utilities: {
      getUuid: () => require('node:crypto').randomUUID(),
      sleep: ms => { world.slept += ms; if (world.onSleep) world.onSleep(); },
      formatDate: date => date.toISOString().slice(0, 10),
      newBlob: (data, type, name) => blob(name, type, data),
    },
  };

  const portal = vm.createContext(services);
  const source = path.join(__dirname, '..', 'src');
  fs.readdirSync(source).filter(name => name.endsWith('.js')).forEach(name => {
    vm.runInContext(fs.readFileSync(path.join(source, name), 'utf8'), portal, { filename: name });
  });
  portal.setUpSample();
  return { portal, world, paper: name => blob(name, 'image/png', 'picture'), read: code => vm.runInContext(code, portal) };
}

module.exports = { startPortal };
