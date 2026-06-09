export type GameItem = {
  id: string;
  label: string;
  emoji: string;
  category: string;
};

export const ITEMS: GameItem[] = [
  // Teknoloji
  { id: "001", label: "Eski Nokia 3310", emoji: "📱", category: "Teknoloji" },
  { id: "002", label: "VHS Kaset", emoji: "📼", category: "Teknoloji" },
  { id: "003", label: "Disket", emoji: "💾", category: "Teknoloji" },
  { id: "004", label: "Polaroid Fotoğraf Makinesi", emoji: "📷", category: "Teknoloji" },
  { id: "005", label: "Gameboy", emoji: "🕹️", category: "Teknoloji" },
  { id: "006", label: "Walkman", emoji: "🎧", category: "Teknoloji" },

  // Mutfak
  { id: "007", label: "Çay Demliği", emoji: "🫖", category: "Mutfak" },
  { id: "008", label: "Ekmek Kızartma Makinesi", emoji: "🍞", category: "Mutfak" },
  { id: "009", label: "Havan ve Tokmak", emoji: "🧄", category: "Mutfak" },
  { id: "010", label: "Yumurta Pişirici", emoji: "🍳", category: "Mutfak" },
  { id: "011", label: "Çay Saati Zili", emoji: "🔔", category: "Mutfak" },

  // Oyuncaklar
  { id: "012", label: "Rubik Küpü", emoji: "🎲", category: "Oyuncaklar" },
  { id: "013", label: "Yo-yo", emoji: "🪀", category: "Oyuncaklar" },
  { id: "014", label: "Uçan Daire (Frisbee)", emoji: "🥏", category: "Oyuncaklar" },
  { id: "015", label: "Sihirli Top", emoji: "🎱", category: "Oyuncaklar" },
  { id: "016", label: "Lazer Pointer", emoji: "🔴", category: "Oyuncaklar" },

  // Absürd / Komik
  { id: "017", label: "Banana Telefon Kılıfı", emoji: "🍌", category: "Absürd" },
  { id: "018", label: "Kaktüs Şeklinde Kalem", emoji: "🌵", category: "Absürd" },
  { id: "019", label: "Unicorn Terlik", emoji: "🦄", category: "Absürd" },
  { id: "020", label: "Avokado Peluş", emoji: "🥑", category: "Absürd" },
  { id: "021", label: "Pizza Çorabı", emoji: "🍕", category: "Absürd" },
  { id: "022", label: "Balık Şeklinde Çanta", emoji: "🐟", category: "Absürd" },

  // Ev Eşyası
  { id: "023", label: "Kum Saati", emoji: "⏳", category: "Ev Eşyası" },
  { id: "024", label: "Pusula", emoji: "🧭", category: "Ev Eşyası" },
  { id: "025", label: "Köstekli Saat", emoji: "⌚", category: "Ev Eşyası" },
  { id: "026", label: "Mumluk", emoji: "🕯️", category: "Ev Eşyası" },
  { id: "027", label: "Dürbün", emoji: "🔭", category: "Ev Eşyası" },

  // Kültür / Nostalji
  { id: "028", label: "Tesbih", emoji: "📿", category: "Kültür" },
  { id: "029", label: "Saz Minyatürü", emoji: "🪕", category: "Kültür" },
  { id: "030", label: "Nazar Boncuğu", emoji: "🧿", category: "Kültür" },
];

export function getRandomItem(): GameItem {
  return ITEMS[Math.floor(Math.random() * ITEMS.length)];
}

export function getRandomItemExcluding(excludeId: string): GameItem {
  const pool = ITEMS.filter((item) => item.id !== excludeId);
  return pool[Math.floor(Math.random() * pool.length)];
}
