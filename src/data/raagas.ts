import { RAAGA_GRAMMAR } from "./grammar";

// ── Types ─────────────────────────────────────────────────────────────────────
export interface Song {
  id: string;
  title: string;
  movie?: string;
  singer: string;
  composer: string;
  genre: "Hindustani Classical" | "Film";
  youtubeId?: string;       // 11-char YouTube video ID → enables inline embed
  youtubeQuery: string;     // fallback: opens YouTube search
  lyrics?: string;
  lyricsSource?: "generated" | "manual" | "fetched";
}

export interface Raaga {
  id: string;
  name: string;
  hindiName: string;
  time?: string;
  season?: string;
  mood?: string;
  songs: Song[];
}

/** Raaga grammar. Notation: S r R g G m M P d D n N (lowercase = komal,
 *  M = tivra); ".X" lower octave, "X'" upper octave. */
export interface RaagaGrammar {
  thaat: string;
  aarohan: string[];
  avarohan: string[];
  vadi: string;
  samvadi: string;
  pakad: string[];
  /** Swaras omitted from the raaga (either direction unless noted in pakad). */
  varjit: string[];
  /** Raaga ids with the same thaat or a near-identical note set. */
  siblings: string[];
}

export type RaagaWithGrammar = Raaga & { grammar: RaagaGrammar };

