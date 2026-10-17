# Project Agent Guidelines: 20x20 Suite

## 1. Autonomous Execution & File Editing
- **Proactive Execution**: Agents have full read/write permissions within this workspace. When asked to implement a feature, refactor, or fix a bug, proactively apply file edits and execute verification commands without asking for manual conversational permission.
- **Verification First**: Verify changes immediately using test commands, linters, or local scripts.

## 2. GitHub Project & Issue Automation
- **Automatic Ticket Creation**: For any new feature requests, substantial enhancements, or non-trivial bugfixes, automatically create a tracked GitHub Issue and add it to the GitHub Project board (`20x20 Suite`, Project #3) using:
  ```bash
  python3 scripts/github_project_sync/project_sync.py create --title "[Scope] Brief summary" --status "Ready for Agent"
  ```
- **Schema Compliance**: Adhere strictly to `.antigravity/ticket_schema.md` (Title: `[Scope] Brief summary`, Context & Motivation, Affected Files/Modules, Acceptance Criteria, Implementation Plan, Status/Metadata).
- **Lifecycle Transitions**:
  - **Start work**: Move to `In Progress`:
    ```bash
    python3 scripts/github_project_sync/project_sync.py update-status --issue <NUMBER> --status "In Progress"
    ```
  - **Complete work**: Move to `Review` or `Done`:
    ```bash
    python3 scripts/github_project_sync/project_sync.py update-status --issue <NUMBER> --status "Done"
    ```
- **Intake Queue**: Query prioritized tasks via:
  ```bash
  python3 scripts/github_project_sync/project_sync.py list --status "Ready for Agent"
  ```
