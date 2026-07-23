#!/usr/bin/env bash
#
# DynamoDB Sample Data Seeder — Student Management System
# =========================================================
# Inserts sample data into the 4 DynamoDB tables for testing.
# Run setup_dynamodb.sh FIRST to create the tables.
#
# Usage:
#   chmod +x seed_sample_data.sh
#   ./seed_sample_data.sh                          # Default endpoint
#   ./seed_sample_data.sh http://localhost:9000     # Custom endpoint
#

set -euo pipefail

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

# Chapter 1 for class_id = 101
${AWS_CMD} put-item --table-name ClassContent --item \
    '{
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

# Chapter 2 for class_id = 101
${AWS_CMD} put-item --table-name ClassContent --item \
    '{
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
${AWS_CMD} put-item --table-name ClassContent --item \
    '{
        "PK":            {"S": "CLASS#101"},
        "SK":            {"S": "CHAPTER#001#MAT#1"},
        "GSI1PK":        {"S": "CHAPTER#1"},
        "GSI1SK":        {"S": "MAT#1"},
        "entity_type":   {"S": "MATERIAL"},
        "material_id":   {"N": "1"},
        "chapter_id":    {"N": "1"},
        "class_id":      {"N": "101"},
        "material_type": {"S": "pdf"},
        "title":         {"S": "Lecture Slides - Week 1"},
        "content_link":  {"S": "https://s3.amazonaws.com/lms-bucket/materials/class101/ch1/slides-week1.pdf"}
    }'
log_info "Material 1 (PDF slides) inserted under Chapter 1"

# Material 2 under Chapter 1
${AWS_CMD} put-item --table-name ClassContent --item \
    '{
        "PK":            {"S": "CLASS#101"},
        "SK":            {"S": "CHAPTER#001#MAT#2"},
        "GSI1PK":        {"S": "CHAPTER#1"},
        "GSI1SK":        {"S": "MAT#2"},
        "entity_type":   {"S": "MATERIAL"},
        "material_id":   {"N": "2"},
        "chapter_id":    {"N": "1"},
        "class_id":      {"N": "101"},
        "material_type": {"S": "video"},
        "title":         {"S": "Introduction to Programming - Video Lecture"},
        "content_link":  {"S": "https://s3.amazonaws.com/lms-bucket/materials/class101/ch1/intro-lecture.mp4"}
    }'
log_info "Material 2 (Video lecture) inserted under Chapter 1"

# Material 3 under Chapter 2
${AWS_CMD} put-item --table-name ClassContent --item \
    '{
        "PK":            {"S": "CLASS#101"},
        "SK":            {"S": "CHAPTER#002#MAT#3"},
        "GSI1PK":        {"S": "CHAPTER#2"},
        "GSI1SK":        {"S": "MAT#3"},
        "entity_type":   {"S": "MATERIAL"},
        "material_id":   {"N": "3"},
        "chapter_id":    {"N": "2"},
        "class_id":      {"N": "101"},
        "material_type": {"S": "text_link"},
        "title":         {"S": "Python Data Types - Official Documentation"},
        "content_link":  {"S": "https://docs.python.org/3/library/datatypes.html"}
    }'
log_info "Material 3 (External link) inserted under Chapter 2"


# =============================================================================
# ForumData — Sample Forums, Conversations & Responses
# =============================================================================
log_step "Seeding ForumData table..."

# Forum 1 under Chapter 1
${AWS_CMD} put-item --table-name ForumData --item \
    '{
        "PK":            {"S": "CHAPTER#1"},
        "SK":            {"S": "FORUM#1"},
        "entity_type":   {"S": "FORUM"},
        "forum_id":      {"N": "1"},
        "chapter_id":    {"N": "1"},
        "title":         {"S": "Week 1 Discussion"},
        "description":   {"S": "Discuss the concepts from the first lecture here."}
    }'
log_info "Forum 1 (Week 1 Discussion) inserted"

