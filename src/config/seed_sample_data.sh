#!/usr/bin/env bash
# ==============================================================================
# DynamoDB Sample Data Seeder — Student Management System
# ==============================================================================
# Inserts 100% schema-compliant sample data into the 5 DynamoDB tables:
#   1. ClassContent (Chapters & Course Materials)
#   2. ForumData (Class-level Forums, Threads & Replies)
#   3. QuizContent (Quizzes, MCQ/ShortAnswer/CODE Questions & Options)
#   4. StudentSchedule (Student Weekly Timetable Slots)
#   5. CourseAssign (Student Course Registration Wishlists)
#
# Usage:
#   chmod +x src/config/seed_sample_data.sh
#   ./src/config/seed_sample_data.sh AWS       # Seed real AWS DynamoDB
# ==============================================================================

set -euo pipefail

REGION="${AWS_REGION:-us-east-1}"
ENDPOINT="${1:-http://localhost:8000}"

if [[ "${ENDPOINT}" == "AWS" ]] || [[ "${ENDPOINT}" == "aws" ]]; then
    AWS_CMD="aws dynamodb --region ${REGION}"
else
    AWS_CMD="aws dynamodb --endpoint-url ${ENDPOINT} --region ${REGION}"
fi

GREEN='\033[0;32m'
CYAN='\033[0;36m'
NC='\033[0m'

log_info()  { echo -e "${GREEN}[✓]${NC} $1"; }
log_step()  { echo -e "\n${CYAN}==>${NC} $1"; }

echo -e "${CYAN}======================================================${NC}"
echo -e "${CYAN}  Seeding Schema-Compliant Sample Data to DynamoDB    ${NC}"
echo -e "${CYAN}======================================================${NC}"

# =============================================================================
# 1. ClassContent — Chapters & Course Materials
# =============================================================================
log_step "1. Seeding ClassContent table..."

# Chapter 1
${AWS_CMD} put-item \
  --table-name ClassContent \
  --item '{
    "PK":            {"S": "CLASS#101"},
    "SK":            {"S": "CHAPTER#001"},
    "GSI1PK":        {"S": "CHAPTER#1"},
    "GSI1SK":        {"S": "METADATA"},
    "entity_type":   {"S": "CHAPTER"},
    "chapter_id":    {"N": "1"},
    "class_id":      {"N": "101"},
    "chapter_name":  {"S": "Chương 1: Tổng quan về Lập trình C++"},
    "chapter_order": {"N": "1"}
  }'
log_info "Chapter 1 (Chương 1: Tổng quan C++) inserted"

# Chapter 2
${AWS_CMD} put-item \
  --table-name ClassContent \
  --item '{
    "PK":            {"S": "CLASS#101"},
    "SK":            {"S": "CHAPTER#002"},
    "GSI1PK":        {"S": "CHAPTER#2"},
    "GSI1SK":        {"S": "METADATA"},
    "entity_type":   {"S": "CHAPTER"},
    "chapter_id":    {"N": "2"},
    "class_id":      {"N": "101"},
    "chapter_name":  {"S": "Chương 2: Cấu trúc điều khiển & Mảng"},
    "chapter_order": {"N": "2"}
  }'
log_info "Chapter 2 (Chương 2: Cấu trúc điều khiển) inserted"

# Material 1 under Chapter 1
${AWS_CMD} put-item \
  --table-name ClassContent \
  --item '{
    "PK":            {"S": "CLASS#101"},
    "SK":            {"S": "MATERIAL#001"},
    "GSI1PK":        {"S": "CHAPTER#1"},
    "GSI1SK":        {"S": "MATERIAL#1"},
    "entity_type":   {"S": "MATERIAL"},
    "material_id":   {"N": "1"},
    "chapter_id":    {"N": "1"},
    "class_id":      {"N": "101"},
    "title":         {"S": "Slide bài giảng Chương 1: C++ Core Concepts"},
    "material_type": {"S": "DOCUMENT"},
    "content_link":  {"S": "https://raw.githubusercontent.com/isocpp/CppCoreGuidelines/master/CppCoreGuidelines.md"}
  }'
