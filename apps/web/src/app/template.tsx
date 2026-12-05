import { PageTransition } from "@/components/layout/PageTransition";

// Templates remount on navigation (layouts persist), so the page change animates here. Sections with
// sibling routes (about, data, prices, admin) repeat this template: the root one only remounts when the
// top-level segment changes.
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
