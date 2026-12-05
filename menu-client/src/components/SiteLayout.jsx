export default function SiteLayout({ title, children }) {
  return <main className="site-layout"><div className="page-content"><h1>{title}</h1>{children}</div></main>
}
