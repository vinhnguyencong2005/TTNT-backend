#!/usr/bin/env bash
# ==============================================================================
# Full Data Seeding Script (RDS MySQL + AWS DynamoDB)
# ==============================================================================
# Usage:
#   chmod +x scripts/seed_all_data.sh
#   ./scripts/seed_all_data.sh
#

set -euo pipefail

REGION="${AWS_REGION:-us-east-1}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info()  { echo -e "${GREEN}[✓]${NC} $1"; }
log_step()  { echo -e "\n${CYAN}==>${NC} $1"; }

echo -e "${CYAN}======================================================${NC}"
echo -e "${CYAN}  Automated Full Database Seeder (RDS + DynamoDB)     ${NC}"
echo -e "${CYAN}======================================================${NC}"

log_step "1. Seeding AWS DynamoDB Tables in ${REGION}..."
chmod +x "${BACKEND_DIR}/src/config/seed_sample_data.sh"
"${BACKEND_DIR}/src/config/seed_sample_data.sh" AWS

log_step "2. Injecting RDS MySQL Schema & Users via AWS SSM..."

COMMAND_ID=$(aws ssm send-command \
  --targets "Key=tag:Name,Values=app-server-asg,app-server-1,app-server-2" \
  --document-name "AWS-RunShellScript" \
  --comment "Seeding RDS MySQL Database" \
  --parameters 'commands=["sudo -u ubuntu bash -c \"export PATH=\\\$PATH:/home/ubuntu/.nvm/versions/node/\\\$(ls /home/ubuntu/.nvm/versions/node 2>/dev/null | tail -n1)/bin:/usr/local/bin:/usr/bin; cd /home/ubuntu/app && node src/config/migrate.js\""]' \
  --region "${REGION}" \
  --query "Command.CommandId" \
  --output text)

log_info "SSM Command dispatched (CommandId: ${COMMAND_ID})"
echo "Waiting for EC2 instances to execute RDS MySQL migration..."
sleep 5

aws ssm list-command-invocations --command-id "${COMMAND_ID}" --details --region "${REGION}" \
  --query "CommandInvocations[*].{Instance:InstanceId,Status:Status,Output:CommandPlugins[0].Output}" \
  --output table

echo -e "\n${GREEN}======================================================${NC}"
echo -e "${GREEN}  All RDS MySQL & DynamoDB Data Seeded Successfully!  ${NC}"
echo -e "${GREEN}======================================================${NC}\n"
