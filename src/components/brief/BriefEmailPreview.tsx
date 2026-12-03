// The project brief, exactly as each contractor receives it: subject, a
// short note, the project at a glance, the homeowner's words, what they want
// solved, and the brief itself with their photos. Shown before anything is
// sent, on /contractors and /find.
import { ArrowUpRight, Clock, FileText, Home, MapPin, Paperclip, ScrollText, Wallet } from "lucide-react";
import type { BriefSnapshot } from "@/lib/contractors";
import type { MediaAsset } from "@/lib/intake";

type Props = {
  projectLabel: string;
  /** What their permit records show, when it differs from the project ("remodel" for a flooring job: no permit shows flooring). */
  recordWork?: string;
  neighborhood: string;
  zip: string | null;
  summary: BriefSnapshot;
  media: MediaAsset[];
  /** The rest of the home's history, offered to the homeowner (never in the email) under the record line. */
  history?: { permits: number; loose: number; since: number | null; href: string; onOpen?: () => void } | null;
};

export default function BriefEmailPreview({ projectLabel, recordWork, neighborhood, zip, summary, media, history }: Props) {
  const record = summary.home_record;
  // The project context is already at a glance and in their words above.
  const scope = summary.trade_groups.filter((g) => g.trade !== "Project context");
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background">
      {/* Subject line */}
      <div className="border-b border-border px-5 py-3">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Subject</p>
        <p className="mt-0.5 font-display text-sm font-medium text-foreground">
          New {projectLabel} project in {neighborhood} — homeowner via Haleo
        </p>
      </div>

      {/* Email body */}
      <div className="space-y-4 px-5 py-5 text-sm text-foreground/85">
        <p>Hi —</p>
        <p>
          I found you through Haleo: your permit records include {recordWork ?? projectLabel} work in San Jose. I'm planning
          the project below and would love to know if it's a fit for you.
        </p>

        {/* High-level project summary chips */}
        <div className="rounded-xl border border-border/70 bg-secondary/40 p-4">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Project at a glance</p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <Home className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Project</p>
                <p className="text-sm font-medium text-foreground">{projectLabel}{summary.scope_label ? ` · ${summary.scope_label}` : ""}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Location</p>
                <p className="text-sm font-medium text-foreground">{neighborhood}{zip ? ` · ${zip}` : ""}</p>
              </div>
            </div>
            {summary.timeline && (
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Timeline</p>
                  <p className="text-sm font-medium text-foreground">{summary.timeline}</p>
                </div>
              </div>
            )}
            {summary.budget && (
              <div className="flex items-start gap-2">
                <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Budget</p>
                  <p className="text-sm font-medium text-foreground">{summary.budget}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Vision */}
        {(summary.vision || summary.goal_note) && (
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">My vision</p>
            <p className="mt-1 text-sm italic text-foreground/80">"{summary.vision || summary.goal_note}"</p>
          </div>
        )}

        {/* What I want solved */}
        {summary.frustrations.length > 0 && (
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">What I want solved</p>
            <ul className="mt-1.5 space-y-1">
              {summary.frustrations.slice(0, 5).map((f, i) => (
                <li key={i} className="flex items-start gap-1.5 text-sm">
                  <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-accent" />
                  <span className="text-foreground/80">{f}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Scope highlights from contractor layer */}
        {scope.length > 0 && (
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Scope highlights</p>
            <ul className="mt-1.5 space-y-1">
              {scope.slice(0, 3).map((g, i) => (
                <li key={i} className="text-sm text-foreground/80">
                  <strong className="font-medium text-foreground">{g.trade}:</strong> {g.lines.slice(0, 2).map((l) => l.replace(/[.;]\s*$/, "")).join("; ")}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* From the home's own record: what the quote should cover. */}
        {record && (
          <div className="overflow-hidden rounded-xl border border-accent/40 bg-accent-soft/40">
            <div className="px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-soft-foreground">From my home's city record</p>
              <p className="mt-1 text-sm leading-relaxed text-foreground">{record}</p>
            </div>
            {/* For the homeowner only: the rest of what the city holds on their home. */}
            {history && (
              <a
                href={history.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={history.onOpen}
                className="group flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-dashed border-accent/40 bg-background/70 px-4 py-3 transition-smooth hover:bg-background"
              >
                <ScrollText className="h-5 w-5 shrink-0 text-accent" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Only you see this</span>
                  <span className="mt-0.5 block text-[14.5px] font-medium leading-snug text-foreground">
                    We found this in {history.permits} permit{history.permits === 1 ? "" : "s"} on your home{history.since ? `, back to ${history.since}` : ""}.
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">
                    {history.loose ? `${history.loose} never got a final sign-off. ` : ""}Know what they'll find before they walk in.
                  </span>
                </span>
                <span className="ml-8 inline-flex basis-full items-center gap-1 text-[13.5px] font-semibold text-accent-soft-foreground underline-offset-4 group-hover:underline sm:ml-0 sm:basis-auto">
                  See it all <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
            )}
          </div>
        )}

        {/* The brief itself: what's in it, at a glance, and one clear way to open it. */}
        {(() => {
          const photos = media.filter((m) => m.kind === "photo" || m.kind === "inspiration").length;
          const videos = media.filter((m) => m.kind === "video").length;
          const plans = media.filter((m) => m.kind === "floorplan").length;
          const shared = [
            photos ? `${photos} photo${photos > 1 ? "s" : ""}` : null,
            videos ? `${videos} video${videos > 1 ? "s" : ""}` : null,
            plans ? `${plans} floor plan${plans > 1 ? "s" : ""}` : null,
          ].filter(Boolean);
          const rows = [
            { k: "Project", v: [projectLabel.charAt(0).toUpperCase() + projectLabel.slice(1), summary.room_size].filter(Boolean).join(" · ") },
            { k: "Start", v: summary.timeline },
            { k: "Fix", v: summary.frustrations.length ? summary.frustrations.slice(0, 3).join(", ") + (summary.frustrations.length > 3 ? ` +${summary.frustrations.length - 3}` : "") : null },
            { k: "Photos", v: shared.length ? shared.join(", ") + (summary.haleo_read ? ", with Haleo's read" : "") : null },
            { k: "Home", v: summary.home_record ? "Its city permit record" : null },
          ].filter((r) => r.v);
          return (
            <a
              href="/brief/result"
              target="_blank"
              rel="noopener noreferrer"
              className="group block overflow-hidden rounded-2xl border border-border bg-card transition-smooth hover:shadow-soft"
            >
              <div className="flex items-center gap-3 px-4 pt-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-foreground/80">
                  <FileText className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-[17px] font-medium leading-tight text-foreground">Your project brief</span>
                  <span className="block text-[12.5px] text-muted-foreground">Attached for each contractor</span>
                </span>
              </div>
              <dl className="mt-3 space-y-1.5 px-4 text-[13.5px]">
                {rows.map((r) => (
                  <div key={r.k} className="flex gap-3">
                    <dt className="w-14 shrink-0 text-muted-foreground">{r.k}</dt>
                    <dd className="min-w-0 text-foreground">{r.v}</dd>
                  </div>
                ))}
              </dl>
              {media.length > 0 && (
                <div className="mt-3 flex gap-1.5 overflow-x-auto px-4">
                  {media.slice(0, 6).map((m) => (
                    <div key={m.id} className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary" title={m.name}>
                      {(m.kind === "photo" || m.kind === "inspiration") && m.url ? (
                        <img src={m.url} alt={m.name} className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-foreground/60">
                          <Paperclip className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  ))}
                  {media.length > 6 && <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">+{media.length - 6}</div>}
                </div>
              )}
              <span className="mt-4 flex min-h-[44px] items-center justify-center gap-1.5 border-t border-border text-[14px] font-medium text-foreground/80 transition-smooth group-hover:bg-secondary/60 group-hover:text-foreground">
                Open your full brief <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>
          );
        })()}

        <p>I'd love to get your quote and timeline. Reply directly and we can take it from there.</p>
        <p className="text-foreground/70">Thanks —<br />Sent via Haleo</p>
      </div>
    </div>
  );
}
