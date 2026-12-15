import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Boxes, Settings } from "lucide-react";
import type { LocalDataInfo } from "../shared/contracts";
import { findFolder, flattenFolders } from "@openapi-collection-studio/core";
import { environmentBaseUrl, saveStatusLabel } from "./app/helpers";
import { CollectionsSidebar, WelcomeMain } from "./app/screens/CollectionsSidebar";
import { RequestWorkspace } from "./app/screens/RequestEditor";
import { useStudioController } from "./app/useStudioController";
import { useEditorShortcuts, useUnsavedExitWarning } from "./app/useEditorShortcuts";
import { AgentReviewDialog } from "./app/AgentReviewDialog";
import { ResponseDisplayPrompt } from "./app/ResponseDisplayPrompt";
import type { Screen } from "./app/types";

const AboutDialog = lazy(() =>
  import("./app/AboutDialog").then((module) => ({ default: module.AboutDialog }))
);
const EnvironmentScreen = lazy(() =>
  import("./app/screens/EnvironmentScreen").then((module) => ({ default: module.EnvironmentScreen }))
);
const ExportScreen = lazy(() =>
  import("./app/screens/ExportScreen").then((module) => ({ default: module.ExportScreen }))
);
const ImportScreen = lazy(() =>
  import("./app/screens/ImportScreen").then((module) => ({ default: module.ImportScreen }))
);
const SettingsScreen = lazy(() =>
  import("./app/screens/SettingsScreen").then((module) => ({ default: module.SettingsScreen }))
);
const WorkflowWizard = lazy(() =>
  import("./app/workflow/WorkflowWizard").then((module) => ({ default: module.WorkflowWizard }))
);

