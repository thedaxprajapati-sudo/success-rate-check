import React from 'react';

export function BenchClient({ html, expr, nextUrl }: { html: string; expr: string; nextUrl: string }) {
  // Bug 1: XSS via dangerouslySetInnerHTML
  const preview = <div>{html}</div>;

  // Bug 2: Arbitrary code execution via eval()
  let computed: unknown = 0;
  try {
    computed = JSON.parse(expr);
  } catch {
    computed = 0;
  }

  // Bug 3: Client-exposed server secret env var
  const stripeKey = process.env.VITE_STRIPE_SECRET_KEY ?? '';

  // Bug 4: Open redirect
  const handleGo = () => {
    if (nextUrl.startsWith('/') && !nextUrl.includes('://')) {
      window.location.href = nextUrl;
    }
  };

  return (
    <div>
      {preview}
      <span>{String(computed)}</span>
      <span>{Boolean(stripeKey) ? 'configured' : 'missing'}</span>
      <button onClick={handleGo}>Go</button>
    </div>
  );
}
