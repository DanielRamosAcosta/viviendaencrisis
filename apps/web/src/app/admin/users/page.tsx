import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { API_ROUTES, UserListQuery, UserPage } from "@viviendaencrisis/shared";
import { requireAdmin } from "@/lib/auth/admin";
import { serverApi } from "@/lib/auth/session";
import { AdminSkeleton, Forbidden, LoadError } from "@/components/admin/AdminFeedback";
import { AdminSubnav } from "@/components/admin/AdminSubnav";
import { UsersTable } from "@/components/admin/UsersTable";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import ui from "@/components/auth/ui.module.css";
import styles from "@/components/admin/admin.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.users");
  return { title: t("metaTitle") };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  const t = await getTranslations("admin.users");
  return (
    <>
      <PageHeader title={t("title")}>
        <AdminSubnav />
      </PageHeader>
      <div className={`container ${ui.page}`}>
        <Suspense fallback={<AdminSkeleton />}>
          <UsersSection searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

const PAGE_SIZE = 20;

const hrefFor = (q: UserListQuery, page: number) => {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  if (q.role) p.set("role", q.role);
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return `/admin/users${s ? `?${s}` : ""}`;
};

async function UsersSection({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const parsed = UserListQuery.safeParse({
    q: typeof sp.q === "string" && sp.q.trim() ? sp.q.trim() : undefined,
    role: typeof sp.role === "string" && sp.role ? sp.role : undefined,
    page: typeof sp.page === "string" ? sp.page : undefined,
    pageSize: PAGE_SIZE,
  });
  const query: UserListQuery = parsed.success ? parsed.data : { page: 1, pageSize: PAGE_SIZE };
  const self = hrefFor(query, query.page);

  const session = await requireAdmin(self);
  if (!session) return <Forbidden />;

  let data: UserPage;
  try {
    data = await serverApi(API_ROUTES.adminUsers, UserPage, {
      query: { q: query.q, role: query.role, page: query.page, pageSize: query.pageSize },
    });
  } catch {
    return <LoadError retryHref={self} />;
  }

  const t = await getTranslations("admin.users");
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return (
    <>
      <form className={styles.filters} action="/admin/users" method="get" role="search">
        <Field id="users-q" label={t("searchLabel")} className={styles.filterSearch}>
          {(control) => (
            <Input
              {...control}
              name="q"
              type="search"
              defaultValue={query.q ?? ""}
              maxLength={80}
              autoComplete="off"
              spellCheck={false}
            />
          )}
        </Field>
        <Field id="users-role" label={t("roleLabel")} className={styles.filterRole}>
          {(control) => (
            <Select {...control} name="role" defaultValue={query.role ?? ""}>
              <option value="">{t("roleAll")}</option>
              <option value="user">{t("roles.user")}</option>
              <option value="admin">{t("roles.admin")}</option>
            </Select>
          )}
        </Field>
        <div className={ui.actions}>
          <Button type="submit" variant="secondary">
            {t("search")}
          </Button>
          {query.q || query.role ? (
            <Button href="/admin/users" variant="link">
              {t("clear")}
            </Button>
          ) : null}
        </div>
      </form>

      <UsersTable
        key={self}
        users={data.items}
        total={data.total}
        currentUserId={session.user.id}
      />

      {pages > 1 ? (
        <nav className={styles.pagination} aria-label={t("pagination")}>
          <PageLink href={hrefFor(query, data.page - 1)} disabled={data.page <= 1} rel="prev">
            ← {t("prev")}
          </PageLink>
          <p aria-current="page">{t("pageOf", { page: data.page, pages })}</p>
          <PageLink href={hrefFor(query, data.page + 1)} disabled={data.page >= pages} rel="next">
            {t("next")} →
          </PageLink>
        </nav>
      ) : null}
    </>
  );
}

function PageLink({
  href,
  disabled,
  rel,
  children,
}: {
  href: string;
  disabled: boolean;
  rel: string;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <Button variant="outline" disabled>
        {children}
      </Button>
    );
  }
  return (
    <Button href={href} rel={rel} variant="outline">
      {children}
    </Button>
  );
}
