// Phase 3 eval: 30 real songs for the sargam matcher (targets: top-1 ≥ 70%,
// top-3 ≥ 90%). Songs are picked from the cited song index, spread across
// raagas. The raagaId is the index's (source) label.
//
// TO FILL (musician or you, by ear): type the opening line / mukhda as sargam,
// ~8–25 notes, in grammar notation (S r R g G m M P d D n N; ".N" lower
// octave, "S'" upper) or names (Sa Re ga Ma...; lowercase = komal, MA = tivra).
// Write what is sung, not the raaga's scale. Put your name in transcribedBy.
// Do NOT copy sargam from the raaga grammar: that makes the test circular.
// The eval enforces the targets once all 30 rows have sargam.

export interface SargamTestSong {
  title: string;
  movie: string;
  raagaId: string;
  sargam: string;
  transcribedBy: string;
}

export const SARGAM_TEST_SET: SargamTestSong[] = [
  { title: "Babul Mora Naihar Chhooto Hi Jaye", movie: "Street Singer", raagaId: "bhairavi", sargam: "", transcribedBy: "" },
  { title: "Rasik Balma", movie: "Chori Chori", raagaId: "yaman", sargam: "", transcribedBy: "" },
  { title: "Lag Jaa Gale", movie: "Woh Kaun Thi?", raagaId: "pahadi", sargam: "", transcribedBy: "" },
  { title: "Ab Ke Baras Bhej Bhaiya Ko Babul", movie: "Bandini", raagaId: "pilu", sargam: "", transcribedBy: "" },
  { title: "Khoya Khoya Chand", movie: "Kala Bazar", raagaId: "bhimpalasi", sargam: "", transcribedBy: "" },
  { title: "Suraj Hai Tu", movie: "Aradhana", raagaId: "bhupali", sargam: "", transcribedBy: "" },
  { title: "O Duniya Ke Rakhwale", movie: "Baiju Bawra", raagaId: "darbari", sargam: "", transcribedBy: "" },
  { title: "Piya Tose Naina Lage Re", movie: "Guide", raagaId: "khamaj", sargam: "", transcribedBy: "" },
  { title: "Aaja Re Pardesi", movie: "Madhumati", raagaId: "bageshri", sargam: "", transcribedBy: "" },
  { title: "Saiyan Ja Ja Mose Na Bolo", movie: "Jhanak Jhanak Payal Baaje", raagaId: "desh", sargam: "", transcribedBy: "" },
  { title: "Tere Sur Aur Mere Geet", movie: "Goonj Uthi Shehnai", raagaId: "bihag", sargam: "", transcribedBy: "" },
  { title: "Pritam Daras Dikhao", movie: "Chacha Zindabad", raagaId: "lalit", sargam: "", transcribedBy: "" },
  { title: "Jhoothe Naina Bole", movie: "Lekin", raagaId: "todi", sargam: "", transcribedBy: "" },
  { title: "Chale Jana Nahin Naina Milake", movie: "Badi Behen", raagaId: "asavari", sargam: "", transcribedBy: "" },
  { title: "Mohe Bhool Gaye Sanwariya", movie: "Baiju Bawra", raagaId: "bhairav", sargam: "", transcribedBy: "" },
  { title: "Hum Ko Man Ki Shakti Dena", movie: "Guddi", raagaId: "kedar", sargam: "", transcribedBy: "" },
  { title: "Kaise Kahen Hum", movie: "Sharmeelee", raagaId: "tilang", sargam: "", transcribedBy: "" },
  { title: "Hum Intezar Karenge", movie: "Bahu Begum", raagaId: "durga", sargam: "", transcribedBy: "" },
  { title: "Aadha Hai Chandrama Raat Aadhi", movie: "Navrang", raagaId: "malkauns", sargam: "", transcribedBy: "" },
  { title: "Jaayen To Jaayen Kahan", movie: "Taxi Driver", raagaId: "jaunpuri", sargam: "", transcribedBy: "" },
  { title: "Bole Re Papihara", movie: "Guddi", raagaId: "miyan-malhar", sargam: "", transcribedBy: "" },
  { title: "Rasiya", movie: "Mangal Pandey: The Rising", raagaId: "madhuvanti", sargam: "", transcribedBy: "" },
  { title: "Payaliya Banwari", movie: "Saaz Aur Awaaz", raagaId: "marwa", sargam: "", transcribedBy: "" },
  { title: "Laga Chunari Mein Daag", movie: "Dil Hi To Hai", raagaId: "bhairavi", sargam: "", transcribedBy: "" },
  { title: "Mausam Hai Aashiqana", movie: "Pakeezah", raagaId: "yaman", sargam: "", transcribedBy: "" },
  { title: "Kora Kagaz Tha Yeh Man Mera", movie: "Aradhana", raagaId: "pahadi", sargam: "", transcribedBy: "" },
  { title: "Allah Megh De Paani De", movie: "Guide", raagaId: "pilu", sargam: "", transcribedBy: "" },
  { title: "Khilte Hain Gul Yahan", movie: "Sharmeelee", raagaId: "bhimpalasi", sargam: "", transcribedBy: "" },
  { title: "Jyoti Kalash Chhalke", movie: "Bhabhi Ki Chudiyan", raagaId: "bhupali", sargam: "", transcribedBy: "" },
  { title: "Mohabbat Ki Jhooti Kahani Pe Roye", movie: "Mughal-e-Azam", raagaId: "darbari", sargam: "", transcribedBy: "" },
];
