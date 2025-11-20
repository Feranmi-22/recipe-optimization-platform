#!/bin/sh

set -e

TASK_ID=${1:-""}

if [ -z "$TASK_ID" ]; then
  echo "Usage: ./run_tests.sh <task-id>"
  echo "Running default server tests..."
  cd /app/server
  npm test
  exit $?
fi

TASK_DIR="/app/tasks/${TASK_ID}"

if [ ! -d "$TASK_DIR" ]; then
  echo "Error: Task directory not found: $TASK_DIR"
  exit 1
fi

if [ ! -f "${TASK_DIR}/task_tests.js" ] && [ ! -f "${TASK_DIR}/task_tests.py" ] && [ ! -f "${TASK_DIR}/task_tests.ts" ]; then
  echo "Error: No test file found in $TASK_DIR"
  exit 1
fi

echo "Running tests for task: ${TASK_ID}"

if [ -f "${TASK_DIR}/task_tests.js" ]; then
  echo "Running JavaScript tests..."
  cd /app/server
  npx jest "${TASK_DIR}/task_tests.js"
elif [ -f "${TASK_DIR}/task_tests.ts" ]; then
  echo "Running TypeScript tests..."
  cd /app/server
  npx jest "${TASK_DIR}/task_tests.ts"
elif [ -f "${TASK_DIR}/task_tests.py" ]; then
  echo "Running Python tests..."
  python3 -m pytest "${TASK_DIR}/task_tests.py" -v
fi

EXIT_CODE=$?

if [ $EXIT_CODE -eq 0 ]; then
  echo "All tests passed for task: ${TASK_ID}"
else
  echo "Tests failed for task: ${TASK_ID}"
fi

exit $EXIT_CODE
