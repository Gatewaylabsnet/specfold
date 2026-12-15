# Changelog

## 1.15.0

- Distinguish the latest request attempt from history and save the value from the selected response only in its source environment.
- Respect the chosen cURL import destination and keep the selected request after a safe re-import.
- Show one masked destination and Auth summary. Keep response content visible sooner after Send and let individual requests opt out of automatic collection auth.
- Simplify first launch and import review, reveal collection actions on demand, and add navigation within Settings.
- Choose on first open whether sensitive responses show a masked or original view. Specfold remembers the choice without changing clipboard safety.

See the [release notes](docs/RELEASE_NOTES_v1.15.0.md) for the updated workflows and upgrade guidance.

## 1.14.0

- Open the response above the token and variable controls after sending an Auth request. Hide detected sensitive values until revealed.
- Automatically store supported Bearer access tokens as encrypted secrets for the active environment. Reuse them on eligible same-origin manual requests within the collection while preserving explicit request and folder auth.
- Add a per-collection opt-out in Auth. Automatic reuse does not follow redirects or bypass TLS validation, and is not inherited by MCP or guided tests.

See the [release notes](docs/RELEASE_NOTES_v1.14.0.md) for compatibility and upgrade guidance.

## 1.13.0

- Refresh selected existing OpenAPI schemas and source examples without replacing saved request data. Review shared schema impacts before applying.
- Preview explicit body and HTTP header edits through MCP, for one request or an atomic batch. An optional source schema refresh can use the same plan.
- Require matching workspace revisions and desktop approval for these changes. Do not run requests or obtain a JWT during preview or apply.
- Block editor saves that could overwrite credentials while the existing encrypted values cannot be unlocked.

See the [release notes](docs/RELEASE_NOTES_v1.13.0.md) for upgrade guidance and supported inputs.

## 1.12.1

- Recover a workspace or agent plan-state lock after its owner process is confirmed gone. Keep the original lock bytes in a sibling archive before acquiring a fresh lease.
- Leave live, inaccessible, malformed and ambiguous leases in place. Concurrent recovery cannot take a replacement writer's lease.
- Distinguish a busy workspace from a profile that cannot be accessed. Workspace, settings and backup formats are unchanged.

## 1.12.0

- Reviewed folder/collection token binding, contextual guided setup, quieter advanced details and honest MCP helper-versus-client status.
- Saved request-selection scenarios, fresh preview/consent for every run, and opt-in content-free run summaries/comparison.
- Seeded local synthetic JSON body drafts with explicit apply, sensitive-field omission and unchanged guided input-provenance checks.
- Bounded no-code exists/type/range/primitive-equality response rules; no scripts, string constants or secret values in result history.
- Supported-subset OpenAPI contract differences in safe re-import preview, including explicit uncertainty and non-destructive merge behavior.
- Settings saves occur outside React state updaters; stale acknowledgements cannot overwrite a newer explicit permission preference.
- Windows atomic settings replacement tolerates short EPERM/EBUSY locks with bounded retries; persistent denial still fails without deleting the destination or changing permissions.
- Contract-diff canonicalization preserves real annotation-like property names and literal keys; new optional input constraints are compared with the previous additional-property policy.
- Patch the shipped Electron runtime to 43.8.7 and compatible HTTP/validation dependencies, including current TLS and parser security fixes.
- Windows remains unsigned and retains the existing Specfold application identity. Isolated hosted-runner installer checks protect the user installation. Rollback to 1.11.0 requires the pre-update snapshot. See [release notes](docs/RELEASE_NOTES_v1.12.0.md) for evidence and limitations.

See the [local development and verification plan](docs/LOCAL_TESTING_DEVELOPMENT_PLAN.md) for constraints and deferred Apinizer discovery.

## 1.11.0

- Optional bundled local MCP integration with masked inspection, revision-bound previews, desktop review and separately approved execution.
- Guided Connection → Authentication → Test preview → Results workflow, saved reference-only profiles and masked status/schema reports.
- Generic authentication plus an optional Apinizer issuer preset: fresh token per approved run, no local JWT signing, automatic 401 retry or management-project discovery.
- API-key masking, isolated TLS verification, JWT capture preserving pending editor changes, cancellation/disconnect handling and authenticated expired-plan cleanup.
- SemVer update comparison and matching manifest, lockfile, dependency and tag gates; synthetic legacy-data upgrade/backup/restore coverage.

See [release notes](docs/RELEASE_NOTES_v1.11.0.md) for installation, validation and scope. Earlier unpublished 1.10.0/dev.1 candidates are superseded; old dev.1 binaries need a one-time manual stable download.

## Earlier published releases

See [1.9.4](docs/RELEASE_NOTES_v1.9.4.md) and versioned release notes in docs.
