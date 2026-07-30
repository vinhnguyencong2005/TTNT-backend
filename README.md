# Backend TNTT — Hệ thống Quản lý Học tập (LMS)

Backend cho hệ thống LMS/TNTT, xây dựng trên **Node.js + Express**, sử dụng **MySQL (RDS)** làm cơ sở dữ liệu chính, **DynamoDB** cho dữ liệu phi quan hệ, **Redis** cho caching, và tích hợp nhiều dịch vụ **AWS** (S3, Secrets Manager, SSM).

---

## 🧱 Công nghệ sử dụng

| Công nghệ | Mục đích |
|---|---|
| **Node.js + Express** | API server |
| **MySQL (mysql2)** | Cơ sở dữ liệu quan hệ chính (RDS) |
| **DynamoDB (AWS SDK v3)** | Lưu trữ dữ liệu NoSQL bổ trợ |
| **Redis** | Caching (tăng tốc truy vấn) |
| **AWS S3** | Lưu trữ file (uploads, tài liệu) |
| **AWS Secrets Manager** | Quản lý secret (DB password, API keys) |
| **JWT (jsonwebtoken)** | Xác thực người dùng |
| **bcrypt** | Mã hóa mật khẩu |
| **Judge0** | Chấm bài code trực tuyến |
| **express-rate-limit** | Chống brute-force & DDoS |
| **cors** | Bảo mật cross-origin |
| **nodemon** | Tự reload khi dev |

---

## 📁 Cấu trúc project

```
TTNT-backend/
├── scripts/
│   └── seed_all_data.sh          # Script seed dữ liệu toàn bộ (RDS + DynamoDB)
├── src/
│   ├── index.js                  # Điểm khởi chạy server Express
│   ├── db.js                     # Kết nối MySQL pool + DynamoDB client + Redis cache helper
│   ├── config/
│   │   ├── lms_db.sql            # Schema SQL đầy đủ
│   │   ├── migrate.js            # Tự động chạy migration khi khởi động
│   │   ├── seed_sample_data.sh   # Seed dữ liệu mẫu vào DynamoDB
│   │   └── setup_dynamodb.sh     # Tạo các bảng DynamoDB local
│   ├── controllers/              # Xử lý logic từng module (25 controllers)
│   ├── models/                   # Truy vấn dữ liệu (MySQL + DynamoDB)
│   ├── routes/                   # Định nghĩa endpoint API
│   ├── middleware/
│   │   └── auth.js               # Middleware xác thực JWT
│   └── services/
│       ├── cacheService.js       # Redis caching layer
│       ├── judge0Service.js      # Tích hợp Judge0 chấm code
│       ├── s3Service.js          # Upload/download file với AWS S3
│       └── secretService.js      # Lấy secret từ AWS Secrets Manager
└── package.json
```

---

## 🚀 Cài đặt & Chạy

### 1. Yêu cầu

- **Node.js** >= 18.x
- **MySQL** >= 8.0 (hoặc AWS RDS)
- **Redis** (tùy chọn — hệ thống vẫn chạy nếu không có Redis)
- **AWS credentials** (nếu dùng DynamoDB, S3, Secrets Manager)

### 2. Tạo database MySQL

```sql
CREATE DATABASE lms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

> **Lưu ý:** Không cần import schema thủ công! Server sẽ **tự động chạy migration** (`src/config/migrate.js`) khi khởi động.

### 3. Cấu hình biến môi trường

Tạo file `.env` tại thư mục gốc:

```env
# MySQL (bắt buộc)
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=lms_db

# Server
PORT=3000
CORS_ORIGIN=http://localhost:5173

# JWT
JWT_SECRET=your_jwt_secret_key

# Redis (tùy chọn)
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
# REDIS_URL=rediss://...   # Nếu dùng Redis Cloud/ElastiCache

# AWS (tùy chọn — cho DynamoDB, S3, Secrets Manager)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# DynamoDB local (dev)
# DYNAMODB_ENDPOINT=http://localhost:8000

# Judge0
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_rapidapi_key
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
```

### 4. Cài dependencies

```sh
npm install
```

### 5. Chạy server

```sh
# Production
npm start

# Development (tự reload với nodemon)
npm run dev
```

Server chạy mặc định tại `http://localhost:3000`.

---

## 🔐 Bảo mật

