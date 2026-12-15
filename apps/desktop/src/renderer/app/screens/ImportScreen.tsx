import { Download, FolderPlus, Import, Play } from "lucide-react";
import { useState } from "react";
import { looksLikeCurl } from "@openapi-collection-studio/core";
import type { Collection, GroupingStrategy, ImportOperationSummary, ReimportDiff } from "@openapi-collection-studio/core";
import { SchemaUpdateScreen, type PreviewSchemaUpdate } from "./SchemaUpdateScreen";

export function ImportScreen({
  importText,
  importUrl,
  importVariablesAsEnvironment,
  isFetchingUrl,
  grouping,
  importSummary,
  importWarnings,
  detectedSource,
  collections,
  importTargetCollectionId,
  importDiff,
  importError,
  operations,
  selectedOperationKeys,
  onToggleOperation,
  onSelectAllOperations,
  onTextChange,
  onImportUrlChange,
  onImportTargetChange,
  onFetchUrl,
  onOpenFile,
  onOpenPostmanFolder,
  onPreviewSchemaUpdate,
  schemaCollectionId,
  onCloseSchemaUpdate,
  onGroupingChange,
  onPreview,
  onImport,
  onImportVariablesAsEnvironmentChange,
  postmanFolderPath
}: {
  importText: string;
  importUrl: string;
  importVariablesAsEnvironment: boolean;
  isFetchingUrl: boolean;
  grouping: GroupingStrategy;
  importSummary: string;
  importWarnings: string[];
  detectedSource?: { label?: string; count?: number; collections?: number; issue?: string };
  collections: Collection[];
  importTargetCollectionId: string;
  importDiff?: ReimportDiff;
  importError: string;
  operations: ImportOperationSummary[];
  selectedOperationKeys: Set<string>;
  onToggleOperation(key: string, index: number, shiftKey: boolean): void;
  onSelectAllOperations(selectAll: boolean): void;
  onTextChange(value: string): void;
  onImportUrlChange(value: string): void;
  onImportTargetChange(collectionId: string): void;
  onFetchUrl(): void;
  onOpenFile(): void;
  onOpenPostmanFolder(): void;
  onPreviewSchemaUpdate?: PreviewSchemaUpdate;
  schemaCollectionId?: string;
  onCloseSchemaUpdate?(): void;
  onGroupingChange(value: GroupingStrategy): void;
  onPreview(): void;
  onImport(): void;
  onImportVariablesAsEnvironmentChange(value: boolean): void;
  postmanFolderPath: string;
}) {
  const [schemaUpdate, setSchemaUpdate] = useState(false);
  const hasSource = Boolean(importText.trim() || postmanFolderPath);
  const isCurl = !postmanFolderPath && looksLikeCurl(importText);
  const target = collections.find(({ id }) => id === importTargetCollectionId);
  const reading = hasSource && !postmanFolderPath && !isCurl && !detectedSource;
  const multipleSourceCollections = (detectedSource?.collections ?? 0) > 1;
  const activeOperations = !reading && !detectedSource?.issue && !isCurl && !postmanFolderPath ? operations : [];
  const count = isCurl ? 1 : activeOperations.length ? selectedOperationKeys.size : detectedSource?.count ?? 0;
  const importDisabled =
    !hasSource || reading || Boolean(detectedSource?.issue) || Boolean(multipleSourceCollections && target) ||
    (activeOperations.length > 0 && selectedOperationKeys.size === 0);

  if ((schemaUpdate || schemaCollectionId) && onPreviewSchemaUpdate) {
    return <SchemaUpdateScreen key={schemaCollectionId} collections={collections} initialCollectionId={schemaCollectionId ?? importTargetCollectionId}
      onPreview={onPreviewSchemaUpdate} onBack={schemaCollectionId ? onCloseSchemaUpdate ?? (() => setSchemaUpdate(false)) : () => setSchemaUpdate(false)} />;
  }

  return (
    <section className="import-layout">
      <div className="pane">
        <div className="pane__header">
          <h2>Import</h2>
          <div className="button-row">
            <button className="secondary-button" onClick={onOpenFile} type="button">
              <FolderPlus size={16} />
              Open file
            </button>
            <button className="secondary-button" disabled={!hasSource} onClick={onPreview} type="button">
              <Play size={16} />
              Preview
            </button>
            <button className="primary-button" aria-describedby={hasSource ? "import-destination-summary" : undefined} disabled={importDisabled} onClick={onImport} type="button">
              <Import size={16} />
              {count ? `Import ${count} request${count === 1 ? "" : "s"}` : "Import"}
            </button>
          </div>
        </div>
        {hasSource && <p id="import-destination-summary" className="ops-hint">Destination: {target?.name ?? (isCurl ? "New collection: Imported Requests" : "New collection from source")}</p>}
        {reading && <p role="status" className="ops-hint">Reading the source…</p>}
        <div className="import-url-row">
          <input
            aria-label="Import from URL"
            onChange={(event) => onImportUrlChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && importUrl.trim() && !isFetchingUrl) {
                onFetchUrl();
              }
            }}
            placeholder="https://example.com/openapi.json — fetch a document by URL"
            value={importUrl}
          />
          <button
            className="secondary-button"
            disabled={!importUrl.trim() || isFetchingUrl}
            onClick={onFetchUrl}
            type="button"
          >
            <Download size={16} />
            {isFetchingUrl ? "Fetching..." : "Fetch"}
          </button>
        </div>
        {postmanFolderPath && (
          <div className="status-box import-folder-status">
            Postman v3 folder: {postmanFolderPath}
          </div>
        )}
        <textarea
          aria-label="API specification or collection"
          className="source-textarea"
          onChange={(event) => onTextChange(event.target.value)}
          placeholder="Paste an API specification, collection, HTTP file, or cURL command"
          spellCheck={false}
          value={importText}
        />
      </div>
      <aside className="side-panel">
        <h3>Import review</h3>
        {!hasSource && <p>Open a file, fetch a URL, or paste your API. Specfold recognizes OpenAPI, Postman, Insomnia, HAR, HTTP, and cURL.</p>}
        {hasSource && <>
        {(isCurl || detectedSource?.label) && <p className="ops-hint">Detected: {isCurl ? "cURL command" : detectedSource?.label}</p>}
        <label className="field import-target">
          <span>Import destination</span>
          <select aria-label="Import destination" onChange={(event) => onImportTargetChange(event.target.value)} value={importTargetCollectionId}>
            <option value="">Create a new collection (recommended)</option>
            {collections.map((collection) => (
              <option key={collection.id} value={collection.id} disabled={multipleSourceCollections}>{isCurl ? "Add to" : "Update"} {collection.name}{isCurl ? "" : " safely"}</option>
            ))}
          </select>
          <small>{isCurl ? "The request is added to the selected collection." : "Safe update matches operations, adds new ones, and never deletes existing requests."}</small>
        </label>
        {multipleSourceCollections && <p className="ops-hint">This source contains multiple collections. Import them as new collections.</p>}
        {importTargetCollectionId && importDiff && (
          <div className="reimport-diff" role="status">
            <strong>Safe re-import preview</strong>
            <span>{importDiff.matched} matched · {importDiff.added} new · {importDiff.retained} retained</span>
            {importDiff.contractChanges && <details><summary>Contract changes: {importDiff.contractChanges.filter((item) => item.severity === "breaking").length} breaking, {importDiff.contractChanges.filter((item) => item.severity === "additive").length} additive, {importDiff.contractChanges.filter((item) => item.severity === "unknown").length} need review</summary>
              <p>Supported local OpenAPI evidence only. Unknown constraints are not a compatibility pass. Removed operations remain saved; this preview does not send requests or automatically apply changes.</p>
              {!importDiff.contractChanges.length && <p>No changes found in the supported contract subset. This is not proof of complete API compatibility.</p>}
              <ul>{importDiff.contractChanges.map((change, index) => <li key={index}><strong>{change.severity}</strong> · {change.operation} · {change.area}: {change.message}</li>)}</ul>
            </details>}
          </div>
        )}
        </>}
        <details className="import-options">
        <summary>Advanced options</summary>
        <button className="secondary-button" onClick={onOpenPostmanFolder} type="button"><FolderPlus size={16} />Postman v3 folder</button>
        {onPreviewSchemaUpdate && collections.some(({ openApi }) => openApi?.sourceFormat === "openapi3") &&
          <button className="secondary-button" onClick={() => setSchemaUpdate(true)} type="button">
          Update schemas and keep request data
        </button>}
        {hasSource && !isCurl && <>
        <h3>Variables and grouping</h3>
        <label className="check-row">
          <input
            checked={importVariablesAsEnvironment}
            onChange={(event) => onImportVariablesAsEnvironmentChange(event.target.checked)}
            type="checkbox"
          />
          <span>Import source variables as a new environment</span>
        </label>
        <p className="ops-hint">
          Optional for Postman and compatible imports. Base URLs stay with the collection, and your active environment never changes automatically.
        </p>
        <label className="radio-row">
          <input
            checked={grouping === "tags"}
            onChange={() => onGroupingChange("tags")}
            type="radio"
          />
          <span>Tags</span>
        </label>
        <label className="radio-row">
          <input
            checked={grouping === "firstPathSegment"}
            onChange={() => onGroupingChange("firstPathSegment")}
            type="radio"
          />
          <span>First path segment</span>
        </label>
        <label className="radio-row">
          <input
            checked={grouping === "singleFolder"}
            onChange={() => onGroupingChange("singleFolder")}
            type="radio"
          />
          <span>Single folder</span>
        </label>
        </>}
        </details>
        {activeOperations.length > 0 && (
          <>
            <div className="ops-header">
              <h3>Operations</h3>
              <span className="ops-count">
                {selectedOperationKeys.size}/{activeOperations.length} selected
              </span>
            </div>
            <div className="button-row ops-actions">
              <button
                className="secondary-button"
                disabled={selectedOperationKeys.size === activeOperations.length}
                onClick={() => onSelectAllOperations(true)}
                type="button"
              >
                Select all
              </button>
              <button
                className="secondary-button"
                disabled={selectedOperationKeys.size === 0}
                onClick={() => onSelectAllOperations(false)}
                type="button"
              >
                Deselect all
              </button>
            </div>
            <p className="ops-hint">Tip: Shift-click to select a range.</p>
            <div className="ops-list">
              {activeOperations.map((operation, index) => (
                <label
                  className="check-row ops-row"
                  key={operation.key}
                  title={operation.summary ?? operation.path}
                >
                  <input
                    checked={selectedOperationKeys.has(operation.key)}
                    onChange={() => {}}
                    onClick={(event) =>
                      onToggleOperation(operation.key, index, event.shiftKey)
                    }
                    type="checkbox"
                  />
                  <span className={`method method--${operation.method.toLowerCase()}`}>
                    {operation.method}
                  </span>
                  <span className="ops-path">{operation.path}</span>
                </label>
              ))}
            </div>
          </>
        )}
        {(importError || detectedSource?.issue || importSummary) && <div role={importError || detectedSource?.issue ? "alert" : "status"} className={importError || detectedSource?.issue ? "status-box status-box--error" : "status-box"}>
          {importError || detectedSource?.issue || importSummary}
        </div>}
        {importWarnings.length > 0 && (
          <section aria-label="Import Doctor" className="import-doctor">
            <div className="import-doctor__header">
              <h3>Import Doctor</h3>
              <span>{importWarnings.length} item{importWarnings.length === 1 ? "" : "s"} to review</span>
            </div>
            <p>Nothing is changed until you choose Import.</p>
            <ul>
              {importWarnings.map((warning, index) => (
                <li key={`${warning}-${index}`}>{warning}</li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </section>
  );
}
