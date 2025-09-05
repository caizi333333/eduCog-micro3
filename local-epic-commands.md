# Local Epic Management Commands

## View Epic Status
```bash
# View epic overview
cat .claude/epics/achievements-ui-improvement/epic.md | head -50

# View task summary
grep -A 15 "## Tasks Created" .claude/epics/achievements-ui-improvement/epic.md

# List all tasks
ls -la .claude/epics/achievements-ui-improvement/[0-9]*.md

# View specific task details
cat .claude/epics/achievements-ui-improvement/001.md
```

## Track Progress Manually
```bash
# Mark task as started (update status)
sed -i.bak 's/status: open/status: in_progress/' .claude/epics/achievements-ui-improvement/001.md

# Mark task as completed
sed -i.bak 's/status: in_progress/status: completed/' .claude/epics/achievements-ui-improvement/001.md

# Update epic progress
sed -i.bak 's/progress: 0%/progress: 16%/' .claude/epics/achievements-ui-improvement/epic.md
```

## Create Task Checklist
```bash
# Generate simple checklist
echo "# Achievement UI Improvement - Task Checklist" > task-checklist.md
echo "" >> task-checklist.md
for task in .claude/epics/achievements-ui-improvement/[0-9]*.md; do
  task_name=$(grep '^name:' "$task" | sed 's/^name: *//')
  task_num=$(basename "$task" .md)
  echo "- [ ] Task $task_num: $task_name" >> task-checklist.md
done
```

## View Task Dependencies
```bash
# Show task dependency graph
echo "Task Dependencies:"
echo "=================="
for task in .claude/epics/achievements-ui-improvement/[0-9]*.md; do
  task_name=$(grep '^name:' "$task" | sed 's/^name: *//')
  depends=$(grep '^depends_on:' "$task" | sed 's/^depends_on: *//')
  parallel=$(grep '^parallel:' "$task" | sed 's/^parallel: *//')
  task_num=$(basename "$task" .md)
  echo "Task $task_num: $task_name"
  echo "  Depends on: $depends"
  echo "  Can run parallel: $parallel"
  echo ""
done
```