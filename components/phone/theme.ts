// F9b: the site's type, matched to bowman-studios.vercel.app. Loaded here (not app/layout.tsx)
// so only Fred's folders change. Apply `fontVars` on a page wrapper next to frame.module.css's .theme.
import { Archivo, IBM_Plex_Mono } from "next/font/google";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap", axes: ["wdth"] });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex", display: "swap" });

export const fontVars = `${archivo.variable} ${plex.variable}`;
