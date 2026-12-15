# Specfold 1.15.0

## Getting started

- **Start with a request, an import, or an offline example.** A clean workspace offers all three. The example simulates a response without sending a request or saving data.
- **Review what will import and where.** See the detected format, request count when available, and destination. Advanced grouping, source variables, and Postman folder options are available without crowding the default flow.
- **Find the controls you need.** The sidebar has visible labels. Collection names select; arrows expand or collapse. Menus contain actions such as moving requests and refreshing OpenAPI schemas, and Settings offers section shortcuts.

## Request and response workflow

- The editor shows one summary of the destination, route source and authentication. Absolute URLs do not require a separate base URL. You can opt a request out of automatic collection authentication without changing explicit headers. Opening a saved token request does not send it.
- A fresh response gets more space unless you manually resized the split. The panel shows the latest attempt, including errors, instead of leaving an old success in place. Saving a value from history uses the selected response and requires its original environment.
- cURL imports respect the selected collection destination. Safe re-import preserves the selected request where possible and does not delete existing requests.

## Sensitive response display

- On first open without a saved preference, choose **Keep responses masked** or **Show original responses**. Responses stay masked until you choose. Change the default in **Settings → Appearance** or switch views on an individual response.
- The destination preview and standard response copy mask detected credentials. **Copy original** is a separate, confirmed action. The display preference does not change network behavior, automatic Bearer scope or approval requirements for MCP and guided testing.

## Verification and upgrade

The Windows Electron regression suite covers first launch, preference persistence after reopening, import, latest-attempt recovery and readable Auth responses across three window sizes and the Light, Dark and System settings. The release workflow packages Windows, macOS and Linux, verifies the SHA-256 manifest and runs the Windows installer lifecycle in both scopes. Human usability testing is separate from these automated checks.

Close Specfold and keep a complete backup and a closed-app workspace snapshot before upgrading. Workspace and backup format versions are unchanged. Windows packages remain unsigned, macOS packages are not notarized, and updates are downloaded manually. See the [download list and checksum instructions](https://github.com/gatewaylabsnet/specfold/blob/v1.15.0/README.md#download-v1150).