# Conversation 1 in Forum 1
${AWS_CMD} put-item --table-name ForumData --item \
    '{
        "PK":              {"S": "CONVERSATION#1"},
        "SK":              {"S": "METADATA"},
        "GSI1PK":          {"S": "FORUM#1"},
        "GSI1SK":          {"S": "CONVERSATION#2026-07-01T10:30:00Z#1"},
        "GSI2PK":          {"S": "USER#1001"},
        "GSI2SK":          {"S": "CONVERSATION#2026-07-01T10:30:00Z#1"},
        "entity_type":     {"S": "CONVERSATION"},
        "conversation_id": {"N": "1"},
        "forum_id":        {"N": "1"},
        "user_id":         {"N": "1001"},
        "title":           {"S": "Difference between Compiled and Interpreted?"},
        "content":         {"S": "Can someone explain the difference between compiled and interpreted languages?"},
        "created_at":      {"S": "2026-07-01T10:30:00Z"},
        "updated_at":      {"S": "2026-07-01T10:30:00Z"}
    }'
log_info "Conversation 1 (by student 1001) inserted"

# Response 1 in Conversation 1
${AWS_CMD} put-item --table-name ForumData --item \
    '{
        "PK":            {"S": "CONVERSATION#1"},
        "SK":            {"S": "RESPONSE#2026-07-01T11:15:00Z#1"},
        "GSI2PK":        {"S": "USER#1002"},
        "GSI2SK":        {"S": "RESPONSE#2026-07-01T11:15:00Z#1"},
        "entity_type":   {"S": "RESPONSE"},
        "response_id":   {"N": "1"},
        "conversation_id": {"N": "1"},
        "user_id":       {"N": "1002"},
        "content":       {"S": "Compiled languages (like C++) are translated to machine code before execution. Interpreted languages (like Python) are executed line by line."},
        "created_at":    {"S": "2026-07-01T11:15:00Z"},
        "updated_at":    {"S": "2026-07-01T11:15:00Z"}
    }'
log_info "Response 1 (by student 1002) inserted"

# Response 2 in Conversation 1
${AWS_CMD} put-item --table-name ForumData --item \
    '{
        "PK":            {"S": "CONVERSATION#1"},
        "SK":            {"S": "RESPONSE#2026-07-01T14:00:00Z#2"},
        "GSI2PK":        {"S": "USER#2001"},
        "GSI2SK":        {"S": "RESPONSE#2026-07-01T14:00:00Z#2"},
        "entity_type":   {"S": "RESPONSE"},
        "response_id":   {"N": "2"},
        "conversation_id": {"N": "1"},
        "user_id":       {"N": "2001"},
        "content":       {"S": "Great explanation! Also note that Java uses a hybrid approach — it compiles to bytecode which is then interpreted by the JVM."},
        "created_at":    {"S": "2026-07-01T14:00:00Z"},
        "updated_at":    {"S": "2026-07-01T14:00:00Z"}
    }'
log_info "Response 2 (by instructor 2001) inserted"


# =============================================================================
# QuizContent — Sample Quiz with Questions & Options
# =============================================================================
log_step "Seeding QuizContent table..."

# Quiz under Chapter 1
${AWS_CMD} put-item --table-name QuizContent --item \
    '{
        "PK":              {"S": "CHAPTER#1"},
        "SK":              {"S": "QUIZ#1"},
        "entity_type":     {"S": "QUIZ"},
        "quiz_id":         {"N": "1"},
        "chapter_id":      {"N": "1"},
        "title":           {"S": "Quiz 1: Programming Basics"},
        "max_entry":       {"N": "2"},
        "open_time":       {"S": "2026-07-07T08:00:00Z"},
        "deadline_time":   {"S": "2026-12-31T23:59:59Z"},
        "total_score":     {"N": "10"}
    }'
log_info "Quiz 1 (Programming Basics) inserted"

# Question 1 — MCQ Single
${AWS_CMD} put-item --table-name QuizContent --item \
    '{
        "PK":                      {"S": "QUIZ#1"},
        "SK":                      {"S": "Q#001"},
        "GSI1PK":                  {"S": "QUESTION#1"},
        "GSI1SK":                  {"S": "METADATA"},
        "entity_type":             {"S": "QUESTION"},
        "question_id":             {"N": "1"},
        "quiz_id":                 {"N": "1"},
        "question_index":          {"N": "1"},
        "question_type":           {"S": "mcq_single"},
        "description":             {"S": "Which of the following is an interpreted language?"},
        "question_score":          {"N": "5"},
        "correct_answer_indexes":  {"S": "2"}
    }'
