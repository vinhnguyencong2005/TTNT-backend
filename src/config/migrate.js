const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function runMigration() {
  const host = process.env.DB_HOST || 'localhost';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'lms_db';

  console.log(`[Migration] Connecting to MySQL at ${host}...`);

  let connection;
  try {
    connection = await mysql.createConnection({
      host,
      user,
      password,
      database,
      multipleStatements: true
    });

    // Check if schema is already initialized (e.g. Faculties table exists)
    const [rows] = await connection.query("SHOW TABLES LIKE 'Faculties'");
    if (rows.length > 0) {
      console.log('[Migration] Database schema already exists. Checking incremental column updates...');
      try {
        const [cols] = await connection.query("SHOW COLUMNS FROM StudentRequests LIKE 'teacher_note'");
        if (cols.length === 0) {
          console.log('[Migration] Adding teacher_note and class_id columns to StudentRequests...');
          await connection.query("ALTER TABLE StudentRequests ADD COLUMN teacher_note TEXT NULL, ADD COLUMN class_id INT NULL");
        }
      } catch (colErr) {
        console.warn('[Migration] Column check warning:', colErr.message);
      }
      return;
    }

    console.log('[Migration] Initializing MySQL database schema from lms_db.sql...');
    const sqlPath = path.join(__dirname, 'lms_db.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    await connection.query(sql);
    console.log('[Migration] MySQL database schema created successfully!');
  } catch (err) {
    console.error('[Migration] Migration error:', err.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

if (require.main === module) {
  runMigration();
}

module.exports = runMigration;
