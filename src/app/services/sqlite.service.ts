import { Injectable } from '@angular/core';
import { DbId, sqlite3Worker1Promiser } from '@sqlite.org/sqlite-wasm';
import { migrations } from '../queries/migrations';
import { getQuotes } from '../queries/queries';

@Injectable({
  providedIn: 'root'
})
export class SqliteService {


  sqlitePromiser: ReturnType<typeof sqlite3Worker1Promiser> | null = null;
  dbName: string = 'mydb.sqlite3';
  dbID: DbId | undefined;

  constructor() { }

  async initializeSQLite() {
    try {
      console.log('Loading and initializing SQLite3 module a...');

      await new Promise<ReturnType<typeof sqlite3Worker1Promiser>>((resolve, reject) => {
        try {

          const _promiser = sqlite3Worker1Promiser({
            onready: () => resolve(_promiser),
            //debug: (...args: any[]) => console.log('SQLite Debug:', ...args),
          });
          // it was hanging initially so added timeout
          // Add a timeout to handle cases where initialization hangs
          setTimeout(() => {
            reject(new Error('SQLite initialization timed out'));
          }, 5000);
        } catch (err) {
          console.error('Error creating SQLite promiser:', err);
          reject(err);
        }
      }).then(async (promiser) => {
        this.sqlitePromiser = promiser;

        console.log('Done initializing. Running demo...');

        const configResponse = await this.sqlitePromiser('config-get', {});
        console.log('Running SQLite3 version',
          configResponse.result);

        const openResponse = await this.sqlitePromiser('open', {
          filename: `file:${this.dbName}?vfs=opfs`,
        });
        const { dbId } = openResponse;
        this.dbID = dbId;
        console.log(
          'OPFS is available, created persisted database at',
          (openResponse.result as any).filename.replace(/^file:(.*?)\?vfs=opfs$/, '$1'),
        );

      }).catch((err) => {
        console.log("ERROR", err)
      });

    } catch (err) {
      console.log("ERROR y", err)
      if (!(err instanceof Error)) {
        err = new Error((err as any).result.message);
      }
      console.error((err as any).name, (err as any).message);
    }
  }


  async runMigrations() {
    console.log("RUNNING MIGRATIONS")
    try {
      if (this.sqlitePromiser && this.dbID)
        for (const migration of migrations) {
          await this.sqlitePromiser('exec', {
            dbId: this.dbID, sql: migration
          });
        }

    } catch (error) {
      console.log("Migration ERROR", error)
    }
  }

  async getQuote(): Promise<Record<string, string>> {
    let rows: Record<string, string>[] = [];
    try {

      if (this.sqlitePromiser && this.dbID)
        // some typing issue the callback is not 
        // identified and is causing type error so casting it as any
        await (this.sqlitePromiser as any)('exec', {
          dbId: this.dbID, sql: getQuotes,
          callback: (result: any) => {
            // getting called twice 
            // once with blank value??
            console.log(result)
            if (!result.row) {
              return;
            }
            let quoteObject: Record<string, string> = {}
            result.columnNames.forEach((columnName: string, index: number) => {
              quoteObject[columnName] = result.row[index]
            });
            rows.push(quoteObject)
          },
        });
    } catch (error) {
      console.log("Get quote ERROR", error)
    }
    if (rows.length === 0) {
      return {};
    }
    return rows[0]
  }

}