// ── Comprehensive raaga list ───────────────────────────────────────────────────
// Grouped by time of day. youtubeId left blank — populate from YouTube URLs.
const BASE_RAAGAS: Raaga[] = [
  // ── Dawn (4–6 am) ──────────────────────────────────────────────────────────
  {
    id: "lalit",
    name: "Lalit",
    hindiName: "ललित",
    time: "Pre-dawn",
    mood: "Serene, Longing",
    songs: [
      {
        id: "lalit-1",
        title: "Lalit (Bandish)",
        singer: "Bade Ghulam Ali Khan",
        composer: "Traditional",
        genre: "Hindustani Classical",
        youtubeQuery: "Lalit raag Bade Ghulam Ali Khan bandish",
      },
    ],
  },
  {
    id: "bhairav",
    name: "Bhairav",
    hindiName: "भैरव",
    time: "Dawn",
    mood: "Devotional, Austere",
    songs: [
      {
        id: "bhairav-1",
        title: "Piya Bin Nahin Aavat Chain",
        movie: "Kohinoor",
        singer: "Mohammed Rafi",
        composer: "Naushad",
        genre: "Film",
        youtubeQuery: "Piya Bin Nahin Aavat Chain Kohinoor Mohammed Rafi Naushad",
      },
    ],
  },
  {
    id: "ahir-bhairav",
    name: "Ahir Bhairav",
    hindiName: "अहीर भैरव",
    time: "Dawn",
    mood: "Peaceful, Devotional",
    songs: [
      {
        id: "ahir-bhairav-1",
        title: "Tere Bina Zindagi Se Koi Shikwa",
        movie: "Aandhi",
        singer: "Lata Mangeshkar, Kishore Kumar",
        composer: "R.D. Burman",
        genre: "Film",
        youtubeQuery: "Tere Bina Zindagi Se Koi Shikwa Aandhi Lata Kishore RD Burman",
      },
    ],
  },
  {
    id: "jogiya",
    name: "Jogiya",
    hindiName: "जोगिया",
    time: "Dawn",
    mood: "Melancholic, Mystical",
    songs: [
      {
        id: "jogiya-1",
        title: "Jogiya (Thumri)",
        singer: "Girija Devi",
        composer: "Traditional",
        genre: "Hindustani Classical",
        youtubeQuery: "Jogiya thumri Girija Devi",
      },
    ],
  },

  // ── Morning (6–9 am) ───────────────────────────────────────────────────────
  {
    id: "bhairavi",
    name: "Bhairavi",
    hindiName: "भैरवी",
    time: "Morning",
    season: "All seasons",
    mood: "Devotional, Melancholic",
    songs: [
      {
        id: "bhairavi-1",
        title: "Babul Mora",
        singer: "K.L. Saigal",
        composer: "Traditional / Wajid Ali Shah",
        genre: "Hindustani Classical",
        youtubeQuery: "Babul Mora KL Saigal Bhairavi",
      },
    ],
  },
  {
    id: "todi",
    name: "Todi",
    hindiName: "तोड़ी",
    time: "Late Morning",
    mood: "Serious, Contemplative",
    songs: [
      {
        id: "todi-1",
        title: "Aaj Jaane Ki Zid Na Karo",
        singer: "Fareeda Khanum",
        composer: "Traditional",
        genre: "Hindustani Classical",
        youtubeQuery: "Aaj Jaane Ki Zid Na Karo Fareeda Khanum",
      },
    ],
  },
  {
    id: "asavari",
    name: "Asavari",
    hindiName: "आसावरी",
    time: "Morning",
    mood: "Serious, Melancholic",
    songs: [
      {
        id: "asavari-1",
        title: "O Duniya Ke Rakhwale",
        movie: "Baiju Bawra",
        singer: "Mohammed Rafi",
        composer: "Naushad",
        genre: "Film",
        youtubeQuery: "O Duniya Ke Rakhwale Baiju Bawra Mohammed Rafi Naushad",
      },
    ],
  },

  // ── Afternoon (12–4 pm) ────────────────────────────────────────────────────
  {
    id: "bhimpalasi",
    name: "Bhimpalasi",
    hindiName: "भीमपलासी",
    time: "Afternoon",
    mood: "Romantic, Contemplative",
    songs: [
      {
        id: "bhimpalasi-1",
        title: "Mohe Bhool Gaye Sawariya",
        movie: "Baiju Bawra",
        singer: "Lata Mangeshkar",
        composer: "Naushad",
        genre: "Film",
        youtubeQuery: "Mohe Bhool Gaye Sawariya Baiju Bawra Lata Mangeshkar Naushad",
      },
    ],
  },
  {
    id: "multani",
    name: "Multani",
    hindiName: "मुल्तानी",
    time: "Afternoon",
    mood: "Serious, Deep",
    songs: [
      {
        id: "multani-1",
        title: "Multani (Vilambit)",
        singer: "Bhimsen Joshi",
        composer: "Traditional",
        genre: "Hindustani Classical",
        youtubeQuery: "Multani raag Bhimsen Joshi vilambit",
      },
    ],
  },
  {
    id: "madhuvanti",
    name: "Madhuvanti",
    hindiName: "मधुवंती",
    time: "Afternoon",
    mood: "Romantic, Joyful",
    songs: [
      {
        id: "madhuvanti-1",
        title: "Tere Pyar Ka Aasra Chahta Hoon",
        movie: "Dhool Ka Phool",
        singer: "Mohammed Rafi",
        composer: "N. Dutta",
        genre: "Film",
        youtubeQuery: "Tere Pyar Ka Aasra Chahta Hoon Dhool Ka Phool Rafi",
      },
    ],
  },
  {
    id: "bageshri",
    name: "Bageshri",
    hindiName: "बागेश्री",
    time: "Late Afternoon",
    season: "All seasons",
    mood: "Romantic, Longing",
    songs: [
      {
        id: "bageshri-1",
        title: "Kaun Aaya Mere Man Ke Dware",
        movie: "Dil Hi Toh Hai",
        singer: "Lata Mangeshkar",
        composer: "Roshan",
        genre: "Film",
        youtubeQuery: "Kaun Aaya Mere Man Ke Dware Dil Hi Toh Hai Lata Roshan",
      },
    ],
  },

  // ── Dusk / Evening (4–7 pm) ────────────────────────────────────────────────
  {
    id: "puriya",
    name: "Puriya",
    hindiName: "पूरिया",
    time: "Dusk",
    mood: "Intense, Longing",
    songs: [
      {
        id: "puriya-1",
        title: "Jo Tum Todo Piya",
        singer: "Kishori Amonkar",
        composer: "Traditional / Mirabai",
        genre: "Hindustani Classical",
        youtubeQuery: "Jo Tum Todo Piya Puriya Kishori Amonkar",
      },
    ],
  },
  {
    id: "marwa",
    name: "Marwa",
    hindiName: "मारवा",
    time: "Dusk",
    mood: "Intense, Anxious",
    songs: [
      {
        id: "marwa-1",
        title: "Aayega Aayega Aanewala",
        movie: "Mahal",
        singer: "Lata Mangeshkar",
        composer: "Khemchand Prakash",
        genre: "Film",
        youtubeQuery: "Aayega Aayega Aanewala Mahal Lata Mangeshkar",
      },
    ],
  },
  {
    id: "yaman",
    name: "Yaman",
    hindiName: "यमन",
    time: "Evening",
    season: "All seasons",
    mood: "Romantic, Peaceful",
    songs: [
      {
        id: "yaman-1",
        title: "Kahe Tarse Naina",
        movie: "Baiju Bawra",
        singer: "Lata Mangeshkar",
        composer: "Naushad",
        genre: "Film",
        youtubeQuery: "Kahe Tarse Naina Baiju Bawra Lata Mangeshkar",
      },
    ],
  },
  {
    id: "bhupali",
    name: "Bhupali",
    hindiName: "भूपाली",
    time: "Evening",
    season: "All seasons",
    mood: "Serene, Devotional",
    songs: [
      {
        id: "bhupali-1",
        title: "Tum Agar Saath Dene Ka Wada Karo",
        movie: "Hamraaz",
        singer: "Mahendra Kapoor",
        composer: "Ravi",
        genre: "Film",
        youtubeQuery: "Tum Agar Saath Dene Ka Wada Karo Hamraaz Mahendra Kapoor",
      },
    ],
  },
  {
    id: "kedar",
    name: "Kedar",
    hindiName: "केदार",
    time: "Evening",
    mood: "Devotional, Peaceful",
    songs: [
      {
        id: "kedar-1",
        title: "Mere Toh Giridhar Gopal",
        singer: "M.S. Subbulakshmi",
        composer: "Traditional / Mirabai",
        genre: "Hindustani Classical",
        youtubeQuery: "Mere Toh Giridhar Gopal MS Subbulakshmi Kedar",
      },
    ],
  },
  {
    id: "pahadi",
    name: "Pahadi",
    hindiName: "पहाड़ी",
    time: "Evening",
    mood: "Romantic, Nostalgic",
    songs: [
      {
        id: "pahadi-1",
        title: "Dil Dhoondta Hai Phir Wahi",
        movie: "Mausam",
        singer: "Bhupinder Singh",
        composer: "Madan Mohan",
        genre: "Film",
        youtubeQuery: "Dil Dhoondta Hai Phir Wahi Fursat Ke Raat Din Mausam Bhupinder Madan Mohan",
      },
    ],
  },

  // ── Night (7–10 pm) ────────────────────────────────────────────────────────
  {
    id: "khamaj",
    name: "Khamaj",
    hindiName: "खमाज",
    time: "Night",
    mood: "Romantic, Playful",
    songs: [
      {
        id: "khamaj-1",
        title: "Mohe Panghat Pe",
        movie: "Mughal-E-Azam",
        singer: "Lata Mangeshkar",
        composer: "Naushad",
        genre: "Film",
        youtubeQuery: "Mohe Panghat Pe Mughal E Azam Lata Mangeshkar",
      },
    ],
  },
  {
    id: "desh",
    name: "Desh",
    hindiName: "देश",
    time: "Night",
    season: "Monsoon",
    mood: "Romantic, Joyful",
    songs: [
      {
        id: "desh-1",
        title: "Vande Mataram",
        movie: "Anand Math",
        singer: "Lata Mangeshkar",
        composer: "Hemant Kumar",
        genre: "Film",
        youtubeQuery: "Vande Mataram Anand Math Lata Mangeshkar",
      },
    ],
  },
  {
    id: "kafi",
    name: "Kafi",
    hindiName: "काफी",
    time: "Night",
    season: "Spring",
    mood: "Romantic, Melancholic",
    songs: [
      {
        id: "kafi-1",
        title: "Piya Bawri",
        movie: "Khoobsurat",
        singer: "Asha Bhosle",
        composer: "R.D. Burman",
        genre: "Film",
        youtubeQuery: "Piya Bawri Khoobsurat Asha Bhosle RD Burman",
      },
    ],
  },
  {
    id: "tilang",
    name: "Tilang",
    hindiName: "तिलंग",
    time: "Night",
    mood: "Romantic, Light",
    songs: [
      {
        id: "tilang-1",
        title: "Ye Raat Bheegi Bheegi",
        movie: "Chori Chori",
        singer: "Lata Mangeshkar, Mukesh",
        composer: "Shankar-Jaikishan",
        genre: "Film",
        youtubeQuery: "Ye Raat Bheegi Bheegi Chori Chori Lata Mukesh Shankar Jaikishan",
      },
    ],
  },
  {
    id: "bihag",
    name: "Bihag",
    hindiName: "बिहाग",
    time: "Night",
    mood: "Romantic, Tender",
    songs: [
      {
        id: "bihag-1",
        title: "Kaise Din Beete Kaise Beeti Ratiyaan",
        movie: "Mera Saaya",
        singer: "Lata Mangeshkar",
        composer: "Madan Mohan",
        genre: "Film",
        youtubeQuery: "Kaise Din Beete Kaise Beeti Ratiyaan Mera Saaya Lata Madan Mohan",
      },
    ],
  },
  {
    id: "durga",
    name: "Durga",
    hindiName: "दुर्गा",
    time: "Night",
    mood: "Devotional, Joyful",
    songs: [
      {
        id: "durga-1",
        title: "Jai Jagdish Hare",
        movie: "Anand",
        singer: "Mukesh",
        composer: "Salil Chowdhury",
        genre: "Film",
        youtubeQuery: "Jai Jagdish Hare Anand Mukesh Salil Chowdhury",
      },
    ],
  },

  // ── Late Night (10 pm–2 am) ────────────────────────────────────────────────
  {
    id: "malkauns",
    name: "Malkauns",
    hindiName: "मालकौंस",
    time: "Late Night",
    mood: "Profound, Meditative",
    songs: [
      {
        id: "malkauns-1",
        title: "Man Tarpat Hari Darshan Ko Aaj",
        movie: "Baiju Bawra",
        singer: "Mohammed Rafi",
        composer: "Naushad",
        genre: "Film",
        youtubeQuery: "Man Tarpat Hari Darshan Ko Aaj Baiju Bawra Rafi Naushad",
      },
    ],
  },
  {
    id: "darbari",
    name: "Darbari Kanada",
    hindiName: "दरबारी कान्हड़ा",
    time: "Late Night",
    mood: "Grave, Majestic",
    songs: [
      {
        id: "darbari-1",
        title: "Jhanak Jhanak Tori Baaje Payaliya",
        movie: "Jhanak Jhanak Payal Baaje",
        singer: "Lata Mangeshkar",
        composer: "Vasant Desai",
        genre: "Film",
        youtubeQuery: "Jhanak Jhanak Tori Baaje Payaliya Lata Mangeshkar Vasant Desai",
      },
    ],
  },
  {
    id: "jaunpuri",
    name: "Jaunpuri",
    hindiName: "जौनपुरी",
    time: "Late Night",
    mood: "Serious, Melancholic",
    songs: [
      {
        id: "jaunpuri-1",
        title: "Jaunpuri (Vilambit Khayal)",
        singer: "Bhimsen Joshi",
        composer: "Traditional",
        genre: "Hindustani Classical",
        youtubeQuery: "Jaunpuri vilambit khayal Bhimsen Joshi",
      },
    ],
  },

  // ── Monsoon / Seasonal ─────────────────────────────────────────────────────
  {
    id: "miyan-malhar",
    name: "Miyan Ki Malhar",
    hindiName: "मियाँ की मल्हार",
    time: "Night",
    season: "Monsoon",
    mood: "Romantic, Longing",
    songs: [
      {
        id: "miyan-malhar-1",
        title: "Barase Badariya Saawan Ki",
        movie: "Chori Chori",
        singer: "Lata Mangeshkar",
        composer: "Shankar-Jaikishan",
        genre: "Film",
        youtubeQuery: "Barase Badariya Saawan Ki Chori Chori Lata Shankar Jaikishan",
      },
    ],
  },
  {
    id: "pilu",
    name: "Pilu",
    hindiName: "पीलू",
    time: "Any time",
    mood: "Light, Romantic",
    songs: [
      {
        id: "pilu-1",
        title: "Babul Ki Duaen Leti Ja",
        movie: "Neelkamal",
        singer: "Lata Mangeshkar",
        composer: "Ravi",
        genre: "Film",
        youtubeQuery: "Babul Ki Duaen Leti Ja Neelkamal Lata Mangeshkar Ravi",
      },
    ],
  },
];


export const DEMO_RAAGAS: RaagaWithGrammar[] = BASE_RAAGAS.map(r => ({ ...r, grammar: RAAGA_GRAMMAR[r.id] }));

export const UNKNOWN_RAAGA_ID = "unknown";
