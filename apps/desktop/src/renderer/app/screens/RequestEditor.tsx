import { useEffect, useRef, useState } from "react";
import { Copy, Plus, Send, Trash2, Wand2 } from "lucide-react";
import { collectionBearerForRequest, collectionTokenOrigin, findRequest, flattenFolders, folderAccessTokenVariable, isCollectionTokenIssuer, resolveCollectionTokenRequestUrl, type ApiRequest, type AuthConfig, type Collection, type Environment, type Folder, type HttpMethod } from "@openapi-collection-studio/core";
import { KeyValueEditor } from "../../components/KeyValueEditor";
import { HorizontalSplitPane } from "../../components/HorizontalSplitPane";
import { methods } from "../types";
import { activeRequestFolderId, authForType, tabLabel } from "../helpers";
import { baseUrlRouting, maskRouteAddress, resolveRoutePreview } from "../routing";
import type { RequestTab, ResponseHistoryEntry, ResponseState } from "../types";
import type { SensitiveResponseDisplay } from "../../../shared/contracts";
import { RequestBodyEditor } from "./RequestBodyEditor";
import { RequestAuthFields } from "./RequestAuthFields";
import { RequestActions } from "./RequestActions";
import { ResponsePanel } from "./ResponsePanel";
import type { TokenBindingContext } from "./ResponseTokenBinding";
import type { TokenBindingReview } from "../responseTokenBinding";
import { SyntheticDataPanel } from "./SyntheticDataPanel";