- **Rate Limiting:** Auth routes giới hạn 10 lần/15 phút; API chung giới hạn 100 req/phút/IP.
- **JWT Authentication:** Middleware `auth.js` bảo vệ các route cần xác thực.
- **CORS:** Cấu hình origin động qua biến `CORS_ORIGIN`.
- **Password Hashing:** Sử dụng bcrypt với salt rounds.

---

## 📡 API Endpoints

### 🔑 Auth
| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/auth/login` | Đăng nhập |
| POST | `/auth/logout` | Đăng xuất |
| POST | `/auth/register` | Đăng ký |

### 👤 Users
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/users` | Danh sách người dùng |
| GET | `/users/:id` | Chi tiết người dùng |
| POST | `/users` | Tạo người dùng |
| PUT | `/users/:id` | Cập nhật người dùng |
| DELETE | `/users/:id` | Xóa người dùng |

### 🛡️ Admin
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/admin/dashboard` | Tổng quan hệ thống |
| GET | `/admin/users` | Quản lý người dùng |
| GET | `/admin/requests` | Quản lý yêu cầu |

### 👨‍🏫 Teacher
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/teacher/courses` | Khóa học của giảng viên |
| GET | `/teacher/classes` | Lớp học của giảng viên |

### 🏛️ Faculties
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/faculties` | Danh sách khoa |
| GET | `/faculties/:id` | Chi tiết khoa |
| POST | `/faculties` | Tạo khoa |
| PUT | `/faculties/:id` | Cập nhật khoa |
| DELETE | `/faculties/:id` | Xóa khoa |

### 📅 Semesters
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/semesters` | Danh sách học kỳ |
| GET | `/semesters/:id` | Chi tiết học kỳ |
| POST | `/semesters` | Tạo học kỳ |
| PUT | `/semesters/:id` | Cập nhật học kỳ |
| DELETE | `/semesters/:id` | Xóa học kỳ |

### 📚 Courses
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/courses` | Danh sách khóa học |
| GET | `/courses/:id` | Chi tiết khóa học |
| POST | `/courses` | Tạo khóa học |
| PUT | `/courses/:id` | Cập nhật khóa học |
| DELETE | `/courses/:id` | Xóa khóa học |

### 🏫 Classes
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/classes` | Danh sách lớp học |
| GET | `/classes/:id` | Chi tiết lớp học |
| POST | `/classes` | Tạo lớp học |
| PUT | `/classes/:id` | Cập nhật lớp học |
| DELETE | `/classes/:id` | Xóa lớp học |

### 📝 Assignments
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/assignments` | Danh sách bài tập |
| GET | `/assignments/:courseId/:studentId/:semesterId` | Chi tiết bài tập |
| POST | `/assignments` | Tạo bài tập |
| DELETE | `/assignments/:courseId/:studentId/:semesterId` | Xóa bài tập |

### 📋 Schedules
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/schedules` | Danh sách lịch học |
| GET | `/schedules/:id` | Chi tiết lịch học |
| POST | `/schedules` | Tạo lịch học |
| PUT | `/schedules/:id` | Cập nhật lịch học |
| DELETE | `/schedules/:id` | Xóa lịch học |

### 🎯 Grades
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/grades` | Danh sách điểm |
| GET | `/grades/:classId/:studentId` | Chi tiết điểm |
| POST | `/grades` | Tạo/Nhập điểm |
| PUT | `/grades/:classId/:studentId` | Cập nhật điểm |
| DELETE | `/grades/:classId/:studentId` | Xóa điểm |

### 📖 Chapters
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/chapters` | Danh sách chương |
| GET | `/chapters/:id` | Chi tiết chương |
| POST | `/chapters` | Tạo chương |
| PUT | `/chapters/:id` | Cập nhật chương |
| DELETE | `/chapters/:id` | Xóa chương |

### 📄 Materials
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/materials` | Danh sách tài liệu |
| GET | `/materials/:id` | Chi tiết tài liệu |
| POST | `/materials` | Upload tài liệu |
| PUT | `/materials/:id` | Cập nhật tài liệu |
| DELETE | `/materials/:id` | Xóa tài liệu |

### 💬 Forums
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/forums` | Danh sách diễn đàn |
| GET | `/forums/:id` | Chi tiết diễn đàn |
| POST | `/forums` | Tạo diễn đàn |
| PUT | `/forums/:id` | Cập nhật diễn đàn |
| DELETE | `/forums/:id` | Xóa diễn đàn |

