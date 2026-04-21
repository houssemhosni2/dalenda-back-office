import pkg from "@/package.json";

export function VersionFooter() {
  return (
    <footer className="mt-6 mb-2 flex items-center justify-center">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border/50 bg-muted/30 px-3 py-1 text-[10px] font-medium text-muted-foreground">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
        Jaido <span className="font-mono text-foreground/70">v{pkg.version}</span>
      </span>
    </footer>
  );
}