log_info "Question 1 (MCQ Single) inserted"

# Options for Question 1
${AWS_CMD} put-item --table-name QuizContent --item \
    '{
        "PK":            {"S": "QUIZ#1"},
        "SK":            {"S": "Q#001#OPT#1"},
        "GSI1PK":        {"S": "QUESTION#1"},
        "GSI1SK":        {"S": "OPT#1"},
        "entity_type":   {"S": "OPTION"},
        "option_id":     {"N": "1"},
        "question_id":   {"N": "1"},
        "option_index":  {"N": "1"},
        "text_content":  {"S": "C++"}
    }'

${AWS_CMD} put-item --table-name QuizContent --item \
    '{
        "PK":            {"S": "QUIZ#1"},
        "SK":            {"S": "Q#001#OPT#2"},
        "GSI1PK":        {"S": "QUESTION#1"},
        "GSI1SK":        {"S": "OPT#2"},
        "entity_type":   {"S": "OPTION"},
        "option_id":     {"N": "2"},
        "question_id":   {"N": "1"},
        "option_index":  {"N": "2"},
        "text_content":  {"S": "Python"}
    }'

${AWS_CMD} put-item --table-name QuizContent --item \
    '{
        "PK":            {"S": "QUIZ#1"},
        "SK":            {"S": "Q#001#OPT#3"},
        "GSI1PK":        {"S": "QUESTION#1"},
        "GSI1SK":        {"S": "OPT#3"},
        "entity_type":   {"S": "OPTION"},
        "option_id":     {"N": "3"},
        "question_id":   {"N": "1"},
        "option_index":  {"N": "3"},
        "text_content":  {"S": "Rust"}
    }'

${AWS_CMD} put-item --table-name QuizContent --item \
    '{
        "PK":            {"S": "QUIZ#1"},
        "SK":            {"S": "Q#001#OPT#4"},
        "GSI1PK":        {"S": "QUESTION#1"},
        "GSI1SK":        {"S": "OPT#4"},
        "entity_type":   {"S": "OPTION"},
        "option_id":     {"N": "4"},
        "question_id":   {"N": "1"},
        "option_index":  {"N": "4"},
        "text_content":  {"S": "Go"}
    }'
log_info "4 answer options for Question 1 inserted"

# Question 2 — Short Answer
${AWS_CMD} put-item --table-name QuizContent --item \
    '{
        "PK":                {"S": "QUIZ#1"},
        "SK":                {"S": "Q#002"},
        "GSI1PK":            {"S": "QUESTION#2"},
        "GSI1SK":            {"S": "METADATA"},
        "entity_type":       {"S": "QUESTION"},
        "question_id":       {"N": "2"},
        "quiz_id":           {"N": "1"},
        "question_index":    {"N": "2"},
        "question_type":     {"S": "short_answer"},
        "description":       {"S": "What keyword is used to define a function in Python?"},
        "question_score":    {"N": "5"},
        "short_answer_key":  {"S": "def"}
    }'
log_info "Question 2 (Short Answer) inserted"


# =============================================================================
# StudentSchedule — Sample Schedule Entries
# =============================================================================
log_step "Seeding StudentSchedule table..."

# Schedule entry: Class 101, Week 1, Monday, Slots 1-3
${AWS_CMD} put-item --table-name StudentSchedule --item \
    '{
        "PK":            {"S": "CLASS#101"},
        "SK":            {"S": "WEEK#01#DAY#2#SLOT#1"},
        "GSI1PK":        {"S": "STUDENT#1001"},
        "GSI1SK":        {"S": "WEEK#01#DAY#2#SLOT#1"},
        "entity_type":   {"S": "SCHEDULE"},
        "schedule_id":   {"N": "1"},
        "class_id":      {"N": "101"},
        "class_code":    {"S": "L01-CO1007"},
        "course_name":   {"S": "Discrete Structures for Computing"},
        "day_of_week":   {"N": "2"},
        "start_slot":    {"N": "1"},
        "end_slot":      {"N": "3"},
        "week":          {"N": "1"},
        "room_name":     {"S": "A-301"},
        "student_id":    {"N": "1001"}
    }'
