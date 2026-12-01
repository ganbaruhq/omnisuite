# Project guide

This repository provides shared UI and calendar packages. See `README.md` for package ownership, development commands, verification and release steps.

Before project-file operations, follow `~/.agents/jetbrains-ide.md` and use JetBrains IDE MCP. Use the shell for Git, package-manager commands, builds and tests. Filesystem fallback requires explicit user authorization.

Preserve existing changes. For source changes, run relevant package checks; `pnpm run check` runs workspace checks including browser tests. Add a changeset to PRs that change published packages.

Read `docs/agents/issue-tracker.md` before working with YouTrack issues or GitHub PRs. Read `docs/agents/domain.md` before changing domain behavior.
