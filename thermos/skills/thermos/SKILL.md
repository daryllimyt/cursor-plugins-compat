---
name: thermos
description: "Launch both thermo-nuclear review subagents in parallel, then synthesize their findings. Use for thermos, double thermo review, or combined bug/security and code-quality branch audits."
---

# Thermos

Run the two thermo review passes as async background subagents in parallel, then synthesize their results.

## Workflow

1. Determine the review scope from the user request, PR, current branch, or relevant changed files.
2. Gather the diff and any file/context excerpts needed for reviewers to evaluate the change without guessing.
3. Launch both reviewers in parallel using the host's supported subagent mechanism:
   - Prefer the bundled `thermo-nuclear-review-subagent` and `thermo-nuclear-code-quality-review-subagent` agent types when the host exposes them.
   - Otherwise launch two general-purpose subagents and explicitly instruct one to load the bundled `thermo-nuclear-review` skill and the other to load the bundled `thermo-nuclear-code-quality-review` skill.
4. Pass each subagent the same scoped diff/file context and ask it to return prioritized findings with file references and evidence.
5. After both finish, synthesize the results with findings first, deduplicated across reviewers. Weight overlapping findings more heavily, resolve disagreements with your own judgment, and keep summaries brief.

If individual background summaries are already visible to the user, do not restate them wholesale. Surface the unified verdict, the highest-signal findings, and any remaining uncertainty.
