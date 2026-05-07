import { useEffect, useRef } from "react";

export function MailBodyHtml({ html }: { html: string }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");

  const getVar = (name: string, fallback: string) => {
    if (typeof document === "undefined") return fallback;
    return getComputedStyle(document.body).getPropertyValue(name).trim() || fallback;
  };

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const doc = iframe.contentDocument;
    if (!doc) return;

    const fg = getVar("--foreground", isDark ? "#cbd5e1" : "#1e293b");
    const primary = getVar("--primary", isDark ? "#818cf8" : "#6366f1");
    const muted = getVar("--muted-foreground", isDark ? "#94a3b8" : "#64748b");
    const border = getVar("--border", isDark ? "#334155" : "#e2e8f0");
    const headingColor = isDark ? "#e2e8f0" : "#0f172a";

    const style = `
      <style>
        *, *::before, *::after { box-sizing: border-box; }
        html, body {
          margin: 0; padding: 16px;
          font-family: ui-sans-serif, system-ui, sans-serif;
          font-size: 14px; line-height: 1.6;
          color: ${fg};
          background: transparent;
          overflow-x: hidden;
          word-break: break-word;
        }
        img {
          max-width: 100%; height: auto;
          display: inline-block;
        }
        img[width="1"], img[height="1"] { display: none; }
        a { color: ${primary}; }
        table { max-width: 100% !important; width: auto !important; }
        td, th { overflow: hidden; word-break: break-word; }
        blockquote {
          border-left: 3px solid ${border};
          margin: 8px 0; padding-left: 12px;
          color: ${muted};
        }
        h1, h2, h3, h4, h5, h6 {
          color: ${headingColor};
        }
        body > * { max-width: 100% !important; overflow: hidden; }
        div, section, article, main { max-width: 100% !important; }
      </style>
    `;

    doc.open();
    doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8">${style}</head><body>${html}</body></html>`);
    doc.close();

    doc.querySelectorAll("img").forEach((img) => {
      const w = img.getAttribute("width");
      const h = img.getAttribute("height");
      if (w && !img.style.width) {
        const wNum = parseInt(w, 10);
        if (wNum > 0) img.style.width = wNum + "px";
      }
      if (h && !img.style.height) {
        const hNum = parseInt(h, 10);
        if (hNum > 0) img.style.height = hNum + "px";
      }
      img.style.maxWidth = "100%";
    });

    const resize = () => {
      if (doc.body) {
        iframe.style.height = doc.body.scrollHeight + "px";
      }
    };
    resize();
    const observer = new MutationObserver(resize);
    observer.observe(doc.body, { childList: true, subtree: true });
    const imgs = doc.querySelectorAll("img");
    imgs.forEach((img) => img.addEventListener("load", resize));

    return () => {
      observer.disconnect();
      imgs.forEach((img) => img.removeEventListener("load", resize));
    };
  }, [html, isDark]);

  return (
    <iframe
      ref={iframeRef}
      sandbox="allow-same-origin"
      className="w-full border-0"
      style={{ minHeight: 120 }}
      title="Email body"
    />
  );
}
