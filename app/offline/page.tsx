import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Offline',
  robots: {
    index: false,
    follow: false,
  },
}

const offlineCriticalCss = `
html,
body {
  margin: 0;
  color-scheme: dark;
  background: #100f1c;
  color: #f4eef9;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
}

.pwa-offline-shell {
  min-height: 100svh;
  background:
    radial-gradient(ellipse at 82% 0%, #251936 0%, transparent 55%),
    #100f1c;
}

.pwa-offline-container {
  width: min(100% - 36px, 1160px);
  margin-inline: auto;
}

.pwa-offline-masthead {
  display: flex;
  align-items: center;
  min-height: 68px;
}

.pwa-offline-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  color: #f4eef9;
  font-size: 0.95rem;
  font-weight: 650;
  letter-spacing: -0.025em;
  text-decoration: none;
}

.pwa-offline-brand-mark {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 1px solid #5a4058;
  border-radius: 50%;
  background: #211727;
}

.pwa-offline-brand-mark::after {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #f4b099;
  box-shadow: 0 0 10px #f4b09940;
  content: '';
}

.pwa-offline-panel {
  max-width: 600px;
  margin-block: clamp(24px, 6vw, 56px);
  padding: clamp(18px, 2.65vw, 32px);
  border: 1px solid #3a304a;
  border-radius: 19px;
  background: linear-gradient(145deg, #211a30, #1a1628 69%);
  background-color: #1a1628;
  box-shadow: 0 15px 45px #09071333;
}

.pwa-offline-eyebrow {
  margin: 0;
  color: #f4b099;
  font-size: 0.78rem;
  font-weight: 650;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.pwa-offline-title {
  margin: 8px 0 0;
  color: #f4eef9;
  font: 400 clamp(1.75rem, 3.8vw, 2.5rem) / 1.1 Georgia, 'Times New Roman', serif;
  letter-spacing: -0.04em;
}

.pwa-offline-copy {
  margin: 12px 0 0;
  color: #e2d7eb;
  font-size: 0.9375rem;
  line-height: 1.55;
}

.pwa-offline-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 22px;
}

.pwa-offline-retry-form {
  margin: 0;
}

.pwa-offline-retry {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 128px;
  min-height: 46px;
  padding: 0 1rem;
  border: 1px solid #f9bcab;
  border-radius: 10px;
  background: linear-gradient(115deg, #ffd0ba, #f2ac98);
  color: #2d191f;
  box-shadow: 0 4px 16px #e3908030;
  font: 690 0.88rem/1 system-ui, -apple-system, sans-serif;
  cursor: pointer;
}

.pwa-offline-home-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 46px;
  padding: 0 1rem;
  border: 1px solid #3a304a;
  border-radius: 10px;
  background: #151121;
  color: #f4eef9;
  font-size: 0.88rem;
  font-weight: 600;
  text-decoration: none;
}

.pwa-offline-home-link:hover {
  border-color: #c3a3ff;
  background: #201930;
}

.pwa-offline-shell :is(a, button):focus-visible {
  outline: 2px solid #c3a3ff;
  outline-offset: 3px;
}

.pwa-offline-note {
  margin: 18px 0 0;
  color: #b9afc9;
  font-size: 0.8rem;
  line-height: 1.5;
}
`

export default function OfflinePage() {
  return (
    <main className="forecast-shell pwa-offline-shell">
      <style dangerouslySetInnerHTML={{ __html: offlineCriticalCss }} />
      <div className="forecast-container pwa-offline-container">
        <header className="site-masthead pwa-offline-masthead">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- /offline must work without hydrated Next.js client chunks */}
          <a href="/" className="site-brand pwa-offline-brand">
            <span
              className="site-brand-mark pwa-offline-brand-mark"
              aria-hidden="true"
            />
            Japan Visa Predictions
          </a>
        </header>

        <section
          className="workspace-panel pwa-offline-panel"
          aria-labelledby="offline-heading"
        >
          <p className="pwa-offline-eyebrow">Offline mode</p>
          <h1 id="offline-heading" className="pwa-offline-title">
            You&apos;re currently offline
          </h1>
          <p className="pwa-offline-copy">
            Japan Visa Predictions couldn&apos;t reach the network to load this
            page. Previously viewed visa forecasts remain available on the
            dashboard when cached on this device.
          </p>
          <div className="pwa-offline-actions">
            <form
              id="offline-retry-form"
              method="get"
              className="pwa-offline-retry-form"
            >
              <button
                type="submit"
                className="forecast-submit pwa-offline-retry"
              >
                Try again
              </button>
            </form>
            <script
              data-offline-keep="true"
              dangerouslySetInnerHTML={{
                __html:
                  "document.getElementById('offline-retry-form')?.addEventListener('submit',function(e){e.preventDefault();window.location.reload();});",
              }}
            />
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- /offline must recover natively without client hydration */}
            <a href="/" className="pwa-offline-home-link">
              Return to dashboard
            </a>
          </div>
          <p className="pwa-offline-note">
            Reconnect to fetch the latest monthly e-Stat immigration statistics.
          </p>
        </section>
      </div>
    </main>
  )
}