log_info "Schedule: Class 101 Mon Week 1 (slots 1-3) for student 1001"

# Schedule entry: Class 101, Week 1, Wednesday, Slots 4-5
${AWS_CMD} put-item --table-name StudentSchedule --item \
    '{
        "PK":            {"S": "CLASS#101"},
        "SK":            {"S": "WEEK#01#DAY#4#SLOT#4"},
        "GSI1PK":        {"S": "STUDENT#1001"},
        "GSI1SK":        {"S": "WEEK#01#DAY#4#SLOT#4"},
        "entity_type":   {"S": "SCHEDULE"},
        "schedule_id":   {"N": "2"},
        "class_id":      {"N": "101"},
        "class_code":    {"S": "L01-CO1007"},
        "course_name":   {"S": "Discrete Structures for Computing"},
        "day_of_week":   {"N": "4"},
        "start_slot":    {"N": "4"},
        "end_slot":      {"N": "5"},
        "week":          {"N": "1"},
        "room_name":     {"S": "A-301"},
        "student_id":    {"N": "1001"}
    }'
log_info "Schedule: Class 101 Wed Week 1 (slots 4-5) for student 1001"

# Schedule entry: Class 102, Week 1, Tuesday, Slots 1-2 (different class for same student)
${AWS_CMD} put-item --table-name StudentSchedule --item \
    '{
        "PK":            {"S": "CLASS#102"},
        "SK":            {"S": "WEEK#01#DAY#3#SLOT#1"},
        "GSI1PK":        {"S": "STUDENT#1001"},
        "GSI1SK":        {"S": "WEEK#01#DAY#3#SLOT#1"},
        "entity_type":   {"S": "SCHEDULE"},
        "schedule_id":   {"N": "3"},
        "class_id":      {"N": "102"},
        "class_code":    {"S": "L01-CO1027"},
        "course_name":   {"S": "Programming Fundamentals"},
        "day_of_week":   {"N": "3"},
        "start_slot":    {"N": "1"},
        "end_slot":      {"N": "2"},
        "week":          {"N": "1"},
        "room_name":     {"S": "B-102"},
        "student_id":    {"N": "1001"}
    }'
log_info "Schedule: Class 102 Tue Week 1 (slots 1-2) for student 1001"


# =============================================================================
# CourseAssign — Sample Course Wishlist / Pre-registration Entries
# =============================================================================
log_step "Seeding CourseAssign table..."

# Student 1001 wants course 1 in semester 261
${AWS_CMD} put-item --table-name CourseAssign --item \
    '{
        "PK":            {"S": "STUDENT#1001"},
        "SK":            {"S": "SEMESTER#261#COURSE#1"},
        "GSI1PK":        {"S": "SEMESTER#261#COURSE#1"},
        "GSI1SK":        {"S": "STUDENT#1001"},
        "student_id":    {"N": "1001"},
        "course_id":     {"N": "1"},
        "semester_id":   {"N": "261"},
        "course_code":   {"S": "CO1007"},
        "course_name":   {"S": "Discrete Structures for Computing"},
        "semester_name": {"S": "1st-2026"}
    }'
log_info "Wishlist: Student 1001 wants Course CO1007 in Semester 1st-2026"

# Student 1001 wants course 2 in semester 261
${AWS_CMD} put-item --table-name CourseAssign --item \
    '{
        "PK":            {"S": "STUDENT#1001"},
        "SK":            {"S": "SEMESTER#261#COURSE#2"},
        "GSI1PK":        {"S": "SEMESTER#261#COURSE#2"},
        "GSI1SK":        {"S": "STUDENT#1001"},
        "student_id":    {"N": "1001"},
        "course_id":     {"N": "2"},
        "semester_id":   {"N": "261"},
        "course_code":   {"S": "CO1027"},
        "course_name":   {"S": "Programming Fundamentals"},
        "semester_name": {"S": "1st-2026"}
    }'
