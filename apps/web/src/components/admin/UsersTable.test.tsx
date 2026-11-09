import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { PublicUser } from "@viviendaencrisis/shared";
import { json, polyfillDialog, renderEs } from "@/components/auth/test-utils";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

import { UsersTable } from "./UsersTable";

const user = (over: Partial<PublicUser>): PublicUser => ({
  id: "u1",
  email: "ana@example.com",
  name: "Ana",
  role: "user",
  emailVerified: true,
  banned: false,
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-01T10:00:00.000Z",
  ...over,
});

const ana = user({});
const me = user({ id: "me", email: "admin@example.com", name: "Admin", role: "admin" });
const fetchMock = vi.fn();

const row = (name: string) => screen.getByRole("row", { name: new RegExp(name) });
const dialog = () => screen.getByRole("dialog");

describe("UsersTable", () => {
  beforeAll(polyfillDialog);
  beforeEach(() => {
    fetchMock.mockReset();
    refresh.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders an empty state", () => {
    renderEs(<UsersTable users={[]} total={0} currentUserId="me" />);
    expect(screen.getByText("No hay usuarios que coincidan con la búsqueda.")).toBeInTheDocument();
  });

  it("does not offer actions on the current admin's own row", () => {
    renderEs(<UsersTable users={[me, ana]} total={2} currentUserId="me" />);
    expect(within(row("Admin")).queryByRole("button")).toBeNull();
    expect(within(row("Ana")).getByRole("button", { name: "Hacer admin" })).toBeInTheDocument();
  });

  it("grants admin after confirmation and announces success", async () => {
    fetchMock.mockResolvedValue(json({ ...ana, role: "admin" }));
    renderEs(<UsersTable users={[me, ana]} total={2} currentUserId="me" />);
    fireEvent.click(within(row("Ana")).getByRole("button", { name: "Hacer admin" }));
    expect(dialog()).toHaveTextContent("¿Dar rol de administración?");
    expect(within(dialog()).getByRole("button", { name: "Cancelar" })).toHaveFocus();
    fireEvent.click(within(dialog()).getByRole("button", { name: "Hacer admin" }));

    expect(await screen.findByText("Ana ahora tiene rol de administración.")).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/admin\/users\/u1$/);
    expect(init).toMatchObject({
      method: "PATCH",
      credentials: "include",
      body: JSON.stringify({ role: "admin" }),
    });
    expect(within(row("Ana")).getByRole("button", { name: "Quitar admin" })).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  it("cancelling the dialog does not call the API", () => {
    renderEs(<UsersTable users={[ana]} total={1} currentUserId="me" />);
    fireEvent.click(within(row("Ana")).getByRole("button", { name: "Bloquear" }));
    fireEvent.click(within(dialog()).getByRole("button", { name: "Cancelar" }));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a clear message for the last_admin conflict", async () => {
    const other = user({ id: "u2", name: "Berta", email: "berta@example.com", role: "admin" });
    fetchMock.mockResolvedValue(
      json({ error: { code: "last_admin", message: "Last admin" } }, 409),
    );
    renderEs(<UsersTable users={[other]} total={1} currentUserId="me" />);
    fireEvent.click(within(row("Berta")).getByRole("button", { name: "Quitar admin" }));
    fireEvent.click(within(dialog()).getByRole("button", { name: "Quitar admin" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/última cuenta de administración/);
    expect(within(row("Berta")).getByText("Admin")).toBeInTheDocument();
  });

  it("removes the row after deleting", async () => {
    fetchMock.mockResolvedValue(json(null, 204));
    renderEs(<UsersTable users={[ana]} total={1} currentUserId="me" />);
    fireEvent.click(within(row("Ana")).getByRole("button", { name: "Eliminar" }));
    fireEvent.click(within(dialog()).getByRole("button", { name: "Eliminar" }));
    await waitFor(() => expect(screen.queryByRole("row", { name: /Ana/ })).toBeNull());
    expect(screen.getByText("Cuenta de Ana eliminada.")).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "DELETE" });
  });
});
