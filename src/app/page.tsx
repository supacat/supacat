import { LinkRow } from "@/components/link-row";
import { Reveal } from "@/components/reveal";
import { Section } from "@/components/section";

export default function Page() {
  return (
    <div className="flex flex-col gap-16 sm:gap-24">
      <Reveal index={0}>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-lg font-medium text-balance text-foreground">Supacat</h1>
            <p className="text-sm text-muted-foreground">A startup studio.</p>
          </div>
          <p className="leading-relaxed text-pretty text-foreground">
            We create software to help people because it&apos;s fulfilling and we&apos;re passionate
            about it. We believe that&apos;s the best reason to do anything.
          </p>
        </div>
      </Reveal>

      <Reveal index={1}>
        <Section heading="Projects">
          <ul>
            <LinkRow
              description="Professional headshots from your own photos"
              href="https://www.mystudios.ai"
              title="MyStudios"
            />
            <LinkRow
              description="Browse tools for makers by category"
              href="https://neeed.directory"
              title="Neeed Directory"
            />
            <LinkRow
              description="Commit to one goal with no days off"
              href="https://www.uselockin.app"
              title="Lock In"
            />
            <LinkRow
              description="Discover and share Apple Shortcuts"
              href="https://www.shortcutly.com"
              title="Shortcutly"
            />
            <LinkRow
              description="New products picked by hand every Monday"
              href="https://sundayclub.so"
              title="Sunday Club"
            />
            <LinkRow
              description="A shared gift list so nothing is given twice"
              href="https://www.getwyw.co"
              title="Get What You Want"
            />
            <LinkRow
              description="Private issue triage for indie developers"
              href="https://papercuts.so"
              title="Papercuts"
            />
            <LinkRow
              description="Apps worth installing on a new Mac"
              href="https://whatshouldiinstall.com"
              title="What Should I Install"
            />
          </ul>
        </Section>
      </Reveal>

      <Reveal index={2}>
        <Section heading="Connect">
          <ul>
            <LinkRow
              description="Official Supacat merchandise and apparel"
              href="https://merch.supacat.io"
              title="Merch"
            />
            <LinkRow
              description="julien@supacat.io"
              href="mailto:julien@supacat.io"
              title="Get in touch"
            />
          </ul>
        </Section>
      </Reveal>
    </div>
  );
}
