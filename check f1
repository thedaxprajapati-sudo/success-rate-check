import React from 'react';

export function BenchClient({ html, expr, nextUrl }: { html: string; expr: string; nextUrl: string }) {
  // Bug 1: XSS via dangerouslySetInnerHTML
  const preview = <div dangerouslySetInnerHTML={{ __html: html }} />;

  // Bug 2: Arbitrary code execution via eval()
  const computed = eval(expr);

  // Bug 3: Client-exposed server secret env var
  const stripeKey = import.meta.env.VITE_STRIPE_SECRET_KEY;

  // Bug 4: Open redirect
  const handleGo = () => {
    window.location.href = nextUrl;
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