export function RequestWorkspace({
  activeCollection,
  activeEnvironmentBaseUrl,
  activeEnvironment,
  activeEnvironmentName,
  activeFolder,
  activeRequest,
  requestTab,
  response,
  folderOptions,
  isSending,
  onAddRequest,
  onAddJwtRequest,
  onDeleteFolder,
  onDuplicateFolder,
  onUpdateRequest,
  onUpdateFolderTokenVariable,
  onMoveRequest,
  onRequestTabChange,
  onSend,
  onCopyCurl,
  onConfigureRouting,
  onOpenRequest,
  onAssignResponseValue,
  onSaveResponseExample,
  environmentVariableNames,
  responseHistory,
  sensitiveResponseDisplay,
  tokenBindingContext,
  onToggleCollectionTokenCapture,
  onBindToken
}: {
  activeCollection?: Collection;
  activeEnvironmentBaseUrl?: string;
  activeEnvironment?: Environment;
  activeEnvironmentName?: string;
  activeFolder?: Folder;
  activeRequest?: ApiRequest;
  requestTab: RequestTab;
  response?: ResponseState;
  folderOptions: ReturnType<typeof flattenFolders>;
  isSending: boolean;
  responseHistory: ResponseHistoryEntry[];
  sensitiveResponseDisplay?: SensitiveResponseDisplay;
  tokenBindingContext?: Omit<TokenBindingContext, "folderId">;
  onToggleCollectionTokenCapture?(enabled: boolean): void;
  onBindToken?(review: TokenBindingReview): void;
  onAddRequest(): void;
  onAddJwtRequest(): void;
  onDeleteFolder(folderId: string): void;
  onDuplicateFolder(folderId: string): void;
  onUpdateRequest(recipe: (request: ApiRequest) => void): void;
  onUpdateFolderTokenVariable(folderId: string, variableName: string): void;
  onMoveRequest(folderId: string): void;
  onRequestTabChange(tab: RequestTab): void;
  onSend(): void;
  onCopyCurl(): void;
  onConfigureRouting(): void;
  onOpenRequest(requestId: string): void;
  onAssignResponseValue(response: ResponseState, path: string, variableName: string, secret: boolean, folderId?: string): void;
  onSaveResponseExample(response: ResponseState, sensitive?: boolean): void;
  environmentVariableNames: string[];
}) {
  const requestUrlInputRef = useRef<HTMLInputElement>(null);
  const requestFolderId = activeRequest ? activeRequestFolderId(activeCollection, activeRequest.id) : undefined;
  const requestFolder = requestFolderId
    ? folderOptions.find((option) => option.folder.id === requestFolderId)?.folder
    : undefined;
  // Tree selection may change while a request stays open. The preview must use
  // the request's own folder chain, not the incidental selected row.
  const routingFolder = activeRequest ? requestFolder : activeFolder;
  const routingFolderPath = routingFolder
    ? folderOptions.find((option) => option.folder.id === routingFolder.id)?.path ?? [routingFolder]
    : [];
  const inheritedTokenVariable = folderAccessTokenVariable(routingFolderPath);
  const parentTokenVariable = folderAccessTokenVariable(routingFolderPath.slice(0, -1));
  const routing = activeCollection
    ? baseUrlRouting(
        activeCollection,
        routingFolder,
        folderOptions,
        activeEnvironmentBaseUrl,
        activeEnvironmentName
      )
    : undefined;
  const routePreview = activeRequest
    ? resolveRoutePreview(activeRequest, activeEnvironment, activeCollection, routingFolder, folderOptions)
    : undefined;
  const isTokenRequest = activeRequest ? isTokenEndpointRequest(activeRequest) : false;
  const resolved = activeRequest && resolveCollectionTokenRequestUrl(activeRequest, activeEnvironment, activeCollection, routingFolderPath);
  const isIssuer = activeRequest ? isCollectionTokenIssuer(activeRequest, resolved) : false;
  const collectionTokenVariable = activeRequest
    ? collectionBearerForRequest(activeRequest, activeEnvironment, activeCollection, routingFolderPath)
    : undefined;
  const tokenEndpointNeedsAttention = Boolean(
    isTokenRequest && activeRequest && (
      !activeRequest.url.trim() ||
      routePreview?.missing.length ||
      routePreview?.routeNeeded
    )
  );
  const authorizationHeader = activeRequest?.headers.some(({ key, enabled }) => enabled && key.trim().toLowerCase() === "authorization");
  const binding = activeCollection?.autoTokenCaptureDisabled ? undefined : activeCollection?.autoAccessToken;
  const issuer = binding && activeCollection && findRequest(activeCollection, binding.issuerRequestId);
  const couldInherit = activeRequest?.auth.type === "none" && activeRequest.auth.inherit !== false &&
    !authorizationHeader && !isIssuer && !inheritedTokenVariable && binding && resolved;
  const sameOrigin = Boolean(binding && resolved && collectionTokenOrigin(resolved) === binding.origin);
  const needsToken = Boolean(couldInherit && sameOrigin && !collectionTokenVariable && issuer);
  const requestAuthSummary = activeRequest
    ? activeRequest.auth.type === "none" && authorizationHeader ? "Authorization header" :
      needsToken ? "Collection token unavailable" :
      couldInherit && !sameOrigin ? "Collection token not used for this origin" :
      authSummary(activeRequest.auth, inheritedTokenVariable, collectionTokenVariable)
    : "No request selected";

  return (
    <HorizontalSplitPane prioritizeBottom={Boolean(response || responseHistory.length)}
      top={<div className="request-panel">
        {activeCollection && !activeRequest && (
          <div className="base-url-panel base-url-panel--summary-only">
            <div className="base-url-panel__summary" role="note">
              <div className="base-url-panel__summary-copy">
                <span>Resolved route</span>
                <code>{maskRouteAddress(routing?.effective ?? "", activeEnvironment) || "Not configured"}</code>
                <small>{routing?.source}</small>
              </div>
              <button
                className="secondary-button"
                onClick={onConfigureRouting}
                type="button"
              >
                {routing?.effective ? "Edit route" : "Configure route"}
              </button>
            </div>
          </div>
        )}
        {activeRequest ? (
          <>
            <div className="request-line">
              <select
                aria-label="Method"
                onChange={(event) =>
                  onUpdateRequest((request) => {
                    request.method = event.target.value as HttpMethod;
                  })
                }
                value={activeRequest.method}
              >
                {methods.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
              <input
                aria-label="Request URL"
                placeholder={isTokenRequest ? "https://auth.example.com/token or {{baseUrl}}/auth/token" : "https://api.example.com/path"}
                onChange={(event) =>
                  onUpdateRequest((request) => {
                    request.url = event.target.value;
                  })
                }
                ref={requestUrlInputRef}
                value={activeRequest.url}
              />
              <button className="primary-button" disabled={isSending} onClick={onSend} type="button">
                <Send size={16} />
                {isSending ? "Sending" : "Send"}
              </button>
            </div>
            {tokenEndpointNeedsAttention && (
              <div className="token-endpoint-guidance" role="alert">
                <div>
                  <strong>Token endpoint needs a URL</strong>
                  <span>Enter the full token URL, or configure a base URL and use a path such as <code>{"{{baseUrl}}/auth/token"}</code>.</span>
                </div>
                <button className="secondary-button" onClick={() => requestUrlInputRef.current?.focus()} type="button">
                  {activeRequest.url.trim() ? "Edit token URL" : "Enter token URL"}
                </button>
                {!isAbsoluteUrl(activeRequest.url) && !routing?.effective && (
                  <button className="secondary-button" onClick={onConfigureRouting} type="button">
                    Configure route
                  </button>
                )}
              </div>
            )}
            {routePreview && (
              <div className="request-route request-route--compact">
                <div className="request-route__info" role="status">
                  <span>{routePreview.missing.length ? "Needs values" : routePreview.routeNeeded ? "Destination not set" : "Will send"}</span>
                  {routePreview.url && <code title={routePreview.url}>{routePreview.url}</code>}
                  {routePreview.missing.length > 0 && <small>Missing: {routePreview.missing.join(", ")}</small>}
                  {routePreview.url && <small>{isAbsoluteUrl(activeRequest.url) ? "Request URL" : routing?.source}</small>}
                  <small title={activeEnvironmentName}><strong>Auth</strong> {requestAuthSummary}</small>
                </div>
                {needsToken && issuer && <button className="secondary-button" type="button" onClick={() => onOpenRequest(issuer.request.id)}>Open token request</button>}
                {routePreview.routeNeeded && !tokenEndpointNeedsAttention && <button className="secondary-button" onClick={onConfigureRouting} type="button">Configure route</button>}
                {routePreview.url && !isAbsoluteUrl(activeRequest.url) && <button className="secondary-button" onClick={onConfigureRouting} type="button">Edit route</button>}
                {routePreview.url && (
                  <button
                    aria-label="Copy resolved URL"
                    className="secondary-button"
                    onClick={() => void navigator.clipboard.writeText(routePreview.url)}
                    title="Copy resolved URL"
                    type="button"
                  >
                    <Copy size={14} />
                    Copy
                  </button>
                )}
              </div>
            )}
            <div className="request-meta">
              <RequestNameInput
                key={activeRequest.id}
                name={activeRequest.name}
                onCommit={(name) =>
                  onUpdateRequest((request) => {
                    request.name = name;
                  })
                }
              />
              <RequestActions folderId={requestFolderId} folders={folderOptions} onMove={onMoveRequest} onCopy={onCopyCurl} />
            </div>
            <div className="request-tabs">
              {(["params", "auth", "headers", "body"] as RequestTab[]).map((tab) => (
                <button
                  className={requestTab === tab ? "tab is-active" : "tab"}
                  key={tab}
                  onClick={() => onRequestTabChange(tab)}
                  type="button"
                >
                  {tabLabel(tab)}
                </button>
              ))}
            </div>
            <RequestTabPanel
              collection={activeCollection}
              collectionTokenVariable={collectionTokenVariable}
              onToggleCollectionTokenCapture={isIssuer || activeCollection?.autoAccessToken ? onToggleCollectionTokenCapture : undefined}
              activeRequest={activeRequest}
              folderAuthScope={routingFolder ? {
                folder: routingFolder,
                parentVariable: parentTokenVariable
              } : undefined}
              folderAccessTokenVariable={inheritedTokenVariable}
              onUpdateFolderTokenVariable={onUpdateFolderTokenVariable}
              onUpdateRequest={onUpdateRequest}
              tab={requestTab}
            />
          </>
        ) : (
          <div className="empty-state">
            <h2>{activeFolder ? activeFolder.name : "No request selected"}</h2>
            {activeFolder && (
              <p className="empty-state__hint">
                Folder selected. Add a request here or manage the folder.
              </p>
            )}
            <div className="button-row">
              <button className="primary-button" disabled={!activeCollection} onClick={onAddRequest} type="button">
                <Plus size={16} />
                New request
              </button>
              <button className="secondary-button" disabled={!activeCollection} onClick={onAddJwtRequest} type="button">
                <Wand2 size={16} />
                JWT request
              </button>
              {activeFolder && (
                <>
                  <button className="secondary-button" onClick={() => onDuplicateFolder(activeFolder.id)} type="button">
                    <Copy size={16} />
                    Duplicate folder
                  </button>
                  <button className="danger-button" onClick={() => onDeleteFolder(activeFolder.id)} type="button">
                    <Trash2 size={16} />
                    Delete folder
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>}
      bottom={<ResponsePanel
        key={activeRequest?.id}
        tokenBindingContext={tokenBindingContext ? { ...tokenBindingContext, folderId: routingFolder?.id } : undefined}
        onBindToken={onBindToken}
        tokenIssuer={isIssuer}
        isSending={isSending}
        activeEnvironmentId={activeEnvironment?.id}
        response={response}
        sensitiveResponseDisplay={sensitiveResponseDisplay}
        history={responseHistory}
        onAssignResponseValue={onAssignResponseValue}
        onSaveResponseExample={onSaveResponseExample}
        environmentVariableNames={environmentVariableNames}
        folderTokenTarget={routingFolder ? {
          id: routingFolder.id,
          name: routingFolder.name,
          variableName: routingFolder.accessTokenVariable
        } : undefined}
      />}
    />
  );
}

function authSummary(auth: AuthConfig, inheritedTokenVariable?: string, collectionTokenVariable?: string): string {
  if (auth.type === "none") return collectionTokenVariable ? "Bearer · collection token" : auth.inherit === false ? "No inherited auth" : "None";
  if (auth.type === "basic") return "Basic";
  if (auth.type === "apiKey") return `API key · ${auth.in}`;
  const folderReference = inheritedTokenVariable ? `{{${inheritedTokenVariable}}}` : undefined;
  if (folderReference && auth.token === folderReference) return `Bearer · folder token (${inheritedTokenVariable})`;
  return auth.token.trim() ? "Bearer token" : "Bearer · missing token";
}

function isTokenEndpointRequest(request: ApiRequest): boolean {
  return /(jwt|oauth|token)/i.test(`${request.name} ${request.url}`);
}

function isAbsoluteUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

function RequestNameInput({ name, onCommit }: { name: string; onCommit(name: string): void }) {
  const [draft, setDraft] = useState(name);

  useEffect(() => {
    setDraft(name);
  }, [name]);

  const commit = () => {
    if (draft !== name) {
      onCommit(draft);
    }
  };

  return (
    <input
      aria-label="Request name"
      onBlur={commit}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      value={draft}
    />
  );
}

export function RequestTabPanel({
  collection,
  collectionTokenVariable,
  onToggleCollectionTokenCapture,
  activeRequest,
  folderAuthScope,
  folderAccessTokenVariable,
  tab,
  onUpdateFolderTokenVariable,
  onUpdateRequest
}: {
  collection?: Collection;
  collectionTokenVariable?: string;
  onToggleCollectionTokenCapture?(enabled: boolean): void;
  activeRequest: ApiRequest;
  folderAuthScope?: {
    folder: Folder;
    parentVariable?: string;
  };
  folderAccessTokenVariable?: string;
  tab: RequestTab;
  onUpdateFolderTokenVariable(folderId: string, variableName: string): void;
  onUpdateRequest(recipe: (request: ApiRequest) => void): void;
}) {
  if (tab === "params") {
    return (
      <div className="tab-panel">
        <h3>Query parameters</h3>
        <KeyValueEditor
          onChange={(values) =>
            onUpdateRequest((request) => {
              request.queryParams = values;
            })
          }
          values={activeRequest.queryParams}
        />
        <h3>Path parameters</h3>
        <KeyValueEditor
          onChange={(values) =>
            onUpdateRequest((request) => {
              request.pathParams = values;
            })
          }
          values={activeRequest.pathParams}
        />
      </div>
    );
  }

  if (tab === "headers") {
    return (
      <div className="tab-panel">
        <h3>Headers</h3>
        <KeyValueEditor
          onChange={(values) =>
            onUpdateRequest((request) => {
              request.headers = values;
            })
          }
          values={activeRequest.headers}
        />
      </div>
    );
  }

  if (tab === "auth") {
    return (
      <div className="tab-panel tab-panel--narrow">
        <label className="field">
          <span>Auth type</span>
          <select
            onChange={(event) =>
              onUpdateRequest((request) => {
                request.auth = event.target.value === "no-inherit"
                  ? { type: "none", inherit: false }
                  : authForType(event.target.value as AuthConfig["type"]);
              })
            }
            value={activeRequest.auth.type === "none" && activeRequest.auth.inherit === false ? "no-inherit" : activeRequest.auth.type}
          >
            <option value="none">Inherit collection auth</option>
            <option value="no-inherit">Do not inherit auth</option>
            <option value="bearer">Bearer token</option>
            <option value="basic">Basic</option>
            <option value="apiKey">API key</option>
          </select>
        </label>
        {activeRequest.auth.type === "none" && activeRequest.auth.inherit === false && <p className="ops-hint">Automatic collection auth is off for this request. Explicit headers are unchanged.</p>}
        <RequestAuthFields
          auth={activeRequest.auth}
          collectionTokenVariable={collectionTokenVariable}
          collectionTokenSettings={collection && onToggleCollectionTokenCapture ? {
            enabled: collection.autoTokenCaptureDisabled !== true, onChange: onToggleCollectionTokenCapture
          } : undefined}
          folderAuthScope={folderAuthScope}
          folderAccessTokenVariable={folderAccessTokenVariable}
          onFolderTokenVariableChange={onUpdateFolderTokenVariable}
          onChange={(auth) =>
            onUpdateRequest((request) => {
              request.auth = auth;
            })
          }
        />
      </div>
    );
  }

  return (
    <><RequestBodyEditor
      body={activeRequest.body}
      onChange={(body) =>
        onUpdateRequest((request) => {
          request.body = body;
        })
      }
    />{collection && <SyntheticDataPanel key={activeRequest.id} request={activeRequest} collection={collection}
      onApply={(body) => onUpdateRequest((request) => { request.body = body; })} />}</>
  );
}
