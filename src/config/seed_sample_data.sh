#!/usr/bin/env bash
#
# DynamoDB Sample Data Seeder — Student Management System
# =========================================================
# Inserts sample data into the 5 DynamoDB tables for testing.
# Run setup_dynamodb.sh FIRST to create the tables.
#
# Usage:
#   chmod +x seed_sample_data.sh
#   ./seed_sample_data.sh                          # Default endpoint (localhost:8000)
#   ./seed_sample_data.sh http://localhost:9000     # Custom endpoint
#   ./seed_sample_data.sh AWS                       # Real AWS DynamoDB
#

set -euo pipefail

ENDPOINT="${1:-http://localhost:8000}"
<<<<<<< HEAD
REGION="${AWS_REGION:-us-east-1}"

# Check if targeting AWS directly vs local Docker endpoint
if [[ "${1:-}" == "AWS" ]] || [[ "${1:-}" == "aws" ]]; then
    AWS_CMD="aws dynamodb --region ${REGION}"
else
    AWS_CMD="aws dynamodb --endpoint-url ${ENDPOINT} --region ${REGION}"
fi

GREEN='\033[0;32m'
CYAN='\033[0;36m'
NC='\033[0m'

log_info()  { echo -e "${GREEN}[✓]${NC} $1"; }
log_step()  { echo -e "\n${CYAN}==>${NC} $1"; }

# =============================================================================
# ClassContent — Sample Chapters & Materials
# =============================================================================
log_step "Seeding ClassContent table..."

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
    "chapter_name":  {"S": "Introduction to Programming"},
    "chapter_order": {"N": "1"}
  }'
log_info "Chapter 1 (Introduction to Programming) inserted"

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
    "chapter_name":  {"S": "Variables and Data Types"},
    "chapter_order": {"N": "2"}
  }'
log_info "Chapter 2 (Variables and Data Types) inserted"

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
    "material_name": {"S": "Lecture 1 Slides - Intro to CS"},
    "material_type": {"S": "FILE"},
    "file_url":      {"S": "https://storage.example.com/materials/intro_cs.pdf"},
    "file_size":     {"N": "2457600"}
  }'
log_info "Material 1 (PDF slides) inserted under Chapter 1"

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
    "material_name": {"S": "Recorded Lecture - Week 1"},
    "material_type": {"S": "VIDEO"},
    "file_url":      {"S": "https://storage.example.com/videos/week1.mp4"},
    "file_size":     {"N": "157286400"}
  }'
log_info "Material 2 (Video lecture) inserted under Chapter 1"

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
    "material_name": {"S": "Python Data Types Cheat Sheet"},
    "material_type": {"S": "LINK"},
    "file_url":      {"S": "https://docs.python.org/3/library/stdtypes.html"},
    "file_size":     {"N": "0"}
  }'
log_info "Material 3 (External link) inserted under Chapter 2"

# =============================================================================
# ForumData — Sample Forums, Threads & Posts
# =============================================================================
log_step "Seeding ForumData table..."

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
    "forum_title":  {"S": "Week 1 Q&A Discussion"},
    "created_at":   {"S": "2026-02-01T08:00:00Z"}
  }'
log_info "Forum 1 (Week 1 Discussion) inserted"

# Thread (Conversation root post)
${AWS_CMD} put-item \
  --table-name ForumData \
  --item '{
    "PK":           {"S": "FORUM#1"},
    "SK":           {"S": "POST#001"},
    "GSI1PK":       {"S": "FORUM#1"},
    "GSI1SK":       {"S": "POST#2026-02-01T09:30:00Z"},
    "GSI2PK":       {"S": "USER#1001"},
    "GSI2SK":       {"S": "POST#2026-02-01T09:30:00Z"},
    "entity_type":  {"S": "POST"},
    "post_id":      {"N": "1"},
    "forum_id":     {"N": "1"},
    "user_id":      {"N": "1001"},
    "parent_post_id": {"NULL": true},
    "content":      {"S": "Can someone clarify the difference between float and double in C++?"},
    "created_at":   {"S": "2026-02-01T09:30:00Z"}
  }'
