import { describe, expect, it } from "vitest";
import { createCollection, createEnvironment, createFolder, createRequest } from "@openapi-collection-studio/core";
import { createEnvironmentVariable } from "./helpers";
import { baseUrlRouting, resolveRoutePreview } from "./routing";

describe("resolveRoutePreview", () => {
  it("uses the nearest folder base URL and resolves variables before Send", () => {
    const collection = createCollection("Gateway");
    collection.baseUrl = "https://collection.example";
    const folder = createFolder("Proxy");
    folder.baseUrl = "https://proxy.example/service";
    const request = createRequest({ name: "Get", method: "GET", url: "/users/{id}" });
    request.pathParams.push({ id: "path_1", key: "id", value: "42", enabled: true });
    request.queryParams.push({ id: "query_1", key: "page", value: "2", enabled: true });
    folder.requests.push(request);
    collection.folders.push(folder);
    const environment = createEnvironment("Dev");
    environment.variables = [createEnvironmentVariable("baseUrl", "https://environment.example")];

    expect(resolveRoutePreview(request, environment, collection, folder, [{ folder, path: [folder] }])).toEqual({
      url: "https://proxy.example/service/users/42?page=2",
      missing: []
    });
  });

  it("names missing variables without preventing the editor from rendering", () => {
    const request = createRequest({ name: "Get", method: "GET", url: "{{baseUrl}}/users/{{id}}" });

    expect(resolveRoutePreview(request, undefined, undefined, undefined, [])).toEqual({
      url: "",
      missing: ["id"],
      routeNeeded: true
    });
  });

  it("does not warn when only baseUrl is missing", () => {
    const request = createRequest({ name: "Get", method: "GET", url: "{{baseUrl}}/users" });

    expect(resolveRoutePreview(request, undefined, undefined, undefined, [])).toEqual({
      url: "",
      missing: [],
      routeNeeded: true
    });
  });

  it("does not warn when a base URL alias is missing", () => {
    const request = createRequest({ name: "Get", method: "GET", url: "{{baseURL}}/users" });

    expect(resolveRoutePreview(request, undefined, undefined, undefined, [])).toEqual({
      url: "",
      missing: [],
      routeNeeded: true
    });
  });

  it("resolves the Postman-style baseURL alias from a collection route", () => {
    const collection = createCollection("Gateway");
    collection.baseUrl = "https://api.tarimorman.gov.tr/ureticikayit";
    const request = createRequest({ name: "List", method: "GET", url: "{{baseURL}}/ruhsat" });

    expect(resolveRoutePreview(request, undefined, collection, undefined, [])).toEqual({
      url: "https://api.tarimorman.gov.tr/ureticikayit/ruhsat",
      missing: []
    });
  });

  it("accepts an inherited environment base URL for a relative request", () => {
    const collection = createCollection("Gateway");
    collection.baseUrl = "   ";
    const request = createRequest({ name: "Get", method: "GET", url: "/users" });
    const environment = createEnvironment("Dev");
    environment.variables = [createEnvironmentVariable("baseUrl", "https://environment.example/api")];

    expect(baseUrlRouting(collection, undefined, [], "https://environment.example/api", "Dev")).toEqual({
      effective: "https://environment.example/api",
      source: "Inherited from Dev environment"
    });
    expect(resolveRoutePreview(request, environment, collection, undefined, [])).toEqual({
      url: "https://environment.example/api/users",
      missing: []
    });
  });

  it("does not expose protected variables, URL credentials, or configured query credentials in display text", () => {
    const request = createRequest({ name: "Route preview", url: "https://demo:example@fixture.test/v1/{id}" });
    request.pathParams.push({ id: "path", key: "id", value: "{{privateValue}}", enabled: true });
    request.auth = { type: "apiKey", in: "query", key: "app", value: "demo-key" };
    const environment = createEnvironment("Test");
    environment.variables.push({ ...createEnvironmentVariable("privateValue", "sample value"), secret: true });
    const preview = resolveRoutePreview(request, environment, undefined, undefined, []);
    expect(preview.url).toBe("https://fixture.test/v1/[REDACTED]?app=[REDACTED]");
    expect(preview.missing).toEqual([]);
  });
});
