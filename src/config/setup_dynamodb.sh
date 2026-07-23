#!/usr/bin/env bash
#
# DynamoDB Setup Script for Student Management System
# =====================================================
# Targets a local DynamoDB instance running in Docker.
#
# Usage:
#   chmod +x setup_dynamodb.sh
#   ./setup_dynamodb.sh                         # Uses default endpoint http://localhost:8000
#   ./setup_dynamodb.sh http://localhost:9000    # Custom endpoint
#
# Prerequisites:
#   - AWS CLI v2 installed
#   - Local DynamoDB running: docker run -p 8000:8000 amazon/dynamodb-local
#   - Dummy credentials configured:
#       aws configure set aws_access_key_id dummy
#       aws configure set aws_secret_access_key dummy
#       aws configure set region us-east-1
#

set -euo pipefail

# =============================================================================
# Configuration
# =============================================================================
ENDPOINT="${1:-http://localhost:8000}"
REGION="ap-southeast-1"  # Change this to your desired AWS region if needed

AWS_CMD="aws dynamodb --endpoint-url ${ENDPOINT} --region ${REGION}"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

log_info()  { echo -e "${GREEN}[✓]${NC} $1"; }
log_warn()  { echo -e "${YELLOW}[!]${NC} $1"; }
log_error() { echo -e "${RED}[✗]${NC} $1"; }
log_step()  { echo -e "\n${CYAN}==>${NC} $1"; }

# =============================================================================
# Helper: Create table (skip if already exists)
# =============================================================================
create_table() {
    local table_name="$1"
    shift

    if ${AWS_CMD} describe-table --table-name "${table_name}" &>/dev/null; then
        log_warn "Table '${table_name}' already exists — skipping creation."
        return 0
    fi

    ${AWS_CMD} create-table --table-name "${table_name}" "$@" > /dev/null
    log_info "Table '${table_name}' created successfully."
}

# =============================================================================
# Helper: Delete table (for cleanup/reset)
# =============================================================================
delete_table() {
    local table_name="$1"
    if ${AWS_CMD} describe-table --table-name "${table_name}" &>/dev/null; then
        ${AWS_CMD} delete-table --table-name "${table_name}" > /dev/null
        log_info "Table '${table_name}' deleted."
    else
        log_warn "Table '${table_name}' does not exist — nothing to delete."
    fi
}

# =============================================================================
# Reset mode: delete all tables first
# =============================================================================
if [[ "${2:-}" == "--reset" ]]; then
    log_step "Resetting all DynamoDB tables..."
    delete_table "ClassContent"
    delete_table "ForumData"
    delete_table "QuizContent"
    delete_table "StudentSchedule"
    delete_table "CourseAssign"
    echo ""
fi

echo "=============================================="
echo " DynamoDB Setup — Student Management System"
echo " Endpoint: ${ENDPOINT}"
echo "=============================================="

# =============================================================================
# TABLE 1: ClassContent
# =============================================================================
# Stores: Chapters + Materials (denormalized)
#
# PK: CLASS#<class_id>
# SK: CHAPTER#<chapter_order>                         → Chapter item
#     CHAPTER#<chapter_order>#MAT#<material_id>       → Material item
#
# GSI1 (ChapterLookupIndex):
#   GSI1PK: CHAPTER#<chapter_id>                      → Direct chapter lookup
#   GSI1SK: METADATA | MAT#<material_id>
# =============================================================================
log_step "Creating table: ClassContent"

