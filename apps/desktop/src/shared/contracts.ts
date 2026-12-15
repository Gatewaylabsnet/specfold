import type { ApiRequest, Collection, ConnectionProfile, Environment, EnvironmentVariable, Folder, PostmanV3FolderSource, WorkflowRunReport, WorkflowTestPlan, Workspace } from "@openapi-collection-studio/core";
import type { AgentConnectionInfo, AgentPlanReview, AgentSessionSelection } from "../../../../packages/agent/src/desktopContracts";
export type { AgentConnectionInfo, AgentPlanReview, AgentSessionSelection };

// Trusted main-to-renderer delta only. This is never returned to an MCP client.
export interface AgentTokenCapture {
  kind: "token-captured";
  workspaceId: string;
  environmentId: string;
  previous: EnvironmentVariable;
  value: string;
  generation: number;
}
export type AgentEvent = "changed" | "review" | AgentTokenCapture;

export type ThemePreference = "system" | "light" | "dark";
export type FontSizePreference = "compact" | "default" | "large";
export type SensitiveResponseDisplay = "masked" | "original";
export const APP_MENU_ACTIONS = [
  "import",
  "export",
  "settings",
  "about",
  "check-for-updates"
] as const;
export type AppMenuAction = (typeof APP_MENU_ACTIONS)[number];

export interface AppSettings {
  requestTimeoutMs: number;
  maxResponseBytes: number;
  allowInsecureTls: boolean;
  theme: ThemePreference;
  fontSize: FontSizePreference;
  sensitiveResponseDisplay?: SensitiveResponseDisplay;
  agentNetworkEnabled?: boolean;
  agentEnabled?: boolean;
  agentNetworkMode?: "ask" | "session";
}

export const DEFAULT_SETTINGS: AppSettings = {
  requestTimeoutMs: 30_000,
  maxResponseBytes: 10 * 1024 * 1024,
  allowInsecureTls: false,
  theme: "system",
  fontSize: "compact",
  agentNetworkEnabled: false,
  agentEnabled: false,
  agentNetworkMode: "ask"
};

export interface SendRequestPayload {
  request: ApiRequest;
  environment?: Environment;
  collection?: Pick<Collection, "baseUrl" | "autoAccessToken" | "autoTokenCaptureDisabled">;
  folderPath?: Array<Pick<Folder, "baseUrl" | "accessTokenVariable">>;
}

export interface SendRequestResult {
  status: number;
  statusText: string;
  durationMs: number;
  sizeBytes: number;
  headers: Record<string, string>;
  body: string;
  rawBody: string;
  truncated?: boolean;
  error?: string;
  /** Only returned for a safe, unredirected, manually sent token endpoint. */
  tokenIssuerOrigin?: string;
}

export interface WorkspaceLoadResult {
  workspace: Workspace;
  recovered: boolean;
  secureStorageAvailable: boolean;
  message?: string;
  generation?: number;
}

export interface WorkflowProfileSaveInput {
  profile: ConnectionProfile;
  sourceText?: string;
  credentials?: Record<string, string>;
  expectedGeneration: number;
}
export interface SchemaUpdateInput {
  targetCollectionId: string;
  openApiText: string;
  requestIds: string[];
}
export type WorkflowProfileSaveResult = WorkspaceLoadResult & { profileId: string };

export interface RestoreBackupResult {
  canceled: boolean;
  restored: boolean;
  secureStorageAvailable: boolean;
  workspace?: Workspace;
  settings?: AppSettings;
  safetyBackupPath?: string;
  error?: string;
  generation?: number;
}

export interface FileActionResult {
  canceled: boolean;
  filePath?: string;
}

export interface ConnectionTestResult {
  ok: boolean;
  url: string;
  status?: number;
  statusText?: string;
  durationMs?: number;
  error?: string;
}

export interface LocalDataInfo {
  dataPath: string;
  backupCount: number;
  latestBackupAt?: string;
}

export interface OpenImportResult extends FileActionResult {
  content?: string;
  error?: string;
}

export interface UploadFileInfo {
  uploadId: string;
  fileName: string;
  sizeBytes: number;
  contentType: string;
}

export interface OpenUploadFileResult {
  canceled: boolean;
  error?: string;
  file?: UploadFileInfo;
}

