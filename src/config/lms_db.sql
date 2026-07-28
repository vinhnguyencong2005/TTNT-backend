-- ============================================================
-- MySQL Schema (lms_db)
-- Các bảng sau đây được lưu trữ ở DynamoDB (không có ở đây):
--   ClassContent  → Chapter, Material
--   ForumData     → Forum, Forum_Post
--   QuizContent   → Quiz, Question, Question_Answer_Option,
--                   Quiz_Entry, Student_Question_Response
--   StudentSchedule → Schedule
--   CourseAssign  → Assign
-- ============================================================

-- 1. Bảng độc lập (không có FK)

CREATE TABLE Faculties (
    falcuty_Id   INT          NOT NULL,
    falcuty_name VARCHAR(255) NOT NULL,
    PRIMARY KEY (falcuty_Id)
);

CREATE TABLE Semesters (
    semester_id    INT                    NOT NULL,
    semester_name  VARCHAR(10)            NOT NULL,
    start_week     TINYINT UNSIGNED       NOT NULL,
    end_week       TINYINT UNSIGNED       NOT NULL,
    year_max_week  TINYINT UNSIGNED       NOT NULL,
    reg_start_date DATETIME               NULL,
    reg_end_date   DATETIME               NULL,
    PRIMARY KEY (semester_id)
);

CREATE TABLE Courses (
    course_id    INT AUTO_INCREMENT,
    course_code  VARCHAR(10)  NOT NULL,
    course_name  VARCHAR(255) NOT NULL,
    credit       TINYINT UNSIGNED NOT NULL,
    PRIMARY KEY (course_id)
);

-- 2. Bảng có FK

CREATE TABLE Users (
    user_id          INT          NOT NULL,
    falcuty_id       INT          NULL,
    user_name        VARCHAR(50)  NOT NULL,
    first_name       VARCHAR(50)  NULL,
    last_name        VARCHAR(100) NULL,
    email            VARCHAR(100) NULL,
    date_of_birth    DATE         NULL,
    class_name       VARCHAR(50)  NULL,
    enrollment_year  VARCHAR(20)  NULL,
    major            VARCHAR(100) NULL,
    education_level  VARCHAR(50)  DEFAULT 'Đại học chính quy',
    status           VARCHAR(50)  DEFAULT 'Đang học',
    password         VARCHAR(255) NOT NULL,
    role             ENUM('1','2','3') DEFAULT '1',
    avatar           VARCHAR(255),
    address          VARCHAR(255),
    phone_num        DECIMAL(20),
    gender           ENUM('0','1'),
    PRIMARY KEY (user_id),
    FOREIGN KEY (falcuty_id) REFERENCES Faculties(falcuty_Id)
);

CREATE TABLE Prerequisites (
    course_id INT NOT NULL,
    parent_id INT NOT NULL,
    PRIMARY KEY (course_id, parent_id),
    FOREIGN KEY (course_id) REFERENCES Courses(course_id),
    FOREIGN KEY (parent_id) REFERENCES Courses(course_id)
);

CREATE TABLE Classes (
    class_id            INT      NOT NULL,
    class_code          CHAR(10) NOT NULL,
    course_id           INT      NOT NULL,
    owner_id            INT(7)   NULL,
    semester_id         INT(3)   NOT NULL,
    max_student         INT      NOT NULL,
    current_student     INT      NOT NULL,
    is_grades_published BOOLEAN  DEFAULT FALSE,
    is_finalized        BOOLEAN  DEFAULT FALSE,
    PRIMARY KEY (class_id),
    FOREIGN KEY (course_id)   REFERENCES Courses(course_id),
    FOREIGN KEY (owner_id)    REFERENCES Users(user_id),
    FOREIGN KEY (semester_id) REFERENCES Semesters(semester_id)
);

CREATE TABLE Exams (
    exam_id     INT AUTO_INCREMENT,
    student_id  INT NOT NULL,
    semester_id INT NOT NULL,
    course_code VARCHAR(50) NOT NULL,
    class_code  VARCHAR(50) NOT NULL,
    exam_date   DATE NOT NULL,
    exam_type   VARCHAR(20) NOT NULL,
    location    VARCHAR(100) NOT NULL,
    room_name   VARCHAR(50) NOT NULL,
    day_of_week VARCHAR(20) NOT NULL,
    start_time  TIME NOT NULL,
    duration    INT NOT NULL,
    PRIMARY KEY (exam_id),
    FOREIGN KEY (student_id) REFERENCES Users(user_id)
);

