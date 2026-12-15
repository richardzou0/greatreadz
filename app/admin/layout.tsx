// Private pages: keep them out of search engines.
export const metadata = { title: "Test results · Greatreadz", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