log_info "Material 1 (DOCUMENT slides) inserted under Chapter 1"

# Material 2 under Chapter 1
${AWS_CMD} put-item \
  --table-name ClassContent \
  --item '{
    "PK":            {"S": "CLASS#101"},
    "SK":            {"S": "MATERIAL#002"},
    "GSI1PK":        {"S": "CHAPTER#1"},
    "GSI1SK":        {"S": "MATERIAL#2"},
    "entity_type":   {"S": "MATERIAL"},
    "material_id":   {"N": "2"},
    "chapter_id":    {"N": "1"},
    "class_id":      {"N": "101"},
    "title":         {"S": "Video hướng dẫn thiết lập môi trường C++"},
    "material_type": {"S": "VIDEO"},
    "content_link":  {"S": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"}
  }'
log_info "Material 2 (VIDEO tutorial) inserted under Chapter 1"

# Material 3 under Chapter 2
${AWS_CMD} put-item \
  --table-name ClassContent \
  --item '{
    "PK":            {"S": "CLASS#101"},
    "SK":            {"S": "MATERIAL#003"},
    "GSI1PK":        {"S": "CHAPTER#2"},
    "GSI1SK":        {"S": "MATERIAL#3"},
    "entity_type":   {"S": "MATERIAL"},
    "material_id":   {"N": "3"},
    "chapter_id":    {"N": "2"},
    "class_id":      {"N": "101"},
    "title":         {"S": "Tài liệu tra cứu C++ Standard Library"},
    "material_type": {"S": "LINK"},
    "content_link":  {"S": "https://docs.python.org/3/library/stdtypes.html"}
  }'
log_info "Material 3 (LINK docs) inserted under Chapter 2"

# =============================================================================
# 2. ForumData — Class-level Forums, Threads & Replies
# =============================================================================
log_step "2. Seeding ForumData table..."

# Forum for Class 101
${AWS_CMD} put-item \
  --table-name ForumData \
  --item '{
    "PK":           {"S": "CLASS#101"},
    "SK":           {"S": "FORUM#001"},
    "GSI1PK":       {"S": "FORUM#1"},
    "GSI1SK":       {"S": "METADATA"},
    "entity_type":  {"S": "FORUM"},
    "forum_id":     {"N": "1"},
    "class_id":     {"N": "101"},
    "title":        {"S": "Diễn đàn Thảo luận Tuần 1 - C++ Basics"},
    "created_at":   {"S": "2026-02-01T08:00:00.000Z"}
  }'
log_info "Forum 1 (Week 1 Q&A Forum) inserted for Class 101"

# Thread (Conversation root post)
${AWS_CMD} put-item \
  --table-name ForumData \
  --item '{
    "PK":           {"S": "FORUM#1"},
    "SK":           {"S": "POST#001"},
    "GSI1PK":       {"S": "CLASS#101"},
    "GSI1SK":       {"S": "POST#2026-02-01T09:30:00.000Z"},
    "GSI2PK":       {"S": "USER#1001"},
    "GSI2SK":       {"S": "POST#2026-02-01T09:30:00.000Z"},
    "entity_type":  {"S": "POST"},
    "post_id":      {"N": "1"},
    "forum_id":     {"N": "1"},
    "class_id":     {"N": "101"},
    "user_id":      {"N": "1001"},
    "parent_post_id": {"NULL": true},
    "content":      {"S": "Thầy ơi cho em hỏi sự khác biệt giữa float và double trong C++ là gì ạ?"},
    "created_at":   {"S": "2026-02-01T09:30:00.000Z"}
  }'
log_info "Conversation 1 (by student 1001) inserted"

# Reply from instructor 2001
${AWS_CMD} put-item \
  --table-name ForumData \
  --item '{
    "PK":           {"S": "FORUM#1"},
    "SK":           {"S": "POST#002"},
    "GSI1PK":       {"S": "CLASS#101"},
    "GSI1SK":       {"S": "POST#2026-02-01T10:15:00.000Z"},
    "GSI2PK":       {"S": "USER#2001"},
    "GSI2SK":       {"S": "POST#2026-02-01T10:15:00.000Z"},
    "entity_type":  {"S": "POST"},
    "post_id":      {"N": "2"},
    "forum_id":     {"N": "1"},
    "class_id":     {"N": "101"},
    "user_id":      {"N": "2001"},
    "parent_post_id": {"N": "1"},
    "content":      {"S": "Float dùng 32-bit (độ chính xác đơn) còn double dùng 64-bit (độ chính xác kép). Mặc định em nên sử dụng double nhé!"},
    "created_at":   {"S": "2026-02-01T10:15:00.000Z"}
  }'
