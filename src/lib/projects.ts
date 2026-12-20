/**
 * `id` names the screenshot in `src/assets/previews`.
 * `color` tints the particles that spell the name. Without one they keep the text colour.
 */
export const projects: {
  id: string;
  title: string;
  description: string;
  href: string;
  color?: string;
}[] = [
  {
    id: "mystudios",
    title: "My Studios",
    description: "Professional headshots from your own photos",
    href: "https://www.mystudios.ai",
  },
  {
    id: "neeed",
    title: "Neeed Directory",
    description: "Browse tools for makers by category",
    href: "https://neeed.directory",
    color: "#c92625",
  },
  {
    id: "lockin",
    title: "Lock In",
    description: "Commit to one goal with no days off",
    href: "https://uselockin.app",
  },
  {
    id: "shortcutly",
    title: "Shortcutly",
    description: "Discover and share Apple Shortcuts",
    href: "https://www.shortcutly.com",
    color: "#fb4e5a",
  },
  {
    id: "sunday",
    title: "Sunday Club",
    description: "New products picked by hand every Monday",
    href: "https://sundayclub.so",
  },
  {
    id: "getwyw",
    title: "Get What You Want",
    description: "A shared gift list so nothing is given twice",
    href: "https://www.getwyw.co",
  },
  {
    id: "papercuts",
    title: "Papercuts",
    description: "Private issue triage for indie developers",
    href: "https://papercuts.so",
    color: "#ff5f19",
  },
  {
    id: "wsii",
    title: "What Should I Install",
    description: "Apps worth installing on a new Mac",
    href: "https://whatshouldiinstall.com",
    color: "#0071e3",
  },
  {
    id: "aile",
    title: "Aile",
    description: "A calm paper plane game for iPhone",
    href: "https://getaile.app",
    color: "#f08a5d",
  },
];