export interface OpenPostmanFolderResult {
  canceled: boolean;
  folderPath?: string;
  source?: PostmanV3FolderSource;
  error?: string;
}

export interface FetchImportUrlResult {
  ok: boolean;
  content?: string;
  error?: string;
}

export interface AppInfo {
  name: string;
  version: string;
  platform: string;
  arch: string;
  releaseUrl: string;
  downloadUrl: string;
  license: string;
}

export interface UpdateCheckResult {
  ok: boolean;
  currentVersion: string;
  latestVersion?: string;
  updateAvailable?: boolean;
  releaseName?: string;
  releaseUrl?: string;
  publishedAt?: string;
  error?: string;
}

export interface StudioApi {
  onAppMenuAction(listener: (action: AppMenuAction) => void): () => void;
  getAppInfo(): Promise<AppInfo>;
  checkForUpdates(): Promise<UpdateCheckResult>;
  openExternal(url: string): Promise<void>;
  loadWorkspace(): Promise<WorkspaceLoadResult>;
  saveWorkspace(workspace: Workspace, generation?: number): Promise<void>;
  onAgentEvent(listener: (event: AgentEvent) => void): () => void;
  onAgentFlush(listener: () => Promise<void>): () => void;
  getAgentConnection(): Promise<AgentConnectionInfo>;
  testAgentConnection(): Promise<{ ok: boolean; message: string }>;
  reviewAgentPlan(planId: string): Promise<AgentPlanReview>;
  refreshAgentPlan(planId: string): Promise<AgentPlanReview>;
  previewSchemaUpdate(input: SchemaUpdateInput): Promise<AgentPlanReview>;
  applyAgentPlan(planId: string, expectedRevision: string, approvedAffectedRequestIds?: string[]): Promise<WorkspaceLoadResult & { collectionId: string }>;
  rejectAgentPlan(planId: string): Promise<void>;
  startAgentSession(selection: AgentSessionSelection): Promise<AgentConnectionInfo>;
  stopAgentSession(): Promise<void>;
  previewAgentDocumentation(collectionId: string): Promise<string>;
  exportAgentDocumentation(collectionId: string): Promise<FileActionResult>;
  saveWorkflowProfile(input: WorkflowProfileSaveInput): Promise<WorkflowProfileSaveResult>;
  previewWorkflowRun(profileId: string, selectedRequestIds?: string[]): Promise<WorkflowTestPlan>;
  runWorkflowPlan(planId: string): Promise<WorkflowRunReport>;
  cancelWorkflowRun(): Promise<void>;
  getWorkflowReport(id: string): Promise<WorkflowRunReport | undefined>;
  getWorkflowLibrary(profileId?: string): Promise<import("./workflowLibrary").WorkflowLibraryView>;
  saveWorkflowScenario(planId: string): Promise<void>;
  previewWorkflowScenario(scenarioId: string): Promise<WorkflowTestPlan>;
  saveWorkflowSummary(reportId: string): Promise<void>;
  deleteWorkflowLibraryItem(kind: "scenarios" | "runs", id: string): Promise<void>;
  clearWorkflowLibrary(): Promise<boolean>;
  loadSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<AppSettings>;
  testConnection(url: string): Promise<ConnectionTestResult>;
  sendRequest(
    request: ApiRequest,
    environment?: Environment,
    collection?: SendRequestPayload["collection"],
    folderPath?: SendRequestPayload["folderPath"]
  ): Promise<SendRequestResult>;
  saveExportFile(defaultPath: string, content: string): Promise<FileActionResult>;
  openImportFile(): Promise<OpenImportResult>;
  openUploadFile(): Promise<OpenUploadFileResult>;
  releaseUploadFile(uploadId: string): Promise<void>;
  openPostmanFolder(): Promise<OpenPostmanFolderResult>;
  exportBackup(workspace: Workspace): Promise<FileActionResult>;
  restoreBackup(): Promise<RestoreBackupResult>;
  deleteAllData(): Promise<void>;
  getLocalDataInfo(): Promise<LocalDataInfo>;
  openLocalDataFolder(): Promise<{ ok: boolean; error?: string }>;
  fetchImportUrl(url: string): Promise<FetchImportUrlResult>;
}
