const mysql = require('mysql2/promise');
require('dotenv').config();

// Create connection config without database first, to ensure database exists
const dbHost = process.env.DB_HOST || 'localhost';
const dbUser = process.env.DB_USER || 'root';
const dbPassword = process.env.DB_PASSWORD || 'Nous@12345';
const dbPort = parseInt(process.env.DB_PORT || '3306', 10);
const dbName = process.env.DB_NAME || 'ipre';

let pool;

async function initDB() {
  try {
    // 1. Connect to MySQL without choosing a DB
    const connection = await mysql.createConnection({
      host: dbHost,
      user: dbUser,
      password: dbPassword,
      port: dbPort
    });

    // 2. Create database if not exists
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await connection.end();

    // 3. Create pool with database specified
    pool = mysql.createPool({
      host: dbHost,
      user: dbUser,
      password: dbPassword,
      database: dbName,
      port: dbPort,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // 4. Create Tables if they don't exist
    await createTables();

    console.log(`[Database] Connected and initialized successfully (DB: ${dbName})`);
  } catch (error) {
    console.error('[Database] Initialization failed:', error.message);
    process.exit(1);
  }
}

async function createTables() {
  const connection = await pool.getConnection();
  try {
    // Users table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // Portfolios table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS portfolios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        portfolio_name VARCHAR(100) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Assets table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS assets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        portfolio_id INT NOT NULL,
        asset_name VARCHAR(100) NOT NULL,
        asset_type VARCHAR(50) NOT NULL,
        sector VARCHAR(100) NOT NULL,
        country VARCHAR(100) NOT NULL,
        allocation_percent FLOAT NOT NULL,
        FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Risk reports table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS risk_reports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        portfolio_id INT UNIQUE NOT NULL,
        risk_score FLOAT NOT NULL,
        diversification_score FLOAT NOT NULL,
        ai_summary TEXT,
        recommendations TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Portfolio history table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS portfolio_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        portfolio_id INT NOT NULL,
        snapshot_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        risk_score FLOAT NOT NULL,
        diversification_score FLOAT NOT NULL,
        allocation_json TEXT NOT NULL,
        FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

  } finally {
    connection.release();
  }
}

// Initialize on require
const initPromise = initDB();

module.exports = {
  query: async (sql, params) => {
    await initPromise;
    return pool.query(sql, params);
  },
  getPool: async () => {
    await initPromise;
    return pool;
  }
};