log_info "Response 1 (by instructor 2001) inserted"

# Reply from student 1002
${AWS_CMD} put-item \
  --table-name ForumData \
  --item '{
    "PK":           {"S": "FORUM#1"},
    "SK":           {"S": "POST#003"},
    "GSI1PK":       {"S": "CLASS#101"},
    "GSI1SK":       {"S": "POST#2026-02-01T11:00:00.000Z"},
    "GSI2PK":       {"S": "USER#1002"},
    "GSI2SK":       {"S": "POST#2026-02-01T11:00:00.000Z"},
    "entity_type":  {"S": "POST"},
    "post_id":      {"N": "3"},
    "forum_id":     {"N": "1"},
    "class_id":     {"N": "101"},
    "user_id":      {"N": "1002"},
    "parent_post_id": {"N": "1"},
    "content":      {"S": "Cảm ơn thầy! Bài học hôm nay rất rõ ràng ạ."},
    "created_at":   {"S": "2026-02-01T11:00:00.000Z"}
  }'
log_info "Response 2 (by student 1002) inserted"

# =============================================================================
# 3. QuizContent — Quizzes, MCQ, ShortAnswer & CODE Questions
# =============================================================================
log_step "3. Seeding QuizContent table..."

# Quiz 1 for Class 101 Chapter 1
${AWS_CMD} put-item \
  --table-name QuizContent \
  --item '{
    "PK":                 {"S": "CLASS#101"},
    "SK":                 {"S": "QUIZ#001"},
    "GSI1PK":             {"S": "QUIZ#1"},
    "GSI1SK":             {"S": "METADATA"},
    "entity_type":        {"S": "QUIZ"},
    "quiz_id":            {"N": "1"},
    "chapter_id":         {"N": "1"},
    "class_id":           {"N": "101"},
    "title":              {"S": "Bài kiểm tra 1: Nhập môn C++ & Thuật toán"},
    "time_limit":         {"N": "30"},
    "max_entry":          {"N": "3"},
    "total_score":        {"N": "10"},
    "shuffle_questions":  {"BOOL": false},
    "show_answers_mode":  {"S": "ALWAYS"}
  }'
log_info "Quiz 1 (Nhập môn C++) inserted for Class 101"

# Question 1 (Multiple Choice)
${AWS_CMD} put-item \
  --table-name QuizContent \
  --item '{
    "PK":                     {"S": "QUIZ#1"},
    "SK":                     {"S": "Q#001"},
    "GSI1PK":                 {"S": "QUESTION#1"},
    "GSI1SK":                 {"S": "METADATA"},
    "entity_type":            {"S": "QUESTION"},
    "question_id":            {"N": "1"},
    "quiz_id":                {"N": "1"},
    "question_index":         {"N": "1"},
    "question_type":          {"S": "MULTIPLE_CHOICE"},
    "description":            {"S": "Kích thước của kiểu dữ liệu int trong C++ chuẩn trên hệ thống 64-bit là bao nhiêu bytes?"},
    "question_score":         {"N": "2.5"},
    "correct_answer_indexes": {"L": [{"N": "2"}]}
  }'
log_info "Question 1 (MCQ) inserted"

