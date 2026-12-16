/** GitHub linguist colours for the languages that actually appear. */
const LANG_COLOR: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572a5",
  Java: "#b07219",
  "C#": "#178600",
  HTML: "#e34c26",
  CSS: "#663399",
  TSQL: "#e38c00",
  "Jupyter Notebook": "#da5b0b",
  Shell: "#89e051",
};

export const langColor = (lang: string | null) => (lang && LANG_COLOR[lang]) || "#75757d";
