---
name: kitchenpulse-operations
description: Use when changing KitchenPulse tickets, SLA rules, dispatch workflows, audit history, demo fixtures, or related documentation.
---

# KitchenPulse operations

Before changing ticket or dispatch behavior, read the repository's [`skill.md`](../../../skill.md) for the current domain rules and [`agent.md`](../../../agent.md) for contributor workflow.

## Procedure

1. Trace the relevant route and UI call site; the backend in `backend/app.py` owns validation, priority, deadlines, and persisted audit history.
2. Keep shared outlet, equipment, priority, and status values aligned between backend validation, frontend controls, fixtures, and docs.
3. Preserve chronological UTC ISO-8601 log ordering and the initial `Open` audit event.
4. Use `.agents/skills/kitchenpulse-testing/SKILL.md` when validating a behavior change; add or adjust focused tests in `backend/test_app.py`, then run `python -m unittest -v` from `backend`.
5. Run `npm run build` from `frontend` after UI changes.
6. Update `docs/features.md` for product behavior, `docs/api.md` for contract changes, `skill.md` for domain-rule changes, and `log.md` for meaningful work.

Do not describe calculated SLA badges as outbound alerts or automatic state transitions; this MVP has no scheduled escalation worker.