CREATE TABLE StudentRequests (
    request_id   INT AUTO_INCREMENT,
    student_id   INT NOT NULL,
    request_code VARCHAR(50) NOT NULL,
    reason       TEXT NOT NULL,
    location     VARCHAR(100) NOT NULL,
    status       VARCHAR(50) DEFAULT 'Đang xử lý',
    teacher_note TEXT NULL,
    class_id     INT NULL,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (request_id),
    FOREIGN KEY (student_id) REFERENCES Users(user_id),
    FOREIGN KEY (class_id) REFERENCES Classes(class_id) ON DELETE SET NULL
);

-- 3. Bảng quan hệ (junction)

CREATE TABLE Student_in_class (
    class_id   INT NOT NULL,
    student_id INT NOT NULL,
    PRIMARY KEY (class_id, student_id),
    FOREIGN KEY (class_id)   REFERENCES Classes(class_id),
    FOREIGN KEY (student_id) REFERENCES Users(user_id)
);

CREATE TABLE Grades (
    class_id          INT          NOT NULL,
    student_id        INT          NOT NULL,
    quiz_grade        DECIMAL(3,2),
    assignment_grade  DECIMAL(3,2),
    midterm_grade     DECIMAL(3,2),
    final_grade       DECIMAL(3,2),
    total_grade       DECIMAL(3,2),
    percentage_1      DECIMAL(5,2),
    percentage_2      DECIMAL(5,2),
    percentage_3      DECIMAL(5,2),
    percentage_4      DECIMAL(5,2),
    note              TEXT,
    PRIMARY KEY (class_id, student_id),
    FOREIGN KEY (class_id)   REFERENCES Classes(class_id),
    FOREIGN KEY (student_id) REFERENCES Users(user_id)
);

CREATE TABLE Quiz_Entry (
    entry_id         INT AUTO_INCREMENT,
    quiz_id          BIGINT NOT NULL,
    student_id       INT NOT NULL,
    time_limit       INT NULL,
    entry_start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    entry_score      DECIMAL(5,2) NULL,
    PRIMARY KEY (entry_id),
    FOREIGN KEY (student_id) REFERENCES Users(user_id)
);

CREATE TABLE Student_Question_Response (
    response_id    INT AUTO_INCREMENT,
    entry_id       INT NOT NULL,
    question_id    BIGINT NOT NULL,
    student_answer TEXT NULL,
    achieved_score DECIMAL(5,2) NULL,
    PRIMARY KEY (response_id),
    FOREIGN KEY (entry_id) REFERENCES Quiz_Entry(entry_id) ON DELETE CASCADE
);

-- ============================================================
-- Bảng: SystemAnnouncements
-- Thông báo toàn hệ thống do Admin tạo, hiển thị cho giảng viên
-- ============================================================

CREATE TABLE SystemAnnouncements (
    announcement_id INT          AUTO_INCREMENT,
    title           VARCHAR(255) NOT NULL,
    content         TEXT         NOT NULL,
    author_id       INT          NULL COMMENT 'user_id của admin tạo thông báo',
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (announcement_id),
    FOREIGN KEY (author_id) REFERENCES Users(user_id) ON DELETE SET NULL,
    INDEX idx_sa_created_at (created_at DESC)
);

-- ============================================================
-- Bảng: SupportTickets
-- Phiếu yêu cầu hỗ trợ của giảng viên gửi lên Admin
-- ============================================================