export function App() {
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [updateCheckRequestId, setUpdateCheckRequestId] = useState(0);
  const [localDataInfo, setLocalDataInfo] = useState<LocalDataInfo>();
  const [workflowBusy, setWorkflowBusy] = useState(false);
  const [workflowDirty, setWorkflowDirty] = useState(false);
  const [schemaCollectionId, setSchemaCollectionId] = useState<string>();
  const closeAbout = useCallback(() => {
    setIsAboutOpen(false);
    setUpdateCheckRequestId(0);
  }, []);
  const { workspace, setWorkspace, loaded, setLoaded, screen, setScreen,
    activeCollectionId, setActiveCollectionId, selectedFolderId, setSelectedFolderId,
    selectedRequestId, setSelectedRequestId, requestTab, setRequestTab, response, setResponse,
    responseHistory, setResponseHistory, isSending, setIsSending, importText, setImportText,
    postmanFolderSource, setPostmanFolderSource, postmanFolderPath, setPostmanFolderPath,
    importUrl, setImportUrl, isFetchingImport, setIsFetchingImport, importOperations, importDetection,
    setImportOperations, selectedImportKeys, setSelectedImportKeys, lastImportIndexRef,
    grouping, setGrouping, importVariablesAsEnvironment, setImportVariablesAsEnvironment,
    importError, setImportError, importSummary, setImportSummary, importWarnings, setImportWarnings,
    importTargetCollectionId, setImportTargetCollectionId, importDiff, setImportDiff,
    exportFormat, setExportFormat, exportFolderIds, setExportFolderIds, includeAllComponents,
    setIncludeAllComponents, includeExamples, setIncludeExamples, pruneUnusedComponents,
    setPruneUnusedComponents, preferSourceOperation, setPreferSourceOperation, savedExportPath,
    setSavedExportPath, savedBackupPath, setSavedBackupPath, saveStatus, setSaveStatus,
    settings, setSettings, settingsLoaded, notice, setNotice, activeCollection, activeRequestLocation,
    activeRequest, activeEnvironment, exportResult, exportContent, mutateWorkspace,
    secureStorageAvailable, saveWorkspaceNow, replaceSavedWorkspace,
    createNewWorkspace, addCollection, addFolder, addRequest, updateActiveRequest, moveActiveRequest,
    mutateCollection, openImportFile, openPostmanFolder, fetchImportUrl,
    toggleImportOperation, handlePreviewImport, handleImport, copyActiveRequestAsCurl,
    sendActiveRequest, updateEnvironment, updateEnvironmentBaseUrl, createNewEnvironment,
    selectEnvironment, deleteEnvironment,
    updateSettings, assignResponseValue, bindResponseToken, toggleCollectionTokenCapture, saveResponseAsExample, saveExport, copyExportToClipboard, exportFullBackup,
    restoreFullBackup, deleteAllData, isDeletingData, treeActions,
    agentConnection, agentReview, agentBusy, agentError, openAgentReview, applyAgentReview,
    rejectAgentReview, refreshAgentReview, closeAgentReview, previewSchemaUpdate
  } = useStudioController();
  const navigate = useCallback((next: Screen) => {
    if (screen === "workflow" && next !== "workflow") {
      if (workflowBusy) { setNotice("Wait for the workflow operation to finish. You can cancel an active test run."); return; }
      if (workflowDirty && !window.confirm("Discard the unsaved changes in this workflow? Stored profiles and credentials are kept.")) return;
      setWorkflowDirty(false);
    }
    setSchemaCollectionId(undefined);
    setScreen(next);
  }, [screen, setNotice, setScreen, workflowBusy, workflowDirty]);
  const activeFolder =
    activeRequestLocation?.folder ??
    (activeCollection && selectedFolderId
      ? findFolder(activeCollection, selectedFolderId)
      : undefined);
  const routingFolderId = activeFolder?.id ?? selectedFolderId;
  const refreshLocalDataInfo = useCallback(() => {
    void window.studio.getLocalDataInfo().then(setLocalDataInfo).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (loaded) refreshLocalDataInfo();
  }, [loaded, refreshLocalDataInfo]);
  useEffect(
    () =>
      window.studio.onAppMenuAction((action) => {
        if (action === "about" || action === "check-for-updates") {
          setUpdateCheckRequestId((requestId) =>
            action === "check-for-updates" ? requestId + 1 : 0
          );
          setIsAboutOpen(true);
          return;
        }
        navigate(action);
      }),
    [navigate]
  );
  useEditorShortcuts(() => {
    if (screen === "workflow" && workflowBusy) return;
    navigate("editor");
    window.setTimeout(() => document.getElementById("request-search")?.focus(), 0);
  });
  useUnsavedExitWarning(saveStatus);
  if (!loaded) {
    return <div className="loading">Loading workspace...</div>;
  }
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div>
            <h1>{workspace.name || "Workspace"}</h1>
          </div>
        </div>
        <div className="topbar__actions">
          <label className="topbar__environment">
            <span>Environment</span>
            <select
              disabled={workflowBusy}
              onChange={(event) => event.target.value && selectEnvironment(event.target.value)}
              value={workspace.activeEnvironmentId ?? ""}
            >
              {workspace.environments.map((environment) => (
                <option key={environment.id} value={environment.id}>
                  {environment.name}
                </option>
              ))}
            </select>
          </label>
          <button
            aria-label="Manage environments"
            className={screen === "environments" ? "secondary-button topbar__environment-manage is-active" : "secondary-button topbar__environment-manage"}
            onClick={() => navigate("environments")}
            disabled={workflowBusy}
            title="Manage environments"
            type="button"
          >
            <Boxes size={16} />
            Manage
          </button>
          <span className={`save-status save-status--${saveStatus}`}>{saveStatusLabel(saveStatus)}</span>
          <button className={screen === "workflow" ? "secondary-button is-active" : "secondary-button"}
            type="button" disabled={workflowBusy || isSending} onClick={() => navigate("workflow")}>Guided tests</button>
          {!!agentConnection?.pending.length && <button className="secondary-button" type="button"
            disabled={screen === "workflow"}
            onClick={() => void openAgentReview(agentConnection.pending[0].planId)}>Review changes ({agentConnection.pending.length})</button>}
          <button
            aria-label="Settings"
            className={screen === "settings" ? "icon-button is-active" : "icon-button"}
            onClick={() => navigate(screen === "settings" ? "editor" : "settings")}
            disabled={workflowBusy}
            title="Settings"
            type="button"
          >
            <Settings size={16} />
          </button>
        </div>
      </header>

      {settingsLoaded && settings.sensitiveResponseDisplay === undefined && (
        <ResponseDisplayPrompt onChoose={(sensitiveResponseDisplay) => updateSettings({ sensitiveResponseDisplay })} />
      )}

      {notice && (
        <div className="notice-banner" role="status">
          <span>{notice}</span>
          <button className="icon-button" aria-label="Dismiss notice" onClick={() => setNotice(undefined)} type="button">
            ×
          </button>
        </div>
      )}

      {!secureStorageAvailable && (
        <div className="notice-banner notice-banner--security" role="alert">
          Secure storage is unavailable. Secret values remain usable for this session but are never saved to disk.
        </div>
      )}

      <div className={screen === "workflow" ? "workspace workspace--workflow" : "workspace"}>
        {screen !== "workflow" && <CollectionsSidebar
          activeCollection={activeCollection}
          onAddApinizerJwtRequest={() => addRequest("apinizer-jwt")}
          onAddOAuthClientRequest={() => addRequest("oauth-client")}
          onAddOAuthPasswordRequest={() => addRequest("oauth-password")}
          onAddCollection={() => addCollection()}
          onAddFolder={addFolder}
          onAddJwtRequest={() => addRequest("jwt")}
          onAddRequest={() => addRequest("blank")}
          selectedFolderId={selectedFolderId}
          selectedRequestId={selectedRequestId}
          screen={screen}
          onScreenChange={navigate}
          treeActions={{ ...treeActions, onUpdateSchema: (collectionId) => {
            setSchemaCollectionId(collectionId);
            setScreen("import");
          } }}
          workspace={workspace}
        />}
        <main className="workspace-main">
        <Suspense fallback={<div className="loading loading--screen">Loading screen...</div>}>
        {screen === "workflow" && <WorkflowWizard workspace={workspace} settings={settings} secureStorageAvailable={secureStorageAvailable}
          startContext={{ collectionId: activeCollectionId, requestId: selectedRequestId }}
          saveWorkspaceNow={saveWorkspaceNow} replaceSavedWorkspace={replaceSavedWorkspace}
          onOpenSettings={() => navigate("settings")} onClose={() => navigate("editor")}
          onRunningChange={setWorkflowBusy} onDirtyChange={setWorkflowDirty} />}
        {screen === "import" && (
          <ImportScreen
            grouping={grouping}
            importError={importError}
            importSummary={importSummary}
            importWarnings={importWarnings}
            detectedSource={importDetection}
            importTargetCollectionId={importTargetCollectionId}
            importDiff={importDiff}
            collections={workspace.collections}
            importText={importText}
            importUrl={importUrl}
            isFetchingUrl={isFetchingImport}
            operations={importOperations}
            selectedOperationKeys={selectedImportKeys}
            onToggleOperation={toggleImportOperation}
            onSelectAllOperations={(selectAll) =>
              setSelectedImportKeys(
                selectAll
                  ? new Set(importOperations.map((operation) => operation.key))
                  : new Set()
              )
            }
            onFetchUrl={fetchImportUrl}
            onGroupingChange={setGrouping}
            onImport={handleImport}
            importVariablesAsEnvironment={importVariablesAsEnvironment}
            onImportUrlChange={setImportUrl}
            onImportVariablesAsEnvironmentChange={setImportVariablesAsEnvironment}
            onImportTargetChange={setImportTargetCollectionId}
            onOpenFile={openImportFile}
            onOpenPostmanFolder={openPostmanFolder}
            onPreview={handlePreviewImport}
            onPreviewSchemaUpdate={previewSchemaUpdate}
            schemaCollectionId={schemaCollectionId}
            onCloseSchemaUpdate={() => { setSchemaCollectionId(undefined); setScreen("editor"); }}
            onTextChange={(value) => {
              setPostmanFolderSource(undefined);
              setPostmanFolderPath("");
              setImportVariablesAsEnvironment(false);
              setImportWarnings([]);
              setImportError("");
              setImportSummary("");
              setImportDiff(undefined);
              setImportText(value);
            }}
            postmanFolderPath={postmanFolderPath}
          />
        )}
        {screen === "editor" &&
          (workspace.collections.length === 0 ? (
            <WelcomeMain onImport={() => setScreen("import")} onNewRequest={() => addCollection(true)} />
          ) : (
            <RequestWorkspace
              activeCollection={activeCollection}
              activeFolder={activeFolder}
              activeRequest={activeRequest}
              activeEnvironmentBaseUrl={activeEnvironment ? environmentBaseUrl(activeEnvironment) : undefined}
              activeEnvironment={activeEnvironment}
              activeEnvironmentName={activeEnvironment?.name}
              folderOptions={activeCollection ? flattenFolders(activeCollection) : []}
              isSending={isSending}
              onAddJwtRequest={() => addRequest("jwt")}
              onAddRequest={() => addRequest("blank")}
              onDeleteFolder={treeActions.onDeleteFolder}
              onDuplicateFolder={treeActions.onDuplicateFolder}
              onMoveRequest={moveActiveRequest}
              onRequestTabChange={setRequestTab}
              onSend={sendActiveRequest}
              onCopyCurl={copyActiveRequestAsCurl}
              onConfigureRouting={() => setScreen("environments")}
              onOpenRequest={(requestId) => activeCollection && treeActions.onSelectRequest(requestId, activeCollection.id)}
              onUpdateFolderTokenVariable={(folderId, variableName) =>
                activeCollection && mutateWorkspace((draft) => {
                  const collection = draft.collections.find(
                    (candidate) => candidate.id === activeCollection.id
                  );
                  const folder = collection ? findFolder(collection, folderId) : undefined;
                  if (!folder) return;
                  folder.accessTokenVariable = variableName || undefined;
                  if (!variableName) return;
                  for (const environment of draft.environments) {
                    const variable = environment.variables.find(
                      (candidate) => candidate.name === variableName
                    );
                    if (variable) variable.secret = true;
                  }
                })
              }
              onUpdateRequest={updateActiveRequest}
              onAssignResponseValue={assignResponseValue}
              onBindToken={bindResponseToken}
              onToggleCollectionTokenCapture={toggleCollectionTokenCapture}
              tokenBindingContext={activeCollection && activeEnvironment && activeRequest ? { workspace,
                collectionId: activeCollection.id, environmentId: activeEnvironment.id, sourceRequestId: activeRequest.id,
                secureStorageAvailable } : undefined}
              onSaveResponseExample={saveResponseAsExample}
              environmentVariableNames={activeEnvironment?.variables.map((variable) => variable.name) ?? []}
              responseHistory={selectedRequestId ? responseHistory[selectedRequestId] ?? [] : []}
              sensitiveResponseDisplay={settings.sensitiveResponseDisplay}
              requestTab={requestTab}
              response={response}
            />
          ))}
        {screen === "settings" && (
          <SettingsScreen
            workspace={workspace}
            settings={settings}
            onChange={updateSettings}
            workspaceName={workspace.name}
            onWorkspaceNameChange={(name) =>
              mutateWorkspace((draft) => {
                draft.name = name;
              })
            }
            onNewWorkspace={createNewWorkspace}
            onExportBackup={() => {
              void exportFullBackup().finally(refreshLocalDataInfo);
            }}
            onRestoreBackup={() => {
              void restoreFullBackup().finally(refreshLocalDataInfo);
            }}
            onDeleteAllData={() => {
              void deleteAllData().finally(refreshLocalDataInfo);
            }}
            isDeletingData={isDeletingData}
            localDataInfo={localDataInfo}
            onOpenLocalDataFolder={() => {
              void window.studio.openLocalDataFolder().then((result) => {
                setNotice(result.ok ? "Opened the local Specfold data folder." : `Could not open the data folder: ${result.error ?? "Unknown error"}`);
              });
            }}
            savedBackupPath={savedBackupPath}
          />
        )}
        {screen === "environments" && (
          <EnvironmentScreen
            activeEnvironmentId={workspace.activeEnvironmentId}
            activeCollection={activeCollection}
            environments={workspace.environments}
            folderOptions={activeCollection ? flattenFolders(activeCollection) : []}
            onCreateEnvironment={createNewEnvironment}
            onDeleteEnvironment={(environmentId) => {
              if (workspace.environments.length <= 1) {
                setNotice("At least one environment is required. Rename this environment instead.");
                return;
              }
              if (!window.confirm("Delete this environment and its variables? This cannot be undone.")) {
                return;
              }
              deleteEnvironment(environmentId);
            }}
            onSelectEnvironment={selectEnvironment}
            onUpdateEnvironmentBaseUrl={updateEnvironmentBaseUrl}
            onUpdateCollection={(recipe) =>
              activeCollection && mutateCollection(activeCollection.id, recipe)
            }
            onUpdateFolder={(folderId, recipe) =>
              activeCollection && mutateCollection(activeCollection.id, (collection) => {
                const folder = findFolder(collection, folderId);
                if (folder) {
                  recipe(folder);
                }
              })
            }
            onUpdateEnvironment={updateEnvironment}
            onTestConnection={(url) => window.studio.testConnection(url)}
            selectedFolderId={routingFolderId}
          />
        )}
        {screen === "export" && (
          <ExportScreen
            activeCollection={activeCollection}
            exportContent={exportContent}
            exportWarnings={exportResult.warnings}
            exportCheck={exportResult.check}
            exportFolderIds={exportFolderIds}
            exportFormat={exportFormat}
            includeAllComponents={includeAllComponents}
            includeExamples={includeExamples}
            pruneUnusedComponents={pruneUnusedComponents}
            preferSourceOperation={preferSourceOperation}
            onExportFolderIdsChange={setExportFolderIds}
            onExportFormatChange={setExportFormat}
            onIncludeAllComponentsChange={setIncludeAllComponents}
            onIncludeExamplesChange={setIncludeExamples}
            onPruneUnusedComponentsChange={setPruneUnusedComponents}
            onPreferSourceOperationChange={setPreferSourceOperation}
            onCopy={copyExportToClipboard}
            onSave={saveExport}
            savedExportPath={savedExportPath}
          />
        )}
        </Suspense>
        </main>
      </div>
      {isAboutOpen && (
        <Suspense fallback={null}>
          <AboutDialog
            updateCheckRequestId={updateCheckRequestId}
            onClose={closeAbout}
          />
        </Suspense>
      )}
      {agentReview && <AgentReviewDialog key={`${agentReview.planId}:${agentReview.expectedRevision}:${agentReview.status}`}
        review={agentReview} busy={agentBusy} error={agentError}
        onApply={(ids) => void applyAgentReview(ids)} onReject={() => void rejectAgentReview()}
        onRefresh={() => void refreshAgentReview()} onClose={closeAgentReview} />}
      {!agentReview && agentError && <div className="notice-banner" role="alert">{agentError}</div>}
    </div>
  );
}
