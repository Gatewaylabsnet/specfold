// @vitest-environment jsdom
import React from "react";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createCollection, createEmptyWorkspace, createEnvironment, createRequest } from "@openapi-collection-studio/core";
import { renderApp, studioMock } from "./App.testHelpers";
import { DEFAULT_SETTINGS, type AppSettings } from "../shared/contracts";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const reply = (value: string) => {
  const body = JSON.stringify({ marker: value });
  return { status: 200, statusText: "OK", durationMs: 1, sizeBytes: body.length, headers: {}, rawBody: body, body };
};
const send = () => screen.getByRole("button", { name: "Send" });

it("shows the latest failure and distinguishes it from historical success", async () => {
  const api = studioMock();
  vi.mocked(api.sendRequest).mockResolvedValueOnce(reply("before")).mockRejectedValueOnce(new Error("mocked failure"));
  const { user } = await renderApp(api);
  await user.click(send());
  expect(await screen.findByText(/"marker": "before"/)).toBeTruthy();
  await user.click(send());
  expect((await screen.findByRole("alert")).textContent).toContain("could not send");
  expect(screen.queryByText(/"marker": "before"/)).toBeNull();
  await user.selectOptions(screen.getByLabelText("History"), "1");
  expect(await screen.findByText(/"marker": "before"/)).toBeTruthy();
});

it("assigns the visible historical value and blocks cross-environment assignment", async () => {
  const workspace = createEmptyWorkspace("Test");
  const second = createEnvironment("Second");
  workspace.environments.push(second);
  const collection = createCollection("Demo");
  collection.requests.push(createRequest({ name: "Example", url: "https://fixture.test/health" }));
  workspace.collections.push(collection);
  const api = studioMock(workspace);
  vi.mocked(api.sendRequest).mockResolvedValueOnce(reply("first")).mockResolvedValueOnce(reply("second"));
  const { user } = await renderApp(api);
  await user.click(send());
  expect(await screen.findByText(/"marker": "first"/)).toBeTruthy();
  await user.click(send());
  await user.selectOptions(await screen.findByLabelText("History"), "1");
  await user.click(screen.getByText(/Advanced: save any response field/));
  fireEvent.change(screen.getByLabelText("Response field path"), { target: { value: "marker" } });
  fireEvent.change(screen.getByLabelText("Target variable name"), { target: { value: "chosen" } });
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(vi.mocked(api.saveWorkspace).mock.calls.at(-1)?.[0].environments[0].variables)
    .toEqual(expect.arrayContaining([expect.objectContaining({ name: "chosen", value: "first" })])));
  await user.selectOptions(screen.getByLabelText("Environment", { exact: true }), second.id);
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
});

it.each([false, true])("imports cURL into the explicit destination (existing: %s)", async (existing) => {
  const workspace = createEmptyWorkspace("Import");
  const first = createCollection("First");
  const second = createCollection("Second");
  workspace.collections.push(first, second);
  const api = studioMock(workspace);
  const { user } = await renderApp(api);
  await user.click(screen.getByRole("button", { name: "Import" }));
  fireEvent.change(await screen.findByLabelText("API specification or collection"), { target: { value: "curl https://fixture.test/health" } });
  if (existing) await user.selectOptions(screen.getByLabelText("Import destination"), second.id);
  await user.click(screen.getByRole("button", { name: "Import 1 request" }));
  await waitFor(() => {
    const saved = vi.mocked(api.saveWorkspace).mock.calls.at(-1)?.[0];
    expect(saved?.collections[0].requests).toHaveLength(0);
    expect(saved?.collections).toHaveLength(existing ? 2 : 3);
    expect(saved?.collections[existing ? 1 : 2].requests[0].url).toBe("https://fixture.test/health");
  });
  expect(api.sendRequest).not.toHaveBeenCalled();
});

