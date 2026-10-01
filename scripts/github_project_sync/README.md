# GitHub Project & Issue Sync Tool

This utility integrates Antigravity agents with GitHub Issues and GitHub Projects (v2).

## Features
- **Create Issue**: Automatically formats tickets using the standardized schema and places them into the GitHub Project board (e.g. `Ready for Agent`).
- **Query Active Tickets**: Lists open issues filtered by column (e.g. `Ready for Agent`, `In Progress`).
- **Update Column/Status**: Updates project items when an agent begins work, requests review, or marks completion.
- **Zero External Dependencies**: Pure Python standard library implementation with support for `gh` CLI and `GITHUB_TOKEN` API access.

---

## Configuration (`.github/project_config.json`)

```json
{
  "repository": "joaoflux/PK-Tools",
  "project_owner": "joaoflux",
  "project_owner_type": "user",
  "project_number": 1,
  "default_status": "Ready for Agent",
  "columns": [
    "Backlog",
    "Ready for Agent",
    "In Progress",
    "Review",
    "Done"
  ],
  "default_labels": [
    "agent-ready",
    "needs-triage"
  ]
}
```

---

## Usage Examples

### 1. Authenticate
Provide a GitHub token via environment variable or use authenticated `gh`:
```bash
export GITHUB_TOKEN="ghp_yourPersonalAccessTokenHere"
```
Required scopes: `repo`, `project`, `read:project`.

### 2. Create a Ticket
```bash
python3 scripts/github_project_sync/project_sync.py create \
  --title "[Player] Implement auto-pause on spacebar" \
  --status "Ready for Agent"
```

With custom body file:
```bash
python3 scripts/github_project_sync/project_sync.py create \
  --title "[Importer] Fix UTF-8 encoding issue" \
  --body-file my_task.md \
  --status "Ready for Agent"
```

### 3. List Tickets in "Ready for Agent" Column
```bash
python3 scripts/github_project_sync/project_sync.py list --status "Ready for Agent"
```

### 4. Move Ticket to "In Progress"
```bash
python3 scripts/github_project_sync/project_sync.py update-status --issue 42 --status "In Progress"
```

### 5. Move Ticket to "Review" or "Done"
```bash
python3 scripts/github_project_sync/project_sync.py update-status --issue 42 --status "Review"
python3 scripts/github_project_sync/project_sync.py update-status --issue 42 --status "Done"
```

### 6. Inspect Board Metadata & Field Options
```bash
python3 scripts/github_project_sync/project_sync.py board-info
```