log_info "Conversation 1 (by student 1001) inserted"

# Reply from another student
${AWS_CMD} put-item \
  --table-name ForumData \
  --item '{
    "PK":           {"S": "FORUM#1"},
    "SK":           {"S": "POST#002"},
    "GSI1PK":       {"S": "FORUM#1"},
    "GSI1SK":       {"S": "POST#2026-02-01T10:15:00Z"},
    "GSI2PK":       {"S": "USER#1002"},
    "GSI2SK":       {"S": "POST#2026-02-01T10:15:00Z"},
    "entity_type":  {"S": "POST"},
    "post_id":      {"N": "2"},
    "forum_id":     {"N": "1"},
    "user_id":      {"N": "1002"},
    "parent_post_id": {"N": "1"},
    "content":      {"S": "Float is 32-bit (single precision) while double is 64-bit (double precision)."},
    "created_at":   {"S": "2026-02-01T10:15:00Z"}
  }'
log_info "Response 1 (by student 1002) inserted"

# Reply from teacher
${AWS_CMD} put-item \
  --table-name ForumData \
  --item '{
    "PK":           {"S": "FORUM#1"},
    "SK":           {"S": "POST#003"},
    "GSI1PK":       {"S": "FORUM#1"},
    "GSI1SK":       {"S": "POST#2026-02-01T11:00:00Z"},
    "GSI2PK":       {"S": "USER#2001"},
    "GSI2SK":       {"S": "POST#2026-02-01T11:00:00Z"},
    "entity_type":  {"S": "POST"},
    "post_id":      {"N": "3"},
    "forum_id":     {"N": "1"},
    "user_id":      {"N": "2001"},
    "parent_post_id": {"N": "1"},
    "content":      {"S": "Correct! Use double by default unless memory is severely constrained."},
    "created_at":   {"S": "2026-02-01T11:00:00Z"}
  }'
log_info "Response 2 (by instructor 2001) inserted"

# =============================================================================
# QuizContent — Sample Quiz, Questions & Answer Options
# =============================================================================
log_step "Seeding QuizContent table..."

# Quiz metadata for Class 101
${AWS_CMD} put-item \
  --table-name QuizContent \
  --item '{
    "PK":            {"S": "CLASS#101"},
    "SK":            {"S": "QUIZ#001"},
    "GSI1PK":        {"S": "QUIZ#1"},
    "GSI1SK":        {"S": "METADATA"},
    "entity_type":   {"S": "QUIZ"},
    "quiz_id":       {"N": "1"},
    "class_id":      {"N": "101"},
    "quiz_title":    {"S": "Quiz 1: Data Types & Control Flow"},
    "time_limit_min":{"N": "15"},
    "max_score":     {"N": "10"},
    "is_active":     {"BOOL": true}
  }'
log_info "Quiz 1 (Programming Basics) inserted"

# Question 1 (Multiple Choice)
${AWS_CMD} put-item \
  --table-name QuizContent \
  --item '{
    "PK":            {"S": "QUIZ#1"},
    "SK":            {"S": "QUESTION#001"},
    "GSI1PK":        {"S": "QUIZ#1"},
    "GSI1SK":        {"S": "QUESTION#1"},
    "entity_type":   {"S": "QUESTION"},
    "question_id":   {"N": "1"},
    "quiz_id":       {"N": "1"},
    "question_text": {"S": "What is the size of an int in C++ on most 64-bit systems?"},
    "question_type": {"S": "MULTIPLE_CHOICE"},
    "points":        {"N": "5"}
  }'
log_info "Question 1 (MCQ Single) inserted"