### 💬 Forum Posts
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/forum-posts` | Danh sách bài viết |
| GET | `/forum-posts/:id` | Chi tiết bài viết |
| POST | `/forum-posts` | Tạo bài viết |
| PUT | `/forum-posts/:id` | Cập nhật bài viết |
| DELETE | `/forum-posts/:id` | Xóa bài viết |

### ❓ Quizzes
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/quizzes` | Danh sách bài kiểm tra |
| GET | `/quizzes/:id` | Chi tiết bài kiểm tra |
| POST | `/quizzes` | Tạo bài kiểm tra |
| PUT | `/quizzes/:id` | Cập nhật bài kiểm tra |
| DELETE | `/quizzes/:id` | Xóa bài kiểm tra |

### ❓ Questions
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/questions` | Danh sách câu hỏi |
| GET | `/questions/:id` | Chi tiết câu hỏi |
| POST | `/questions` | Tạo câu hỏi |
| PUT | `/questions/:id` | Cập nhật câu hỏi |
| DELETE | `/questions/:id` | Xóa câu hỏi |

### 🔘 Question Options
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/question-options` | Danh sách lựa chọn |
| GET | `/question-options/:id` | Chi tiết lựa chọn |
| POST | `/question-options` | Tạo lựa chọn |
| PUT | `/question-options/:id` | Cập nhật lựa chọn |
| DELETE | `/question-options/:id` | Xóa lựa chọn |

### 📊 Quiz Entries
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/quiz-entries` | Danh sách lượt làm bài |
| GET | `/quiz-entries/:id` | Chi tiết lượt làm bài |
| POST | `/quiz-entries` | Tạo lượt làm bài |
| PUT | `/quiz-entries/:id` | Cập nhật lượt làm bài |
| DELETE | `/quiz-entries/:id` | Xóa lượt làm bài |

### 📝 Student Question Responses
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/student-question-responses` | Danh sách câu trả lời |
| GET | `/student-question-responses/:id` | Chi tiết câu trả lời |
| POST | `/student-question-responses` | Nộp câu trả lời |
| PUT | `/student-question-responses/:id` | Cập nhật câu trả lời |
| DELETE | `/student-question-responses/:id` | Xóa câu trả lời |

### 📢 Announcements
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/announcements` | Danh sách thông báo khóa học |
| GET | `/announcements/:id` | Chi tiết thông báo |
| POST | `/announcements` | Tạo thông báo |
| PUT | `/announcements/:id` | Cập nhật thông báo |
| DELETE | `/announcements/:id` | Xóa thông báo |

### 🔊 System Announcements
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/system-announcements` | Danh sách thông báo hệ thống |
| GET | `/system-announcements/:id` | Chi tiết thông báo hệ thống |
| POST | `/system-announcements` | Tạo thông báo hệ thống |
| PUT | `/system-announcements/:id` | Cập nhật thông báo |
| DELETE | `/system-announcements/:id` | Xóa thông báo |

### 🎫 Support Tickets
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/support-tickets` | Danh sách ticket hỗ trợ |
| GET | `/support-tickets/:id` | Chi tiết ticket |
| POST | `/support-tickets` | Tạo ticket hỗ trợ |
| PUT | `/support-tickets/:id` | Cập nhật ticket |
| DELETE | `/support-tickets/:id` | Xóa ticket |

### 📦 System Resources
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/system-resources` | Danh sách tài nguyên hệ thống |
| GET | `/system-resources/:id` | Chi tiết tài nguyên |
| POST | `/system-resources` | Upload tài nguyên |
| PUT | `/system-resources/:id` | Cập nhật tài nguyên |
| DELETE | `/system-resources/:id` | Xóa tài nguyên |

### 💻 Code Execution (Judge0)
| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/code/execute` | Chạy & chấm code |
| GET | `/code/result/:token` | Lấy kết quả chấm code |

---

## 🌱 Seed dữ liệu

```sh
# Seed toàn bộ dữ liệu mẫu (RDS MySQL + DynamoDB)
npm run seed

