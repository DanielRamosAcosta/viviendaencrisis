"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { API_ROUTES, PublicUser, type AdminUpdateUserInput } from "@viviendaencrisis/shared";
import { api } from "@/lib/api";
import { errorKey } from "@/lib/auth/errors";
import { ConfirmDialog } from "@/components/auth/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Notice } from "@/components/ui/Notice";
import { Tag } from "@/components/ui/Tag";
import ui from "@/components/auth/ui.module.css";
import styles from "./admin.module.css";

export type UserAction = "grant" | "revoke" | "ban" | "unban" | "delete";

const PATCHES: Record<Exclude<UserAction, "delete">, AdminUpdateUserInput> = {
  grant: { role: "admin" },
  revoke: { role: "user" },
  ban: { banned: true },
  unban: { banned: false },
};

interface UsersTableProps {
  users: PublicUser[];
  total: number;
  currentUserId: string;
}

type Feedback = { tone: "success" | "error"; text: string } | null;

export function UsersTable({ users, total, currentUserId }: UsersTableProps) {
  const t = useTranslations("admin");
  const format = useFormatter();
  const router = useRouter();
  const [overrides, setOverrides] = useState<Record<string, PublicUser | null>>({});
  const [pending, setPending] = useState<{ user: PublicUser; action: UserAction } | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const rows = users
    .map((u) => (u.id in overrides ? overrides[u.id] : u))
    .filter((u): u is PublicUser => u !== null);

  async function run() {
    if (!pending) return;
    const { user, action } = pending;
    setBusy(true);
    setFeedback(null);
    const path = `${API_ROUTES.adminUsers}/${encodeURIComponent(user.id)}`;
    try {
      if (action === "delete") {
        await api(path, null, { method: "DELETE", credentials: "include" });
        setOverrides((o) => ({ ...o, [user.id]: null }));
      } else {
        const updated = await api(path, PublicUser, {
          method: "PATCH",
          body: PATCHES[action],
          credentials: "include",
        });
        setOverrides((o) => ({ ...o, [user.id]: updated }));
      }
      setFeedback({
        tone: "success",
        text: t(`actions.done.${action}`, { name: user.name || user.email }),
      });
      router.refresh();
    } catch (err) {
      setFeedback({ tone: "error", text: t(`errors.${errorKey(err)}`) });
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  const columns: DataTableColumn<PublicUser>[] = [
    {
      key: "name",
      header: t("users.colName"),
      rowHeader: true,
      cell: (u) => (
        <>
          {u.name || "—"}{" "}
          {u.id === currentUserId ? <span className={styles.you}>{t("users.you")}</span> : null}
        </>
      ),
    },
    {
      key: "email",
      header: t("users.colEmail"),
      cell: (u) => <span className={styles.email}>{u.email}</span>,
    },
    {
      key: "role",
      header: t("users.colRole"),
      cell: (u) => (
        <Tag tone={u.role === "admin" ? "ink" : "outline"}>{t(`users.roles.${u.role}`)}</Tag>
      ),
    },
    {
      key: "status",
      header: t("users.colStatus"),
      cell: (u) =>
        u.banned ? (
          <Tag tone="red">{t("users.status.banned")}</Tag>
        ) : (
          <span>{t("users.status.active")}</span>
        ),
    },
    {
      key: "created",
      header: t("users.colCreated"),
      numeric: true,
      cell: (u) => format.dateTime(new Date(u.createdAt), { dateStyle: "medium" }),
    },
    {
      key: "actions",
      header: t("users.colActions"),
      cell: (u) => {
        if (u.id === currentUserId) return "—";
        const actions: UserAction[] = [
          u.role === "admin" ? "revoke" : "grant",
          u.banned ? "unban" : "ban",
          "delete",
        ];
        return (
          <div
            className={styles.rowActions}
            role="group"
            aria-label={t("users.rowActions", { name: u.name || u.email })}
          >
            {actions.map((a) => (
              <Button
                key={a}
                variant={a === "delete" ? "primary" : "outline"}
                className={ui.compact}
                onClick={() => setPending({ user: u, action: a })}
                disabled={busy}
              >
                {t(`actions.${a}`)}
              </Button>
            ))}
          </div>
        );
      },
    },
  ];

  return (
    <>
      {feedback ? (
        <Notice tone={feedback.tone} live={feedback.tone === "error" ? "assertive" : "polite"}>
          {feedback.text}
        </Notice>
      ) : null}
      <DataTable
        className={styles.table}
        caption={t("users.caption", { total })}
        columns={columns}
        rows={rows}
        rowKey={(u) => u.id}
        empty={t("users.empty")}
      />
      <ConfirmDialog
        open={pending !== null}
        destructive={pending?.action === "delete" || pending?.action === "ban"}
        title={pending ? t(`actions.confirm.${pending.action}.title`) : ""}
        body={
          pending
            ? t(`actions.confirm.${pending.action}.body`, {
                who: pending.user.name
                  ? `${pending.user.name} (${pending.user.email})`
                  : pending.user.email,
              })
            : ""
        }
        confirmLabel={pending ? t(`actions.${pending.action}`) : ""}
        cancelLabel={t("actions.cancel")}
        pending={busy}
        pendingLabel={t("actions.pending")}
        onConfirm={() => void run()}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
