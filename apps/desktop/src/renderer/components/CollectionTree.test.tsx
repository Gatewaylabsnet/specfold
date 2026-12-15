// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCollection, createFolder, createRequest } from "@openapi-collection-studio/core";
import { CollectionTree } from "./CollectionTree";

afterEach(cleanup);

describe("collection tree", () => {
  it("collapses nested folders independently and reveals matches while searching", async () => {
    const collection = createCollection("Hierarchy API");
    const accounts = createFolder("Accounts");
    const orders = createFolder("Orders");
    accounts.requests.push(createRequest({ name: "Find account", method: "GET", url: "/accounts/{id}" }));
    orders.requests.push(createRequest({ name: "Find order", method: "GET", url: "/orders/{id}" }));
    accounts.folders.push(orders);
    collection.folders.push(accounts);
    const noop = vi.fn();
    const onSelectFolder = vi.fn();
    const user = userEvent.setup();

    render(<CollectionTree
      activeCollectionId={collection.id}
      collections={[collection]}
      onDeleteCollection={noop}
      onDeleteFolder={noop}
      onDeleteRequest={noop}
      onDuplicateFolder={noop}
      onDuplicateRequest={noop}
      onMoveFolderTo={noop}
      onMoveRequestTo={noop}
      onRenameCollection={noop}
      onRenameFolder={noop}
      onRenameRequest={noop}
      onToggleRequestFavorite={noop}
      onSelectCollection={noop}
      onSelectFolder={onSelectFolder}
      onSelectRequest={noop}
    />);

    const accountsButton = screen.getByRole("button", { name: /^Accounts/ });
    const collapseAccounts = screen.getByRole("button", { name: "Collapse Accounts" });
    expect(collapseAccounts.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Find account")).toBeTruthy();
    expect(screen.getByText("Find order")).toBeTruthy();

    await user.click(collapseAccounts);
    expect(screen.getByRole("button", { name: "Expand Accounts" }).getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Find account")).toBeNull();
    expect(screen.queryByText("Find order")).toBeNull();

    await user.type(screen.getByRole("textbox", { name: "Search requests" }), "order");
    expect(screen.getByText("Find order")).toBeTruthy();
    await user.clear(screen.getByRole("textbox", { name: "Search requests" }));
    expect(screen.queryByText("Find order")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Expand Accounts" }));
    await user.click(screen.getByRole("button", { name: "Collapse Orders" }));
    expect(screen.getByText("Find account")).toBeTruthy();
    expect(screen.queryByText("Find order")).toBeNull();

    await user.click(accountsButton);
    expect(onSelectFolder).toHaveBeenCalledWith(accounts.id, collection.id);
  });

  it("supports selection, search, and inline rename", async () => {
    const first = createCollection("First API");
    first.requests.push(createRequest({ name: "Find account", method: "GET", url: "/account" }));
    const second = createCollection("Second API");
    const onSelectCollection = vi.fn();
    const onRenameCollection = vi.fn();
    const noop = vi.fn();
    const user = userEvent.setup();
    render(<CollectionTree
      collections={[first, second]}
      onDeleteCollection={noop}
      onDeleteFolder={noop}
      onDeleteRequest={noop}
      onDuplicateFolder={noop}
      onDuplicateRequest={noop}
      onMoveFolderTo={noop}
      onMoveRequestTo={noop}
      onRenameCollection={onRenameCollection}
      onRenameFolder={noop}
      onRenameRequest={noop}
      onToggleRequestFavorite={noop}
      onSelectCollection={onSelectCollection}
      onSelectFolder={noop}
      onSelectRequest={noop}
    />);

    await user.click(screen.getByRole("button", { name: "First API" }));
    expect(onSelectCollection).toHaveBeenCalledWith(first.id);
    await user.type(screen.getByRole("textbox", { name: "Search requests" }), "account");
    expect(screen.getByText("Find account")).toBeTruthy();
    await user.clear(screen.getByRole("textbox", { name: "Search requests" }));
    await user.dblClick(screen.getByRole("button", { name: "Second API" }));
    const renameInput = screen.getByDisplayValue("Second API");
    await user.clear(renameInput);
    await user.type(renameInput, "Renamed API{Enter}");
    expect(onRenameCollection).toHaveBeenCalledWith(second.id, "Renamed API");
  });

  it("selects from the label and collapses only from the disclosure button", async () => {
    const collection = createCollection("Active API");
    collection.requests.push(createRequest({ name: "List records", method: "GET", url: "/records" }));
    const noop = vi.fn();
    const user = userEvent.setup();
    render(<CollectionTree
      activeCollectionId={collection.id}
      collections={[collection]}
      onDeleteCollection={noop}
      onDeleteFolder={noop}
      onDeleteRequest={noop}
      onDuplicateFolder={noop}
      onDuplicateRequest={noop}
      onMoveFolderTo={noop}
      onMoveRequestTo={noop}
      onRenameCollection={noop}
      onRenameFolder={noop}
      onRenameRequest={noop}
      onToggleRequestFavorite={noop}
      onSelectCollection={noop}
      onSelectFolder={noop}
      onSelectRequest={noop}
    />);

    await user.click(screen.getByRole("button", { name: "Active API" }));

    expect(noop).toHaveBeenCalledWith(collection.id);
    expect(screen.getByText("List records")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Collapse Active API" }));
    expect(screen.getByRole("button", { name: "Expand Active API" })).toBeTruthy();
    expect(screen.queryByText("List records")).toBeNull();
    expect(noop).toHaveBeenCalledTimes(1);
    await user.type(screen.getByRole("textbox", { name: "Search requests" }), "not found");
    expect(screen.getByRole("status").textContent).toMatch(/No matching/);
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.queryByText("List records")).toBeNull();
  });

  it("fires selected folder row actions without treating them as row selection", async () => {
    const collection = createCollection("Action API");
    const folder = createFolder("New Folder");
    collection.folders.push(folder);
    const onDeleteFolder = vi.fn();
    const onDuplicateFolder = vi.fn();
    const onSelectFolder = vi.fn();
    const noop = vi.fn();
    const user = userEvent.setup();

    render(<CollectionTree
      activeCollectionId={collection.id}
      collections={[collection]}
      selectedFolderId={folder.id}
      onDeleteCollection={noop}
      onDeleteFolder={onDeleteFolder}
      onDeleteRequest={noop}
      onDuplicateFolder={onDuplicateFolder}
      onDuplicateRequest={noop}
      onMoveFolderTo={noop}
      onMoveRequestTo={noop}
      onRenameCollection={noop}
      onRenameFolder={noop}
      onRenameRequest={noop}
      onToggleRequestFavorite={noop}
      onSelectCollection={noop}
      onSelectFolder={onSelectFolder}
      onSelectRequest={noop}
    />);

    await user.click(screen.getByTitle("Actions for New Folder"));
    await user.click(screen.getByRole("button", { name: "Duplicate item" }));
    await user.click(screen.getByTitle("Actions for New Folder"));
    await user.click(screen.getByRole("button", { name: "Delete item" }));

    expect(onDuplicateFolder).toHaveBeenCalledWith(folder.id);
    expect(onDeleteFolder).toHaveBeenCalledWith(folder.id);
    expect(onSelectFolder).not.toHaveBeenCalled();
  });
});
