const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

let dbInstance;

async function getDb() {
    if (!dbInstance) {
        dbInstance = await open({
            filename: './database.sqlite',
            driver: sqlite3.Database
        });

        // Initialize schema if it doesn't exist
        await dbInstance.exec(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                type TEXT NOT NULL,
                category TEXT NOT NULL,
                amount REAL NOT NULL,
                description TEXT,
                date TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS budgets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                category TEXT NOT NULL,
                monthly_limit REAL NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
        `);
    }
    return dbInstance;
}

// Wrapper to mimic mysql2's pool.query
const pool = {
    query: async (sql, params = []) => {
        const db = await getDb();
        const sqlTrimmed = sql.trim().toUpperCase();
        if (sqlTrimmed.startsWith('SELECT')) {
            const rows = await db.all(sql, params);
            return [rows]; // Return wrapped in array to mimic [rows]
        } else {
            const result = await db.run(sql, params);
            // result.lastID -> insertId
            return [{ insertId: result.lastID, affectedRows: result.changes }];
        }
    }
};

module.exports = pool;
