export default function AdminLoading() {
  return (
    <main className="admin-shell" aria-busy="true">
      <aside className="admin-sidebar" />
      <section className="admin-content">
        <div className="admin-loading-block" />
        <div className="admin-loading-products" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="admin-loading-product" key={index} />
          ))}
        </div>
      </section>
    </main>
  );
}
