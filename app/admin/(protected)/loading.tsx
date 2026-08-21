export default function AdminLoading() {
  return (
    <main className="admin-shell" aria-busy="true">
      <aside className="admin-sidebar" />
      <section className="admin-content">
        <div className="admin-loading-block" />
        <div className="admin-loading-list" />
      </section>
    </main>
  );
}