# Hoặc chạy trực tiếp script
bash scripts/seed_all_data.sh
```

Script sẽ:
1. Seed dữ liệu mẫu vào các bảng DynamoDB
2. Gửi lệnh SSM đến EC2 instances để chạy migration MySQL

---

## 📌 Ghi chú

- Schema SQL đầy đủ nằm tại [`src/config/lms_db.sql`](src/config/lms_db.sql).
- Server **tự động chạy migration** khi khởi động — không cần import SQL thủ công.
- Redis là tùy chọn: nếu không có Redis, hệ thống vẫn hoạt động bình thường (không cache).
- DynamoDB endpoint có thể cấu hình về local (`http://localhost:8000`) để dev offline.
- Các endpoint hiện tại hỗ trợ CRUD cơ bản, đang mở rộng thêm validation, phân quyền và middleware.

---

---

# Backend TNTT — Learning Management System (LMS)

Backend for the LMS/TNTT system, built on **Node.js + Express**, using **MySQL (RDS)** as the primary database, **DynamoDB** for non-relational data, **Redis** for caching, and integrating multiple **AWS** services (S3, Secrets Manager, SSM).

---

## 🧱 Tech Stack

| Technology | Purpose |
|---|---|
| **Node.js + Express** | API server |
| **MySQL (mysql2)** | Primary relational database (RDS) |
| **DynamoDB (AWS SDK v3)** | Supplementary NoSQL storage |
| **Redis** | Caching (query acceleration) |
| **AWS S3** | File storage (uploads, materials) |
| **AWS Secrets Manager** | Secret management (DB passwords, API keys) |
| **JWT (jsonwebtoken)** | User authentication |
| **bcrypt** | Password hashing |
| **Judge0** | Online code execution & grading |
| **express-rate-limit** | Brute-force & DDoS protection |
| **cors** | Cross-origin security |
| **nodemon** | Auto-reload during development |

---

## 📁 Project Structure

```
TTNT-backend/
├── scripts/
│   └── seed_all_data.sh          # Full data seeding script (RDS + DynamoDB)
├── src/
│   ├── index.js                  # Express server entry point
│   ├── db.js                     # MySQL pool + DynamoDB client + Redis cache helper
│   ├── config/
│   │   ├── lms_db.sql            # Full SQL schema
│   │   ├── migrate.js            # Auto-run migration on startup
│   │   ├── seed_sample_data.sh   # Seed sample data into DynamoDB
│   │   └── setup_dynamodb.sh     # Create local DynamoDB tables
│   ├── controllers/              # Module logic handlers (25 controllers)
│   ├── models/                   # Data queries (MySQL + DynamoDB)
│   ├── routes/                   # API endpoint definitions
│   ├── middleware/
│   │   └── auth.js               # JWT authentication middleware
│   └── services/
│       ├── cacheService.js       # Redis caching layer
│       ├── judge0Service.js      # Judge0 code execution integration
│       ├── s3Service.js          # AWS S3 file upload/download
│       └── secretService.js      # AWS Secrets Manager retrieval
└── package.json
```

---

## 🚀 Setup & Run

### 1. Prerequisites

- **Node.js** >= 18.x
- **MySQL** >= 8.0 (or AWS RDS)
- **Redis** (optional — system runs fine without Redis)
- **AWS credentials** (if using DynamoDB, S3, Secrets Manager)

### 2. Create MySQL Database

```sql
CREATE DATABASE lms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

> **Note:** No need to import the schema manually! The server will **auto-run the migration** (`src/config/migrate.js`) on startup.

### 3. Environment Variables

Create a `.env` file in the project root:

```env
# MySQL (required)
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=lms_db

# Server
PORT=3000
CORS_ORIGIN=http://localhost:5173

# JWT
JWT_SECRET=your_jwt_secret_key

# Redis (optional)
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
# REDIS_URL=rediss://...   # For Redis Cloud/ElastiCache

# AWS (optional — for DynamoDB, S3, Secrets Manager)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# DynamoDB local (dev)
# DYNAMODB_ENDPOINT=http://localhost:8000

# Judge0
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_rapidapi_key
JUDGE0_API_HOST=judge0-ce.p.rapidapi.com
```

### 4. Install Dependencies

```sh
npm install
```

### 5. Start the Server

```sh
# Production
npm start

# Development (auto-reload with nodemon)
npm run dev
```

Server runs by default at `http://localhost:3000`.

---

## 🔐 Security

