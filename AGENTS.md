# Partwise agent instructions

Read [HANDOFF.md](HANDOFF.md) before beginning work. It records the current branch, architecture, exact test commands, release/deployment state, limitations, and next steps.

- Start new work from current main on a separate review branch; do not merge into main unless the owner explicitly authorizes it. The December mobile review branch is retained as history.
- Preserve user designs, working behavior, license notices and existing theme. Make modifications that address real user needs or verified problems.
- Use the owner's requested cloud sandbox. Do not use paid or external AI services or the owner's personal model/API tokens for development unless separately authorized.
- Test the actual entry point and affected workflow on appropriate phone, landscape, tablet and desktop viewports; verify interactions, not just page load. Real device behavior is distinct from an emulator.
- Capture actual before/after views when UI changes: red for rejected, green for verified, amber for pending. Do not mark unverified work green.
- Never connect to or operate fabrication equipment during automated testing. Do not include private customer data, credentials or browser storage in the repository.
- Update `HANDOFF.md`, commit and push all relevant source, test fixtures and docs, verify the remote branch, and clearly identify any remaining blocker. Do not leave the next developer dependent on chat history.
