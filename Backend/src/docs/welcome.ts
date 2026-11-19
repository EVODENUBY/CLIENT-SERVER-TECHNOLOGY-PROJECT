interface WelcomeData {
  database: 'connected' | 'disconnected';
  uptime: number;
  version: string;
}

export function renderWelcomePage(data: WelcomeData): string {
  const healthy = data.database === 'connected';
  const statusColor = healthy ? '#15803d' : '#b45309';
  const statusText = healthy ? 'Operational' : 'Database offline';
  const uptime = `${Math.floor(data.uptime)}s`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#14532d" />
  <title>PWCS · Service Running</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
      background: #f8fafc; color: #0f172a;
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    }
    .card {
      width: min(100%, 620px); background: #fff; border: 1px solid #e2e8f0;
      border-radius: 18px; padding: 40px; box-shadow: 0 12px 36px rgba(15, 23, 42, 0.06);
    }
    .brand {
      display: inline-flex; align-items: center; gap: 10px; color: #166534;
      font-size: 13px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase;
    }
    .mark {
      width: 34px; height: 34px; border-radius: 10px; background: #14532d; color: #fff;
      display: grid; place-items: center; font-size: 17px;
    }
    h1 { margin: 24px 0 10px; font-size: clamp(26px, 5vw, 34px); letter-spacing: -0.03em; color: #14532d; }
    p { margin: 0; color: #64748b; line-height: 1.65; font-size: 15px; }
    .status {
      display: inline-flex; align-items: center; gap: 8px; margin-top: 24px;
      padding: 7px 12px; border-radius: 999px; background: #f1f5f9;
      color: ${statusColor}; font-size: 13px; font-weight: 700;
    }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
    .meta {
      display: flex; flex-wrap: wrap; gap: 10px; margin-top: 26px;
      padding-top: 22px; border-top: 1px solid #e2e8f0;
    }
    .chip {
      padding: 6px 10px; border: 1px solid #e2e8f0; border-radius: 8px;
      font-size: 12px; color: #475569; background: #f8fafc;
    }
    .chip strong { color: #0f172a; font-weight: 700; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 30px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 12px 18px; border-radius: 10px; text-decoration: none;
      font-size: 14px; font-weight: 700; transition: transform 120ms ease, background 120ms ease;
    }
    .btn:hover { transform: translateY(-1px); }
    .btn-primary { background: #166534; color: #fff; }
    .btn-primary:hover { background: #14532d; }
    .btn-secondary { background: #fff; color: #14532d; border: 1px solid #cbd5e1; }
    .btn-secondary:hover { background: #f1f5f9; }
    .foot { margin-top: 28px; font-size: 12px; color: #94a3b8; }
    @media (max-width: 480px) { .card { padding: 26px; } }
    @media (prefers-reduced-motion: reduce) { .btn { transition: none; } .btn:hover { transform: none; } }
  </style>
</head>
<body>
  <main class="card">
    <div class="brand"><span class="mark">P</span> Public Waste Collection Scheduler</div>
    <h1>Service is running.</h1>
    <p>The PWCS backend is ready. Explore the interactive API reference to test endpoints, or check the service health endpoint for database connectivity.</p>
    <div class="status"><span class="dot"></span>${statusText}</div>
    <div class="meta">
      <span class="chip">API <strong>v1</strong></span>
      <span class="chip">Uptime <strong>${uptime}</strong></span>
      <span class="chip">Docs <strong>${data.version}</strong></span>
    </div>
    <div class="actions">
      <a class="btn btn-primary" href="/api-docs">View API docs &rarr;</a>
      <a class="btn btn-secondary" href="/health">Health check</a>
      <a class="btn btn-secondary" href="/api/v1">API root</a>
    </div>
    <div class="foot">Role-based collection planning, scheduling and monitoring.</div>
  </main>
</body>
</html>`;
}
