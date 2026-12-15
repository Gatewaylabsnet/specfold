import {
  MissingVariablesError,
  flattenFolders,
  folderBaseUrl,
  environmentToMap,
  isCredentialName,
  prepareHttpRequest,
  REDACTED,
  resolveVariablesInText,
  type ApiRequest,
  type Collection,
  type Environment,
  type Folder
} from "@openapi-collection-studio/core";

export function inheritedBaseUrl(
  collection: Collection,
  folder: Folder,
  folderOptions: ReturnType<typeof flattenFolders>,
  environmentBaseUrl?: string
): string {
  const path = folderOptions.find((item) => item.folder.id === folder.id)?.path ?? [];
  const inherited = firstDefinedBaseUrl(
    folderBaseUrl(path.slice(0, -1)),
    collection.baseUrl,
    environmentBaseUrl
  );
  return inherited ? `Inherited: ${inherited}` : "https://api.example.com/proxy";
}

export function baseUrlRouting(
  collection: Collection,
  folder: Folder | undefined,
  folderOptions: ReturnType<typeof flattenFolders>,
  environmentBaseUrl?: string,
  environmentName?: string
): { effective: string; source: string } {
  if (!folder) {
    const collectionValue = normalizeBaseUrl(collection.baseUrl);
    const environmentValue = normalizeBaseUrl(environmentBaseUrl);
    const effective = collectionValue || environmentValue;
    return {
      effective,
      source: collectionValue
        ? "Collection default"
        : environmentValue
          ? `Inherited from ${environmentName ?? "active"} environment`
          : "Add a collection base URL to resolve relative requests."
    };
  }

  const path = folderOptions.find((item) => item.folder.id === folder.id)?.path ?? [folder];
  const ownValue = normalizeBaseUrl(folder.baseUrl);
  if (ownValue) return { effective: ownValue, source: `${folder.name} folder override` };

  const inheritedFolder = [...path.slice(0, -1)].reverse().find((candidate) => candidate.baseUrl?.trim());
  if (inheritedFolder?.baseUrl) {
    return { effective: inheritedFolder.baseUrl.trim(), source: `Inherited from ${inheritedFolder.name}` };
  }

  const collectionValue = normalizeBaseUrl(collection.baseUrl);
  const environmentValue = normalizeBaseUrl(environmentBaseUrl);
  const effective = collectionValue || environmentValue;
  return {
    effective,
    source: collectionValue
      ? `Inherited from ${collection.name}`
      : environmentValue
        ? `Inherited from ${environmentName ?? "active"} environment`
        : "No folder or collection base URL is configured."
  };
}

function normalizeBaseUrl(value: string | undefined): string {
  return value?.trim() ?? "";
}

function firstDefinedBaseUrl(...values: Array<string | undefined>): string {
  return values.map(normalizeBaseUrl).find(Boolean) ?? "";
}

export function resolveRoutePreview(
  request: ApiRequest,
  environment: Environment | undefined,
  collection: Collection | undefined,
  folder: Folder | undefined,
  folderOptions: ReturnType<typeof flattenFolders>
): { url: string; missing: string[]; routeNeeded?: true } {
  const folderPath = folder
    ? folderOptions.find((item) => item.folder.id === folder.id)?.path.map(({ baseUrl }) => ({ baseUrl })) ?? []
    : [];
  try {
    const url = prepareHttpRequest(request, environment, collection, folderPath).url;
    if (!/^https?:\/\//i.test(url)) return { url: "", missing: [], routeNeeded: true };
    const variables = environmentToMap(environment, collection, folderPath);
    const queryKey = request.auth.type === "apiKey" && request.auth.in === "query"
      ? resolveVariablesInText(request.auth.key, variables).value : undefined;
    return { url: maskRouteAddress(url, environment, queryKey), missing: [] };
  } catch (error) {
    if (error instanceof MissingVariablesError) {
      return {
        url: "",
        missing: error.variables.filter((variable) => !/^base(?:_|-)?url$/i.test(variable)),
        ...(error.variables.some((variable) => /^base(?:_|-)?url$/i.test(variable)) ? { routeNeeded: true as const } : {})
      };
    }
    return { url: "", missing: [], routeNeeded: true };
  }
}

/** Display and clipboard only. Never use this address as the transport URL. */
export function maskRouteAddress(input: string, environment?: Environment, queryKey?: string): string {
  let url: URL;
  try { url = new URL(input); } catch { return input ? "Address not available" : ""; }
  if (!/^https?:$/.test(url.protocol)) return "Address not available";
  if (url.username || url.password) {
    url.username = "";
    url.password = "";
    input = url.href;
  }
  const hide = (key: string) => isCredentialName(key) ||
    /^(?:key|sig|signature|credential|auth|session[_-]?id)$/i.test(key) || key === queryKey;
  const query = [...url.searchParams.entries()];
  if (query.some(([key]) => hide(key))) {
    url.search = new URLSearchParams(query.map(([key, value]) => [key, hide(key) ? REDACTED : value])).toString();
    input = url.href;
  }
  const secrets = environment?.variables.filter(({ enabled, secret, name, value }) =>
    enabled && value && (secret || isCredentialName(name))) ?? [];
  const variables = environmentToMap(environment);
  for (const { name, value } of secrets.sort((a, b) => b.value.length - a.value.length)) {
    const resolved = resolveVariablesInText(`{{${name.trim()}}}`, variables).value;
    for (const candidate of new Set([value, resolved].filter(Boolean))) {
      const encoded = new URLSearchParams({ value: candidate }).toString().slice(6);
      const path = new URLSearchParams({ value: candidate }).get("value") ?? "";
      for (const spelling of new Set([encodeURIComponent(path), encoded, candidate].filter(Boolean))) {
        input = input.split(spelling).join(REDACTED);
      }
    }
  }
  return input.replaceAll(encodeURIComponent(REDACTED), REDACTED);
}
