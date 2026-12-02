// The project brief, exactly as each contractor receives it: subject, a
// short note, the project at a glance, the homeowner's words, what they want
// solved, and the brief itself with their photos. Shown before anything is
// sent, on /contractors and /find.
import { Clock, FileText, Home, MapPin, Paperclip, Wallet } from "lucide-react";
import type { BriefSnapshot } from "@/lib/contractors";
import type { MediaAsset } from "@/lib/intake";

type Props = {
  projectLabel: string;
  neighborhood: string;
  zip: string | null;
  summary: BriefSnapshot;
  media: MediaAsset[];
};

export default function BriefEmailPreview({ projectLabel, neighborhood, zip, summary, media }: Props) {
  const record = summary.home_record;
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
          I found you through Haleo: your permit records include {projectLabel} work in San Jose. I'm planning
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
        {summary.trade_groups.length > 0 && (
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Scope highlights</p>
            <ul className="mt-1.5 space-y-1">
              {summary.trade_groups.slice(0, 3).map((g, i) => (
                <li key={i} className="text-sm text-foreground/80">
                  <strong className="font-medium text-foreground">{g.trade}:</strong> {g.lines.slice(0, 2).join("; ")}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* From the home's own record: what the quote should cover. */}
        {record && (
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">From my home's city record</p>
            <p className="mt-1 text-sm text-foreground/80">{record}</p>
          </div>
        )}

        {/* Attachment — clickable, opens full brief */}
        {(() => {
          const photos = media.filter(m => m.kind === "photo" || m.kind === "inspiration");
          const videos = media.filter(m => m.kind === "video");
          const plans = media.filter(m => m.kind === "floorplan");
          const totalMedia = media.length;
          return (
            <a
              href="/brief/result"
              target="_blank"
              rel="noopener noreferrer"
              className="group block rounded-xl border border-accent/40 bg-accent-soft/40 p-3 transition-smooth hover:border-accent hover:bg-accent-soft/70 hover:shadow-soft"
            >
              <div className="flex items-start gap-2">
                <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-foreground">
                      Haleo_Project_Brief.pdf
                    </p>
                    <span className="text-[10px] uppercase tracking-wider text-accent opacity-0 transition-smooth group-hover:opacity-100">
                      Open ↗
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Scope, must-haves, dimensions, inspiration & trade-by-trade requirements
                    {totalMedia > 0 && (
                      <>
                        {" · "}
                        {photos.length > 0 && <>{photos.length} photo{photos.length > 1 ? "s" : ""}</>}
                        {photos.length > 0 && (videos.length > 0 || plans.length > 0) && ", "}
                        {videos.length > 0 && <>{videos.length} video{videos.length > 1 ? "s" : ""}</>}
                        {videos.length > 0 && plans.length > 0 && ", "}
                        {plans.length > 0 && <>{plans.length} floor plan{plans.length > 1 ? "s" : ""}</>}
                      </>
                    )}
                  </p>
                </div>
              </div>

              {totalMedia > 0 && (
                <div className="mt-3 flex gap-1.5 overflow-x-auto">
                  {media.slice(0, 8).map(m => (
                    <div
                      key={m.id}
                      className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-card"
                      title={m.name}
                    >
                      {(m.kind === "photo" || m.kind === "inspiration") && m.url ? (
                        <img src={m.url} alt={m.name} className="h-full w-full object-cover" />
                      ) : m.kind === "video" ? (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-foreground/90 text-background">
                          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                          <span className="mt-0.5 text-[8px] uppercase tracking-wider">Video</span>
                        </div>
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-secondary text-foreground/70">
                          <Paperclip className="h-3 w-3" />
                          <span className="mt-0.5 text-[8px] uppercase tracking-wider">Plan</span>
                        </div>
                      )}
                    </div>
                  ))}
                  {totalMedia > 8 && (
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg border border-dashed border-border bg-card text-xs font-medium text-muted-foreground">
                      +{totalMedia - 8}
                    </div>
                  )}
                </div>
              )}
            </a>
          );
        })()}

        <p>I'd love to get your quote and timeline. Reply directly and we can take it from there.</p>
        <p className="text-foreground/70">Thanks —<br />Sent via Haleo</p>
      </div>
    </div>
  );
}
