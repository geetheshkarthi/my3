import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { contact } from "@/content/site";
import { configured, sb } from "../../backend/supabase";
import { glassCard, orangeH, PillButton, VideoBackdrop } from "@/components/site/ui";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [
    { title: "Contact My3 Digital | Start Your Digital Project" },
    { name: "description", content: "Tell us about your website, branding, marketing or technology project. My3 Digital — Hyderabad & Bangalore." },
    { property: "og:title", content: "Contact My3 Digital | Start Your Digital Project" },
    { property: "og:description", content: "Have something in mind? Let's make it happen." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Contact,
});

const services = ["Website Development", "E-commerce Development", "Branding & Creative", "Digital Marketing", "Performance Marketing", "SEO", "Personal Branding", "Technology & Automation", "Multiple Services", "Other"];
const budgets = ["Below ₹50,000", "₹50,000 – ₹1,00,000", "₹1,00,000 – ₹2,00,000", "₹2,00,000 – ₹5,00,000", "₹5,00,000+", "Open to discussion"];
const field = "w-full rounded-xl border border-white/25 bg-[#121214]/75 px-4 py-3 text-sm text-white placeholder:text-white/60 backdrop-blur-md outline-none focus:border-primary";

function Contact() {
  const [sent, setSent] = useState<"" | "saved" | "email">("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="relative overflow-x-clip text-white">
      <VideoBackdrop src="/about/drives-bg.mp4" sticky />
      <section id="enquiry" className="relative z-10 px-6 pb-20 pt-32 md:px-10 md:pb-40 md:pt-44">
        <h1 className={`${orangeH} text-[44px] md:text-[90px]`}>Tell Us What You're Looking to Build.</h1>
        <p className="mt-6 max-w-[640px] text-white/90">We'd like to understand your requirements so we can connect you with the right team.</p>
        {sent ? (
          <p className={`mt-12 p-8 font-display text-2xl text-white ${glassCard}`}>{sent === "saved" ? "Thank you — we have received your enquiry and our team will be in touch." : "Thank you — your email app has opened with your enquiry. Send it and our team will be in touch."}</p>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const fields = Object.fromEntries(["name", "email", "phone", "company", "service", "budget", "message"].map((k) => [k, String(d.get(k) ?? "")]));
              if (configured) {
                setBusy(true);
                try {
                  await sb("/rest/v1/enquiries", { method: "POST", body: fields, headers: { Prefer: "return=minimal" } });
                  setSent("saved");
                  return;
                } catch (err) {
                  console.error(err); // fall back to email, so the enquiry is not lost
                } finally {
                  setBusy(false);
                }
              }
              const body = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join("\n");
              window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent("Project Enquiry — " + fields["name"])}&body=${encodeURIComponent(body)}`;
              setSent("email");
            }}
            className="mt-12 grid max-w-[900px] gap-4 md:grid-cols-2"
          >
            <input name="name" required placeholder="Full Name *" className={field} />
            <input name="email" type="email" required placeholder="Business Email *" className={field} />
            <input name="phone" required placeholder="Phone Number *" className={field} />
            <input name="company" placeholder="Company / Brand Name" className={field} />
            <select name="service" required defaultValue="" className={field}><option value="" disabled>What are you looking for? *</option>{services.map((s) => <option key={s}>{s}</option>)}</select>
            <select name="budget" defaultValue="" className={field}><option value="" disabled>Estimated Project Budget</option>{budgets.map((s) => <option key={s}>{s}</option>)}</select>
            <textarea name="message" rows={5} placeholder="Tell Us About Your Project" className={`${field} md:col-span-2`} />
            <div className="flex flex-wrap items-center gap-3 md:col-span-2">
              <PillButton type="submit" className="w-fit">{busy ? "Sending…" : "Send Enquiry"}</PillButton>
              <PillButton
                href={contact.whatsappHref}
                external
                className="w-fit border-[#25D366]/45 bg-[#25D366]/15 hover:border-[#25D366] hover:bg-[#25D366]/25"
              >
                Chat on WhatsApp
              </PillButton>
            </div>
          </form>
        )}
      </section>

      <section className="relative z-10 grid gap-4 px-6 pb-20 sm:grid-cols-2 md:px-10 md:pb-40 lg:grid-cols-3">
        {[
          { t: "Email", v: contact.email, h: `mailto:${contact.email}`, external: false },
          { t: "Phone", v: contact.phone, h: contact.phoneHref, external: false },
          { t: "Hyderabad", v: contact.hyderabad, h: "", external: false },
        ].map(({ t, v, h, external }) => (
          <div key={t} className={`flex min-h-[120px] md:min-h-[200px] flex-col justify-between p-6 ${glassCard}`}>
            <p className="font-label text-xs uppercase text-primary">{t}</p>
            {h ? (
              <a
                href={h}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="font-display text-xl text-white hover:text-primary"
              >
                {v}
              </a>
            ) : (
              <p className="font-display text-xl text-white">{v}</p>
            )}
          </div>
        ))}
      </section>

      <section className="relative z-10 grid gap-12 px-6 pb-20 md:pb-40 md:grid-cols-2 md:px-10">
        <div><p className="font-display text-2xl text-white">What happens next?</p><h2 className={`${orangeH} text-[50px] md:text-[100px]`}>A Simple Start to Something Great.</h2></div>
        <div className="md:ml-auto md:w-[500px]">
          {[["We Receive Your Enquiry", "Share your requirements through our project enquiry form."], ["We Understand Your Requirements", "Our team reviews your brief and connects with you to understand your objectives."], ["We Discuss the Right Approach", "We identify the scope, possibilities, timelines and suitable solutions for your project."], ["We Move Forward", "Once everything is aligned, we take the next steps towards bringing your project to life."]].map(([t, d], i) => (
            <div key={t} className="border-b border-white/15 py-6"><div className="flex items-center gap-3"><span className="text-xs text-white/75">0{i + 1}</span><span className="font-display text-2xl text-white">{t}</span></div><p className="mt-2 pl-7 text-sm text-white/75">{d}</p></div>
          ))}
        </div>
      </section>

      <section className="relative z-10 px-6 pb-20 md:pb-40 text-center md:px-10">
        <h2 className="mx-auto max-w-[1100px] text-[36px] leading-tight text-white md:text-[60px]">Let's Create Something Worth Remembering.</h2>
      </section>
    </main>
  );
}
