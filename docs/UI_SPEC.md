# UI Spec

## Application Shell

The top bar shows the workspace name, active connection profile, and save state. The native application menu exposes File actions for Import, Export, and Settings; standard Edit/View/Window behavior; and Help actions for About, update checks, documentation, and release notes. About opens an accessible dialog with installed version metadata and release/download links. Transient notices and a persistent security warning appear below the top bar when needed. The sidebar switches between Editor, Import, Environments, Export, and Settings. Settings exposes System, Light, and Dark appearance; focus states remain visible in every palette.

## Import

First launch offers **New request**, **Import API**, and **Try example**. The example is an offline simulation and does not save or send a request.

Open a file, fetch an HTTP(S) URL, or paste a document/cURL command. Import review shows the destination and detected request count; operations can be selected individually or by range. Advanced options contain the Postman v3 folder picker, source variables, and grouping. Import Doctor surfaces non-destructive warnings. Use the collection actions menu to update OpenAPI schemas while keeping saved request data.

## Editor

- Collection and folder labels select; disclosure arrows expand or collapse. Search opens matching branches temporarily without changing the prior expansion state. Row actions retain rename, duplicate/delete and, for collections, schema update.
- The editor shows method, URL, Send, name, and the Params, Auth, Headers, and Body tabs. Request actions contain move and copy as cURL.
- Body modes are None, JSON, Text, Form data, and URL encoded. Form data uses accessible text/file rows with Choose, Replace, Clear, media-type, enabled, and remove controls; duplicate field names are allowed.
- File rows show a clear re-selection state after restart/import/restore, and the editor explains that Specfold generates the multipart boundary automatically.
- One destination summary shows the resolved address, source, and current Auth, or the settings required to send. Credential values are masked in the address preview and its copy action. An absolute URL does not need a separate base URL.
- The response panel shows the latest attempt, including local validation and transport failures. History is explicitly selected. Response-value actions use the selected response and require its original environment to be active.
- On first open without a saved preference, Specfold asks whether sensitive Auth responses should open masked or original. They stay masked until the user chooses. **Settings → Appearance → Sensitive response display** changes the saved choice. The user can still switch views per response. Ordinary Copy masks credentials; **Copy original** requires confirmation.
- A horizontal separator resizes the panes. Unless manually resized, the response gets additional room after Send; double-click resets to this adaptive default.
- Collection base URL remains editable with or without a selected request.
- Selecting a folder exposes its optional base URL, inherited parent/collection hint, and subtree override behavior.
- A folder may reference an environment secret as its access-token variable. Child folders inherit the nearest reference; bearer auth shows **Use folder token** when one is available.
- **Do not inherit auth** disables automatic collection Bearer for this request only. Explicit headers are not changed. **Open token request** opens the known issuer without sending anything.
- JSON response assignment can save a field as the current folder's access token, creating or updating the folder-specific secret variable in the active environment.

## Environments

Every workspace starts with a renameable `Specfold` connection profile (environment). Users can add, select, rename, and remove profiles, but cannot delete the final one. A profile carries a base URL and variables; switching it never edits collection or folder overrides. Variables support enabled and secret flags.

## Export

Users choose OpenAPI YAML, OpenAPI JSON, Collection JSON, Postman v2.1, or `.http`; scope folders only for OpenAPI; configure OpenAPI examples/components/fidelity; inspect secret/structure warnings; preview/copy output; and save through a native dialog.

## Settings And Data Management

Export backup, Restore backup, and Delete all data are grouped together. Export warns that readable secrets are included. Restore confirms replacement and reports the local safety-copy path. Delete requires a warning plus exact `DELETE ALL` text. Request timeout, response cap, insecure TLS, workspace name, and new-workspace actions remain on the same screen. Settings uses a wider content column up to 960 px and falls back to one fluid column on narrow windows.

## AI Connections (source preview)

Settings reveals AI options only after **Enable AI connections**. JSON/Codex TOML configuration can be copied, inspected and tested; readiness and last connection are shown. **Review changes** appears in the top bar only for pending proposals. Its keyboard-accessible dialog displays route, counts, warnings and token references; stale proposals require **Refresh preview** before Apply. Cancel rejects the proposal; closing retains it for later review.

Request execution requires a separate setting. Choose native consent per request or select collection/requests for a 15-minute / 20-send session with environment and destination confirmation, remaining count and **Stop session**. Documentation uses **Preview documentation draft** before native export, marks untested operations and warns that returned data is untrusted and masking heuristic. No automatic publication or model download occurs.

## Responsive Gate

Desktop layouts must avoid horizontal viewport overflow. Release QA checks at least 1100x720, 1366x768, and 1920x1080. At the default split after Send, the first three lines of a masked Auth response should be readable without scrolling in Light, Dark, and System appearance.
Multipart rows switch to a stacked card layout instead of forcing horizontal viewport overflow.