create_table "ClassContent" \
    --attribute-definitions \
        '[
            {"AttributeName": "PK",     "AttributeType": "S"},
            {"AttributeName": "SK",     "AttributeType": "S"},
            {"AttributeName": "GSI1PK", "AttributeType": "S"},
            {"AttributeName": "GSI1SK", "AttributeType": "S"},
            {"AttributeName": "entity_type", "AttributeType": "S"}
        ]' \
    --key-schema \
        '[
            {"AttributeName": "PK", "KeyType": "HASH"},
            {"AttributeName": "SK", "KeyType": "RANGE"}
        ]' \
    --global-secondary-indexes \
        '[
            {
                "IndexName": "ChapterLookupIndex",
                "KeySchema": [
                    {"AttributeName": "GSI1PK", "KeyType": "HASH"},
                    {"AttributeName": "GSI1SK", "KeyType": "RANGE"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            },
            {
                "IndexName": "EntityTypeIndex",
                "KeySchema": [
                    {"AttributeName": "entity_type", "KeyType": "HASH"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            }
        ]' \
    --provisioned-throughput '{"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}'

# =============================================================================
# TABLE 2: ForumData
# =============================================================================
# Stores: Forums + Conversations + Responses (denormalized hierarchical structure)
#
# PK: CHAPTER#<chapter_id>        (for forum items)
#     CONVERSATION#<conv_id>      (for conversation metadata & responses)
# SK: FORUM#<forum_id>
#     METADATA                    (for conversation metadata)
#     RESPONSE#<iso_timestamp>#<response_id>
#
# GSI1 (ForumConversationsIndex):
#   GSI1PK: FORUM#<forum_id>                  → Fetch all conversations in a forum
#   GSI1SK: CONVERSATION#<created_at>#<conv_id> → Sorted by creation time (newest first)
#
# GSI2 (UserActivityIndex):
#   GSI2PK: USER#<user_id>                    → Fetch all conversations or responses by a user
#   GSI2SK: CONVERSATION#<created_at>#<conv_id> or RESPONSE#<created_at>#<resp_id>
# =============================================================================
log_step "Creating table: ForumData"

create_table "ForumData" \
    --attribute-definitions \
        '[
            {"AttributeName": "PK",     "AttributeType": "S"},
            {"AttributeName": "SK",     "AttributeType": "S"},
            {"AttributeName": "GSI1PK", "AttributeType": "S"},
            {"AttributeName": "GSI1SK", "AttributeType": "S"},
            {"AttributeName": "GSI2PK", "AttributeType": "S"},
            {"AttributeName": "GSI2SK", "AttributeType": "S"},
            {"AttributeName": "entity_type", "AttributeType": "S"}
        ]' \
    --key-schema \
        '[
            {"AttributeName": "PK", "KeyType": "HASH"},
            {"AttributeName": "SK", "KeyType": "RANGE"}
        ]' \
    --global-secondary-indexes \
        '[
            {
                "IndexName": "ForumConversationsIndex",
                "KeySchema": [
                    {"AttributeName": "GSI1PK", "KeyType": "HASH"},
                    {"AttributeName": "GSI1SK", "KeyType": "RANGE"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            },
            {
                "IndexName": "UserActivityIndex",
                "KeySchema": [
                    {"AttributeName": "GSI2PK", "KeyType": "HASH"},
                    {"AttributeName": "GSI2SK", "KeyType": "RANGE"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            },
            {
                "IndexName": "EntityTypeIndex",
                "KeySchema": [
                    {"AttributeName": "entity_type", "KeyType": "HASH"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            }
        ]' \
    --provisioned-throughput '{"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}'

# =============================================================================
# TABLE 3: QuizContent
# =============================================================================
# Stores: Quizzes + Questions + Answer Options (denormalized)
#
# PK: CHAPTER#<chapter_id>  (for quiz items)
#     QUIZ#<quiz_id>        (for question/option items)
# SK: QUIZ#<quiz_id>
#     Q#<question_index>
#     Q#<question_index>#OPT#<option_index>
#
# GSI1 (QuestionLookupIndex):
#   GSI1PK: QUESTION#<question_id>    → Direct question lookup
#   GSI1SK: METADATA | OPT#<option_index>
# =============================================================================
log_step "Creating table: QuizContent"

create_table "QuizContent" \
    --attribute-definitions \
        '[
            {"AttributeName": "PK",     "AttributeType": "S"},
            {"AttributeName": "SK",     "AttributeType": "S"},
            {"AttributeName": "GSI1PK", "AttributeType": "S"},
            {"AttributeName": "GSI1SK", "AttributeType": "S"},
            {"AttributeName": "entity_type", "AttributeType": "S"}
        ]' \
    --key-schema \
        '[
            {"AttributeName": "PK", "KeyType": "HASH"},
            {"AttributeName": "SK", "KeyType": "RANGE"}
        ]' \
    --global-secondary-indexes \
        '[
            {
                "IndexName": "QuestionLookupIndex",
                "KeySchema": [
                    {"AttributeName": "GSI1PK", "KeyType": "HASH"},
                    {"AttributeName": "GSI1SK", "KeyType": "RANGE"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            },
            {
                "IndexName": "EntityTypeIndex",
                "KeySchema": [
                    {"AttributeName": "entity_type", "KeyType": "HASH"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            }
        ]' \
    --provisioned-throughput '{"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}'

# =============================================================================
# TABLE 4: StudentSchedule
# =============================================================================
# Stores: Schedule entries (denormalized per student for fast lookup)
#
# PK: CLASS#<class_id>
# SK: WEEK#<week>#DAY#<day_of_week>#SLOT#<start_slot>
#
# GSI1 (StudentScheduleIndex):
#   GSI1PK: STUDENT#<student_id>      → A student's full schedule
#   GSI1SK: WEEK#<week>#DAY#<day_of_week>#SLOT#<start_slot>
# =============================================================================
log_step "Creating table: StudentSchedule"

create_table "StudentSchedule" \
    --attribute-definitions \
        '[
            {"AttributeName": "PK",     "AttributeType": "S"},
            {"AttributeName": "SK",     "AttributeType": "S"},
            {"AttributeName": "GSI1PK", "AttributeType": "S"},
            {"AttributeName": "GSI1SK", "AttributeType": "S"},
            {"AttributeName": "entity_type", "AttributeType": "S"}
        ]' \
    --key-schema \
        '[
            {"AttributeName": "PK", "KeyType": "HASH"},
            {"AttributeName": "SK", "KeyType": "RANGE"}
        ]' \
    --global-secondary-indexes \
        '[
            {
                "IndexName": "StudentScheduleIndex",
                "KeySchema": [
                    {"AttributeName": "GSI1PK", "KeyType": "HASH"},
                    {"AttributeName": "GSI1SK", "KeyType": "RANGE"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            },
            {
                "IndexName": "EntityTypeIndex",
                "KeySchema": [
                    {"AttributeName": "entity_type", "KeyType": "HASH"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            }
        ]' \
    --provisioned-throughput '{"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}'


# =============================================================================
# TABLE 5: CourseAssign
# =============================================================================
# Stores: Student course wishlist / pre-registration requests
#
# PK: STUDENT#<student_id>
# SK: SEMESTER#<semester_id>#COURSE#<course_id>
#
# GSI1 (CourseWishlistIndex):
#   GSI1PK: SEMESTER#<semester_id>#COURSE#<course_id> → Get all students who want this course
#   GSI1SK: STUDENT#<student_id>
# =============================================================================
log_step "Creating table: CourseAssign"

create_table "CourseAssign" \
    --attribute-definitions \
        '[
            {"AttributeName": "PK",     "AttributeType": "S"},
            {"AttributeName": "SK",     "AttributeType": "S"},
            {"AttributeName": "GSI1PK", "AttributeType": "S"},
            {"AttributeName": "GSI1SK", "AttributeType": "S"},
            {"AttributeName": "entity_type", "AttributeType": "S"}
        ]' \
    --key-schema \
        '[
            {"AttributeName": "PK", "KeyType": "HASH"},
            {"AttributeName": "SK", "KeyType": "RANGE"}
        ]' \
    --global-secondary-indexes \
        '[
            {
                "IndexName": "CourseWishlistIndex",
                "KeySchema": [
                    {"AttributeName": "GSI1PK", "KeyType": "HASH"},
                    {"AttributeName": "GSI1SK", "KeyType": "RANGE"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            },
            {
                "IndexName": "EntityTypeIndex",
                "KeySchema": [
                    {"AttributeName": "entity_type", "KeyType": "HASH"}
                ],
                "Projection": {"ProjectionType": "ALL"},
                "ProvisionedThroughput": {"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}
            }
        ]' \
    --provisioned-throughput '{"ReadCapacityUnits": 5, "WriteCapacityUnits": 5}'


# =============================================================================
# VERIFICATION: List all tables
# =============================================================================
log_step "Verifying tables..."

TABLES=$(${AWS_CMD} list-tables --output text --query 'TableNames[]')
echo ""
echo "Tables found in DynamoDB:"
for table in ${TABLES}; do
    STATUS=$(${AWS_CMD} describe-table --table-name "${table}" --query 'Table.TableStatus' --output text)
    ITEM_COUNT=$(${AWS_CMD} describe-table --table-name "${table}" --query 'Table.ItemCount' --output text)
    GSI_COUNT=$(${AWS_CMD} describe-table --table-name "${table}" --query 'length(Table.GlobalSecondaryIndexes)' --output text)
    echo -e "  ${GREEN}●${NC} ${table}  [Status: ${STATUS}, Items: ${ITEM_COUNT}, GSIs: ${GSI_COUNT}]"
done

echo ""
echo "=============================================="
echo -e " ${GREEN}Setup complete!${NC}"
echo "=============================================="
