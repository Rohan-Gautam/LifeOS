export default function Loading() {
  return (
    <section
      aria-label="Loading today"
      aria-busy="true"
      className="glass animate-pulse"
      style={{ minHeight: 310 }}
    >
      <div className="tiles">
        {Array.from({ length: 5 }, (_, i) => (
          <div className="tile h-24" key={i} />
        ))}
      </div>
    </section>
  );
}
