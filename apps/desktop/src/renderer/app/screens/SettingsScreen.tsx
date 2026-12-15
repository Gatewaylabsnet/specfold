import type { AppSettings } from "../types";
import type { LocalDataInfo } from "../../../shared/contracts";
import { Download, FolderOpen, Plus, Upload } from "lucide-react";
import { formatHistoryTime } from "../helpers";
import type { Workspace } from "@openapi-collection-studio/core";
import { AIConnections } from "./AIConnections";

const categories = ["General", "Appearance", "Data management", "AI connections", "Network"];
const sectionId = (name: string) => `settings-${name.toLowerCase().replaceAll(" ", "-")}`;

export function SettingsScreen({
  settings,
  onChange,
  workspaceName,
  onWorkspaceNameChange,
  onNewWorkspace,
  onExportBackup,
  onRestoreBackup,
  onDeleteAllData,
  isDeletingData,
  localDataInfo,
  onOpenLocalDataFolder,
  savedBackupPath,
  workspace
}: {
  settings: AppSettings;
  onChange(patch: Partial<AppSettings>): void;
  workspaceName: string;
  onWorkspaceNameChange(name: string): void;
  onNewWorkspace(): void;
  onExportBackup(): void;
  onRestoreBackup(): void;
  onDeleteAllData(): void;
  isDeletingData: boolean;
  localDataInfo?: LocalDataInfo;
  onOpenLocalDataFolder(): void;
  savedBackupPath: string;
  workspace?: Workspace;
}) {
  return (
    <section className="settings-layout">
      <div className="pane">
        <div className="pane__header">
          <h2>Settings</h2>
        </div>
        <nav className="settings-index" aria-label="Settings sections">
          {categories.map((name) => <button key={name} type="button" className="secondary-button" onClick={() => {
            const heading = document.getElementById(sectionId(name));
            heading?.scrollIntoView({ block: "start" });
            heading?.focus({ preventScroll: true });
          }}>{name}</button>)}
        </nav>
        <section aria-labelledby={sectionId("General")}>
        <h3 id={sectionId("General")} tabIndex={-1}>General</h3>
        <label className="field">
          <span>Workspace name</span>
          <input onChange={(event) => onWorkspaceNameChange(event.target.value)} value={workspaceName} />
        </label>
        <button className="secondary-button" onClick={onNewWorkspace} type="button">
          <Plus size={16} />
          New workspace
        </button>
        </section>
        <section aria-labelledby={sectionId("Appearance")}>
        <h3 id={sectionId("Appearance")} tabIndex={-1}>Appearance</h3>
        <label className="field">
          <span>Color theme</span>
          <select
            aria-label="Color theme"
            onChange={(event) => onChange({ theme: event.target.value as AppSettings["theme"] })}
            value={settings.theme}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <label className="field">
          <span>Text size</span>
          <select
            aria-label="Text size"
            onChange={(event) => onChange({ fontSize: event.target.value as AppSettings["fontSize"] })}
            value={settings.fontSize}
          >
            <option value="compact">Compact</option>
            <option value="default">Default</option>
            <option value="large">Large</option>
          </select>
        </label>
        <p>Appearance choices are saved in this local workspace profile. Compact is the default for a denser editor.</p>
        <label className="field">
          <span>Sensitive response display</span>
          <select aria-label="Sensitive response display" value={settings.sensitiveResponseDisplay ?? "masked"}
            onChange={(event) => onChange({ sensitiveResponseDisplay: event.target.value === "original" ? "original" : "masked" })}>
            <option value="masked">Masked by default</option>
            <option value="original">Original by default</option>
          </select>
          <small>Original may show credentials on screen. You can switch views on any response. The regular Copy button still masks credentials.</small>
        </label>
        </section>
        <section aria-labelledby={sectionId("Data management")}>
        <h3 id={sectionId("Data management")} tabIndex={-1}>Data management</h3>
        <p>Backups include collections, environments, settings, and secret values. Store exported files securely.</p>
        <div className="settings-actions">
          <button className="secondary-button" onClick={onExportBackup} type="button">
            <Download size={16} />
            Export backup
          </button>
          <button className="secondary-button" onClick={onRestoreBackup} type="button">
            <Upload size={16} />
            Restore backup
          </button>
          <button className="danger-button" disabled={isDeletingData} onClick={onDeleteAllData} type="button">
            {isDeletingData ? "Deleting local data..." : "Delete all data"}
          </button>
        </div>
        {localDataInfo && (
          <div className="settings-local-data" role="status">
            <div>
              <strong>Local data</strong>
              <code title={localDataInfo.dataPath}>{localDataInfo.dataPath}</code>
              <small>
                {localDataInfo.backupCount === 0
                  ? "No automatic safety backups yet."
                  : `${localDataInfo.backupCount} automatic safety backup${localDataInfo.backupCount === 1 ? "" : "s"}${localDataInfo.latestBackupAt ? ` · latest ${formatHistoryTime(localDataInfo.latestBackupAt)}` : ""}`}
              </small>
            </div>
            <button className="secondary-button" onClick={onOpenLocalDataFolder} type="button">
              <FolderOpen size={16} />
              Open data folder
            </button>
          </div>
        )}
        {savedBackupPath && <div className="status-box">Saved to {savedBackupPath}</div>}
        <div className="status-box status-box--warning">
          Restoring replaces the current workspace after creating a local safety copy. Deleting data is permanent.
        </div>
        </section>
        <section id={sectionId("AI connections")} aria-label="AI connections" tabIndex={-1}>
          <AIConnections settings={settings} onChange={onChange} workspace={workspace} />
        </section>
        <section aria-labelledby={sectionId("Network")}>
        <h3 id={sectionId("Network")} tabIndex={-1}>Network</h3>
        <label className="field">
          <span>Request timeout (ms)</span>
          <input
            min={0}
            onChange={(event) =>
              onChange({ requestTimeoutMs: Math.max(0, Number(event.target.value) || 0) })
            }
            type="number"
            value={settings.requestTimeoutMs}
          />
        </label>
        <label className="field">
          <span>Max response size (MB)</span>
          <input
            min={1}
            onChange={(event) =>
              onChange({
                maxResponseBytes: Math.max(1, Number(event.target.value) || 1) * 1024 * 1024
              })
            }
            type="number"
            value={Math.round(settings.maxResponseBytes / (1024 * 1024))}
          />
        </label>
        <label className="check-row">
          <input
            checked={settings.allowInsecureTls}
            onChange={(event) => onChange({ allowInsecureTls: event.target.checked })}
            type="checkbox"
          />
          <span>Allow insecure TLS (self-signed / internal CA certificates)</span>
        </label>
        {settings.allowInsecureTls && (
          <div className="status-box status-box--warning">
            TLS certificate verification is disabled for outgoing requests. Only enable this on trusted internal networks.
          </div>
        )}
        </section>
      </div>
    </section>
  );
}