CREATE TABLE SupportTickets (
    ticket_id   INT           AUTO_INCREMENT,
    teacher_id  INT           NOT NULL COMMENT 'user_id của giảng viên gửi yêu cầu',
    ticket_type VARCHAR(100)  NOT NULL COMMENT 'Loại yêu cầu',
    content     TEXT          NOT NULL COMMENT 'Nội dung chi tiết yêu cầu',
    status      ENUM(
        'Chờ xử lý',
        'Đang xử lý',
        'Đã xử lý',
        'Từ chối'
    )                         NOT NULL DEFAULT 'Chờ xử lý',
    admin_note  TEXT          NULL     COMMENT 'Ghi chú phản hồi của Admin',
    created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (ticket_id),
    FOREIGN KEY (teacher_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    INDEX idx_st_teacher_id (teacher_id),
    INDEX idx_st_status (status),
    INDEX idx_st_created_at (created_at DESC)
);

-- ============================================================
-- INSERT SAMPLE DATA
-- ============================================================

INSERT INTO Faculties (falcuty_Id, falcuty_name)
VALUES
    (1, 'Computer Science'),
    (2, 'Computer Engineering'),
    (3, 'Mechanical'),
    (4, 'Electronics');

INSERT INTO Semesters (semester_id, semester_name, start_week, end_week, year_max_week, reg_start_date, reg_end_date)
VALUES
    (261,  '1st-2026', 34, 50, 52, '2026-01-01 08:00:00', '2026-02-01 17:00:00'),
    (262,  '2nd-2026',  1, 20, 52, '2026-01-01 08:00:00', '2026-02-01 17:00:00'),
    (2633, 'Sum-2026', 25, 33, 52, '2026-01-01 08:00:00', '2026-02-01 17:00:00');

INSERT INTO Courses (course_code, course_name, credit)
VALUES
    ('CO1007', 'Discrete Structures for Computing', 4),
    ('CO1027', 'Programming Fundamentals',          3),
    ('CO1005', 'Introduction to Computing',         3);

-- Users (password đã hash bằng bcrypt)
-- student01: "123456", student02: "123456"
-- teacher01: "123456", admin01: "123456"
INSERT INTO Users (user_id, falcuty_id, user_name, first_name, last_name, email, date_of_birth, class_name, enrollment_year, major, education_level, status, password, role, avatar, address, phone_num, gender)
VALUES
    (1001, 1, 'student01', 'An',   'Nguyễn Văn', 'student01@hcmut.edu.vn', '2004-05-15', 'CC01', 'K2022', 'Khoa học Máy tính',   'Đại học chính quy', 'Đang học', '$2b$10$Pv/QBW4bgJTIX56qFUiRdu/RwT6VLBT.YRjmaO3nzh/yVvMBHu8kG', '1', NULL, 'Hà Nội', 123456789, '1'),
    (1002, 2, 'student02', 'Bình', 'Trần Thị',   'student02@hcmut.edu.vn', '2004-09-20', 'CE01', 'K2022', 'Kỹ thuật Máy tính',   'Đại học chính quy', 'Đang học', '$2b$10$uiHbRO1RWgMwd4ih/YxwCenqQEkZsCOfD8wW/ZkuUs/gVgpo6LMK6', '1', NULL, 'TPHCM',  112233445, '0'),
    (2001, 1, 'teacher01', 'Cường','Lê Hoàng',   'teacher01@hcmut.edu.vn', '1985-11-10', 'GV01', 'N/A',   'Khoa học Máy tính',   'Giảng viên',        'Đang công tác', '$2b$10$62QCsKuEQ3VeQW3OUvWRG.a6jB6AnfOur7IrlFzhVh26PLgeNltO6', '2', NULL, 'TPHCM',  22334455,  '1'),
    (3001, 1, 'admin01',   'Dũng', 'Phạm Quốc',  'admin01@hcmut.edu.vn',   '1980-01-01', 'AD01', 'N/A',   'Quản trị Hệ thống',  'Quản trị viên',     'Hoạt động',     '$2b$10$VXQVOQjciZqUEHlQt.ytXuuINN4ZrgURwa7ng/exvBhUYdZYh8Tgq', '3', NULL, 'TPHCM',  22334455,  '1');

-- Prerequisites (course_id AUTO_INCREMENT: CO1007=1, CO1027=2, CO1005=3)
INSERT INTO Prerequisites (course_id, parent_id)
VALUES
    (1, 3),  -- CO1007 yêu cầu CO1005
    (2, 3);  -- CO1027 yêu cầu CO1005

INSERT INTO Classes (class_id, class_code, course_id, owner_id, semester_id, max_student, current_student, is_grades_published)
VALUES
    (101, 'L01-CO1007', 1, 2001, 261, 40, 2, FALSE),
    (102, 'L01-CO1027', 2, 2001, 261, 35, 1, FALSE),
    (103, 'L01-CO1005', 3, 2001, 262, 50, 2, FALSE);

INSERT INTO Student_in_class (class_id, student_id)
VALUES
    (101, 1001),  -- student01 trong lớp CO1007
    (102, 1001),  -- student01 trong lớp CO1027
    (103, 1001),  -- student01 trong lớp CO1005
    (103, 1002);  -- student02 trong lớp CO1005

INSERT INTO Grades (class_id, student_id, quiz_grade, assignment_grade, midterm_grade, final_grade, total_grade, percentage_1, percentage_2, percentage_3, percentage_4, note)
VALUES
    (101, 1001, 8.50, 7.00, 6.50, NULL, NULL, 10.00, 20.00, 30.00, 40.00, NULL),
    (102, 1001, 9.00, 8.50, NULL, NULL, NULL, 10.00, 20.00, 30.00, 40.00, NULL),
    (103, 1001, 7.50, 8.00, 7.00, 8.00, 7.65, 10.00, 20.00, 30.00, 40.00, NULL),
    (103, 1002, 6.50, 7.50, 6.00, 7.00, 6.80, 10.00, 20.00, 30.00, 40.00, NULL);

INSERT INTO Exams (student_id, semester_id, course_code, class_code, exam_date, exam_type, location, room_name, day_of_week, start_time, duration)
VALUES 
    (1001, 261, 'CO1007', 'L01-CO1007', '2026-05-15', 'GK', 'BK-CS1', 'H6-201', 'Thứ 6', '07:30:00', 90),
    (1001, 261, 'CO1027', 'L01-CO1027', '2026-05-20', 'GK', 'BK-CS2', 'H3-102', 'Thứ 4', '13:30:00', 60),
    (1001, 20252, 'CO1007', 'L01-CO1007', '2026-06-10', 'CK', 'BK-CS1', 'H6-302', 'Thứ 4', '08:00:00', 90);

INSERT INTO StudentRequests (student_id, request_code, reason, location, status, created_at)
VALUES
    (1001, 'REQ849201', 'Xin hoãn nghĩa vụ quân sự', 'Cơ sở 1', 'Đang xử lý', NOW()),
    (1001, 'REQ102934', 'Bổ túc hồ sơ cho cơ quan nơi cha/mẹ làm việc', 'Cơ sở 2', 'Đã xử lý', '2026-01-10 10:00:00');

CREATE TABLE IF NOT EXISTS SystemResources (
    resource_id INT AUTO_INCREMENT,
    name        VARCHAR(255) NOT NULL,
    file_url    TEXT NOT NULL,
    category    VARCHAR(100) DEFAULT 'Giảng viên',
    file_size   VARCHAR(50) DEFAULT '1.2 MB',
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (resource_id)
);

INSERT INTO SystemResources (name, file_url, category, file_size, created_at) VALUES
('Mẫu Đề Thi Học Kỳ & Ma Trận Đánh Giá (Năm học 2025-2026)', 'https://lms.hcmut.edu.vn/templates/Mau_De_Thi_2025_2026.docx', 'Giảng viên', '1.5 MB', NOW()),
('Quy Trình Nhập Điểm & Nộp Bảng Điểm Gốc Về P.ĐT', 'https://lms.hcmut.edu.vn/templates/Quy_Trinh_Nhap_Diem.pdf', 'Giảng viên', '850 KB', NOW()),
('Hướng Dẫn Sử Dụng Hệ Thống LMS & Tạo Ngân Hàng Câu Hỏi Quiz', 'https://lms.hcmut.edu.vn/templates/Huong_Dan_Quiz_LMS.pdf', 'Giảng viên', '3.2 MB', NOW()),
('Mẫu Đơn Đề Nghị Phúc Khảo & Điều Chỉnh Điểm Thi', 'https://lms.hcmut.edu.vn/templates/Don_De_Nghi_Phuc_Khao.docx', 'Giảng viên', '420 KB', NOW());

