import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  checkOpenApiDocument, collectCollectionSecretWarnings, createEmptyWorkspace,
  exportCollectionToHttpFile, exportCollectionToOpenApiResult, exportCollectionToPostman,
  findRequest, listOperations, looksLikeCurl, previewImportDocument, serializeCollectionJson,
  type ExportWarning, type GroupingStrategy,
  type ImportOperationSummary, type OpenApiCheckResult, type PostmanV3FolderSource, type ReimportDiff, type Workspace
} from "@openapi-collection-studio/core";
import { firstRequestId } from "./helpers";
import { DEFAULT_SETTINGS } from "./types";
import { applyFontSizePreference, applyThemePreference, observeThemePreference } from "./theme";
import type { AppSettings, ExportFormat, RequestTab, ResponseHistoryEntry, ResponseState, SaveStatus, Screen } from "./types";
import type { AgentTokenCapture, WorkspaceLoadResult } from "../../shared/contracts";
import { mergeAgentToken } from "./mergeAgentToken";

export function useStudioState() {
  const [workspace, setWorkspace] = useState<Workspace>(() => createEmptyWorkspace());
  const [renderedCaptureGeneration, setRenderedCaptureGeneration] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [screen, setScreen] = useState<Screen>("editor");
  const [activeCollectionId, setActiveCollectionId] = useState<string>();
  const [selectedFolderId, setSelectedFolderId] = useState<string>();
  const [selectedRequestId, setSelectedRequestId] = useState<string>();
  const [requestTab, setRequestTab] = useState<RequestTab>("params");
  const [response, setResponse] = useState<ResponseState>();
  const [responseHistory, setResponseHistory] = useState<Record<string, ResponseHistoryEntry[]>>({});
  const [isSending, setIsSending] = useState(false);
  const [importText, setImportText] = useState("");
  const [postmanFolderSource, setPostmanFolderSource] = useState<PostmanV3FolderSource>();
  const [postmanFolderPath, setPostmanFolderPath] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [isFetchingImport, setIsFetchingImport] = useState(false);
  const [importOperations, setImportOperations] = useState<ImportOperationSummary[]>([]);
  const [detectedSource, setDetectedSource] = useState<{ text: string; label?: string; count?: number; collections?: number; issue?: string }>();
  const importDetection = !postmanFolderSource && detectedSource?.text === importText ? detectedSource : undefined;
  const [selectedImportKeys, setSelectedImportKeys] = useState<Set<string>>(new Set());
  // Anchor index for Shift-click range selection in the import operations list.
  const lastImportIndexRef = useRef<number | null>(null);
  const [grouping, setGrouping] = useState<GroupingStrategy>("tags");
  const [importVariablesAsEnvironment, setImportVariablesAsEnvironment] = useState(false);
  const [importError, setImportError] = useState("");
  const [importSummary, setImportSummary] = useState("");
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [importTargetCollectionId, setImportTargetCollectionId] = useState("");
  const [importDiff, setImportDiff] = useState<ReimportDiff>();
  const [exportFormat, setExportFormat] = useState<ExportFormat>("openapi-yaml");
  const [exportFolderIds, setExportFolderIds] = useState<string[]>([]);
  const [includeAllComponents, setIncludeAllComponents] = useState(true);
  const [includeExamples, setIncludeExamples] = useState(false);
  const [pruneUnusedComponents, setPruneUnusedComponents] = useState(true);
  const [preferSourceOperation, setPreferSourceOperation] = useState(true);
  const [savedExportPath, setSavedExportPath] = useState("");
  const [savedBackupPath, setSavedBackupPath] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [secureStorageAvailable, setSecureStorageAvailable] = useState(true);
  const saveTimer = useRef<number>();
  // A late save must never overwrite a workspace that was just restored or
  // deleted. The epoch also makes status updates from superseded saves inert.
  const workspaceSaveEpoch = useRef(0);
  const generation = useRef(0);
  const skipNextSave = useRef(false);
  const needsSave = useRef(false);
  const inFlightSave = useRef<Promise<void>>(Promise.resolve());
  const pendingTokenCaptures = useRef<AgentTokenCapture[]>([]);
  const workspaceId = useRef(workspace.id);
  useEffect(() => { workspaceId.current = workspace.id; }, [workspace.id]);

  // Auto-dismiss transient banners (copied cURL, saved variable, etc.) so they
  // do not linger. The user can also close them with the x button.
  useEffect(() => {
    if (!notice || !/^(?:Import complete|Copied\b|Saved\b|Opened\b)/.test(notice)) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(undefined), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    let active = true;
    window.studio.loadWorkspace().then((result) => {
      if (!active) return;
      generation.current = result.generation ?? 0;
      setWorkspace(result.workspace);
      setSecureStorageAvailable(result.secureStorageAvailable);
      if (result.message) {
        setNotice(result.message);
      }
      const firstCollection = result.workspace.collections[0];
      if (firstCollection) {
        setActiveCollectionId(firstCollection.id);
        setSelectedRequestId(firstRequestId(firstCollection));
      }
      setLoaded(true);
    });
    void window.studio.loadSettings().then((savedSettings) => {
      if (!active) return;
      setSettings(savedSettings);
      setSettingsLoaded(true);
    }).catch(() => {
      if (active) setNotice("Settings could not be read. Sensitive responses will stay masked by default.");
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    applyThemePreference(settings.theme);
    return observeThemePreference(settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    applyFontSizePreference(settings.fontSize);
  }, [settings.fontSize]);

  useEffect(() => {
    if (!loaded) {
      return;
    }
    if (skipNextSave.current) { skipNextSave.current = false; return; }
    needsSave.current = true;
    const saveEpoch = ++workspaceSaveEpoch.current;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      if (saveEpoch !== workspaceSaveEpoch.current) {
        return;
      }
      setSaveStatus("saving");
      const pending = window.studio
        .saveWorkspace(workspace, generation.current)
        .then(() => {
          if (saveEpoch === workspaceSaveEpoch.current) {
            pendingTokenCaptures.current = [];
            needsSave.current = false;
            setSaveStatus("saved");
          }
        })
        .catch((error) => {
          if (saveEpoch === workspaceSaveEpoch.current) {
            setSaveStatus("error");
          }
          throw error;
        });
      inFlightSave.current = pending;
      void pending.catch(() => undefined);
    }, 350);
    return () => window.clearTimeout(saveTimer.current);
  }, [loaded, workspace]);

  // Extract the operation list from the pasted document (debounced so large
  // documents are not re-parsed on every keystroke). All operations start
  // selected; the user can narrow the set before importing.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      lastImportIndexRef.current = null;
      if (postmanFolderSource || !importText.trim() || looksLikeCurl(importText)) {
        setImportOperations([]);
        setSelectedImportKeys(new Set());
        setDetectedSource(undefined);
        return;
      }
      try {
        const preview = previewImportDocument(importText);
        const operations = preview.kind === "openapi3" || preview.kind === "swagger2" ? listOperations(importText) : [];
        setImportOperations(operations);
        setSelectedImportKeys(new Set(operations.map((operation) => operation.key)));
        setDetectedSource({ text: importText, label: preview.label, count: preview.requestCount, collections: preview.collectionCount });
      } catch (error) {
        setImportOperations([]);
        setSelectedImportKeys(new Set());
        setDetectedSource({ text: importText, issue: error instanceof Error ? error.message : "Unsupported import source." });
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [importText, postmanFolderSource]);

  const activeCollection = useMemo(
    () => workspace.collections.find((collection) => collection.id === activeCollectionId),
    [activeCollectionId, workspace.collections]
  );

  const activeRequestLocation = useMemo(
    () =>
      activeCollection && selectedRequestId
        ? findRequest(activeCollection, selectedRequestId)
        : undefined,
    [activeCollection, selectedRequestId]
  );

  const activeRequest = activeRequestLocation?.request;
  const activeEnvironment = workspace.environments.find(
    (environment) => environment.id === workspace.activeEnvironmentId
  );

  const exportResult = useMemo<{
    content: string;
    warnings: ExportWarning[];
    check?: OpenApiCheckResult;
  }>(() => {
    if (screen !== "export" || !activeCollection) {
      return { content: "", warnings: [] };
    }
    if (exportFormat === "collection-json") {
      return {
        content: serializeCollectionJson(activeCollection),
        warnings: collectCollectionSecretWarnings(activeCollection)
      };
    }
    if (exportFormat === "postman-json" || exportFormat === "http-file") {
      return {
        content: exportFormat === "postman-json" ? exportCollectionToPostman(activeCollection) : exportCollectionToHttpFile(activeCollection),
        warnings: collectCollectionSecretWarnings(activeCollection)
      };
    }
    const result = exportCollectionToOpenApiResult(activeCollection, {
      format: exportFormat === "openapi-json" ? "json" : "yaml",
      folderIds: exportFolderIds,
      useFolderNamesAsTags: true,
      includeRequestExamples: includeExamples,
      includeParameterExamples: includeExamples,
      includeResponseExamples: includeExamples,
      includeBearerJwtSecurityScheme: true,
      includeAllComponents,
      pruneUnusedComponents,
      preferSourceOperation
    });
    return {
      content: result.content,
      warnings: result.warnings,
      check: checkOpenApiDocument(result.document)
    };
  }, [
    activeCollection,
    exportFolderIds,
    exportFormat,
    includeAllComponents,
    includeExamples,
    preferSourceOperation,
    pruneUnusedComponents,
    screen
  ]);

  const exportContent = exportResult.content;

  const mutateWorkspace = (recipe: (draft: Workspace) => void) => {
    needsSave.current = true;
    setSaveStatus("dirty");
    setWorkspace((current) => {
      const draft = structuredClone(current) as Workspace;
      recipe(draft);
      draft.updatedAt = new Date().toISOString();
      return draft;
    });
  };

  const resetWorkspaceSaveQueue = useCallback(() => {
    workspaceSaveEpoch.current += 1;
    window.clearTimeout(saveTimer.current);
  }, []);

  const replaceSavedWorkspace = useCallback((result: WorkspaceLoadResult, persist = false) => {
    resetWorkspaceSaveQueue();
    pendingTokenCaptures.current = [];
    generation.current = result.generation ?? generation.current;
    skipNextSave.current = !persist;
    needsSave.current = persist;
    setWorkspace(result.workspace);
    setSecureStorageAvailable(result.secureStorageAvailable);
    setSaveStatus("saved");
  }, [resetWorkspaceSaveQueue]);

  const saveWorkspaceNow = useCallback(async () => {
    if (!needsSave.current) { await inFlightSave.current; return; }
    const saveEpoch = ++workspaceSaveEpoch.current;
    window.clearTimeout(saveTimer.current);
    setSaveStatus("saving");
    try {
      // A new MCP call can flush before React commits the capture's render.
      const current = pendingTokenCaptures.current
        .filter((event) => event.generation > renderedCaptureGeneration)
        .reduce(mergeAgentToken, workspace);
      const pending = window.studio.saveWorkspace(current, generation.current);
      inFlightSave.current = pending;
      await pending;
      if (saveEpoch === workspaceSaveEpoch.current) {
        pendingTokenCaptures.current = [];
        needsSave.current = false;
        setSaveStatus("saved");
      }
    } catch (error) {
      if (saveEpoch === workspaceSaveEpoch.current) {
        setSaveStatus("error");
      }
      throw error;
    }
  }, [workspace, renderedCaptureGeneration]);

  useEffect(() => window.studio.onAgentFlush?.(saveWorkspaceNow), [saveWorkspaceNow]);
  useEffect(() => window.studio.onAgentEvent?.((event) => {
    if (event === "changed") void window.studio.loadWorkspace().then((result) => replaceSavedWorkspace(result));
    else if (typeof event === "object" && event.kind === "token-captured" &&
        event.workspaceId === workspaceId.current && event.generation > generation.current) {
      resetWorkspaceSaveQueue();
      pendingTokenCaptures.current.push(event);
      generation.current = event.generation;
      skipNextSave.current = false;
      needsSave.current = true;
      setSaveStatus("dirty");
      setWorkspace((current) => mergeAgentToken(current, event));
      setRenderedCaptureGeneration(event.generation);
    }
  }), [replaceSavedWorkspace, resetWorkspaceSaveQueue]);

  return { workspace, setWorkspace, loaded, setLoaded, screen, setScreen,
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
    activeRequest, activeEnvironment, exportResult, exportContent, mutateWorkspace, saveWorkspaceNow,
    resetWorkspaceSaveQueue, replaceSavedWorkspace, secureStorageAvailable, setSecureStorageAvailable };
}

export type StudioState = ReturnType<typeof useStudioState>;
