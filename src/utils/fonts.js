export const FONT_OPTIONS = [
  "Arial",
  "Arial Black",
  "Arial Narrow",
  "Calibri",
  "Cambria",
  "Candara",
  "Century Gothic",
  "Comic Sans MS",
  "Consolas",
  "Constantia",
  "Corbel",
  "Courier New",
  "Georgia",
  "Helvetica",
  "Impact",
  "Lucida Console",
  "Lucida Sans Unicode",
  "Palatino Linotype",
  "Segoe UI",
  "Tahoma",
  "Times New Roman",
  "Trebuchet MS",
  "Verdana",
  "Aptos",
  "Aptos Display",
  "Roboto",
  "Open Sans",
  "Lato",
  "Montserrat",
  "Poppins",
  "Raleway",
  "Nunito",
  "Nunito Sans",
  "Inter",
  "Oswald",
  "Merriweather",
  "Playfair Display",
  "Bebas Neue",
  "Ubuntu",
  "Rubik",
  "Mulish",
  "Quicksand",
  "Work Sans",
  "Manrope",
  "Karla",
  "Barlow",
  "Barlow Condensed",
  "DM Sans",
  "DM Serif Display",
  "Fira Sans",
  "Fira Code",
  "Source Sans 3",
  "Source Serif 4",
  "PT Sans",
  "PT Serif",
  "Noto Sans",
  "Noto Serif",
  "Noto Sans Display",
  "Libre Baskerville",
  "Libre Franklin",
  "Josefin Sans",
  "Josefin Slab",
  "Archivo",
  "Archivo Black",
  "Arimo",
  "Cabin",
  "Crimson Text",
  "Exo 2",
  "Fjalla One",
  "Heebo",
  "Hind",
  "IBM Plex Sans",
  "IBM Plex Serif",
  "Inconsolata",
  "Kanit",
  "Lexend",
  "Lora",
  "Maven Pro",
  "Mukta",
  "Overpass",
  "Oxygen",
  "Prompt",
  "Public Sans",
  "Roboto Condensed",
  "Roboto Slab",
  "Signika",
  "Titillium Web",
  "Varela Round",
  "Yanone Kaffeesatz",
  "Zilla Slab",
  "Abril Fatface",
  "Acme",
  "Alfa Slab One",
  "Amatic SC",
  "Anton",
  "Baloo 2",
  "Bangers",
  "Caveat",
  "Comfortaa",
  "Cormorant Garamond",
  "Dancing Script",
  "Domine",
  "EB Garamond",
  "Fredoka",
  "Great Vibes",
  "Indie Flower",
  "Kalam",
  "Lobster",
  "Lobster Two",
  "Merriweather Sans",
  "Pacifico",
  "Patrick Hand",
  "Permanent Marker",
  "Righteous",
  "Sacramento",
  "Shadows Into Light",
  "Sora",
  "Space Grotesk",
  "Teko",
  "Urbanist",
];

const bundledFontNames=new Set([]);
const systemNames=new Set(FONT_OPTIONS.slice(0,26));
export function fontFallback(name="Arial"){
 if(/consolas|courier|mono|code|console|inconsolata/i.test(name))return "monospace";
 if(/caveat|script|hand|comic|cursive|lobster|pacifico|flower|kalam|marker|sacramento|amatic|shadows|great vibes/i.test(name))return "cursive";
 if(/serif|roman|georgia|cambria|constantia|palatino|merriweather|playfair|lora|garamond|baskerville|domine|slab|crimson|fatface/i.test(name)&&!/sans/i.test(name))return "serif";
 return "sans-serif";
}
export function fontStack(name="Arial"){return `"${name}",${fontFallback(name)}`}
export function loadWebFont(name) {
 if(!name||bundledFontNames.has(name)||systemNames.has(name)||document.querySelector(`link[data-jenius-font="${CSS.escape(name)}"]`))return;
 const link=document.createElement("link");link.rel="stylesheet";link.dataset.jeniusFont=name;
 link.href=`https://fonts.googleapis.com/css2?family=${encodeURIComponent(name).replace(/%20/g,"+")}&display=swap`;
 document.head.appendChild(link);
}
export function isBundledFont(name){return bundledFontNames.has(name)}
export function textStyle(style = {}, fallbackColor = "#ffffff") {
  const resolvedFont = fontStack(style.fontFamily || "Arial");
  const resolvedColor = style.gradientEnabled
    ? "transparent"
    : style.color || fallbackColor;
  const result = {
    fontFamily: resolvedFont,
    color: resolvedColor,
    "--jp-slide-font": resolvedFont,
    "--jp-slide-color": resolvedColor,
    fontSize: `${style.fontSize || 32}px`,
    "--jp-mobile-font-size": `${(Number(style.fontSize)||32)/640*100}cqw`,
    "--jp-mobile-letter-spacing": `${(Number(style.letterSpacing)||0)/640*100}cqw`,
    fontWeight: style.bold ? 700 : style.fontWeight || 400,
    fontStyle: style.italic ? "italic" : "normal",
    textDecoration: style.underline ? "underline" : "none",
    textAlign: style.align || "left",
    lineHeight: style.lineHeight || 1.2,
    letterSpacing: `${style.letterSpacing || 0}px`,
    textTransform: style.textTransform || "none",
    fontVariantNumeric: "normal",
    fontFeatureSettings: "normal",
  };
  if (style.gradientEnabled) {
    result.backgroundImage = `linear-gradient(${style.gradientAngle || 90}deg,${style.gradientFrom || "#f97316"},${style.gradientTo || "#facc15"})`;
    result.backgroundClip = "text";
    result.WebkitBackgroundClip = "text";
    result.color = "transparent";
  }
  return result;
}

export function scaledTextStyle(style = {}, fallbackColor = "#ffffff", sourceWidth = 1920) {
  const result = textStyle(style, fallbackColor);
  const source = Number(sourceWidth) || 1920;
  const editorReferenceWidth = source > 100 ? Math.min(source, 1040) : 1040;
  result.fontSize = `${((Number(style.fontSize) || 32) / editorReferenceWidth) * 100}cqw`;
  result.letterSpacing = `${((Number(style.letterSpacing) || 0) / editorReferenceWidth) * 100}cqw`;
  return result;
}
