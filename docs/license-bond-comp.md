# License, bond, workers' comp

On the contractor page (`/contractors/:id`), the license line is now three checks from the state board's own county lists (`docs/cslb-licenses.md`):

| Check | What we read | Shown as fine when | Worth asking when |
|---|---|---|---|
| License | Status, expiry, classes | Active on the list | Not active, or renews within 90 days |
| Bond | The surety on the license | A surety is named | None on the list |
| Workers' comp | Coverage type, insurer, policy end | Insured and current, or self-insured | Exempt (no employees on the license), or the policy has ended or ends within 90 days |

Anything worth asking comes with a short message they can copy and send ("Will anyone besides you work on my home? If so, who covers them if they're hurt?"). No license matched means all three read as not checked, never as fine.

**The bond is small, and we say so.** California's minimum contractor's bond has been $25,000 since January 2023 (Business and Professions Code §7071.6). That's small next to a remodel, so the line says it's no reason to pay ahead of the work.

**What we don't say.**
- "Verified", "vetted" or "in good standing". The county lists don't carry complaints or discipline, and the card links to the board's page, which does.
- That the homeowner is legally liable for an uninsured worker. For an exempt license, we say to ask who covers anyone else on the job and to check their homeowner's insurance.

A test keeps these words out.

**Code:**
- `src/lib/stateChecks.ts` (pure, tested in `stateChecks.test.ts`)
- `src/components/contractor/LicenseChecks.tsx`
- `useStateLicense` now also loads `bond_company`, `wc_company` and `wc_expires`, which `import-cslb-bulk` already stores.

**Events:** `license_check_seen` (with the number of asks) and `license_ask_copied` (which check). The metric this should move is homeowners sending a contractor a real question before they hire.

**Next:**
- Show the three checks on the `/find` and house-page cards. Today those cards show only the license line.
- Check whether the license class covers the job (for example, roofing work under a painting license).
- Put the checks on the quote result once a quote names a license number.
