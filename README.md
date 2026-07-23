# Backend TNTT (Node.js + Express + MySQL)

Backend cho hệ thống LMS/TNTT với Express, MySQL và các module CRUD theo schema SQL đã cung cấp.

## Cấu trúc project

- src/index.js: điểm khởi chạy server
- src/db.js: kết nối DynamoDB cho local development
- src/routes/: các endpoint API theo từng module
- src/controllers/: xử lý request
- src/models/: truy vấn dữ liệu
- src/config/lms_db.sql: schema SQL cũ (không dùng cho DynamoDB)
- src/config/setup_dynamodb.sh: tạo các bảng DynamoDB local

## Cài đặt

1. Tạo database MySQL trước:

```sql
CREATE DATABASE lms_db;
USE lms_db;
```

2. Import schema SQL vào MySQL:

```sh
mysql -u root -p lms_db < src/config/lms_db.sql
```

Nếu bạn dùng MySQL Workbench hoặc phpMyAdmin, mở file [src/config/lms_db.sql](src/config/lms_db.sql) và chạy toàn bộ nội dung vào database `lms_db`.

3. Tạo file .env với cấu hình MySQL:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=lms_db
PORT=3000
```

4. Cài đặt dependencies:

```sh
npm install
```

5. Chạy backend:

```sh
npm start
```

Nếu muốn chạy ở chế độ development tự reload khi thay đổi file:

```sh
npm run dev
```

## API hiện có

### Users
- GET /users
- GET /users/:id
- POST /users
- PUT /users/:id
- DELETE /users/:id

### Faculties
- GET /faculties
- GET /faculties/:id
- POST /faculties
- PUT /faculties/:id
- DELETE /faculties/:id

### Semesters
- GET /semesters
- GET /semesters/:id
- POST /semesters
- PUT /semesters/:id
- DELETE /semesters/:id

### Courses
- GET /courses
- GET /courses/:id
- POST /courses
- PUT /courses/:id
- DELETE /courses/:id

### Classes
- GET /classes
- GET /classes/:id
- POST /classes
- PUT /classes/:id
- DELETE /classes/:id

### Assignments
- GET /assignments
- GET /assignments/:courseId/:studentId/:semesterId
- POST /assignments
- DELETE /assignments/:courseId/:studentId/:semesterId

### Schedules
- GET /schedules
- GET /schedules/:id
- POST /schedules
- PUT /schedules/:id
- DELETE /schedules/:id

### Grades
- GET /grades
- GET /grades/:classId/:studentId
- POST /grades
- PUT /grades/:classId/:studentId
- DELETE /grades/:classId/:studentId

### Chapters
- GET /chapters
- GET /chapters/:id
- POST /chapters
- PUT /chapters/:id
- DELETE /chapters/:id

### Materials
- GET /materials
- GET /materials/:id
- POST /materials
- PUT /materials/:id
- DELETE /materials/:id

### Forums
- GET /forums
- GET /forums/:id
- POST /forums
- PUT /forums/:id
- DELETE /forums/:id

### Forum Posts
- GET /forum-posts
- GET /forum-posts/:id
- POST /forum-posts
- PUT /forum-posts/:id
- DELETE /forum-posts/:id

### Quizzes
- GET /quizzes
- GET /quizzes/:id
- POST /quizzes
- PUT /quizzes/:id
- DELETE /quizzes/:id

### Questions
- GET /questions
- GET /questions/:id
- POST /questions
- PUT /questions/:id
- DELETE /questions/:id

### Question Options
- GET /question-options
- GET /question-options/:id
- POST /question-options
- PUT /question-options/:id
- DELETE /question-options/:id

### Quiz Entries
- GET /quiz-entries
- GET /quiz-entries/:id
- POST /quiz-entries
- PUT /quiz-entries/:id
- DELETE /quiz-entries/:id

### Student Question Responses
- GET /student-question-responses
- GET /student-question-responses/:id
- POST /student-question-responses
- PUT /student-question-responses/:id
- DELETE /student-question-responses/:id

## Ghi chú

- File SQL schema chính nằm tại [src/config/lms_db.sql](src/config/lms_db.sql).
- Nếu database chưa tồn tại, hãy import schema trước khi chạy server.
- Các endpoint hiện tại là CRUD cơ bản, có thể mở rộng thêm validation, auth và middleware sau.
