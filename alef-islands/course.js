// Keep IDs stable. The same keys identify recordings, pictures and saved words.
// A letter's name is different from the sound it may make inside a word.
const alphabet = [
  ["alef", "ا", "Alef", "Carries a vowel. With a wave on top, آ sounds like ā."],
  ["be", "ب", "Be", "One dot below. Listen for b in ball."],
  ["pe", "پ", "Pe", "Three dots below. Listen for p in pen."],
  ["te", "ت", "Te", "Two dots above. Listen for t in top."],
  ["se", "ث", "Se", "Three dots above. It sounds like s in sun."],
  ["jim", "ج", "Jim", "One dot inside. It sounds like j in jam."],
  ["che", "چ", "Che", "Three dots below. Listen for ch in cheese."],
  ["he-jim", "ح", "He", "A curl with no dots. It sounds like h in hat."],
  ["khe", "خ", "Khe", "One dot above. Make a gentle raspy kh sound."],
  ["dal", "د", "Dāl", "No dot. It sounds like d in door."],
  ["zal", "ذ", "Zāl", "One dot above. It sounds like z in zoo."],
  ["re", "ر", "Re", "A quick tap of the tongue for r."],
  ["ze", "ز", "Ze", "One dot above. It sounds like z in zoo."],
  ["zhe", "ژ", "Zhe", "Three dots above. It sounds like the s in treasure."],
  ["sin", "س", "Sin", "Three little teeth. It sounds like s in sun."],
  ["shin", "ش", "Shin", "Three dots above. Listen for sh in sheep."],
  ["sad", "ص", "Sād", "A loop with no dots. It sounds like s in sun."],
  ["zad", "ض", "Zād", "One dot above the loop. It sounds like z in zoo."],
  ["ta", "ط", "Tā", "A tall line and a loop. It sounds like t in top."],
  ["za", "ظ", "Zā", "One dot by the tall line. It sounds like z in zoo."],
  ["eyn", "ع", "Eyn", "Starts a vowel or makes a small break between vowels."],
  ["gheyn", "غ", "Gheyn", "One dot above. Make a deep gh sound."],
  ["fe", "ف", "Fe", "One dot above. Listen for f in fish."],
  ["ghaf", "ق", "Ghāf", "Two dots above. Listen for the deep gh sound."],
  ["kaf", "ک", "Kāf", "A single slanting line. It sounds like k in kite."],
  ["gaf", "گ", "Gāf", "Two slanting lines. It sounds like g in garden."],
  ["lam", "ل", "Lām", "A tall line with a tail. Listen for l in leaf."],
  ["mim", "م", "Mim", "A little head and a tail. Listen for m in moon."],
  ["nun", "ن", "Nun", "One dot above. Listen for n in nose."],
  ["vav", "و", "Vāv", "It can sound like v, o or the oo in moon."],
  ["he", "ه", "He", "It can be h in hat or an e sound at the end."],
  ["ye", "ی", "Ye", "It can be y in yes or the ee in tree."],
];
const allForms = [
  ...alphabet,
  ["aa", "آ", "Ā", "The long ā in āb. Look for the wave on top of Alef."],
];
const byGlyph = Object.fromEntries(allForms.map(([id, glyph]) => [glyph, id]));
const letters = Object.fromEntries(allForms.map(([id, ...label]) => [id, label]));