- **Rate Limiting:** Auth routes limited to 10 attempts/15 min; general API limited to 100 req/min/IP.
- **JWT Authentication:** `auth.js` middleware protects routes requiring authentication.
- **CORS:** Dynamic origin configuration via `CORS_ORIGIN` variable.
- **Password Hashing:** Uses bcrypt with salt rounds.

---

## 📡 API Endpoints

### 🔑 Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/login` | Login |
| POST | `/auth/logout` | Logout |
| POST | `/auth/register` | Register |

### 👤 Users
| Method | Endpoint | Description |
|---|---|---|
| GET | `/users` | List users |
| GET | `/users/:id` | Get user details |
| POST | `/users` | Create user |
| PUT | `/users/:id` | Update user |
| DELETE | `/users/:id` | Delete user |

### 🛡️ Admin
| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/dashboard` | System overview |
| GET | `/admin/users` | Manage users |
| GET | `/admin/requests` | Manage requests |

### 👨‍🏫 Teacher
| Method | Endpoint | Description |
|---|---|---|
| GET | `/teacher/courses` | Teacher's courses |
| GET | `/teacher/classes` | Teacher's classes |

### 🏛️ Faculties
| Method | Endpoint | Description |
|---|---|---|
| GET | `/faculties` | List faculties |
| GET | `/faculties/:id` | Get faculty details |
| POST | `/faculties` | Create faculty |
| PUT | `/faculties/:id` | Update faculty |
| DELETE | `/faculties/:id` | Delete faculty |

### 📅 Semesters
| Method | Endpoint | Description |
|---|---|---|
| GET | `/semesters` | List semesters |
| GET | `/semesters/:id` | Get semester details |
| POST | `/semesters` | Create semester |
| PUT | `/semesters/:id` | Update semester |
| DELETE | `/semesters/:id` | Delete semester |

### 📚 Courses
| Method | Endpoint | Description |
|---|---|---|
| GET | `/courses` | List courses |
| GET | `/courses/:id` | Get course details |
| POST | `/courses` | Create course |
| PUT | `/courses/:id` | Update course |
| DELETE | `/courses/:id` | Delete course |

### 🏫 Classes
| Method | Endpoint | Description |
|---|---|---|
| GET | `/classes` | List classes |
| GET | `/classes/:id` | Get class details |
| POST | `/classes` | Create class |
| PUT | `/classes/:id` | Update class |
| DELETE | `/classes/:id` | Delete class |

### 📝 Assignments
| Method | Endpoint | Description |
|---|---|---|
| GET | `/assignments` | List assignments |
| GET | `/assignments/:courseId/:studentId/:semesterId` | Get assignment details |
| POST | `/assignments` | Create assignment |
| DELETE | `/assignments/:courseId/:studentId/:semesterId` | Delete assignment |

### 📋 Schedules
| Method | Endpoint | Description |
|---|---|---|
| GET | `/schedules` | List schedules |
| GET | `/schedules/:id` | Get schedule details |
| POST | `/schedules` | Create schedule |
| PUT | `/schedules/:id` | Update schedule |
| DELETE | `/schedules/:id` | Delete schedule |

### 🎯 Grades
| Method | Endpoint | Description |
|---|---|---|
| GET | `/grades` | List grades |
| GET | `/grades/:classId/:studentId` | Get grade details |
| POST | `/grades` | Create/Enter grade |
| PUT | `/grades/:classId/:studentId` | Update grade |
| DELETE | `/grades/:classId/:studentId` | Delete grade |

### 📖 Chapters
| Method | Endpoint | Description |
|---|---|---|
| GET | `/chapters` | List chapters |
| GET | `/chapters/:id` | Get chapter details |
| POST | `/chapters` | Create chapter |
| PUT | `/chapters/:id` | Update chapter |
| DELETE | `/chapters/:id` | Delete chapter |

### 📄 Materials
| Method | Endpoint | Description |
|---|---|---|
| GET | `/materials` | List materials |
| GET | `/materials/:id` | Get material details |
| POST | `/materials` | Upload material |
| PUT | `/materials/:id` | Update material |
| DELETE | `/materials/:id` | Delete material |

### 💬 Forums
| Method | Endpoint | Description |
|---|---|---|
| GET | `/forums` | List forums |
| GET | `/forums/:id` | Get forum details |
| POST | `/forums` | Create forum |
| PUT | `/forums/:id` | Update forum |
| DELETE | `/forums/:id` | Delete forum |

### 💬 Forum Posts
| Method | Endpoint | Description |
|---|---|---|
| GET | `/forum-posts` | List posts |
| GET | `/forum-posts/:id` | Get post details |
| POST | `/forum-posts` | Create post |
| PUT | `/forum-posts/:id` | Update post |
| DELETE | `/forum-posts/:id` | Delete post |

### ❓ Quizzes
| Method | Endpoint | Description |
|---|---|---|
| GET | `/quizzes` | List quizzes |
| GET | `/quizzes/:id` | Get quiz details |
| POST | `/quizzes` | Create quiz |
| PUT | `/quizzes/:id` | Update quiz |
| DELETE | `/quizzes/:id` | Delete quiz |

### ❓ Questions
| Method | Endpoint | Description |
|---|---|---|
| GET | `/questions` | List questions |
| GET | `/questions/:id` | Get question details |
| POST | `/questions` | Create question |
| PUT | `/questions/:id` | Update question |
| DELETE | `/questions/:id` | Delete question |

### 🔘 Question Options
| Method | Endpoint | Description |
|---|---|---|
| GET | `/question-options` | List options |
| GET | `/question-options/:id` | Get option details |
| POST | `/question-options` | Create option |
| PUT | `/question-options/:id` | Update option |
| DELETE | `/question-options/:id` | Delete option |

### 📊 Quiz Entries
| Method | Endpoint | Description |
|---|---|---|
| GET | `/quiz-entries` | List quiz entries |
| GET | `/quiz-entries/:id` | Get quiz entry details |
| POST | `/quiz-entries` | Create quiz entry |
| PUT | `/quiz-entries/:id` | Update quiz entry |
| DELETE | `/quiz-entries/:id` | Delete quiz entry |

### 📝 Student Question Responses
| Method | Endpoint | Description |
|---|---|---|
| GET | `/student-question-responses` | List responses |
| GET | `/student-question-responses/:id` | Get response details |
| POST | `/student-question-responses` | Submit response |
| PUT | `/student-question-responses/:id` | Update response |
| DELETE | `/student-question-responses/:id` | Delete response |

### 📢 Announcements
| Method | Endpoint | Description |
|---|---|---|
| GET | `/announcements` | List course announcements |
| GET | `/announcements/:id` | Get announcement details |
| POST | `/announcements` | Create announcement |
| PUT | `/announcements/:id` | Update announcement |
| DELETE | `/announcements/:id` | Delete announcement |

### 🔊 System Announcements
| Method | Endpoint | Description |
|---|---|---|
| GET | `/system-announcements` | List system announcements |
| GET | `/system-announcements/:id` | Get system announcement details |
| POST | `/system-announcements` | Create system announcement |
| PUT | `/system-announcements/:id` | Update announcement |
| DELETE | `/system-announcements/:id` | Delete announcement |

### 🎫 Support Tickets
| Method | Endpoint | Description |
|---|---|---|
| GET | `/support-tickets` | List support tickets |
| GET | `/support-tickets/:id` | Get ticket details |
| POST | `/support-tickets` | Create support ticket |
| PUT | `/support-tickets/:id` | Update ticket |
| DELETE | `/support-tickets/:id` | Delete ticket |

### 📦 System Resources
| Method | Endpoint | Description |
|---|---|---|
| GET | `/system-resources` | List system resources |
| GET | `/system-resources/:id` | Get resource details |
| POST | `/system-resources` | Upload resource |
| PUT | `/system-resources/:id` | Update resource |
| DELETE | `/system-resources/:id` | Delete resource |

### 💻 Code Execution (Judge0)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/code/execute` | Execute & grade code |
| GET | `/code/result/:token` | Get execution result |

---

## 🌱 Data Seeding

```sh
# Seed all sample data (RDS MySQL + DynamoDB)
npm run seed

# Or run the script directly
bash scripts/seed_all_data.sh
```

The script will:
1. Seed sample data into DynamoDB tables
2. Send SSM commands to EC2 instances to run MySQL migration

---

## 📌 Notes

- The full SQL schema is located at [`src/config/lms_db.sql`](src/config/lms_db.sql).
- The server **auto-runs migration** on startup — no need to import SQL manually.
- Redis is optional: the system operates normally without it (no caching).
- DynamoDB endpoint can be configured to local (`http://localhost:8000`) for offline development.
- Current endpoints support basic CRUD; validation, authorization, and middleware are being expanded.

