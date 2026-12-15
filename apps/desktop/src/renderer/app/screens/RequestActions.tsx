import { Terminal } from "lucide-react";
import type { flattenFolders } from "@openapi-collection-studio/core";

export function RequestActions({ folderId, folders, onMove, onCopy }: {
  folderId?: string;
  folders: ReturnType<typeof flattenFolders>;
  onMove(folderId: string): void;
  onCopy(): void;
}) {
  return (
    <details className="request-actions" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }} onKeyDown={(event) => {
      if (event.key !== "Escape") return;
      event.currentTarget.open = false;
      event.currentTarget.querySelector("summary")?.focus();
    }}>
      <summary aria-label="Request actions" title="Request actions">⋯</summary>
      <div className="request-actions__content">
        <label className="field">
          <span>Move request</span>
          <select onChange={(event) => onMove(event.target.value)} value={folderId ?? ""}>
            <option value="">Collection root</option>
            {folders.map(({ folder, path }) => (
              <option key={folder.id} value={folder.id}>{path.map((item) => item.name).join(" / ")}</option>
            ))}
          </select>
        </label>
        <button className="secondary-button" type="button" onClick={onCopy}><Terminal size={16} />Copy as cURL</button>
      </div>
    </details>
  );
}