it("keeps the selected request after safe re-import", async () => {
  const workspace = createEmptyWorkspace("Import");
  const collection = createCollection("Existing");
  const request = createRequest({ name: "Old label", url: "/health" });
  collection.requests.push(request);
  workspace.collections.push(collection);
  const api = studioMock(workspace);
  const { user } = await renderApp(api);
  await user.click(screen.getByRole("button", { name: "Import" }));
  fireEvent.change(await screen.findByLabelText("API specification or collection"), { target: { value: JSON.stringify({
    openapi: "3.0.3", info: { title: "Example", version: "1" },
    paths: { "/health": { get: { summary: "Health check", responses: { "200": { description: "OK" } } } } }
  }) } });
  await user.selectOptions(screen.getByLabelText("Import destination"), collection.id);
  await user.click(await screen.findByRole("button", { name: "Import 1 request" }));
  expect(await screen.findByRole("textbox", { name: "Request URL" })).toBeTruthy();
  await waitFor(() => expect(vi.mocked(api.saveWorkspace).mock.calls.at(-1)?.[0].collections[0].requests[0].id).toBe(request.id));
});

it("offers an offline example and creates a first request without sending it", async () => {
  const api = studioMock(createEmptyWorkspace("Getting started"));
  const { user } = await renderApp(api);
  await user.click(screen.getByRole("button", { name: "Try example" }));
  await user.click(screen.getByRole("button", { name: "Simulate send" }));
  expect(screen.getByText("Sample response · 200 OK")).toBeTruthy();
  expect(api.saveWorkspace).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "New request" }));
  expect(await screen.findByRole("textbox", { name: "Request URL" })).toBeTruthy();
  expect(api.sendRequest).not.toHaveBeenCalled();
});

it("saves the sensitive response viewing preference without sending a request", async () => {
  const { api, user } = await renderApp();
  await user.click(screen.getByRole("button", { name: "Settings" }));
  const display = await screen.findByLabelText("Sensitive response display");
  expect((display as HTMLSelectElement).value).toBe("masked");
  await user.selectOptions(display, "original");
  await waitFor(() => expect(api.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ sensitiveResponseDisplay: "original" })));
  expect(api.sendRequest).not.toHaveBeenCalled();
});

it.each([
  ["Keep responses masked", "masked"],
  ["Show original responses", "original"]
] as const)("asks on first open and remembers %s", async (choice, preference) => {
  let savedSettings: AppSettings = { ...DEFAULT_SETTINGS };
  const api = studioMock(createEmptyWorkspace("New workspace"));
  vi.mocked(api.loadSettings).mockImplementation(async () => savedSettings);
  vi.mocked(api.saveSettings).mockImplementation(async (settings) => {
    savedSettings = settings;
    return savedSettings;
  });
  const { user } = await renderApp(api);
  const heading = "How should sensitive responses open?";
  const prompt = await screen.findByRole("region", { name: heading });
  await user.click(within(prompt).getByRole("button", { name: choice }));
  await waitFor(() => expect(savedSettings.sensitiveResponseDisplay).toBe(preference));
  expect(screen.queryByRole("region", { name: heading })).toBeNull();
  cleanup();
  const reopened = await renderApp(api);
  await reopened.user.click(screen.getByRole("button", { name: "Settings" }));
  expect((await screen.findByLabelText("Sensitive response display") as HTMLSelectElement).value).toBe(preference);
  expect(screen.queryByRole("region", { name: heading })).toBeNull();
  expect(api.saveSettings).toHaveBeenCalledTimes(1);
  expect(api.sendRequest).not.toHaveBeenCalled();
});

it("waits for the saved setting before deciding whether to ask", async () => {
  const api = studioMock();
  let loadSettings!: (value: AppSettings) => void;
  vi.mocked(api.loadSettings).mockReturnValue(new Promise((resolve) => { loadSettings = resolve; }));
  await renderApp(api);
  const prompt = { name: "How should sensitive responses open?" };
  expect(screen.queryByRole("region", prompt)).toBeNull();
  await act(async () => loadSettings({ ...DEFAULT_SETTINGS, sensitiveResponseDisplay: "original" }));
  expect(screen.queryByRole("region", prompt)).toBeNull();
  expect(api.saveSettings).not.toHaveBeenCalled();
});
