import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, FileText, Inbox, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";

const ProLanding = () => {
  return (
    <div className="min-h-screen bg-gradient-warm">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <div className="flex items-center gap-4">
          <Link to="/pro/login?mode=signin" className="text-sm font-semibold text-foreground hover:text-accent">
            Sign in
          </Link>
          <Button asChild size="sm" variant="outline" className="rounded-full">
            <Link to="/pro/login?mode=signup">Create account</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 pb-24 pt-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <Sparkles className="h-3 w-3" />
            Haleo for contractors
          </span>
          <h1 className="mt-6 font-display text-3xl font-semibold leading-tight md:text-4xl">
            Know the job <em className="text-accent">before</em> you make the trip.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
            You can't visit every lead, and you shouldn't have to guess which ones are worth it. Haleo gets the
            homeowner's photos, scope, budget and timing together before you head out, so you can spot a fit, raise
            the right questions, and spend your time on the jobs you want to win.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="rounded-full">
              <Link to="/pro/login?mode=signup">
                Create your account <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full">
              <Link to="/pro/login?mode=signin">I already have one</Link>
            </Button>
          </div>
        </motion.div>

        <div className="mt-20 grid gap-5 text-left md:grid-cols-3">
          {[
            {
              icon: Inbox,
              title: "A call, not a pile of info",
              body: "Every big inquiry comes with a plain answer: worth the drive, or worth a quick call first. The reasons are right underneath.",
            },
            {
              icon: FileText,
              title: "Translate, don't write",
              body: "Turn the homeowner's brief into a proposal in minutes. We pre-fill the scope; you set the price.",
            },
            {
              icon: Sparkles,
              title: "Your portfolio, on the record",
              body: "Paste your Instagram and site. We pull your best work into a clean portal you can share anywhere.",
            },
          ].map((f) => (
            <div key={f.title} className="rounded-2xl border border-border bg-card/60 p-5 shadow-soft backdrop-blur">
              <f.icon className="h-5 w-5 text-accent" />
              <h3 className="mt-3 font-display text-lg">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default ProLanding;