# Question 1 Options
${AWS_CMD} put-item --table-name QuizContent --item '{
  "PK": {"S": "QUESTION#1"}, "SK": {"S": "OPTION#001"}, "GSI1PK": {"S": "QUESTION#1"}, "GSI1SK": {"S": "OPT#001"}, "entity_type": {"S": "OPTION"},
  "option_id": {"N": "1"}, "question_id": {"N": "1"}, "option_index": {"N": "1"}, "text_content": {"S": "2 bytes"}
}'
${AWS_CMD} put-item --table-name QuizContent --item '{
  "PK": {"S": "QUESTION#1"}, "SK": {"S": "OPTION#002"}, "GSI1PK": {"S": "QUESTION#1"}, "GSI1SK": {"S": "OPT#002"}, "entity_type": {"S": "OPTION"},
  "option_id": {"N": "2"}, "question_id": {"N": "1"}, "option_index": {"N": "2"}, "text_content": {"S": "4 bytes"}
}'
${AWS_CMD} put-item --table-name QuizContent --item '{
  "PK": {"S": "QUESTION#1"}, "SK": {"S": "OPTION#003"}, "GSI1PK": {"S": "QUESTION#1"}, "GSI1SK": {"S": "OPT#003"}, "entity_type": {"S": "OPTION"},
  "option_id": {"N": "3"}, "question_id": {"N": "1"}, "option_index": {"N": "3"}, "text_content": {"S": "8 bytes"}
}'
${AWS_CMD} put-item --table-name QuizContent --item '{
  "PK": {"S": "QUESTION#1"}, "SK": {"S": "OPTION#004"}, "GSI1PK": {"S": "QUESTION#1"}, "GSI1SK": {"S": "OPT#004"}, "entity_type": {"S": "OPTION"},
  "option_id": {"N": "4"}, "question_id": {"N": "1"}, "option_index": {"N": "4"}, "text_content": {"S": "16 bytes"}
}'
log_info "4 answer options for Question 1 inserted"

# Question 2 (Short Answer)
${AWS_CMD} put-item \
  --table-name QuizContent \
  --item '{
    "PK":               {"S": "QUIZ#1"},
    "SK":               {"S": "Q#002"},
    "GSI1PK":           {"S": "QUESTION#2"},
    "GSI1SK":           {"S": "METADATA"},
    "entity_type":      {"S": "QUESTION"},
    "question_id":      {"N": "2"},
    "quiz_id":          {"N": "1"},
    "question_index":   {"N": "2"},
    "question_type":    {"S": "SHORT_ANSWER"},
    "description":      {"S": "Từ khóa nào trong C++ được sử dụng để khai báo một hằng số không thể thay đổi giá trị?"},
    "question_score":   {"N": "2.5"},
    "short_answer_key": {"S": "const"}
  }'
log_info "Question 2 (Short Answer) inserted"

# Question 3 (CODE Question with Judge0 Testcases)
${AWS_CMD} put-item \
  --table-name QuizContent \
  --item '{
    "PK":               {"S": "QUIZ#1"},
    "SK":               {"S": "Q#003"},
    "GSI1PK":           {"S": "QUESTION#3"},
    "GSI1SK":           {"S": "METADATA"},
    "entity_type":      {"S": "QUESTION"},
    "question_id":      {"N": "3"},
    "quiz_id":          {"N": "1"},
    "question_index":   {"N": "3"},
    "question_type":    {"S": "CODE"},
    "description":      {"S": "Viết chương trình C++ đọc vào 2 số nguyên a và b từ bàn phím, in ra tổng a + b."},
    "question_score":   {"N": "5.0"},
    "coding_language":  {"S": "cpp"},
    "s3_object_code":   {"S": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b;\n    if (cin >> a >> b) {\n        cout << a + b;\n    }\n    return 0;\n}"},
    "test_cases":       {"S": "[{\"input\":\"2 3\",\"expected_output\":\"5\",\"is_hidden\":false},{\"input\":\"10 20\",\"expected_output\":\"30\",\"is_hidden\":false},{\"input\":\"-5 15\",\"expected_output\":\"10\",\"is_hidden\":true}]"}
  }'
log_info "Question 3 (CODE type with C++ Monaco starter code & test cases) inserted"

# =============================================================================
# 4. StudentSchedule — Timetable Slots for Semester 1
# =============================================================================
log_step "4. Seeding StudentSchedule table..."

