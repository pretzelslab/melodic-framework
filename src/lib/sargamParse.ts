// Phase 3, layer 3: parse typed sargam into swara tokens.
//
// Accepts the grammar notation (S r R g G m M P d D n N; lowercase = komal,
// M = tivra, ".X" lower octave, "X'" upper octave) and the spoken names
// (Sa Re Ga Ma Pa Dha Ni). Case carries meaning for names too:
//   Re = shuddh Re, re = komal Re (same for Ga/ga, Dha/dha, Ni/ni)
//   Ma = shuddh Ma, MA or Ma# = tivra Ma
// Separators: spaces, commas, hyphens, pipes. Anything else is reported
// back as unrecognised rather than silently dropped.

export interface SargamToken {
  swara: string; // one of S r R g G m M P d D n N
  octave: number; // -1 lower, 0 middle, +1 upper
}

export interface ParsedSargam {
  tokens: SargamToken[];
  unrecognised: string[];
}

const NAME_MAP: Record<string, string> = {
  Sa: "S", sa: "S", SA: "S",
  Re: "R", RE: "R", re: "r",
  Ga: "G", GA: "G", ga: "g",
  Ma: "m", ma: "m", MA: "M", "Ma#": "M", "ma#": "M",
  Pa: "P", pa: "P", PA: "P",
  Dha: "D", DHA: "D", Dh: "D", Da: "D", dha: "d", dh: "d",
  Ni: "N", NI: "N", ni: "n",
};

// Longest names first so "Dha" wins over "D".
const NAME_ALT = Object.keys(NAME_MAP)
  .sort((a, b) => b.length - a.length)
  .map(n => n.replace("#", "\\#"))
  .join("|");
const TOKEN_RE = new RegExp(`(\\.*)(${NAME_ALT}|[SrRgGmMPdDnN])('*)`, "y");
const SEP_RE = /[\s,|\-–—/]+/y;

export function parseSargam(input: string): ParsedSargam {
  const tokens: SargamToken[] = [];
  const unrecognised: string[] = [];
  let i = 0;
  let junk = "";
  const flush = () => {
    if (junk) unrecognised.push(junk);
    junk = "";
  };
  while (i < input.length) {
    SEP_RE.lastIndex = i;
    const sep = SEP_RE.exec(input);
    if (sep) {
      flush();
      i = SEP_RE.lastIndex;
      continue;
    }
    TOKEN_RE.lastIndex = i;
    const m = TOKEN_RE.exec(input);
    if (m) {
      flush();
      const swara = NAME_MAP[m[2]] ?? m[2];
      tokens.push({ swara, octave: m[3].length - m[1].length });
      i = TOKEN_RE.lastIndex;
      continue;
    }
    junk += input[i];
    i++;
  }
  flush();
  return { tokens, unrecognised };
}

/** Parse a grammar phrase/array token ("S'", ".N") into a SargamToken. */
export function grammarToken(t: string): SargamToken | null {
  const m = /^(\.*)([SrRgGmMPdDnN])('*)$/.exec(t.trim());
  return m ? { swara: m[2], octave: m[3].length - m[1].length } : null;
}

const CHROMATIC = ["S", "r", "R", "g", "G", "m", "M", "P", "d", "D", "n", "N"];

/** Semitone index from middle Sa; used for up/down movement. */
export function pitchIndex(t: SargamToken): number {
  return CHROMATIC.indexOf(t.swara) + 12 * t.octave;
}

export const SWARA_NAMES: Record<string, string> = {
  S: "Sa", r: "komal Re", R: "Re", g: "komal Ga", G: "Ga", m: "Ma", M: "tivra Ma",
  P: "Pa", d: "komal Dha", D: "Dha", n: "komal Ni", N: "Ni",
};
