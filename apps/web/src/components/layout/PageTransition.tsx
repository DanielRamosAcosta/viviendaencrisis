import { ViewTransition } from "react";

/**
 * Press plate change: wraps the routed content so a client-side navigation pulls the old sheet off the
 * press and prints the new one (styles in app/page-transition.css). Rendered from the route
 * templates, which remount on every route change, so enter/exit only fire on real route changes: searchParams
 * updates (filters, map levels) keep the same template and, with default="none", never animate.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="plate-in" exit="plate-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