// Six signs in each region. The sentence is a listening and word-order puzzle.
// The first three signs keep the IDs and locations of the original save format.
const regions = [
  {
    id: "valley",
    name: "Willow Valley",
    center: [0, 0],
    base: 0,
    plot: [-9, 11],
    project: "Garden cottage",
    theme: "#58b786",
    emblem: "flower",
    sentence: ["سیب قرمز است", "The apple is red.", "sib ghermez ast"],
    words: [
      ["water", "آب", "āb", "Water", [0, 0]],
      ["apple", "سیب", "sib", "Apple", [-24, -11]],
      ["ball", "توپ", "tup", "Ball", [26, 8]],
      ["flower", "گل", "gol", "Flower", [13, 16]],
      ["bread", "نان", "nān", "Bread", [-6, 21]],
      ["sun", "خورشید", "khorshid", "Sun", [-19, 9]],
    ],
  },
  {
    id: "woods",
    name: "Whisper Woods",
    center: [-72, 0],
    base: 3,
    project: "Treehouse",
    theme: "#68ae57",
    emblem: "fox",
    sentence: ["گربه خوابیده است", "The cat is asleep.", "gorbe khābide ast"],
    words: [
      ["dog", "سگ", "sag", "Dog"],
      ["cat", "گربه", "gorbe", "Cat"],
      ["horse", "اسب", "asb", "Horse"],
      ["rabbit", "خرگوش", "khargush", "Rabbit"],
      ["fox", "روباه", "rubāh", "Fox"],
      ["bird", "پرنده", "parande", "Bird"],
    ],
  },
  {
    id: "bay",
    name: "Coral Bay",
    center: [-72, -72],
    base: 1,
    project: "Lighthouse",
    theme: "#4dbfca",
    emblem: "whale",
    sentence: ["ماهی در آب است", "The fish is in the water.", "māhi dar āb ast"],
    words: [
      ["fish", "ماهی", "māhi", "Fish"],
      ["sea", "دریا", "daryā", "Sea"],
      ["boat", "قایق", "ghāyegh", "Boat"],
      ["shell", "صدف", "sadaf", "Seashell"],
      ["whale", "نهنگ", "nahang", "Whale"],
      ["crab", "خرچنگ", "kharchang", "Crab"],
    ],
  },
  {
    id: "orchard",
    name: "Peach Orchard",
    center: [0, -72],
    base: 3,
    project: "Fruit stand",
    theme: "#f09879",
    emblem: "peach",
    sentence: ["موز زرد است", "The banana is yellow.", "moz zard ast"],
    words: [
      ["banana", "موز", "moz", "Banana"],
      ["pomegranate", "انار", "anār", "Pomegranate"],
      ["grapes", "انگور", "angur", "Grapes"],
      ["peach", "هلو", "holu", "Peach"],
      ["carrot", "هویج", "havij", "Carrot"],
      ["orange", "پرتقال", "porteghāl", "Orange"],
    ],
  },
  {
    id: "market",
    name: "Spice Bazaar",
    center: [72, -72],
    base: 2,
    project: "Teahouse",
    theme: "#e99c4c",
    emblem: "tea",
    sentence: ["عسل شیرین است", "The honey is sweet.", "asal shirin ast"],
    words: [
      ["tea", "چای", "chāy", "Tea"],
      ["milk", "شیر", "shir", "Milk"],
      ["honey", "عسل", "asal", "Honey"],
      ["cheese", "پنیر", "panir", "Cheese"],
      ["dish", "ظرف", "zarf", "Dish"],
      ["icecream", "بستنی", "bastani", "Ice cream"],
    ],
  },
  {
    id: "town",
    name: "Lantern Town",
    center: [72, 0],
    base: 2,
    project: "Clock tower",
    theme: "#d77d61",
    emblem: "lamp",
    sentence: ["چراغ روشن است", "The lamp is on.", "cherāgh rowshan ast"],
    words: [
      ["door", "در", "dar", "Door"],
      ["house", "خانه", "khāne", "House"],
      ["lamp", "چراغ", "cherāgh", "Lamp"],
      ["clock", "ساعت", "sā’at", "Clock"],
      ["chair", "صندلی", "sandali", "Chair"],
      ["window", "پنجره", "panjare", "Window"],
    ],
  },
  {
    id: "peaks",
    name: "Starlight Peak",
    center: [72, 72],
    base: 8,
    project: "Observatory",
    theme: "#91bfef",
    emblem: "moon",
    sentence: ["ماه در آسمان است", "The moon is in the sky.", "māh dar āsemān ast"],
    words: [
      ["moon", "ماه", "māh", "Moon"],
      ["cloud", "ابر", "abr", "Cloud"],
      ["snow", "برف", "barf", "Snow"],
      ["star", "ستاره", "setāre", "Star"],
      ["rain", "باران", "bārān", "Rain"],
      ["astronaut", "فضانورد", "fazānavard", "Astronaut"],
    ],
  },
  {
    id: "school",
    name: "Paper Gardens",
    center: [0, 72],
    base: 3,
    project: "Library",
    theme: "#61afbc",
    emblem: "book",
    sentence: ["کتاب در کیف است", "The book is in the bag.", "ketāb dar kif ast"],
    words: [
      ["bag", "کیف", "kif", "Bag"],
      ["book", "کتاب", "ketāb", "Book"],
      ["pencil", "مداد", "medād", "Pencil"],
      ["paper", "کاغذ", "kāghaz", "Paper"],
      ["scissors", "قیچی", "gheichi", "Scissors"],
      ["triangle", "مثلث", "mosallas", "Triangle"],
    ],
  },
  {
    id: "oasis",
    name: "Palm Oasis",
    center: [-72, 72],
    base: 1,
    project: "Desert fountain",
    theme: "#efbb5b",
    emblem: "elephant",
    sentence: ["فیل بزرگ است", "The elephant is big.", "fil bozorg ast"],
    words: [
      ["tiger", "ببر", "babr", "Tiger"],
      ["snake", "مار", "mār", "Snake"],
      ["elephant", "فیل", "fil", "Elephant"],
      ["giraffe", "زرافه", "zarāfe", "Giraffe"],
      ["parrot", "طوطی", "tuti", "Parrot"],
      ["snail", "حلزون", "halazun", "Snail"],
    ],
  },
  {
    id: "castle",
    name: "Crown Keep",
    center: [-144, 72],
    base: 5,
    project: "Royal gate",
    theme: "#a790de",
    emblem: "crown",
    sentence: ["کلید در قلعه است", "The key is in the castle.", "kelid dar ghal’e ast"],
    words: [
      ["crown", "تاج", "tāj", "Crown"],
      ["key", "کلید", "kelid", "Key"],
      ["flag", "پرچم", "parcham", "Flag"],
      ["treasure", "گنج", "ganj", "Treasure"],
      ["fort", "قلعه", "ghal’e", "Castle"],
      ["dragon", "اژدها", "ezhdehā", "Dragon"],
    ],
  },
];

