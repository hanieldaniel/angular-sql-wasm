import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DbId, sqlite3Worker1Promiser } from '@sqlite.org/sqlite-wasm';

const databaseConfig = {
  filename: 'file:mydb.sqlite3?vfs=opfs',
  tables: {
    test: {
      name: 'test_table',
      schema: `
          CREATE TABLE IF NOT EXISTS test_table (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );
        `,
    },
  },
} as const;

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  
  protected readonly title = signal('sqlwasm');
  isLoading = signal(false);
  error = signal<Error | null>(null);
  isInitialized = signal(false);
  dbId = signal<DbId>(undefined);
  log = (...args: unknown[]) => console.log(...args);
  promiser: ReturnType<typeof sqlite3Worker1Promiser> | null = null;
  worker: Worker | undefined

  ngOnInit() {
    this.initialize();

    // if (typeof Worker !== 'undefined') {
    //   this.worker = new Worker(new URL('./db/sqlite.worker', import.meta.url), {type: "module"});
    //   this.worker.onmessage = ({ data }) => {
    //     console.log(`Message from worker: ${data}`);
    //   };
    //   this.worker.postMessage('init');
    //   this.worker.postMessage('createUserTable');
    // } else {
    //   console.error('Web Workers are not supported in this environment.');
    // }
  }

  initializePromiser = async () => {
    return new Promise<ReturnType<typeof sqlite3Worker1Promiser>>((resolve) => {
      const _promiser = sqlite3Worker1Promiser({
        onready: () => resolve(_promiser),
      });
    });
  };

  openDatabase = async (p: ReturnType<typeof sqlite3Worker1Promiser>) => {
    const response = await p('open', { filename: 'haniel' });
    if (response.type === 'error') throw new Error(response.result.message);
    return response.result.dbId as string;
  };

  initialize = async () => {
    if (this.isInitialized()) return true;

    this.isLoading.set(true);
    this.error.set(null);

    try {
      this.log('Initializing SQLite database...');
      await this.initializePromiser();
      if (!this.promiser) throw new Error('Failed to initialize promiser');

      await this.promiser('config-get', {});
      this.dbId.set(await this.openDatabase(this.promiser));
      this.log('Database opened successfully with ID:', this.dbId());

      await this.promiser('exec', {
        dbId: this.dbId(),
        sql: databaseConfig.tables.test.schema,
      });

      this.isInitialized.set(true);
      return true;
    } catch (err: Error | unknown) {
      this.error.set(
        err instanceof Error
          ? new Error(`Failed to initialize SQLite database: ${err.message}`)
          : new Error('Failed to initialize SQLite database')
      );
      throw this.error();
    } finally {
      this.isLoading.set(false);
    }
}
}