log_info "Wishlist: Student 1001 wants Course CO1027 in Semester 1st-2026"

# Student 1002 wants course 1 in semester 261
${AWS_CMD} put-item --table-name CourseAssign --item \
    '{
        "PK":            {"S": "STUDENT#1002"},
        "SK":            {"S": "SEMESTER#261#COURSE#1"},
        "GSI1PK":        {"S": "SEMESTER#261#COURSE#1"},
        "GSI1SK":        {"S": "STUDENT#1002"},
        "student_id":    {"N": "1002"},
        "course_id":     {"N": "1"},
        "semester_id":   {"N": "261"},
        "course_code":   {"S": "CO1007"},
        "course_name":   {"S": "Discrete Structures for Computing"},
        "semester_name": {"S": "1st-2026"}
    }'
log_info "Wishlist: Student 1002 wants Course CO1007 in Semester 1st-2026"


# =============================================================================
# VERIFICATION
# =============================================================================
log_step "Verifying item counts..."

echo ""
for TABLE in ClassContent ForumData QuizContent StudentSchedule CourseAssign; do
    COUNT=$(${AWS_CMD} scan --table-name "${TABLE}" --select COUNT --query 'Count' --output text)
    echo -e "  ${GREEN}●${NC} ${TABLE}: ${COUNT} items"
done

echo ""
log_step "Running sample queries..."

# Query 1: Get all chapters & materials for class 101
# echo -e "\n${CYAN}Query 1:${NC} All chapters & materials for CLASS#101"
# ${AWS_CMD} query \
#     --table-name ClassContent \
#     --key-condition-expression "PK = :pk AND begins_with(SK, :sk)" \
#     --expression-attribute-values '{":pk": {"S": "CLASS#101"}, ":sk": {"S": "CHAPTER#"}}' \
#     --projection-expression "SK, entity_type, chapter_name, title, material_type" \
#     --output table 2>/dev/null || \
# ${AWS_CMD} query \
#     --table-name ClassContent \
#     --key-condition-expression "PK = :pk AND begins_with(SK, :sk)" \
#     --expression-attribute-values '{":pk": {"S": "CLASS#101"}, ":sk": {"S": "CHAPTER#"}}' \
#     --projection-expression "SK, entity_type, chapter_name, title, material_type"

# # Query 2a: Get all conversations in FORUM#1 (using GSI1)
# echo -e "\n${CYAN}Query 2a:${NC} All conversations in FORUM#1 (via GSI1)"
# ${AWS_CMD} query \
#     --table-name ForumData \
#     --index-name ForumConversationsIndex \
#     --key-condition-expression "GSI1PK = :pk AND begins_with(GSI1SK, :sk)" \
#     --expression-attribute-values '{":pk": {"S": "FORUM#1"}, ":sk": {"S": "CONVERSATION#"}}' \
#     --projection-expression "GSI1SK, title, user_id, created_at" \
#     --output table 2>/dev/null || \
# ${AWS_CMD} query \
#     --table-name ForumData \
#     --index-name ForumConversationsIndex \
#     --key-condition-expression "GSI1PK = :pk AND begins_with(GSI1SK, :sk)" \
#     --expression-attribute-values '{":pk": {"S": "FORUM#1"}, ":sk": {"S": "CONVERSATION#"}}' \
#     --projection-expression "GSI1SK, title, user_id, created_at"

# # Query 2b: Get conversation metadata and all responses for CONVERSATION#1 (using main table)
# echo -e "\n${CYAN}Query 2b:${NC} Conversation #1 details and responses"
# ${AWS_CMD} query \
#     --table-name ForumData \
#     --key-condition-expression "PK = :pk" \
#     --expression-attribute-values '{":pk": {"S": "CONVERSATION#1"}}' \
#     --projection-expression "SK, entity_type, title, content, user_id, created_at" \
#     --output table 2>/dev/null || \
# ${AWS_CMD} query \
#     --table-name ForumData \
#     --key-condition-expression "PK = :pk" \
#     --expression-attribute-values '{":pk": {"S": "CONVERSATION#1"}}' \
#     --projection-expression "SK, entity_type, title, content, user_id, created_at"

