import type { ConnectionProfile } from "../workflow/types";

export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "OPTIONS"
  | "HEAD";

export type BodyMode = "none" | "json" | "raw" | "form" | "multipart";

export interface KeyValue {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
  description?: string;
}

export type MultipartFieldType = "text" | "file";

/**
 * One multipart/form-data part. File bytes never live in the workspace: the
 * desktop process issues an opaque, session-only uploadId after an explicit
 * file-picker selection.
 */
export interface MultipartField {
  id: string;
  key: string;
  enabled: boolean;
  type: MultipartFieldType;
  value: string;
  uploadId?: string;
  fileName?: string;
  contentType?: string;
  sizeBytes?: number;
  description?: string;
  /** Preserve an imported array schema even when only one editable row exists. */
  isArray?: boolean;
  required?: boolean;
}

export interface RequestBody {
  mode: BodyMode;
  contentType?: string;
  raw?: string;
  /** Field pairs for mode "form" (application/x-www-form-urlencoded). */
  form?: KeyValue[];
  /** Text and file parts for mode "multipart" (multipart/form-data). */
  multipart?: MultipartField[];
  /** OpenAPI requestBody required state; undefined keeps legacy export behavior. */
  required?: boolean;
  json?: unknown;
  schema?: unknown;
}

export type AuthConfig =
  | { type: "none"; inherit?: false }
  | { type: "bearer"; token: string }
  | { type: "basic"; username: string; password: string }
  | { type: "apiKey"; key: string; value: string; in: "header" | "query" };

export interface ResponseExample {
  id: string;
  name: string;
  status: number;
  headers: KeyValue[];
  body?: string;
  contentType?: string;
}

export interface OpenApiMetadata {
  sourceFormat?:
    | "openapi3"
    | "swagger2"
    | "collection-json"
    | "postman"
    | "insomnia"
    | "har"
    | "http-file";
  documentVersion?: string;
  title?: string;
  version?: string;
  servers?: string[];
  basePath?: string;
  path?: string;
  method?: string;
  operationId?: string;
  tags?: string[];
  components?: Record<string, unknown>;
  securitySchemes?: Record<string, unknown>;
  /** Declared document security, retained separately from user-edited request auth. */
  security?: unknown;
  /** Safe merge retained older shared components; a fresh baseline is needed for semantic comparison. */
  contractSourceUncertain?: boolean;
  /** Request contract was refreshed independently of the saved runnable request. */
  schemaRefreshed?: boolean;
  rawOperation?: unknown;
  /** Merged path/operation parameters retained for source-example provenance. */
  rawParameters?: unknown[];
}

export interface ApiRequest {
  id: string;
  name: string;
  /** Keeps frequently used requests at the top of their folder in the tree. */
  favorite?: boolean;
  description?: string;
  method: HttpMethod;
  url: string;
  queryParams: KeyValue[];
  pathParams: KeyValue[];
  headers: KeyValue[];
  body: RequestBody;
  auth: AuthConfig;
  responseExamples: ResponseExample[];
  openApi?: OpenApiMetadata;
}

export interface Folder {
  id: string;
  name: string;
  /** Overrides the collection/environment base URL for requests in this subtree. */
  baseUrl?: string;
  /** Environment variable used as the inherited bearer token for this subtree. */
  accessTokenVariable?: string;
  description?: string;
  folders: Folder[];
  requests: ApiRequest[];
  openApi?: OpenApiMetadata;
}

export interface Collection {
  id: string;
  name: string;
  version?: string;
  baseUrl?: string;
  /** Local-only, origin-bound default. The value lives in an environment secret. */
  autoAccessToken?: CollectionAccessTokenBinding;
  /** Disables automatic capture and use of the collection default. */
  autoTokenCaptureDisabled?: boolean;
  description?: string;
  folders: Folder[];
  requests: ApiRequest[];
  openApi?: OpenApiMetadata;
}

export interface CollectionAccessTokenBinding {
  variableName: string;
  issuerRequestId: string;
  origin: string;
}

export interface EnvironmentVariable {
  id: string;
  name: string;
  value: string;
  enabled: boolean;
  secret?: boolean;
}

export interface Environment {
  id: string;
  name: string;
  variables: EnvironmentVariable[];
}

export interface Workspace {
  id: string;
  schemaVersion: 1;
  name: string;
  collections: Collection[];
  environments: Environment[];
  activeEnvironmentId?: string;
  /** Optional reference-only workflow setup; schema 1 and ordinary requests are unchanged. */
  connectionProfiles?: ConnectionProfile[];
  updatedAt: string;
}

export type GroupingStrategy = "tags" | "firstPathSegment" | "singleFolder";
