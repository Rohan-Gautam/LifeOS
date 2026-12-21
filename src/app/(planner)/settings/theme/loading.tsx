export default function Loading() {
  return (
    <section
      aria-label="Loading settings/theme"
      aria-busy="true"
      className="glass animate-pulse"
      style={{ minHeight: 180 }}
    >
      <div className="tiles">
        {Array.from({ length: 3 }, (_, i) => (
          <div className="tile h-24" key={i} />
        ))}
      </div>
    </section>
  );
}