const signOffsets = [
  [0, 12],
  [-12, 7],
  [-12, -6],
  [0, -13],
  [12, -6],
  [12, 7],
];
const lessons = [];
regions.forEach((r, area) => {
  r.plot ??= r.center;
  r.index = area;
  r.lessons = r.words.map(([id, word, read, name, location], n) => {
    const coords = location ?? r.center.map((v, d) => v + signOffsets[n][d]);
    const parts = Array.from(word, (c) => byGlyph[c]);
    if (parts.includes(undefined)) throw Error("Unmapped letter in " + id);
    const lesson = {
      id,
      word,
      read,
      name,
      parts,
      coords,
      area,
      place: r.name,
      number: lessons.length,
    };
    lessons.push(lesson);
    return lesson;
  });
});
const wordById = new Map(lessons.map((l) => [l.id, l]));
const locations = lessons.map((l) => l.coords);
const sentenceId = (r) => "phrase-" + r.id;
const family = (id) => (id === "aa" ? "alef" : id);

// Travel and terrain generation share the same short walk to each sign.
function approach(l) {
  const [x, z] = l.coords;
  if (l.area === 0) {
    const [a, b] = [
      [0, 7],
      [0, 6],
      [-3, 6],
      [0, -6],
      [0, -6],
      [0, -6],
    ][l.number];
    return [x + a, z + b];
  }
  const [cx, cz] = regions[l.area].center;
  const dx = cx - x,
    dz = cz - z;
  return Math.abs(dx) > Math.abs(dz) ? [x + Math.sign(dx) * 6, z] : [x, z + Math.sign(dz) * 6];
}