# Question 1 Answer Options (inline as part of Question 1)
${AWS_CMD} put-item \
  --table-name QuizContent \
  --item '{
    "PK":            {"S": "QUESTION#1"},
    "SK":            {"S": "OPTIONS"},
    "entity_type":   {"S": "OPTIONS"},
    "question_id":   {"N": "1"},
    "options": {"L": [
      {"M": {"option_id": {"N": "1"}, "option_text": {"S": "2 bytes"}, "is_correct": {"BOOL": false}}},
      {"M": {"option_id": {"N": "2"}, "option_text": {"S": "4 bytes"}, "is_correct": {"BOOL": true}}},
      {"M": {"option_id": {"N": "3"}, "option_text": {"S": "8 bytes"}, "is_correct": {"BOOL": false}}},
      {"M": {"option_id": {"N": "4"}, "option_text": {"S": "16 bytes"}, "is_correct": {"BOOL": false}}}
    ]}
  }'
log_info "4 answer options for Question 1 inserted"

# Question 2 (Short Answer)
${AWS_CMD} put-item \
  --table-name QuizContent \
  --item '{
    "PK":            {"S": "QUIZ#1"},
    "SK":            {"S": "QUESTION#002"},
    "GSI1PK":        {"S": "QUIZ#1"},
    "GSI1SK":        {"S": "QUESTION#2"},
    "entity_type":   {"S": "QUESTION"},
    "question_id":   {"N": "2"},
    "quiz_id":       {"N": "1"},
    "question_text": {"S": "Name the keyword used to define a constant variable in C++."},
    "question_type": {"S": "SHORT_ANSWER"},
    "points":        {"N": "5"}
  }'
log_info "Question 2 (Short Answer) inserted"

# =============================================================================
# StudentSchedule — Sample Timetable Entries
# =============================================================================
log_step "Seeding StudentSchedule table..."

# Schedule entry 1
${AWS_CMD} put-item \
  --table-name StudentSchedule \
  --item '{
    "PK":           {"S": "STUDENT#1001"},
    "SK":           {"S": "SEMESTER#261#MON#SLOT#01"},
    "GSI1PK":       {"S": "STUDENT#1001"},
    "GSI1SK":       {"S": "SEMESTER#261"},
    "entity_type":  {"S": "SCHEDULE"},
    "schedule_id":  {"N": "1"},
    "student_id":   {"N": "1001"},
    "semester_id":  {"N": "261"},
    "class_id":     {"N": "101"},
    "class_code":   {"S": "L01-CO1007"},
    "course_name":  {"S": "Programming Fundamentals"},
    "day_of_week":  {"S": "MON"},
    "start_slot":   {"N": "1"},
    "end_slot":     {"N": "3"},
    "room_name":    {"S": "H6-201"},
    "campus":       {"S": "BK-CS1"}
  }'
log_info "Schedule: Class 101 Mon Week 1 (slots 1-3) for student 1001"

# Schedule entry 2
${AWS_CMD} put-item \
  --table-name StudentSchedule \
  --item '{
    "PK":           {"S": "STUDENT#1001"},
    "SK":           {"S": "SEMESTER#261#WED#SLOT#04"},
    "GSI1PK":       {"S": "STUDENT#1001"},
    "GSI1SK":       {"S": "SEMESTER#261"},
    "entity_type":  {"S": "SCHEDULE"},
    "schedule_id":  {"N": "2"},
    "student_id":   {"N": "1001"},
    "semester_id":  {"N": "261"},
    "class_id":     {"N": "101"},
    "class_code":   {"S": "L01-CO1007"},
    "course_name":  {"S": "Programming Fundamentals"},
    "day_of_week":  {"S": "WED"},
    "start_slot":   {"N": "4"},
    "end_slot":     {"N": "5"},
    "room_name":    {"S": "H6-201"},
    "campus":       {"S": "BK-CS1"}
  }'
log_info "Schedule: Class 101 Wed Week 1 (slots 4-5) for student 1001"

