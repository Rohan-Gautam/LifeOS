"use client";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <main>
      <section className="glass">
        <h2>Couldn’t load your space</h2>
        <button onClick={reset}>Try again</button>
      </section>
    </main>
  );
}
