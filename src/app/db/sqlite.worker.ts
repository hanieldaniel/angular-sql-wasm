/// <reference lib="webworker" />

import sqlite3InitModule from '@sqlite.org/sqlite-wasm';

const log = console.log;
// const warn = (...args: any[]) => logHtml('warning', ...args);
const error = console.error;

const start = function (sqlite3: any) {
  const capi = sqlite3.capi; /*C-style API*/
  const oo = sqlite3.oo1; /*high-level OO API*/
  log('sqlite3 version', capi.sqlite3_libversion(), capi.sqlite3_sourceid());
  let db;
  if (sqlite3.opfs) {
    db = new sqlite3.opfs.OpfsDb('/mydb.sqlite3');
    log('The OPFS is available.');
  } else {
    db = new oo.DB('/mydb.sqlite3', 'ct');
    log('The OPFS is not available.');
  }
  log('transient db =', db.filename);

  try {
    log('Create a table...');
    db.exec('CREATE TABLE IF NOT EXISTS t(a,b)');
    log('Insert some data using exec()...');
    let i;
    for (i = 20; i <= 25; ++i) {
      db.exec({
        sql: 'insert into t(a,b) values (?,?)',
        bind: [i, i * 2],
      });
    }
    log("Query data with exec() using rowMode 'array'...");
    db.exec({
      sql: 'select a from t order by a limit 3',
      rowMode: 'array', // 'array' (default), 'object', or 'stmt'
    });
  } finally {
    db.close();
  }
};

function initializeSQLite() {
  log('Loading and initializing sqlite3 module...');

  sqlite3InitModule({
    print: log,
    printErr: error,
    locateFile:(filename) => `/sqlite-client/${filename}`
  }).then(function (sqlite3: unknown) {
    log('Done initializing. Running demo...');
    try {
      start(sqlite3);
    } catch (e: unknown) {
      error('Exception:', (e as Error).message);
    }
  });
}

addEventListener('message', async ({ data }) => {
  if (data === 'init') {
    await initializeSQLite();
    postMessage('initialized DB');
  }
})

