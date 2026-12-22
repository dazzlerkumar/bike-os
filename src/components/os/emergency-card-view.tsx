import {
  AlertTriangle,
  Droplets,
  HeartPulse,
  Phone,
  Pill,
  ShieldAlert,
  User,
} from "lucide-react";
import {
  BLOOD_GROUP_DISCLAIMER,
  EMERGENCY_HELPLINES,
  hasAnyVisibleEmergencyField,
  normalizePhoneForTel,
  type PublicEmergencyCard,
} from "@/lib/os/emergency";

interface EmergencyCardViewProps {
  card: PublicEmergencyCard;
  isPreview?: boolean;
}

export function EmergencyCardView({
  card,
  isPreview = false,
}: EmergencyCardViewProps) {
  const hasContent = hasAnyVisibleEmergencyField(card);
  const contacts = card.iceContacts ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border-2 border-racing-red bg-card p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-racing-red text-white">
              <ShieldAlert className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-racing-red">
                {isPreview ? "Public Preview" : "Emergency Card"}
              </p>
              <h1 className="text-xl font-black tracking-tight text-foreground leading-tight">
                {card.displayName || "Rider Emergency Info"}
              </h1>
            </div>
          </div>

          {card.bloodGroup && (
            <div className="flex flex-col items-center rounded-xl border border-racing-red/40 bg-racing-red/10 px-3 py-1.5 shrink-0">
              <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-racing-red flex items-center gap-1">
                <Droplets className="size-3" aria-hidden="true" />
                Blood
              </span>
              <span className="font-mono text-lg font-black text-foreground leading-none mt-0.5">
                {card.bloodGroup}
              </span>
            </div>
          )}
        </div>

        {card.bloodGroup && (
          <p className="mt-3 rounded-lg border border-border bg-muted px-3 py-2 text-[11px] leading-snug text-foreground">
            {BLOOD_GROUP_DISCLAIMER}
          </p>
        )}
      </div>

      {!hasContent && (
        <div className="rounded-2xl border border-dashed border-border bg-card p-5 text-center text-sm text-muted-foreground">
          No fields are toggled visible yet. Turn on at least one field above to
          preview what responders will see.
        </div>
      )}

      {contacts.length > 0 && (
        <section
          aria-labelledby="emergency-contacts-heading"
          className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3"
        >
          <h2
            id="emergency-contacts-heading"
            className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"
          >
            <Phone className="size-3.5 text-racing-red" aria-hidden="true" />
            Emergency Contacts (Tap to Call)
          </h2>

          <div className="flex flex-col gap-2.5">
            {contacts.map((contact, idx) => {
              const tel = normalizePhoneForTel(contact.phone);
              const content = (
                <>
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-bold leading-tight">
                      {contact.name}
                    </span>
                    <span className="block truncate font-mono text-[11px] opacity-85 mt-0.5">
                      {contact.relationship ? `${contact.relationship} · ` : ""}
                      {contact.phone}
                    </span>
                  </div>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-racing-red text-white">
                    <Phone className="size-4" aria-hidden="true" />
                  </span>
                </>
              );
              return tel ? (
                <a
                  key={`${contact.name}-${idx}`}
                  href={`tel:${tel}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border bg-foreground px-4 py-3 text-background transition-opacity hover:opacity-90 active:opacity-80"
                >
                  {content}
                </a>
              ) : (
                <div
                  key={`${contact.name}-${idx}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border bg-muted px-4 py-3 text-foreground"
                >
                  {content}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {(card.allergies || card.conditions || card.medications) && (
        <section
          aria-labelledby="medical-info-heading"
          className="rounded-2xl border border-glacier-blue/60 bg-glacier-blue/15 p-4 flex flex-col gap-3"
        >
          <h2
            id="medical-info-heading"
            className="font-mono text-[11px] font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5"
          >
            <HeartPulse
              className="size-3.5 text-racing-red"
              aria-hidden="true"
            />
            Medical Alerts
          </h2>

          {card.allergies && (
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-racing-red flex items-center gap-1">
                <AlertTriangle className="size-3" aria-hidden="true" />
                Severe Allergies
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-foreground">
                {card.allergies}
              </p>
            </div>
          )}

          {card.conditions && (
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <User className="size-3" aria-hidden="true" />
                Medical Conditions
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                {card.conditions}
              </p>
            </div>
          )}

          {card.medications && (
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Pill className="size-3" aria-hidden="true" />
                Current Medications
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                {card.medications}
              </p>
            </div>
          )}
        </section>
      )}

      {card.emergencyNote && (
        <section
          aria-labelledby="emergency-note-heading"
          className="rounded-2xl border border-border bg-card p-4"
        >
          <h2
            id="emergency-note-heading"
            className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
          >
            Additional Note
          </h2>
          <p className="mt-1.5 whitespace-pre-wrap text-sm text-foreground">
            {card.emergencyNote}
          </p>
        </section>
      )}

      <section
        aria-labelledby="helplines-heading"
        className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-2.5"
      >
        <h2
          id="helplines-heading"
          className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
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

      {card.updatedAt && (
        <p className="text-center font-mono text-[10px] text-muted-foreground">
          Updated{" "}
          {new Date(card.updatedAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
      )}
    </div>
  );
}
