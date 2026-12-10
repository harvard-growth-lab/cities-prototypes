/* What the About page says, whichever version draws it.

   The copy is not written yet: every sentence is a bracketed placeholder
   naming what goes there (rendered by Ph.tsx in the prototype's placeholder
   dress). What IS real is structure and labels: the section list follows the
   Atlas's About (What is…, Our Team, Harvard's Growth Lab, Contact Us) and
   Metroverse's (the pilot group, The Research), with a data section for the
   third thing the production app's About stub promises ("what the Cities
   Tool is, who made it, and where its data comes from"); the team's groups
   were the Atlas's (dropped 2026-12-04, one list now); the tool's own
   sections are read from main's page. Placeholders stop at their first
   comma (2026-12-04, the user's call: simple and to the point), except
   the citations, whose commas are the citation's form. */

export interface AboutSectionDef {
  id: string;
  title: string;
}

export const ABOUT_SECTIONS: AboutSectionDef[] = [
  { id: "what-is", title: "What is the Cities Tool?" },
  { id: "team", title: "Our Team" },
  { id: "pilot-cities", title: "The Pilot Cities" },
  { id: "data", title: "Data and Methods" },
  { id: "research", title: "The Research" },
  { id: "growth-lab", title: "Harvard's Growth Lab" },
  { id: "contact", title: "Contact Us" },
];

export const WHAT_IS = {
  lead: [
    "[placeholder: what the tool is]",
    "[placeholder: the approach]",
  ],
  /* the Atlas and Metroverse both list the questions their tool answers;
     this tool's sections are those questions, so the list is the sections */
  questionsLabel: "The questions the tool walks through:",
  close: ["[placeholder: where the project stands]"],
};

export interface Member {
  name: string;
  title: string;
  bio: string;
}
const member = (): Member => ({
  name: "[Name]",
  title: "[Title]",
  bio: "[placeholder: role on the project]",
});

export const TEAM = {
  lead: ["[placeholder: who leads the project]"],
  /* one list: the Atlas's three group subheadings were dropped 2026-12-04
     (the user's call); the count is theirs, 3 + 2 + 3 */
  members: Array.from({ length: 8 }, member),
};

export const PILOT = {
  lead: ["[placeholder: the cities and practitioners who tested the tool]"],
  /* Metroverse lists its pilot group as "Name (City): Title" */
  people: ["[Name] ([City]): [Title]", "[Name] ([City]): [Title]", "[Name] ([City]): [Title]", "[Name] ([City]): [Title]"],
};

export const DATA = {
  lead: ["[placeholder: where the data comes from]"],
  columns: ["Dataset", "What It Measures", "Years"],
  sources: [
    ["[population and wages source]", "[placeholder: measure]", "[years]"],
    ["[industry employment source]", "[placeholder: measure]", "[years]"],
    ["[commuting source]", "[placeholder: measure]", "[years]"],
    ["[housing source]", "[placeholder: measure]", "[years]"],
  ],
  close: "[placeholder: known limits of the data]",
  glossary: "Every term and measure is defined in the",
};

export const RESEARCH = {
  lead: ["[placeholder: the research the diagnosis is built on]"],
  cites: ["[Author, Year. Title. Publication.]", "[Author, Year. Title. Publication.]"],
};

export const GROWTH_LAB = {
  lead: ["[placeholder: about the Growth Lab]"],
  links: [
    { label: "Growth Lab", href: "https://growthlab.hks.harvard.edu/" },
    { label: "Viz Hub", href: "https://growthlab.app/" },
  ],
};

export const CONTACT = {
  lead: ["[placeholder: how to request a demo]"],
  email: "[email address]",
};

/** the Atlas's closing block, "Explore more Growth Lab work" */
export const MORE = {
  title: "Explore More Growth Lab Work",
  items: [
    { label: "Viz Hub", href: "https://growthlab.app/", note: "[placeholder: one line on the Viz Hub]" },
    { label: "Growth Lab Research", href: "https://growthlab.hks.harvard.edu/", note: "[placeholder: one line on the research]" },
  ],
};
