// We provide a sample of 20 questions across layers, 
// using a generator to fill up the 20 questions per layer dynamically (for brevity in source code).
// In a full production env, you would have 200 distinct questions.
// Here we supply a robust pool and a logic to fetch a random one for the current layer.

const questionPool = [
  // Pengetahuan Umum
  { category: 'Umum', q: 'Siapakah presiden pertama Amerika Serikat?', a: 'George Washington' },
  { category: 'Umum', q: 'Apa ibukota dari negara Jepang?', a: 'Tokyo' },
  { category: 'Umum', q: 'Planet manakah yang dijuluki planet merah?', a: 'Mars' },
  { category: 'Umum', q: 'Berapa jumlah warna pada pelangi?', a: '7' },
  { category: 'Umum', q: 'Siapakah penemu bola lampu pijar?', a: 'Thomas Alva Edison' },
  
  // Matematika
  { category: 'Matematika', q: 'Berapakah akar kuadrat dari 144?', a: '12' },
  { category: 'Matematika', q: 'Jika 5x = 25, berapakah nilai x?', a: '5' },
  { category: 'Matematika', q: 'Berapa hasil dari 15 dikali 3?', a: '45' },
  { category: 'Matematika', q: 'Sudut siku-siku memiliki besar berapa derajat?', a: '90' },
  { category: 'Matematika', q: 'Berapakah 2 pangkat 5?', a: '32' },

  // Bahasa
  { category: 'Bahasa', q: 'Apa sinonim dari kata "cepat"?', a: 'Kilat' }, // This can be multiple, we make answers strict for game
  { category: 'Bahasa', q: 'Lawan kata dari "Tinggi" adalah?', a: 'Rendah' },
  { category: 'Bahasa', q: 'Dalam bahasa Inggris, apa arti kata "Beautiful"?', a: 'Cantik' },
  { category: 'Bahasa', q: 'Apa huruf ke-4 dalam abjad?', a: 'D' },
  { category: 'Bahasa', q: 'Kata "Makan" termasuk jenis kata apa? (Kerja/Sifat/Benda)', a: 'Kerja' },

  // Teknis
  { category: 'Teknis', q: 'Kepanjangan dari HTML adalah HyperText Markup ...', a: 'Language' },
  { category: 'Teknis', q: 'Bahasa pemrograman yang sering digunakan untuk styling web?', a: 'CSS' },
  { category: 'Teknis', q: 'Apa nama sistem operasi berlogo pinguin?', a: 'Linux' },
  { category: 'Teknis', q: 'Dalam pemrograman, apa kepanjangan dari API? Application Programming ...', a: 'Interface' },
  { category: 'Teknis', q: 'Sistem bilangan yang hanya terdiri dari 0 dan 1 disebut bilangan?', a: 'Biner' },
];

// Provide some extra questions to randomize
const fallbackQuestions = [
  { q: "Apa nama benua terbesar di dunia?", a: "Asia" },
  { q: "Air mendidih pada suhu berapa derajat celcius?", a: "100" },
  { q: "Binatang yang bisa berubah warna kulitnya disebut?", a: "Bunglon" },
  { q: "Gunung tertinggi di dunia adalah?", a: "Everest" },
  { q: "Simbol kimia untuk air adalah?", a: "H2O" }
]

// To simulate 20 questions per layer, each layer will just pull a random question from this combined pool.
// Advanced implementation: we can have strict 20 items per layer.
export function getRandomQuestionForLayer(layer, askedQuestions = []) {
  // We can scale difficulty or just pick random
  const allQs = [...questionPool, ...fallbackQuestions];
  
  // Filter out any questions that have already been asked
  const availableQs = allQs.filter(q => !askedQuestions.includes(q.q));
  
  // Fallback to all questions if the pool runs out unexpectedly
  const poolToUse = availableQs.length > 0 ? availableQs : allQs;
  
  const randomIndex = Math.floor(Math.random() * poolToUse.length);
  return poolToUse[randomIndex];
}

// Check answer with slight fuzziness (case insensitive, trim spaces)
export function checkAnswer(userInput, correctAnswer) {
  const normalizedInput = userInput.trim().toLowerCase();
  const normalizedAnswer = correctAnswer.trim().toLowerCase();
  return normalizedInput === normalizedAnswer;
}
