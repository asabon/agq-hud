---
test: npm test
lint: npm run lint
typecheck: npm run typecheck
code:
  - src/**/*.ts
  - test/**/*.ts
  - bin/agq.cjs
wt_cmd: pwsh -NoProfile -File "C:\Users\asabo\.gemini\config\skills\agent-worktree\scripts\wt.ps1"
issue_create: gh issue create
issue_view: gh issue view
pr_create: gh pr create
pr_view: gh pr view
base_branch: main
coderabbit_review: true
---

# agq-hud

- Zero external runtime dependencies (`dependencies` を追加しない)
- `src/` を変更した場合は `npm run typecheck` および `npm run build` を実行して `bin/agq.cjs` を同期する
- 改行コードは LF (`\n`) を使用する
