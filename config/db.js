const mysql = require('mysql2/promise');
require('dotenv').config();

let pool;

function getPool() {
    if (!pool) {
        try {
            // Support both a full DATABASE_URL or individual env vars
            if (process.env.DATABASE_URL) {
                pool = mysql.createPool(process.env.DATABASE_URL);
            } else {
                pool = mysql.createPool({
                    host: process.env.DB_HOST || 'localhost',
                    user: process.env.DB_USER || 'root',
                    password: process.env.DB_PASSWORD || '',
                    database: process.env.DB_NAME || 'smart_expense_tracker',
                    waitForConnections: true,
                    connectionLimit: 10,
                    queueLimit: 0
                });
            }
            console.log('MySQL pool created successfully.');
        } catch (error) {
            console.error('Failed to create MySQL pool:', error);
            throw error;
        }
    }
    return pool;
}

async function initializeSchema() {
    const db = getPool();
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name TEXT NOT NULL,
                email VARCHAR(255) NOT NULL UNIQUE,
                password TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);
        await db.query(`
            CREATE TABLE IF NOT EXISTS transactions (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL,
                type TEXT NOT NULL,
                category TEXT NOT NULL,
                amount REAL NOT NULL,
                description TEXT,
                date TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        await db.query(`
            CREATE TABLE IF NOT EXISTS budgets (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL,
                category TEXT NOT NULL,
                monthly_limit REAL NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        console.log('Database schema initialized.');
    } catch (error) {
        console.error('Failed to initialize schema:', error);
        throw error;
    }
}

// Wrapper to mimic the old sqlite pool.query API for compatibility
const poolWrapper = {
    query: async (sql, params = []) => {
        const db = getPool();
        try {
            const [rows] = await db.query(sql, params);
            // Mimic mysql2 behavior: return [rows] for SELECT, [result] for others
            return [rows];
        } catch (error) {
            console.error('Database query error:', error);
            throw error;
        }
    }
};

// Initialize schema on startup
initializeSchema().catch(err => {
    console.error('Schema initialization failed on startup:', err.message);
});

module.exports = poolWrapper;
