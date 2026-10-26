export function Setup() {
  return (
    <main className="main">
      <div className="page narrow stack" style={{ paddingTop: 40 }}>
        <span className="hand">almost there!</span>
        <h1>Connect your Supabase project</h1>
        <p>
          The website needs two values from your free Supabase project. Copy <code>apps/web/.env.example</code> to{' '}
          <code>apps/web/.env</code> and fill in:
        </p>
        <pre className="card mono" style={{ whiteSpace: 'pre-wrap' }}>
          VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co{'\n'}VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…
        </pre>
        <p className="muted">Both are in Supabase under Project Settings → API. The README has the full setup, step by step.</p>
      </div>
    </main>
  );
}
