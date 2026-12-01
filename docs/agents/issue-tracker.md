# Issue tracker

Work is tracked in the YouTrack OmniSuite project (`OS`) through the `youtrack-quanglv` MCP. The source repository and PRs are on GitHub: `ganbaruhq/omnisuite`.

Search `project: OS` and read the issue and its discussion before implementing it. Inspect the issue field schema before creating or updating issues; preserve unrelated fields. Use YouTrack for tickets and specifications, not GitHub Issues. Post comments only when explicitly authorized or required by an invoked skill.

## Pull requests and commits

Use `gh` for GitHub PR operations. Check the repository's actual default branch and branch protection before choosing the PR base.

For work tied to a YouTrack issue, include its full ID in the English Conventional Commit-style PR title, for example:

`feat(calendar): support recurring events (OS-42)`

Write PR descriptions and review comments in Vietnamese. Include the YouTrack issue ID and link in the description. Do not add AI attribution. Do not approve, merge, close or resolve discussions without an explicit request.

End each issue-linked commit message and PR description with one command line per issue, using the desired state:

```text
#OS-42 In Review
```

Verified OS states: `Open`, `In Progress`, `In Review`, `On hold`, `Done`, `Canceled`, `Fixed`. Use `In Review` for work awaiting review and `Done` only when the work is complete and validated. YouTrack's VCS integration must be configured for this GitHub repository and recognize the commit author for automatic transitions; verify the actual issue state and update it if necessary. A PR description alone does not guarantee a VCS transition.

PRs are not an issue intake surface. No triage label mapping is configured; inspect existing YouTrack fields and tags if a triage skill is installed later.
