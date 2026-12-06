import "../../../client/admin.css"

export default function AdminLayout({ title, description, children }) {
  return (
    <main className="site-layout admin-workspace">
      <div className="page-content">
        <header className="admin-page-heading">
          <p className="admin-eyebrow">Vị Quê · Không gian quản lý</p>
          <h1>{title}</h1>
          <p className="admin-intro">{description}</p>
        </header>
        {children}
      </div>
    </main>
  )
}
