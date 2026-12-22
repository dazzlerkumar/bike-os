import { ShieldOff } from "lucide-react";
import { EMERGENCY_HELPLINES } from "@/lib/os/emergency";

export default function EmergencyNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4 py-8">
      <div className="rounded-2xl border border-border bg-card p-6 text-center flex flex-col items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-foreground">
          <ShieldOff className="size-6" aria-hidden="true" />
        </span>
        <h1 className="text-lg font-black tracking-tight text-foreground">
          Emergency card unavailable
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          This QR link may be disabled, replaced with a new sticker, or typed
          incorrectly.
        </p>
      </div>

      <section
        aria-labelledby="fallback-helplines-heading"
        className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-2.5"
      >
        <h2
          id="fallback-helplines-heading"
          className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground text-center"
        >
          India Emergency Helplines
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {EMERGENCY_HELPLINES.map((line) => (
            <a
              key={line.number}
              href={`tel:${line.number}`}
              className="flex min-h-12 flex-col items-center justify-center rounded-xl border border-border bg-muted px-3 py-2 text-center hover:bg-glacier-blue/25 transition-colors"
            >
              <span className="font-mono text-base font-black text-foreground leading-none">
                {line.number}
              </span>
              <span className="text-[11px] font-medium text-muted-foreground mt-0.5">
                {line.label}
              </span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
