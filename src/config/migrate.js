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
      await connection.query("ALTER TABLE Classes ADD COLUMN is_finalized BOOLEAN DEFAULT FALSE").catch(() => {});

      // Ensure SystemResources table exists and has seed data
      const [srCheck] = await connection.query("SHOW TABLES LIKE 'SystemResources'");
      if (srCheck.length === 0) {
        await connection.query(`
          CREATE TABLE SystemResources (
              resource_id INT AUTO_INCREMENT,
              name        VARCHAR(255) NOT NULL,
              file_url    TEXT NOT NULL,
              category    VARCHAR(100) DEFAULT 'Giảng viên',
              file_size   VARCHAR(50) DEFAULT '1.2 MB',
              created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (resource_id)
          );
        `);
        await connection.query(`
          INSERT INTO SystemResources (name, file_url, category, file_size, created_at) VALUES
          ('Mẫu Đề Thi Học Kỳ & Ma Trận Đánh Giá (Năm học 2025-2026)', 'https://lms.hcmut.edu.vn/templates/Mau_De_Thi_2025_2026.docx', 'Giảng viên', '1.5 MB', NOW()),
          ('Quy Trình Nhập Điểm & Nộp Bảng Điểm Gốc Về P.ĐT', 'https://lms.hcmut.edu.vn/templates/Quy_Trinh_Nhap_Diem.pdf', 'Giảng viên', '850 KB', NOW()),
          ('Hướng Dẫn Sử Dụng Hệ Thống LMS & Tạo Ngân Hàng Câu Hỏi Quiz', 'https://lms.hcmut.edu.vn/templates/Huong_Dan_Quiz_LMS.pdf', 'Giảng viên', '3.2 MB', NOW()),
          ('Mẫu Đơn Đề Nghị Phúc Khảo & Điều Chỉnh Điểm Thi', 'https://lms.hcmut.edu.vn/templates/Don_De_Nghi_Phuc_Khao.docx', 'Giảng viên', '420 KB', NOW());
        `);
        console.log('[Migration] Created SystemResources table with initial seed data.');
      }

      console.log('[Migration] Database schema already exists. Skipping full initialization.');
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
