// Curated song→raaga index for title lookup (Phase 1, layer 1).
// Every row names its source. Rows are copied from the source as listed; they
// are NOT expert-verified. Songs the source lists under two raagas, and raaga
// variants the app doesn't model (Puriya Dhanashree, Mishra Kafi), are left out.
//
// To add rows: append [title, film, raagaId, sourceKey]. raagaId must exist in
// src/data/raagas.ts (the test enforces it). Add new sources to SOURCES.

export interface SongIndexSource {
  name: string;
  url: string;
  retrieved: string; // YYYY-MM-DD
}

export const SOURCES = {
  wikiFilmRagas: {
    name: "Wikipedia: List of film songs based on ragas",
    url: "https://en.wikipedia.org/wiki/List_of_film_songs_based_on_ragas",
    retrieved: "2026-12-02",
  },
} satisfies Record<string, SongIndexSource>;

export type SourceKey = keyof typeof SOURCES;

export interface CuratedSong {
  title: string;
  movie: string;
  raagaId: string;
  sourceKey: SourceKey;
}

type Row = [title: string, movie: string, raagaId: string];
const W: SourceKey = "wikiFilmRagas";

const ROWS: Row[] = [
  // Lalit
  ["Pritam Daras Dikhao", "Chacha Zindabad", "lalit"],
  ["Ek Shahenshah Ne Banwa Ke Haseen Taj Mahal", "Leader", "lalit"],
  ["Tu Hai Mera Prem Devta", "Kalpana", "lalit"],
  ["Badi Dheere Jali", "Ishqiya", "lalit"],
  // Bhairav
  ["Mohe Bhool Gaye Sanwariya", "Baiju Bawra", "bhairav"],
  ["Jago Mohan Pyare", "Jagte Raho", "bhairav"],
  ["Mana Re Hari Ke Gun Ga", "Musafir", "bhairav"],
  // Bhairavi
  ["Babul Mora Naihar Chhooto Hi Jaye", "Street Singer", "bhairavi"],
  ["Laga Chunari Mein Daag", "Dil Hi To Hai", "bhairavi"],
  ["Awara Hoon", "Awaara", "bhairavi"],
  ["Ghar Aaya Mera Pardesi", "Awaara", "bhairavi"],
  ["Mera Joota Hai Japani", "Shree 420", "bhairavi"],
  ["Pyar Hua Iqrar Hua", "Shree 420", "bhairavi"],
  ["Ramaiya Vastavaiya", "Shree 420", "bhairavi"],
  ["Sab Kuch Seekha Humne", "Anari", "bhairavi"],
  ["Dost Dost Na Raha", "Sangam", "bhairavi"],
  ["Mere Man Ki Ganga", "Sangam", "bhairavi"],
  ["Jeena Yahan Marna Yahan", "Mera Naam Joker", "bhairavi"],
  ["Duniya Banane Wale", "Teesri Kasam", "bhairavi"],
  ["Mera Naam Raju", "Jis Desh Mein Ganga Behti Hai", "bhairavi"],
  ["Hothon Pe Sachai Rehti Hai", "Jis Desh Mein Ganga Behti Hai", "bhairavi"],
  ["Chahe Koi Mujhe Junglee Kahe", "Junglee", "bhairavi"],
  ["Dil Apna Aur Preet Parai", "Dil Apna Aur Preet Parai", "bhairavi"],
  ["Do Hanso Ka Joda", "Gunga Jumna", "bhairavi"],
  ["Tu Ganga Ki Mauj", "Baiju Bawra", "bhairavi"],
  ["Mere Desh Ki Dharti", "Upkar", "bhairavi"],
  ["Chingari Koi Bhadke", "Amar Prem", "bhairavi"],
  ["Hamein Tumse Pyar Kitna", "Kudrat", "bhairavi"],
  ["Mehngai Maar Gayi", "Roti Kapda Aur Makaan", "bhairavi"],
  ["Bhor Bhaye Panghat Pe", "Satyam Shivam Sundaram", "bhairavi"],
  ["Jyot Se Jyot Jagate Chalo", "Sant Gyaneshwar", "bhairavi"],
  ["Zihaal-e-Miskin", "Ghulami", "bhairavi"],
  ["Taal Se Taal Mila", "Taal", "bhairavi"],
  ["Mera Rang De Basanti Chola", "The Legend of Bhagat Singh", "bhairavi"],
  ["Aap Ki Yaad Aati Rahi", "Gaman", "bhairavi"],
  ["Waqt Se Din Aur Raat", "Waqt", "bhairavi"],
  ["Bachche Man Ke Sachche", "Do Kaliyaan", "bhairavi"],
  ["Mehndi Lagi Mere Haath", "Mehndi Lagi Mere Haath", "bhairavi"],
  ["Pagdi Sambhal Jatta", "Shaheed", "bhairavi"],
  // Todi
  ["Jhoothe Naina Bole", "Lekin", "todi"],
  ["Insaan Bano", "Baiju Bawra", "todi"],
  ["Duniya Na Bhaye Mohe", "Basant Bahar", "todi"],
  ["Piya Ho", "Water", "todi"],
  // Asavari
  ["Chale Jana Nahin Naina Milake", "Badi Behen", "asavari"],
  ["Lo Aa Gayi Unki Yaad", "Do Badan", "asavari"],
  ["Mujhe Gale Se Laga Lo", "Aaj Aur Kal", "asavari"],
  ["Jadoo Teri Nazar", "Darr", "asavari"],
  // Bhimpalasi
  ["Khoya Khoya Chand", "Kala Bazar", "bhimpalasi"],
  ["Khilte Hain Gul Yahan", "Sharmeelee", "bhimpalasi"],
  ["Kuch Dil Ne Kaha", "Anupama", "bhimpalasi"],
  ["Aaj Mere Man Sakhi Bansuri Bajaye", "Aan", "bhimpalasi"],
  ["Masoom Chehra", "Dil Tera Diwana", "bhimpalasi"],
  ["Naino Mein Badra Chhaye", "Mera Saaya", "bhimpalasi"],
  ["Samay O Dheere Chalo", "Rudaali", "bhimpalasi"],
  ["Radha Kaise Na Jale", "Lagaan", "bhimpalasi"],
  ["Dil Mein Tujhe Bithake", "Fakira", "bhimpalasi"],
  ["Yeh Na Thi Hamari Qismat", "Mirza Ghalib", "bhimpalasi"],
  // Madhuvanti
  ["Rasiya", "Mangal Pandey: The Rising", "madhuvanti"],
  // Bageshri
  ["Aaja Re Pardesi", "Madhumati", "bageshri"],
  ["Ghadi Ghadi Mora Dil Dhadke", "Madhumati", "bageshri"],
  ["Jaag Dard-e-Ishq Jaag", "Anarkali", "bageshri"],
  ["Radha Na Bole Na Bole", "Azaad", "bageshri"],
  ["Deewane Tum Deewane Hum", "Bezubaan", "bageshri"],
  ["Hamse Aaya Na Gaya", "Dekh Kabira Roya", "bageshri"],
  // Marwa
  ["Payaliya Banwari", "Saaz Aur Awaaz", "marwa"],
  // Yaman
  ["Rasik Balma", "Chori Chori", "yaman"],
  ["Mausam Hai Aashiqana", "Pakeezah", "yaman"],
  ["Inhi Logon Ne", "Pakeezah", "yaman"],
  ["Tere Husn Ki Kya Tareef Karoon", "Leader", "yaman"],
  ["Ehsan Tera Hoga Mujh Par", "Junglee", "yaman"],
  ["Jiya Le Gayo Ji Mora Sanwariya", "Anpadh", "yaman"],
  ["Zara Si Aahat Hoti Hai", "Haqeeqat", "yaman"],
  ["Woh Shaam Kuch Ajeeb Thi", "Khamoshi", "yaman"],
  ["Zindagi Bhar Nahin Bhoolegi", "Barsaat Ki Raat", "yaman"],
  ["Chhupa Lo Yun Dil Mein Pyar Mera", "Mamta", "yaman"],
  ["Chandan Sa Badan", "Saraswatichandra", "yaman"],
  ["Abhi Na Jao Chhod Kar", "Hum Dono", "yaman"],
  ["Salaam-e-Ishq", "Muqaddar Ka Sikandar", "yaman"],
  ["Is Mod Se Jaate Hain", "Aandhi", "yaman"],
  ["Naam Gum Jayega", "Kinara", "yaman"],
  ["Beeti Na Bitai Raina", "Parichay", "yaman"],
  ["Yeh Safar Bahut Hai Kathin", "1942: A Love Story", "yaman"],
  ["Huzoor Is Kadar", "Masoom", "yaman"],
  ["Do Naina Aur Ek Kahani", "Masoom", "yaman"],
  ["Jab Deep Jale Aana", "Chitchor", "yaman"],
  ["Ek Pyar Ka Nagma Hai", "Shor", "yaman"],
  ["Aaye Ho Meri Zindagi Mein", "Raja Hindustani", "yaman"],
  ["Sochenge Tumhe Pyar Karen Ke Nahin", "Deewana", "yaman"],
  ["Moh Moh Ke Dhaage", "Dum Laga Ke Haisha", "yaman"],
  ["Hothon Se Chhoo Lo Tum", "Prem Geet", "yaman"],
  ["Aayat", "Bajirao Mastani", "yaman"],
  ["Laal Ishq", "Goliyon Ki Raasleela Ram-Leela", "yaman"],
  ["Aaj Ibaadat", "Bajirao Mastani", "yaman"],
  ["Ek Dil Ek Jaan", "Padmaavat", "yaman"],
  ["Ae Hairathe", "Guru", "yaman"],
  // Bhupali
  ["Suraj Hai Tu", "Aradhana", "bhupali"],
  ["Jyoti Kalash Chhalke", "Bhabhi Ki Chudiyan", "bhupali"],
  ["Neel Gagan Ki Chhaon Mein", "Amrapali", "bhupali"],
  ["Panchhi Banoon Udti Phiroon", "Chori Chori", "bhupali"],
  ["Sayonara Sayonara", "Love in Tokyo", "bhupali"],
  ["Dil Hoom Hoom Kare", "Rudaali", "bhupali"],
  ["In Aankhon Ki Masti", "Umrao Jaan", "bhupali"],
  ["Kanchi Re Kanchi Re", "Hare Rama Hare Krishna", "bhupali"],
  ["Dekha Ek Khwab", "Silsila", "bhupali"],
  ["Aap Jaisa Koi", "Qurbani", "bhupali"],
  // Kedar
  ["Hum Ko Man Ki Shakti Dena", "Guddi", "kedar"],
  ["Bekas Pe Karam Kijiye", "Mughal-e-Azam", "kedar"],
  ["Aap Yun Hi Agar Humse Milte Rahe", "Ek Musafir Ek Hasina", "kedar"],
  // Pahadi
  ["Lag Jaa Gale", "Woh Kaun Thi?", "pahadi"],
  ["Kora Kagaz Tha Yeh Man Mera", "Aradhana", "pahadi"],
  ["Dil Pukare Aa Re Aa Re", "Jewel Thief", "pahadi"],
  ["Rula Ke Gaya Sapna Mera", "Jewel Thief", "pahadi"],
  ["Wahan Kaun Hai Tera", "Guide", "pahadi"],
  ["Chalo Dildar Chalo", "Pakeezah", "pahadi"],
  ["Chal Ud Ja Re Panchhi", "Bhabhi", "pahadi"],
  ["Chaudhvin Ka Chand Ho", "Chaudhvin Ka Chand", "pahadi"],
  ["Aage Bhi Jaane Na Tu", "Waqt", "pahadi"],
  ["Din Hain Bahar Ke", "Waqt", "pahadi"],
  ["Kaun Aaya Ke Nigahon Mein", "Waqt", "pahadi"],
  ["Isharon Isharon Mein", "Kashmir Ki Kali", "pahadi"],
  ["Jaane Kya Dhoondti Rehti Hain", "Shola Aur Shabnam", "pahadi"],
  ["Karvatein Badalte Rahe", "Aap Ki Kasam", "pahadi"],
  ["Sawan Ka Mahina", "Milan", "pahadi"],
  ["Ye Wadiyan Ye Fizayen", "Aaj Aur Kal", "pahadi"],
  ["Awaaz De Kahan Hai", "Anmol Ghadi", "pahadi"],
  ["Suhani Raat Dhal Chuki", "Dulari", "pahadi"],
  ["Kahe Sataye", "Qayamat Se Qayamat Tak", "pahadi"],
  ["Husn Pahadon Ka", "Ram Teri Ganga Maili", "pahadi"],
  // Khamaj
  ["Piya Tose Naina Lage Re", "Guide", "khamaj"],
  ["Nazar Lagi Raja Tore Bangle Par", "Kala Pani", "khamaj"],
  ["Deewana Mastana Hua Dil", "Bombai Ka Babu", "khamaj"],
  ["Tere Bina Sajna Lage Na Jiya", "Aarti", "khamaj"],
  ["Dhal Chuki Shaam-e-Gham", "Kohinoor", "khamaj"],
  ["Mere To Girdhar Gopal", "Meera", "khamaj"],
  ["Bada Natkhat Hai Re", "Amar Prem", "khamaj"],
  ["Kuch To Log Kahenge", "Amar Prem", "khamaj"],
  ["Khat Likh De Sanwariya Ke Naam", "Aaye Din Bahar Ke", "khamaj"],
  // Desh
  ["Saiyan Ja Ja Mose Na Bolo", "Jhanak Jhanak Payal Baaje", "desh"],
  ["Phir Kahin Koi Phool Khila", "Anubhav", "desh"],
  ["Gori Tore Naina", "Main Suhagan Hoon", "desh"],
  ["Aji Rooth Kar Ab Kahan Jaiyega", "Arzoo", "desh"],
  ["Agar Tum Saath Ho", "Tamasha", "desh"],
  ["Chhoti Si Chiraiya", "Mimi", "desh"],
  // Tilang
  ["Kaise Kahen Hum", "Sharmeelee", "tilang"],
  ["Meri Kahani Bhoolne Wale", "Deedar", "tilang"],
  ["Lagan Tose Lagi Balma", "Dekh Kabira Roya", "tilang"],
  // Bihag
  ["Tere Sur Aur Mere Geet", "Goonj Uthi Shehnai", "bihag"],
  ["Ae Dil Beqarar Kyun", "Shahjehan", "bihag"],
  ["Tere Pyar Mein Dildar", "Mere Mehboob", "bihag"],
  ["Yeh Kya Jagah Hai Doston", "Umrao Jaan", "bihag"],
  ["Zindagi Ke Safar Mein Guzar Jaate Hain", "Aap Ki Kasam", "bihag"],
  // Durga
  ["Hum Intezar Karenge", "Bahu Begum", "durga"],
  ["Geet Gaya Pattharon Ne", "Geet Gaya Patharon Ne", "durga"],
  ["Chanda Re Mori Patiyan Le Ja", "Banjarin", "durga"],
  // Malkauns
  ["Aadha Hai Chandrama Raat Aadhi", "Navrang", "malkauns"],
  ["Man Tarpat Hari Darshan Ko Aaj", "Baiju Bawra", "malkauns"],
  // Darbari
  ["O Duniya Ke Rakhwale", "Baiju Bawra", "darbari"],
  ["Mohabbat Ki Jhooti Kahani Pe Roye", "Mughal-e-Azam", "darbari"],
  ["Hum Tujhse Mohabbat Karke", "Awaara", "darbari"],
  ["Jhanak Jhanak Tori Baje Payaliya", "Mere Huzoor", "darbari"],
  ["Tora Man Darpan Kehlaye", "Kaajal", "darbari"],
  ["Basti Basti Parbat Parbat", "Railway Platform", "darbari"],
  ["Toote Hue Khwabon Ne", "Madhumati", "darbari"],
  ["Pag Ghunghroo Bandh", "Namak Halaal", "darbari"],
  ["Dekha Hai Pehli Baar", "Saajan", "darbari"],
  ["Jogi Aaya", "Black & White", "darbari"],
  // Jaunpuri
  ["Jaayen To Jaayen Kahan", "Taxi Driver", "jaunpuri"],
  ["Dil Chhed Koi Aisa Naghma", "Inspector", "jaunpuri"],
  // Miyan ki Malhar
  ["Bole Re Papihara", "Guddi", "miyan-malhar"],
  ["Badal Ghumad Bhar Aaye", "Saaz", "miyan-malhar"],
  // Pilu
  ["Ab Ke Baras Bhej Bhaiya Ko Babul", "Bandini", "pilu"],
  ["Allah Megh De Paani De", "Guide", "pilu"],
  ["Kali Ghata Chhaye Mora Jiya Tarsaye", "Sujata", "pilu"],
  ["Nadiya Kinare Heraye Aayi Kangna", "Abhimaan", "pilu"],
  ["Maine Shayad Tumhe Pehle Bhi Kahin Dekha Hai", "Barsaat Ki Raat", "pilu"],
  ["Na Jao Saiyan Chhuda Ke Baiyan", "Sahib Bibi Aur Ghulam", "pilu"],
  ["Sur Na Saje", "Basant Bahar", "pilu"],
  ["Ae Meri Zohra Jabeen", "Waqt", "pilu"],
  ["Chura Liya Hai Tumne Jo Dil Ko", "Yaadon Ki Baaraat", "pilu"],
  ["Surmayi Ankhiyon Mein", "Sadma", "pilu"],
  ["Tu Jo Mere Sur Mein", "Chitchor", "pilu"],
  ["De De Pyar De", "Sharaabi", "pilu"],
  ["Ghanan Ghanan", "Lagaan", "pilu"],
  ["Chaka Chak", "Atrangi Re", "pilu"],
];

export const CURATED_SONGS: CuratedSong[] = ROWS.map(([title, movie, raagaId]) => ({
  title, movie, raagaId, sourceKey: W,
}));
