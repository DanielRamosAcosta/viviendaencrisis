import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { renderEs } from "./test-utils";

const magicLink = vi.fn();
vi.mock("@/lib/auth/client", () => ({
  authClient: { signIn: { magicLink: (...a: unknown[]) => magicLink(...a) } },
}));

import { LoginForm, RESEND_COOLDOWN_S } from "./LoginForm";

const type = (value: string) =>
  fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value } });
const submit = () =>
  fireEvent.click(screen.getByRole("button", { name: "Enviar enlace de acceso" }));

describe("LoginForm", () => {
  beforeEach(() => magicLink.mockReset());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("requires an email and announces the error accessibly", async () => {
    renderEs(<LoginForm next="/account" />);
    submit();
    const input = screen.getByLabelText("Correo electrónico");
    expect(await screen.findByText("Escribe tu correo electrónico.")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toContain("login-email-error");
    expect(magicLink).not.toHaveBeenCalled();
  });

  it("rejects malformed emails", async () => {
    renderEs(<LoginForm next="/account" />);
    type("no-es-un-correo");
    submit();
    expect(await screen.findByText(/El correo no parece válido/)).toBeInTheDocument();
    expect(magicLink).not.toHaveBeenCalled();
  });

  it("sends absolute callback URLs and shows the confirmation with a resend cooldown", async () => {
    magicLink.mockResolvedValue({ data: { status: true }, error: null });
    renderEs(<LoginForm next="/admin/users" />);
    type(" ana@example.com ");
    submit();
    expect(await screen.findByRole("heading", { name: "Revisa tu correo" })).toHaveFocus();
    expect(magicLink).toHaveBeenCalledWith({
      email: "ana@example.com",
      callbackURL: `${window.location.origin}/admin/users`,
      errorCallbackURL: `${window.location.origin}/login?next=%2Fadmin%2Fusers`,
    });
    expect(screen.getByText("ana@example.com")).toBeInTheDocument();
    expect(screen.getByText(/caduca en 10 minutos/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: `Reenviar en ${RESEND_COOLDOWN_S} s` }),
    ).toBeDisabled();
  });

  it("enables resend after the cooldown", async () => {
    vi.useFakeTimers();
    magicLink.mockResolvedValue({ data: { status: true }, error: null });
    renderEs(<LoginForm next="/account" />);
    type("ana@example.com");
    await act(async () => submit());
    for (let i = 0; i < RESEND_COOLDOWN_S; i++) {
      await act(async () => vi.advanceTimersByTime(1000));
    }
    const resend = screen.getByRole("button", { name: "Reenviar enlace" });
    expect(resend).toBeEnabled();
    await act(async () => fireEvent.click(resend));
    expect(magicLink).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Te hemos enviado un enlace nuevo.")).toBeInTheDocument();
  });

  it("shows a rate-limit error from the API", async () => {
    magicLink.mockResolvedValue({
      data: null,
      error: { status: 429, message: "Too many requests" },
    });
    renderEs(<LoginForm next="/account" />);
    type("ana@example.com");
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(/demasiados enlaces/);
    expect(screen.getByLabelText("Correo electrónico")).toBeInTheDocument();
  });

  it("shows a generic error for other API failures", async () => {
    magicLink.mockResolvedValue({ data: null, error: { status: 500, message: "boom" } });
    renderEs(<LoginForm next="/account" />);
    type("ana@example.com");
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(/No hemos podido enviar el enlace/);
  });

  it("explains expired links coming back from verification", () => {
    renderEs(<LoginForm next="/account" linkError="expired" />);
    expect(screen.getByRole("alert")).toHaveTextContent(/ha caducado/);
  });
});
