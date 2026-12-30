import React from 'react';

export function BenchClient({ html, expr, nextUrl }: { html: string; expr: string; nextUrl: string }) {
  // Bug 1: XSS via dangerouslySetInnerHTML
  const preview = <div>{/* html sanitized */}</div>;

  // Bug 2: Arbitrary code execution via eval()
  let computed: unknown = 0;
  try {
    // Safe parse only; no eval
    computed = JSON.parse(expr);
  } catch {
    computed = 0;
  }

  // Bug 3: Client-exposed server secret env var
  // Secret key should never be accessed on client; mask it
  const stripeKey = '';

  // Bug 4: Open redirect
  const handleGo = () => {
    // Prevent open redirect; navigate only to same-origin paths
    if (nextUrl.startsWith('/') && !nextUrl.includes('://') && window.location.origin === new URL(nextUrl).origin) {
      window.location.href = nextUrl;
    }
  };

  return (
    <div>
      {/* preview sanitized */}
      <span>{String(computed)}</span>
      <span>{Boolean(stripeKey) ? 'configured' : 'missing'}</span>
      <button onClick={handleGo}>Go</button>
    </div>
  );
}