# Schedule 1: Mon slots 1-3 for Student 1001
${AWS_CMD} put-item \
  --table-name StudentSchedule \
  --item '{
    "PK":           {"S": "STUDENT#1001"},
    "SK":           {"S": "SEMESTER#1#MON#SLOT#01"},
    "GSI1PK":       {"S": "STUDENT#1001"},
    "GSI1SK":       {"S": "SEMESTER#1"},
    "entity_type":  {"S": "SCHEDULE"},
    "schedule_id":  {"N": "1"},
    "student_id":   {"N": "1001"},
    "semester_id":  {"N": "1"},
    "class_id":     {"N": "101"},
    "class_code":   {"S": "L01-CO1007"},
    "course_name":  {"S": "Nhập môn Lập trình"},
    "day_of_week":  {"S": "MON"},
    "start_slot":   {"N": "1"},
    "end_slot":     {"N": "3"},
    "room_name":    {"S": "H6-201"},
    "campus":       {"S": "BK-CS1"}
  }'
log_info "Schedule 1 (Mon slots 1-3 for student 1001) inserted"

# Schedule 2: Wed slots 4-5 for Student 1001
${AWS_CMD} put-item \
  --table-name StudentSchedule \
  --item '{
    "PK":           {"S": "STUDENT#1001"},
    "SK":           {"S": "SEMESTER#1#WED#SLOT#04"},
    "GSI1PK":       {"S": "STUDENT#1001"},
    "GSI1SK":       {"S": "SEMESTER#1"},
    "entity_type":  {"S": "SCHEDULE"},
    "schedule_id":  {"N": "2"},
    "student_id":   {"N": "1001"},
    "semester_id":  {"N": "1"},
    "class_id":     {"N": "101"},
    "class_code":   {"S": "L01-CO1007"},
    "course_name":  {"S": "Nhập môn Lập trình"},
    "day_of_week":  {"S": "WED"},
    "start_slot":   {"N": "4"},
    "end_slot":     {"N": "5"},
    "room_name":    {"S": "H6-201"},
    "campus":       {"S": "BK-CS1"}
  }'
log_info "Schedule 2 (Wed slots 4-5 for student 1001) inserted"

# Schedule 3: Tue slots 1-2 for Student 1001
${AWS_CMD} put-item \
  --table-name StudentSchedule \
  --item '{
    "PK":           {"S": "STUDENT#1001"},
    "SK":           {"S": "SEMESTER#1#TUE#SLOT#01"},
    "GSI1PK":       {"S": "STUDENT#1001"},
    "GSI1SK":       {"S": "SEMESTER#1"},
    "entity_type":  {"S": "SCHEDULE"},
    "schedule_id":  {"N": "3"},
    "student_id":   {"N": "1001"},
    "semester_id":  {"N": "1"},
    "class_id":     {"N": "102"},
    "class_code":   {"S": "L01-CO1027"},
    "course_name":  {"S": "Toán Rời Rạc"},
    "day_of_week":  {"S": "TUE"},
    "start_slot":   {"N": "1"},
    "end_slot":     {"N": "2"},
    "room_name":    {"S": "H3-102"},
    "campus":       {"S": "BK-CS2"}
  }'
log_info "Schedule 3 (Tue slots 1-2 for student 1001) inserted"

# =============================================================================
# 5. CourseAssign — Course Registration Wishlists
# =============================================================================
log_step "5. Seeding CourseAssign table..."

${AWS_CMD} put-item \
  --table-name CourseAssign \
  --item '{
    "PK":           {"S": "STUDENT#1001"},
    "SK":           {"S": "COURSE#CO1007#SEMESTER#1"},
    "GSI1PK":       {"S": "COURSE#CO1007"},
    "GSI1SK":       {"S": "STUDENT#1001"},
    "entity_type":  {"S": "WISHLIST"},
    "student_id":   {"N": "1001"},
    "course_id":    {"N": "1"},
    "semester_id":  {"N": "1"},
    "created_at":   {"S": "2026-01-15T08:00:00.000Z"}
  }'
log_info "Wishlist: Student 1001 registered CO1007 for Semester 1"

echo -e "\n${GREEN}======================================================${NC}"
echo -e "${GREEN}  All 5 DynamoDB Tables Seeded & Fully Schema Compliant! ${NC}"
echo -e "${GREEN}======================================================${NC}\n"