# # Query 3: Get full quiz 1 (questions + options)
# echo -e "\n${CYAN}Query 3:${NC} Full quiz content for QUIZ#1"
# ${AWS_CMD} query \
#     --table-name QuizContent \
#     --key-condition-expression "PK = :pk" \
#     --expression-attribute-values '{":pk": {"S": "QUIZ#1"}}' \
#     --projection-expression "SK, entity_type, description, text_content, question_type" \
#     --output table 2>/dev/null || \
# ${AWS_CMD} query \
#     --table-name QuizContent \
#     --key-condition-expression "PK = :pk" \
#     --expression-attribute-values '{":pk": {"S": "QUIZ#1"}}' \
#     --projection-expression "SK, entity_type, description, text_content, question_type"

# # Query 4: Get student 1001's full schedule (using GSI)
# echo -e "\n${CYAN}Query 4:${NC} Student 1001's full schedule (via GSI)"
# ${AWS_CMD} query \
#     --table-name StudentSchedule \
#     --index-name StudentScheduleIndex \
#     --key-condition-expression "GSI1PK = :pk" \
#     --expression-attribute-values '{":pk": {"S": "STUDENT#1001"}}' \
#     --projection-expression "class_code, course_name, day_of_week, start_slot, end_slot, room_name, week" \
#     --output table 2>/dev/null || \
# ${AWS_CMD} query \
#     --table-name StudentSchedule \
#     --index-name StudentScheduleIndex \
#     --key-condition-expression "GSI1PK = :pk" \
#     --expression-attribute-values '{":pk": {"S": "STUDENT#1001"}}' \
#     --projection-expression "class_code, course_name, day_of_week, start_slot, end_slot, room_name, week"

# # Query 5a: Get all course wishes for student 1001 in Semester 261
# echo -e "\n${CYAN}Query 5a:${NC} Wishes for Student 1001 in Semester 261"
# ${AWS_CMD} query \
#     --table-name CourseAssign \
#     --key-condition-expression "PK = :pk AND begins_with(SK, :sk)" \
#     --expression-attribute-values '{":pk": {"S": "STUDENT#1001"}, ":sk": {"S": "SEMESTER#261#"}}' \
#     --projection-expression "SK, course_code, course_name, semester_name" \
#     --output table 2>/dev/null || \
# ${AWS_CMD} query \
#     --table-name CourseAssign \
#     --key-condition-expression "PK = :pk AND begins_with(SK, :sk)" \
#     --expression-attribute-values '{":pk": {"S": "STUDENT#1001"}, ":sk": {"S": "SEMESTER#261#"}}' \
#     --projection-expression "SK, course_code, course_name, semester_name"

# # Query 5b: Get all students who wish to join course 1 in Semester 261 (using GSI)
# echo -e "\n${CYAN}Query 5b:${NC} All students wishing for Course 1 (CO1007) in Semester 261 (via GSI)"
# ${AWS_CMD} query \
#     --table-name CourseAssign \
#     --index-name CourseWishlistIndex \
#     --key-condition-expression "GSI1PK = :pk" \
#     --expression-attribute-values '{":pk": {"S": "SEMESTER#261#COURSE#1"}}' \
#     --projection-expression "GSI1SK, course_code, student_id" \
#     --output table 2>/dev/null || \
# ${AWS_CMD} query \
#     --table-name CourseAssign \
#     --index-name CourseWishlistIndex \
#     --key-condition-expression "GSI1PK = :pk" \
#     --expression-attribute-values '{":pk": {"S": "SEMESTER#261#COURSE#1"}}' \
#     --projection-expression "GSI1SK, course_code, student_id"

echo ""
echo "=============================================="
echo -e " ${GREEN}Sample data seeding & verification complete!${NC}"
echo "=============================================="