# Schedule entry 3
${AWS_CMD} put-item \
  --table-name StudentSchedule \
  --item '{
    "PK":           {"S": "STUDENT#1001"},
    "SK":           {"S": "SEMESTER#261#TUE#SLOT#01"},
    "GSI1PK":       {"S": "STUDENT#1001"},
    "GSI1SK":       {"S": "SEMESTER#261"},
    "entity_type":  {"S": "SCHEDULE"},
    "schedule_id":  {"N": "3"},
    "student_id":   {"N": "1001"},
    "semester_id":  {"N": "261"},
    "class_id":     {"N": "102"},
    "class_code":   {"S": "L01-CO1027"},
    "course_name":  {"S": "Discrete Mathematics"},
    "day_of_week":  {"S": "TUE"},
    "start_slot":   {"N": "1"},
    "end_slot":     {"N": "2"},
    "room_name":    {"S": "H3-102"},
    "campus":       {"S": "BK-CS2"}
  }'
log_info "Schedule: Class 102 Tue Week 1 (slots 1-2) for student 1001"

# =============================================================================
# CourseAssign — Sample Course Registration Wishlists
# =============================================================================
log_step "Seeding CourseAssign table..."

# Wishlist item 1
${AWS_CMD} put-item \
  --table-name CourseAssign \
  --item '{
    "PK":           {"S": "STUDENT#1001"},
    "SK":           {"S": "COURSE#CO1007#SEM#261"},
    "GSI1PK":       {"S": "COURSE#CO1007"},
    "GSI1SK":       {"S": "STUDENT#1001"},
    "entity_type":  {"S": "ASSIGNMENT"},
    "assign_id":    {"N": "1"},
    "student_id":   {"N": "1001"},
    "course_code":  {"S": "CO1007"},
    "semester_id":  {"N": "261"},
    "priority":     {"N": "1"},
    "created_at":   {"S": "2026-01-05T09:00:00Z"},
    "TimeToExist":  {"N": "1772582400"}
  }'
log_info "Wishlist: Student 1001 wants Course CO1007 in Semester 1st-2026"

# Wishlist item 2
${AWS_CMD} put-item \
  --table-name CourseAssign \
  --item '{
    "PK":           {"S": "STUDENT#1001"},
    "SK":           {"S": "COURSE#CO1027#SEM#261"},
    "GSI1PK":       {"S": "COURSE#CO1027"},
    "GSI1SK":       {"S": "STUDENT#1001"},
    "entity_type":  {"S": "ASSIGNMENT"},
    "assign_id":    {"N": "2"},
    "student_id":   {"N": "1001"},
    "course_code":  {"S": "CO1027"},
    "semester_id":  {"N": "261"},
    "priority":     {"N": "2"},
    "created_at":   {"S": "2026-01-05T09:05:00Z"},
    "TimeToExist":  {"N": "1772582400"}
  }'
log_info "Wishlist: Student 1001 wants Course CO1027 in Semester 1st-2026"

# Wishlist item 3
${AWS_CMD} put-item \
  --table-name CourseAssign \
  --item '{
    "PK":           {"S": "STUDENT#1002"},
    "SK":           {"S": "COURSE#CO1007#SEM#261"},
    "GSI1PK":       {"S": "COURSE#CO1007"},
    "GSI1SK":       {"S": "STUDENT#1002"},
    "entity_type":  {"S": "ASSIGNMENT"},
    "assign_id":    {"N": "3"},
    "student_id":   {"N": "1002"},
    "course_code":  {"S": "CO1007"},
    "semester_id":  {"N": "261"},
    "priority":     {"N": "1"},
    "created_at":   {"S": "2026-01-05T10:00:00Z"},
    "TimeToExist":  {"N": "1772582400"}
  }'
log_info "Wishlist: Student 1002 wants Course CO1007 in Semester 1st-2026"

# =============================================================================
# Verification
# =============================================================================
log_step "Verifying item counts..."

for TABLE in ClassContent ForumData QuizContent StudentSchedule CourseAssign; do
  COUNT=$(${AWS_CMD} scan --table-name ${TABLE} --select COUNT --query "Count" --output text)
  echo "  ● ${TABLE}: ${COUNT} items"
done

echo -e "\n=============================================="
echo -e " Sample data seeding & verification complete!"
echo -e "=============================================="
