#!/usr/bin/env python3
"""
GitHub Project (v2) & Issue Synchronization Tool for Antigravity Agents.

Supports:
- Creating standardized agent tickets and automatically adding them to GitHub Projects v2
- Fetching tickets filtered by column (e.g. 'Ready for Agent', 'In Progress')
- Updating project item status / columns when work starts, transitions to review, or finishes
- Works with GitHub CLI (`gh`) or directly with GITHUB_TOKEN / GH_TOKEN using standard library Python (3.8+).
"""

import argparse
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional, Tuple


CONFIG_PATH = os.path.join(os.path.dirname(__file__), "..", "..", ".github", "project_config.json")


def load_config() -> Dict[str, Any]:
    norm_path = os.path.abspath(CONFIG_PATH)
    if os.path.exists(norm_path):
        try:
            with open(norm_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {
        "repository": "joaoflux/20x20-Suite",
        "project_owner": "joaoflux",
        "project_owner_type": "user",
        "project_number": 3,
        "default_status": "Ready for Agent",
        "columns": ["Backlog", "Ready for Agent", "In Progress", "Review", "Done"],
        "default_labels": ["agent-ready", "needs-triage"],
    }


def get_auth_token() -> Optional[str]:
    """Retrieve auth token from environment, .env file, or gh cli if available."""
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if token:
        return token.strip()
    
    # Try reading from .env at project root
    env_file = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".env"))
    if os.path.exists(env_file):
        try:
            with open(env_file, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line.startswith("#") or not line:
                        continue
                    if line.startswith("export "):
                        line = line[7:].strip()
                    if "=" in line:
                        k, v = line.split("=", 1)
                        k = k.strip()
                        v = v.strip().strip("'\"")
                        if k in ("GITHUB_TOKEN", "GH_TOKEN") and v:
                            return v
        except Exception:
            pass

    # Try fetching token via `gh auth token`
    try:
        res = subprocess.run(["gh", "auth", "token"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, check=False)
        if res.returncode == 0 and res.stdout.strip():
            return res.stdout.strip()
    except FileNotFoundError:
        pass
    return None


def run_gh_command(args: List[str]) -> Tuple[int, str, str]:
    """Run a `gh` command if available."""
    try:
        p = subprocess.run(["gh"] + args, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        return p.returncode, p.stdout, p.stderr
    except FileNotFoundError:
        return 127, "", "gh command not found"


class GitHubClient:
    """GitHub API client supporting both GraphQL (v4) and REST (v3)."""

    def __init__(self, token: Optional[str] = None):
        self.token = token or get_auth_token()
        self.rest_base = "https://api.github.com"
        self.graphql_endpoint = "https://api.github.com/graphql"

    def _headers(self) -> Dict[str, str]:
        headers = {
            "Accept": "application/vnd.github.v3+json",
            "User-Agent": "Antigravity-DevSecOps-Sync/1.0",
        }
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers

    def graphql(self, query: str, variables: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Execute a GraphQL query/mutation using API token or gh cli fallback."""
        if not self.token:
            # Fallback to `gh api graphql`
            args = ["api", "graphql", "-f", f"query={query}"]
            if variables:
                for k, v in variables.items():
                    if isinstance(v, (int, bool)):
                        args.extend(["-F", f"{k}={v}"])
                    else:
                        args.extend(["-f", f"{k}={v}"])
            code, stdout, stderr = run_gh_command(args)
            if code != 0:
                raise RuntimeError(f"GraphQL request failed (gh cli error): {stderr.strip() or stdout.strip()}")
            return json.loads(stdout)

        payload = json.dumps({"query": query, "variables": variables or {}}).encode("utf-8")
        req = urllib.request.Request(self.graphql_endpoint, data=payload, headers=self._headers(), method="POST")
        try:
            with urllib.request.urlopen(req) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                if "errors" in data:
                    raise RuntimeError(f"GraphQL error: {json.dumps(data['errors'], indent=2)}")
                return data.get("data", {})
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8")
            raise RuntimeError(f"HTTP Error {e.code}: {err_body}")

    def rest_get(self, path: str) -> Any:
        if not self.token:
            code, stdout, stderr = run_gh_command(["api", path])
            if code != 0:
                raise RuntimeError(f"REST GET {path} failed: {stderr.strip() or stdout.strip()}")
            return json.loads(stdout)

        url = f"{self.rest_base}/{path.lstrip('/')}"
        req = urllib.request.Request(url, headers=self._headers(), method="GET")
        try:
            with urllib.request.urlopen(req) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            raise RuntimeError(f"HTTP Error {e.code}: {e.read().decode('utf-8')}")

    def rest_post(self, path: str, data: Dict[str, Any]) -> Any:
        if not self.token:
            payload_str = json.dumps(data)
            code, stdout, stderr = run_gh_command(["api", path, "--input", "-"])
            # Or use gh api with JSON fields
            # For simplicity, pipe payload via gh api
            try:
                p = subprocess.run(["gh", "api", path, "--input", "-"], input=payload_str, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
                if p.returncode != 0:
                    raise RuntimeError(f"REST POST {path} failed: {p.stderr.strip() or p.stdout.strip()}")
                return json.loads(p.stdout)
            except FileNotFoundError:
                raise RuntimeError("No token provided and gh cli is not installed.")

        url = f"{self.rest_base}/{path.lstrip('/')}"
        payload = json.dumps(data).encode("utf-8")
        req = urllib.request.Request(url, data=payload, headers=self._headers(), method="POST")
        try:
            with urllib.request.urlopen(req) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            raise RuntimeError(f"HTTP Error {e.code}: {e.read().decode('utf-8')}")


class GitHubProjectManager:
    """Manages GitHub Issues and Project v2 items."""

    def __init__(self, client: GitHubClient, repo: str, owner: str, owner_type: str, project_number: int):
        self.client = client
        self.repo = repo
        self.owner = owner
        self.owner_type = owner_type.lower()
        self.project_number = int(project_number)
        self._project_details = None

    def get_project_metadata(self) -> Dict[str, Any]:
        """Fetch Project v2 ID and Status field metadata (field ID, option IDs)."""
        if self._project_details:
            return self._project_details

        is_user = self.owner_type == "user"
        owner_query = "user(login: $owner)" if is_user else "organization(login: $owner)"
        query = f"""
        query GetProject($owner: String!, $number: Int!) {{
          {owner_query} {{
            projectV2(number: $number) {{
              id
              title
              fields(first: 30) {{
                nodes {{
                  ... on ProjectV2SingleSelectField {{
                    id
                    name
                    options {{
                      id
                      name
                    }}
                  }}
                  ... on ProjectV2Field {{
                    id
                    name
                  }}
                }}
              }}
            }}
          }}
        }}
        """
        data = self.client.graphql(query, {"owner": self.owner, "number": self.project_number})
        owner_data = data.get("user") or data.get("organization")
        if not owner_data or not owner_data.get("projectV2"):
            raise RuntimeError(f"GitHub Project #{self.project_number} not found for {self.owner_type} '{self.owner}'.")

        proj = owner_data["projectV2"]
        status_field = None
        status_options = {}

        for field in proj.get("fields", {}).get("nodes", []):
            if field and field.get("name") == "Status" and "options" in field:
                status_field = field
                for opt in field.get("options", []):
                    status_options[opt["name"].lower()] = opt["id"]
                    status_options[opt["name"]] = opt["id"]
                break

        self._project_details = {
            "id": proj["id"],
            "title": proj.get("title", ""),
            "status_field_id": status_field["id"] if status_field else None,
            "status_options": status_options,
        }
        return self._project_details

    def create_issue(self, title: str, body: str, labels: Optional[List[str]] = None) -> Dict[str, Any]:
        """Create an issue in the target repository."""
        repo_owner, repo_name = self.repo.split("/")
        endpoint = f"/repos/{repo_owner}/{repo_name}/issues"
        data = {
            "title": title,
            "body": body,
            "labels": labels or ["agent-ready", "needs-triage"],
        }
        try:
            res = self.client.rest_post(endpoint, data)
            return res
        except Exception as e:
            # Fallback if repository hasn't been renamed on GitHub yet
            if "Not Found" in str(e) or "404" in str(e):
                alt_repo = "PK-Tools" if "20x20-Suite" in repo_name else "20x20-Suite"
                alt_endpoint = f"/repos/{repo_owner}/{alt_repo}/issues"
                print(f"Repository {self.repo} not found, trying fallback {repo_owner}/{alt_repo}...")
                return self.client.rest_post(alt_endpoint, data)
            raise e

    def add_issue_to_project(self, issue_node_id: str) -> str:
        """Add an issue node ID to the Project v2 board and return the project item ID."""
        meta = self.get_project_metadata()
        query = """
        mutation AddProjectItem($projectId: ID!, $contentId: ID!) {
          addProjectV2ItemById(input: {projectId: $projectId, contentId: $contentId}) {
            item {
              id
            }
          }
        }
        """
        data = self.client.graphql(query, {"projectId": meta["id"], "contentId": issue_node_id})
        item_id = data["addProjectV2ItemById"]["item"]["id"]
        return item_id

    def set_item_status(self, item_id: str, status_name: str) -> None:
        """Set the single-select Status field of a project item."""
        meta = self.get_project_metadata()
        if not meta["status_field_id"]:
            raise RuntimeError("Project does not have a single-select 'Status' field.")

        opt_id = meta["status_options"].get(status_name) or meta["status_options"].get(status_name.lower())
        if not opt_id:
            available = list(meta["status_options"].keys())
            raise ValueError(f"Status '{status_name}' not found. Available options: {available}")

        query = """
        mutation UpdateStatus($projectId: ID!, $itemId: ID!, $fieldId: ID!, $optionId: String!) {
          updateProjectV2ItemFieldValue(
            input: {
              projectId: $projectId
              itemId: $itemId
              fieldId: $fieldId
              value: { singleSelectOptionId: $optionId }
            }
          ) {
            projectV2Item {
              id
            }
          }
        }
        """
        self.client.graphql(
            query,
            {
                "projectId": meta["id"],
                "itemId": item_id,
                "fieldId": meta["status_field_id"],
                "optionId": opt_id,
            },
        )

    def list_project_items(self, status_filter: Optional[str] = None) -> List[Dict[str, Any]]:
        """List items from the Project v2 board."""
        is_user = self.owner_type == "user"
        owner_query = "user(login: $owner)" if is_user else "organization(login: $owner)"
        query = f"""
        query ListProjectItems($owner: String!, $number: Int!) {{
          {owner_query} {{
            projectV2(number: $number) {{
              items(first: 100) {{
                nodes {{
                  id
                  fieldValueByName(name: "Status") {{
                    ... on ProjectV2ItemFieldSingleSelectValue {{
                      name
                    }}
                  }}
                  content {{
                    ... on Issue {{
                      id
                      number
                      title
                      url
                      state
                      labels(first: 10) {{
                        nodes {{
                          name
                        }}
                      }}
                    }}
                    ... on PullRequest {{
                      id
                      number
                      title
                      url
                      state
                    }}
                  }}
                }}
              }}
            }}
          }}
        }}
        """
        data = self.client.graphql(query, {"owner": self.owner, "number": self.project_number})
        owner_data = data.get("user") or data.get("organization")
        if not owner_data or not owner_data.get("projectV2"):
            return []

        raw_items = owner_data["projectV2"]["items"]["nodes"]
        items = []
        for it in raw_items:
            content = it.get("content") or {}
            status_obj = it.get("fieldValueByName") or {}
            status = status_obj.get("name", "Unknown") if isinstance(status_obj, dict) else "Unknown"

            if status_filter and status.lower() != status_filter.lower():
                continue

            labels = [lbl["name"] for lbl in content.get("labels", {}).get("nodes", [])] if "labels" in content else []

            items.append({
                "item_id": it["id"],
                "number": content.get("number"),
                "title": content.get("title", "No Title"),
                "url": content.get("url"),
                "state": content.get("state"),
                "status": status,
                "labels": labels,
            })
        return items

    def find_project_item_by_issue_number(self, issue_number: int) -> Optional[Dict[str, Any]]:
        """Find the Project v2 item entry for a specific issue number."""
        items = self.list_project_items()
        for it in items:
            if it.get("number") == issue_number:
                return it
        return None


def cmd_create(mgr: GitHubProjectManager, args: argparse.Namespace) -> None:
    # Validate title schema
    if not re.match(r"^\[.+\]\s+.+", args.title):
        print("Warning: Title does not conform to '[Scope] Brief summary' schema. Recommended format: '[Scope] Summary'", file=sys.stderr)

    body = args.body
    if args.body_file:
        with open(args.body_file, "r", encoding="utf-8") as f:
            body = f.read()

    if not body:
        body = f"""## Context & Motivation\n{args.title}\n\n## Affected Files/Modules\n- (To be determined)\n\n## Acceptance Criteria\n- [ ] Initial requirements satisfied\n- [ ] Verification passed\n\n## Implementation Plan\n1. Analyze requirements\n2. Implement changes\n3. Verify\n\n## Status / Metadata\n- **Status**: {args.status}\n"""

    labels = [lbl.strip() for lbl in args.labels.split(",") if lbl.strip()]

    print(f"Creating issue in {mgr.repo}...")
    issue = mgr.create_issue(args.title, body, labels)
    issue_num = issue["number"]
    issue_node_id = issue["node_id"]
    issue_url = issue["html_url"]

    print(f"Created Issue #{issue_num}: {issue_url}")
    print(f"Adding Issue #{issue_num} to Project #{mgr.project_number}...")

    item_id = mgr.add_issue_to_project(issue_node_id)
    if args.status:
        mgr.set_item_status(item_id, args.status)
        print(f"Status set to '{args.status}'")

    out = {
        "issue_number": issue_num,
        "issue_url": issue_url,
        "project_item_id": item_id,
        "status": args.status,
    }
    if args.json:
        print(json.dumps(out, indent=2))
    else:
        print(f"Success! Issue #{issue_num} is now active in project board under '{args.status}'.")


def cmd_list(mgr: GitHubProjectManager, args: argparse.Namespace) -> None:
    items = mgr.list_project_items(status_filter=args.status)
    if args.json:
        print(json.dumps(items, indent=2))
        return

    if not items:
        filter_msg = f" with status '{args.status}'" if args.status else ""
        print(f"No items found in Project #{mgr.project_number}{filter_msg}.")
        return

    print(f"\nGitHub Project #{mgr.project_number} Items ({len(items)} found):")
    print(f"{'#':<6} {'Status':<18} {'Title':<45} {'URL'}")
    print("-" * 100)
    for it in items:
        num_str = f"#{it['number']}" if it.get("number") else "-"
        title = it.get("title", "")[:42] + "..." if len(it.get("title", "")) > 45 else it.get("title", "")
        print(f"{num_str:<6} {it.get('status', 'Unknown'):<18} {title:<45} {it.get('url', '')}")


def cmd_update_status(mgr: GitHubProjectManager, args: argparse.Namespace) -> None:
    item_id = args.item_id
    if not item_id:
        if not args.issue:
            raise ValueError("Either --issue <number> or --item-id <id> must be specified.")
        print(f"Searching for project item for Issue #{args.issue}...")
        item = mgr.find_project_item_by_issue_number(args.issue)
        if not item:
            raise RuntimeError(f"Could not find Issue #{args.issue} in Project #{mgr.project_number}.")
        item_id = item["item_id"]

    mgr.set_item_status(item_id, args.status)
    print(f"Updated item {item_id} (Issue #{args.issue or 'unknown'}) status to '{args.status}'.")


def cmd_board_info(mgr: GitHubProjectManager, args: argparse.Namespace) -> None:
    meta = mgr.get_project_metadata()
    if args.json:
        print(json.dumps(meta, indent=2))
    else:
        print(f"Project Title: {meta.get('title')}")
        print(f"Project ID: {meta.get('id')}")
        print(f"Status Field ID: {meta.get('status_field_id')}")
        print("Available Status Options:")
        for opt_name, opt_id in meta.get("status_options", {}).items():
            print(f"  - {opt_name} (ID: {opt_id})")


def main():
    config = load_config()
    parser = argparse.ArgumentParser(description="Antigravity GitHub Project & Issue Sync CLI")
    parser.add_argument("--repo", default=os.environ.get("GITHUB_REPOSITORY", config.get("repository", "joaoflux/PK-Tools")), help="Repository (e.g. joaoflux/PK-Tools)")
    parser.add_argument("--owner", default=os.environ.get("GITHUB_PROJECT_OWNER", config.get("project_owner", "joaoflux")), help="Project owner (user or org)")
    parser.add_argument("--owner-type", default=config.get("project_owner_type", "user"), choices=["user", "org", "organization"], help="Owner type (user/org)")
    parser.add_argument("--project-number", type=int, default=int(os.environ.get("GITHUB_PROJECT_NUMBER", config.get("project_number", 1))), help="Project (v2) number")
    parser.add_argument("--token", default=None, help="GitHub Personal Access Token (or GITHUB_TOKEN env var)")
    parser.add_argument("--json", action="store_true", help="Output raw JSON")

    subparsers = parser.add_subparsers(dest="command", required=True)

    # create
    p_create = subparsers.add_parser("create", help="Create issue and add to project board")
    p_create.add_argument("--title", required=True, help="Issue title: '[Scope] Summary'")
    p_create.add_argument("--body", default="", help="Issue markdown body")
    p_create.add_argument("--body-file", help="Path to markdown file for issue body")
    p_create.add_argument("--status", default=config.get("default_status", "Ready for Agent"), help="Initial status column")
    p_create.add_argument("--labels", default=",".join(config.get("default_labels", ["agent-ready", "needs-triage"])), help="Comma-separated labels")

    # list
    p_list = subparsers.add_parser("list", help="List project items")
    p_list.add_argument("--status", help="Filter by status column (e.g. 'Ready for Agent')")

    # update-status
    p_update = subparsers.add_parser("update-status", help="Update item status")
    p_update.add_argument("--issue", type=int, help="Issue number")
    p_update.add_argument("--item-id", help="Project item ID")
    p_update.add_argument("--status", required=True, help="New status column (e.g. 'In Progress', 'Done')")

    # board-info
    subparsers.add_parser("board-info", help="Display project board metadata and columns")

    args = parser.parse_args()

    client = GitHubClient(token=args.token)
    mgr = GitHubProjectManager(
        client=client,
        repo=args.repo,
        owner=args.owner,
        owner_type=args.owner_type,
        project_number=args.project_number,
    )

    try:
        if args.command == "create":
            cmd_create(mgr, args)
        elif args.command == "list":
            cmd_list(mgr, args)
        elif args.command == "update-status":
            cmd_update_status(mgr, args)
        elif args.command == "board-info":
            cmd_board_info(mgr, args)
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
