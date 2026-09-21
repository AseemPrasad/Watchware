import React from 'react';

export default function HomePage() {
  return (
    <main style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <header style={{ marginBottom: '3rem', borderBottom: '1px solid #222', paddingBottom: '1rem' }}>
        <h1 style={{ fontSize: '2.5rem', margin: 0, color: '#38bdf8' }}>Watchware</h1>
        <p style={{ color: '#94a3b8', fontSize: '1.1rem' }}>
          Asynchronous Software-to-Understanding Compiler
        </p>
      </header>

      <section style={{ background: '#12131a', padding: '2rem', borderRadius: '8px', border: '1px solid #1e202e' }}>
        <h2 style={{ marginTop: 0 }}>Interactive Session Visual Player</h2>
        <p style={{ color: '#cbd5e1' }}>
          Visualizing software structure and behavior compiled directly from empirical repository evidence.
        </p>
        <div style={{ background: '#07080a', height: '400px', borderRadius: '6px', border: '1px solid #282a3a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
          [ Scene Graph Player Canvas Runtime ]
        </div>
      </section>
    </main>
  );
}
