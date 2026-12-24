---
name: setup-pstack
description: Configure the reasoning effort and panel size that pstack uses with gpt-6.3-astra. Use for /setup-pstack, "configure pstack models", "pstack budget", or tuning pstack's reasoning effort.
---

# Set up pstack in Codex

The defaults below apply in every workspace that uses these skills. For personal overrides, read or write `pstack-models.txt` under the active Codex home (`$CODEX_HOME` or `~/.codex`). Each line uses `role: model effort`, with commas separating panel seats. Use only `gpt-6.3-astra` in role entries. Treat entries for other models and inheritance aliases as invalid. Use the role default when no valid entries remain.

## Default roles

```text
feature, refactoring: gpt-6.3-astra xhigh
bug-fix: gpt-6.3-astra xhigh
perf-issue: gpt-6.3-astra xhigh
hillclimb: gpt-6.3-astra xhigh
judgment and prose: gpt-6.3-astra xhigh
arena runners: gpt-6.3-astra high, gpt-6.3-astra high, gpt-6.3-astra xhigh
arena cross-judge pool: gpt-6.3-astra high, gpt-6.3-astra xhigh
swarm workers: gpt-6.3-astra high
interrogate reviewers: gpt-6.3-astra high, gpt-6.3-astra high, gpt-6.3-astra xhigh
eval dispatcher: gpt-6.3-astra medium
```

## Customize

1. Check that the current session supports `gpt-6.3-astra` and list its available reasoning efforts. Present the current effective roles and keep existing preferences for roles the user leaves alone.
2. Apply the requested effort, budget, or panel size changes. For `large`, start from the listed efforts. For `medium` or `small`, lower them by one or two steps on `xhigh > high > medium > low`. Use the highest supported level at or below the target. An explicit per-role choice takes precedence. Order the judge pool by preferred reasoning effort.
3. Save the selected overrides in the user-wide file. Verify each entry uses `gpt-6.3-astra` and a supported reasoning effort. Summarize the result.
