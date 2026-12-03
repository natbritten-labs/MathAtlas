/**
 * English-language statistics for breaking classical ciphers.
 *
 * Shared by the Secret Writing (substitution) and Patterns in the Key (Vigenère) lessons.
 *
 *  - `lettersOnly(text)`: the letters A–Z of a text in upper case (accents dropped, everything else removed).
 *  - `letterCounts(text)`: how often each of the 26 letters occurs (index 0 = A).
 *  - `ENGLISH_FREQUENCIES`: the published single-letter frequencies of English, summing to 1.
 *  - `chiSquaredEnglish(counts)`: how far a set of letter counts is from English (smaller = more English).
 *  - `indexOfCoincidence(text)`: the chance two letters picked at random are the same (English ≈ 0.066,
 *    uniformly random letters ≈ 1/26 ≈ 0.0385).
 *  - `SAMPLE_TEXTS`: original passages on the history of secret writing, for the demos to encrypt.
 *  - `quadgramScore(text)`: log-likelihood of a text under a four-letter (quadgram) model of English
 *    trained on `TRAINING_CORPUS`; `quadgramTable()` exposes the table itself for fast inner loops.
 */

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Letter frequencies of English, A to Z, as fractions. This is the widely reproduced table from
 * R. E. Lewand, Cryptological Mathematics (Mathematical Association of America, 2000), the one quoted
 * on Wikipedia's "Letter frequency" page: e 12.70%, t 9.06%, a 8.17%, …, z 0.07%. It sums to 1.0000.
 */
export const ENGLISH_FREQUENCIES: readonly number[] = [
  0.08167, 0.01492, 0.02782, 0.04253, 0.12702, 0.02228, 0.02015, 0.06094, 0.06966, 0.00153, 0.00772, 0.04025, 0.02406,
  0.06749, 0.07507, 0.01929, 0.00095, 0.05987, 0.06327, 0.09056, 0.02758, 0.00978, 0.0236, 0.0015, 0.01974, 0.00074,
];

/** The 26 letters ordered from most to least common in English, by `ENGLISH_FREQUENCIES`: ETAOINSHRDLCUMWFGYPBVKJXQZ. */
export const ENGLISH_BY_FREQUENCY: string = ALPHABET.split('')
  .map((c, i) => ({ c, f: ENGLISH_FREQUENCIES[i] }))
  .sort((a, b) => b.f - a.f)
  .map((x) => x.c)
  .join('');

/** Upper-case A–Z only: accented letters lose their accents (é → E), everything else is removed. */
export function lettersOnly(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

/** Letter indices 0–25 of the letters of a text (see `lettersOnly`). */
export function letterIndices(text: string): Uint8Array {
  const letters = lettersOnly(text);
  const out = new Uint8Array(letters.length);
  for (let i = 0; i < letters.length; i++) out[i] = letters.charCodeAt(i) - 65;
  return out;
}

/** How often each letter A–Z occurs in a text (accents dropped, case ignored). */
export function letterCounts(text: string): number[] {
  const counts = new Array<number>(26).fill(0);
  const letters = lettersOnly(text);
  for (let i = 0; i < letters.length; i++) counts[letters.charCodeAt(i) - 65]++;
  return counts;
}

/**
 * Pearson's chi-squared statistic of letter counts against English: Σ (observed − expected)² / expected,
 * with expected = N × English frequency. Smaller means closer to English. Zero for no letters.
 */
export function chiSquaredEnglish(counts: readonly number[]): number {
  let n = 0;
  for (const c of counts) n += c;
  if (n === 0) return 0;
  let chi = 0;
  for (let i = 0; i < 26; i++) {
    const expected = n * ENGLISH_FREQUENCIES[i];
    const d = (counts[i] ?? 0) - expected;
    chi += (d * d) / expected;
  }
  return chi;
}

/**
 * Index of coincidence: the probability that two different letters picked at random from the text are
 * the same letter, Σ nᵢ(nᵢ − 1) / (N(N − 1)). English ≈ 0.066; uniformly random letters ≈ 0.0385.
 * Null for fewer than two letters.
 */
export function indexOfCoincidence(text: string): number | null {
  const counts = letterCounts(text);
  let n = 0;
  let pairs = 0;
  for (const c of counts) {
    n += c;
    pairs += c * (c - 1);
  }
  if (n < 2) return null;
  return pairs / (n * (n - 1));
}

export interface SampleText {
  id: string;
  title: string;
  text: string;
}

/** Original passages on the history of secret writing, each 400–1200 letters, for the demos to encrypt. */
export const SAMPLE_TEXTS: readonly SampleText[] = [
  {
    id: 'caesar',
    title: 'Caesar’s shift',
    text:
      'The Roman historian Suetonius, writing early in the second century, describes how Julius Caesar kept his private letters from prying eyes. When Caesar had something confidential to say, he wrote it in cipher, changing the order of the letters of the alphabet so that not a word could be made out. Anyone who wished to read such a letter had to shift every letter back by three places: the letter D stood for A, the letter E stood for B, and so on through the alphabet. Suetonius adds that Augustus, the heir of Caesar, used a simpler shift still, writing B for A and C for B. To a modern reader these ciphers look like a game, since there are only a handful of possible shifts and a patient person can try every one of them in a few minutes. Yet in a world where few people could read at all, and fewer still expected a letter to be disguised, a simple shift may have been enough to keep a message safe from a curious messenger.',
  },
  {
    id: 'al-kindi',
    title: 'The scholar of Baghdad',
    text:
      'In the ninth century the philosopher Abu Yusuf Yaqub ibn Ishaq al-Kindi, working in Baghdad, wrote a treatise on deciphering cryptographic messages. It contains the earliest known description of frequency analysis, the technique that defeats every simple substitution cipher. Al-Kindi observed that in any long text of a given language some letters appear far more often than others. To read a secret message, one should first find another text in the same language, long enough to fill a page or so, and count how often each letter occurs in it. Then one counts the symbols of the secret message in the same way. The most frequent symbol of the message probably stands for the most frequent letter of the language, the second for the second, and so on. The method is not exact, because a short message need not follow the averages, but it gives the reader a foothold, and the remaining letters can then be found by guessing at words. A substitution cipher may have an enormous number of possible keys, yet it cannot hide the fingerprints of the language underneath.',
  },
  {
    id: 'mary',
    title: 'A queen’s letters',
    text:
      'Mary, Queen of Scots, spent nearly twenty years as a prisoner in England, held on the orders of her cousin, Elizabeth the First. In 1586 a group of young Catholic conspirators led by Anthony Babington planned to free Mary and place her on the English throne. Their letters to her were smuggled in and out of her prison hidden in beer barrels, and they were written in a nomenclator, a cipher that replaced letters with symbols and common words with special signs. Mary and Babington believed the cipher protected them. They did not know that the courier was working for Francis Walsingham, the principal secretary and spymaster of Elizabeth, who had every letter copied before it was delivered. His cipher expert, Thomas Phelippes, broke the nomenclator by studying the frequencies of its symbols. When the reply of Mary approved the plot, Phelippes is said to have added a forged postscript in the same cipher, asking Babington for the names of his fellow conspirators. The plotters were arrested and executed, Mary was tried for treason, and she was beheaded at Fotheringhay Castle in February 1587.',
  },
  {
    id: 'gold-bug',
    title: 'The gold bug',
    text:
      'In 1843 Edgar Allan Poe published a story called The Gold Bug, in which the hero finds a scrap of parchment covered in numbers and strange symbols and claims it will lead him to the buried treasure of the pirate Captain Kidd. He reads it by counting. The most common symbol on the parchment, he reasons, must stand for the letter e, since e is the most common letter in English. A group of three symbols that appears again and again, ending with that same symbol, is probably the word the. From these two footholds he works outwards, letter by letter, testing each guess against the words it would create, until the whole message can be read. Poe had a real enthusiasm for puzzles of this kind, and the story introduced many readers to the idea that a cipher could be broken by careful reasoning rather than by luck. It also shows the weakness that every simple substitution shares: the cipher changes the shapes of the letters but leaves their habits untouched.',
  },
  {
    id: 'telegraph',
    title: 'Codes on the wire',
    text:
      'The electric telegraph, spreading across Europe and America from the 1840s, changed the problem of secrecy. A message no longer travelled in a sealed envelope carried by a trusted courier. It was read by the clerk who sent it and the clerk who received it, and by anyone who could tap the line in between. Businesses responded with commercial codebooks, in which whole phrases were replaced by short code words. A single invented word might stand for an entire sentence about the price of cotton or the safe arrival of a ship, which saved money as well as hiding the meaning, since the telegraph companies charged by the word. Governments and armies kept codebooks and ciphers of their own. The speed of the telegraph also meant that enormous volumes of secret traffic now existed, giving codebreakers far more material to work with than ever before. Simple substitution had been broken for centuries, and the more elaborate ciphers of the period were designed to flatten the letter counts that betray it.',
  },
  {
    id: 'babbage',
    title: 'The indecipherable cipher',
    text:
      'For nearly three centuries the cipher now known by the name of a French diplomat of the sixteenth century had a reputation for being unbreakable. Instead of one scrambled alphabet it used many, moving from one to the next according to a keyword, so that the same letter of the message could be written in several different ways and the revealing letter counts were smeared out. In the 1850s the English mathematician and inventor Charles Babbage, better known for designing mechanical calculating engines, found a way to break it, but he never published his method. In 1863 a retired Prussian army officer, Friedrich Kasiski, published the same idea independently. The trick is that the keyword repeats. When a common word happens to be enciphered by the same part of the keyword twice, the same fragment of ciphertext appears twice, and the distance between the repeats is a multiple of the length of the keyword. Once that length is known, the message splits into several simple shift ciphers, and each of them falls to frequency analysis.',
  },
  {
    id: 'zimmermann',
    title: 'The Zimmermann telegram',
    text:
      'In January 1917 the German foreign minister, Arthur Zimmermann, sent a coded telegram to the German ambassador in Mexico. It proposed that if the United States entered the war against Germany, Mexico should be invited into an alliance, with the promise of recovering territory in Texas, New Mexico and Arizona. British codebreakers working in the Admiralty office known as Room 40 intercepted the message and decoded it. Revealing what they had read without exposing their own success was delicate, so the British arranged for a copy to be obtained in Mexico, making it seem that the leak had happened there rather than in London. When the telegram was published in American newspapers at the start of March, it caused outrage across the country, and in April the United States declared war on Germany. Few single messages have changed history so directly, and few show so clearly that a secret is only as safe as the code that carries it.',
  },
  {
    id: 'bletchley',
    title: 'Bletchley Park',
    text:
      'During the Second World War the British government gathered mathematicians, linguists, chess players and crossword enthusiasts at Bletchley Park, a country house north west of London, to read enemy messages. The most famous target was Enigma, the German cipher machine, whose turning rotors changed the substitution alphabet with every key press. Polish mathematicians, among them Marian Rejewski, had first broken Enigma in the early 1930s, and in the summer of 1939, weeks before the war began, they shared their methods with British and French intelligence. At Bletchley, Alan Turing and Gordon Welchman designed electromechanical machines called bombes that searched for the daily settings by testing guesses of words that probably appeared in a message. Later, engineers led by Tommy Flowers built Colossus, one of the first programmable electronic computers, to attack a different German teleprinter cipher. Much of this work remained secret for decades after the war had ended.',
  },
  {
    id: 'public-keys',
    title: 'Keys in public',
    text:
      'Every cipher in history until the 1970s had the same weakness: the sender and the receiver needed to share a secret key before they could communicate, and delivering that key safely was often harder than sending the message itself. In 1976 Whitfield Diffie and Martin Hellman published a paper called New Directions in Cryptography, showing how two people could agree on a shared secret by exchanging messages in public. The following year Ron Rivest, Adi Shamir and Leonard Adleman described the system now known by their initials, in which anyone can encrypt a message with a published key, but only the holder of a matching private key can decrypt it. Its security rests on the difficulty of factoring very large numbers. It later emerged that researchers at the British signals intelligence agency, among them James Ellis, Clifford Cocks and Malcolm Williamson, had found similar ideas a few years earlier, but their work was kept secret until 1997. Public key cryptography now protects almost every connection made on the internet.',
  },
];

/**
 * Extra original prose on everyday subjects, so the quadgram model sees more of English than the
 * history of ciphers. Together with the samples it gives a training corpus of about 21,700 letters.
 */
const EXTRA_PROSE: readonly string[] = [
  'The river rises in the hills above the town and runs for many miles through fields and woods before it reaches the sea. In spring, after the snow has melted, it is wide and fast and brown with mud, and the old stone bridge shakes when the water presses against its arches. By late summer it has shrunk to a narrow stream that children can cross on stepping stones, and the herons stand in the shallows waiting for fish. People have lived beside the river for thousands of years. They built mills to grind their corn, and later factories that wove cloth, and the remains of both can still be found along the banks if you know where to look.',
  'Making bread is mostly a matter of patience. You mix flour, water, salt and a little yeast, and then you knead the dough until it becomes smooth and elastic, which takes about ten minutes by hand. After that the dough must rest in a warm place until it has doubled in size. The yeast feeds on the sugars in the flour and gives off gas, and the stretchy network of gluten traps the bubbles so that the loaf rises. When it is ready, you shape it, let it rise once more, and bake it in a very hot oven. The smell that fills the kitchen is one of the simplest pleasures there is, and the first slice, still warm, needs nothing but butter.',
  'The train left the city a little after seven in the morning. At first the view from the window was of warehouses and car parks and the backs of houses, with washing hanging in narrow gardens, but within half an hour the buildings had thinned out and the line was running between hedges and open fields. A woman across the aisle was reading a thick novel and turning the pages very slowly. Two students were arguing quietly about an examination. The conductor came through checking tickets and said that the buffet car was open, although the coffee, he warned, was not very good. Outside, the clouds were breaking up and the sun came through in long bright bars.',
  'Every winter the birds come back to the marsh. They arrive in long uneven lines, calling to one another, and settle on the open water and the wet grass where the farmers let the fields flood. Some of them have flown from the far north, where the summer days never end and the ground thaws for only a few months of the year. Scientists have fixed tiny rings to their legs and small transmitters to their backs, and they have learned that some of these birds travel thousands of miles each year, following the same routes their parents followed, stopping at the same places to rest and feed. How they find their way is still not fully understood.',
  'A good library is a quiet place but never a silent one. There is the soft sound of pages turning, of chairs being pulled out, of someone whispering a question at the desk. The shelves run back into the building further than you expect, and every row holds something you did not know you wanted to read. Old maps and local newspapers are kept in a room at the back, where historians come to trace the story of a family or a street. Children sit on the floor of their own section with picture books open on their knees. Librarians are among the most helpful people in any town, and most of them will go to great lengths to find the one book you need.',
  'The weather on the coast changes quickly. A morning that begins with blue sky and a light breeze can turn grey and wet by lunchtime, and a fog can roll in from the sea so thick that the end of the pier disappears. Fishermen learned long ago to watch the shape of the clouds and the colour of the water, and to listen to the wind in the rigging. Today they also have forecasts on the radio and on their phones, but many of them still trust their own eyes first. When a storm comes in from the west the waves break over the harbour wall, and the whole town seems to hold its breath until it passes.',
  'Learning to play the piano begins with scales. They are dull at first, the same eight notes up and down, over and over, but they teach the fingers where to go without being told. After a while the hands begin to work on their own, and the mind is free to think about the music rather than the mechanics. A teacher will tell you to practise slowly, more slowly than seems sensible, because speed comes from accuracy and not the other way round. The first piece you learn properly, from beginning to end without stopping, is a small triumph. Years later you may still remember it, even if you have forgotten almost everything else.',
  'The market opens early on Saturday mornings. By eight in the morning the square is crowded with stalls selling vegetables, cheese, fresh fish on beds of ice, flowers, honey, second hand books and cheap shoes. The traders call out their prices and joke with the regular customers, many of whom they have known for years. There is a man who sells only apples, more than twenty kinds, and will tell you the history of each one if you have the time. By noon the best things have gone, the crowds have thinned, and the traders begin to pack their vans. The pigeons move in to finish whatever has been dropped on the ground.',
  'Mountains make their own weather. As moist air is pushed up the slopes it cools, and the water it carries condenses into cloud and falls as rain or snow, so that one side of a range can be green and wet while the other side, in the shadow of the peaks, is almost a desert. Climbers learn to start before dawn, when the snow is still frozen hard, and to turn back in the early afternoon whether or not they have reached the summit. The view from the top is often hidden in cloud. Those who keep going back say that the view is not really the point; what matters is the effort, the silence and the company of a few good friends.',
  'There is a particular kind of tiredness that comes at the end of a long day spent outdoors. Your legs ache, your face is warm from the wind and the sun, and every small comfort seems enormous: a hot drink, a dry pair of socks, a chair by the fire. Sleep comes easily on nights like that. In the morning you wake early and hungry, and for a while you notice everything with unusual clarity, the smell of the grass, the sound of a tap running in another room, the light moving across the ceiling. It does not last, but it is worth remembering when you are sitting at a desk on a grey afternoon wishing you were somewhere else.',
  'Most of the time we do not think about how the water reaches our taps. It falls as rain on hills far away, collects in reservoirs behind great walls of earth and concrete, and travels through miles of pipes to treatment works where it is filtered and cleaned. From there it is pumped into the network that runs beneath every street, under enough pressure to reach the top floor of a tall building. Engineers watch the system day and night, looking for leaks and bursts. When a main fails, a crew may work through the night to repair it, and most people only notice that something was wrong when they read about it in the paper.',
  'The old house at the end of the lane had been empty for years before the new family moved in. The garden had run wild, with brambles climbing over the walls and a fallen apple tree lying across the path. Inside, the paint was peeling and the floorboards creaked, but the rooms were large and full of light, and from the upstairs windows you could see across the valley to the church on the far hill. The family spent the first summer clearing and mending. They found an old well under a heap of leaves, a pile of letters in the attic, and the initials of some long forgotten child carved into the frame of a door.',
  'Science moves forward in small steps far more often than in great leaps. A researcher spends months building an apparatus, weeks taking measurements, and days checking every possible source of error, only to find that the result agrees with what everyone already expected. Occasionally something does not fit. A number is slightly too large, a pattern appears where none should be, and the careful work of checking begins again. Most such surprises turn out to be mistakes. Now and then one survives every test, and the field has to change its mind. Those moments are rare, which is part of what makes them so exciting when they come.',
  'In the evening the town square fills with people walking slowly, talking, greeting friends, stopping for an ice cream or a glass of wine at one of the small tables outside the cafes. Old men sit on the benches under the trees and watch the world go by. Children chase each other round the fountain until their parents call them home. The bells of the church ring the hour, and the swallows wheel and scream above the roofs. Nobody seems to be in a hurry. Visitors from busier places often find it strange at first, and then find that they do not want to leave.',
  'When you write a letter by hand you think differently than when you type. The pen is slower than the keyboard, so each sentence has to be considered before it is begun, and crossing out is untidy, so you try to get it right the first time. The person who receives the letter can see your handwriting change as you grow tired or excited, and can tell where you paused to think. Letters can be kept in a drawer for decades and read again, and some of the most valuable records of the past are the ordinary letters of ordinary people, describing the weather, the harvest, the price of bread and the news of their neighbours.',
  'A simple machine can do remarkable things. A lever lets one person lift a stone that would otherwise need ten, and a pulley lets a sailor raise a heavy sail with one hand. The wheel, the screw and the wedge are all variations on the same idea: trading distance for force, so that a small push over a long way becomes a large push over a short one. Every engine and gearbox in the modern world is built on these principles, which were understood by the engineers of the ancient world. What has changed is the power we can put into them and the precision with which we can make them.',
  'The children had been promised a trip to the seaside if the weather was fine, and they woke at dawn to look out of the window. The sky was clear. They packed sandwiches, towels, a bucket and spade, a football and far too many jumpers, and set off along the coast road singing. The beach, when they reached it, was almost empty, the tide was out, and the wet sand stretched away for what seemed like miles. They built a castle with a moat and watched the sea creep in and fill it. They found crabs under the rocks and shells of every colour. On the way home they all fell asleep in the back of the car.',
  'It takes a long time to grow an oak tree. An acorn planted today will not become a large tree for a hundred years or more, and the oldest oaks in the country are thought to be many centuries old. A single mature oak can support hundreds of different kinds of insects, birds, mosses and fungi, and its fallen leaves feed the soil beneath it. People who plant oaks know that they will never see them fully grown. They do it anyway, for their grandchildren and for strangers they will never meet, which is perhaps one of the most hopeful things a person can do.',
  'Cities grow in layers. A street that looks modern may follow the line of a medieval lane, which in turn may follow a track that was old when the Romans arrived. Builders digging foundations still find coins, pottery, the bones of animals and the outlines of walls that nobody remembers. Archaeologists are often called in to record what they can before the new building goes up, working quickly in the mud while the cranes wait. Their finds end up in museums and in reports that few people read, but together they tell the story of how ordinary people lived, what they ate, what they traded and what they threw away.',
  'My grandmother kept a notebook of recipes that she had collected over sixty years. Some were written in her own neat hand, some were cut from magazines and glued onto the pages, and some were scribbled on the backs of envelopes and tucked between the covers. Many of them had notes in the margins: too much sugar, try with pears instead, good for a crowd, never again. When she died the notebook came to me, and I still cook from it. Every time I open it I can hear her voice telling me not to open the oven door too early, and to taste everything before I serve it.',
  'The first thing you notice about the desert is the silence. There is no traffic, no birdsong, often no wind, and the quiet seems to press against your ears. Then you begin to notice the small sounds: the crunch of your boots on the gravel, the tick of a rock cooling after sunset, the rustle of a lizard disappearing under a bush. At night the sky is astonishing. Far from any town, the stars are so many and so bright that the familiar constellations are hard to pick out, and the band of the galaxy stretches from one horizon to the other like a river of light.',
  'Football is played in almost every country on earth, and part of its appeal is how little it needs. A ball, some open ground and a couple of coats for goalposts are enough for a game that can last all afternoon. Professional matches are watched by millions, and the best players are paid fortunes, but the game they play is recognisably the same one that children play in the street. Supporters stay loyal to a club for their whole lives, through good seasons and bad, and many of them can tell you exactly where they were standing when their team scored a famous goal decades ago.',
  'Bees are remarkable engineers. A colony builds its comb from wax produced by glands on the bodies of young workers, shaping it into hexagonal cells that hold the greatest possible amount of honey for the least amount of wax. The workers communicate the direction and distance of good flowers to one another through a dance performed on the surface of the comb. In summer a healthy hive may contain tens of thousands of bees, almost all of them female workers that live for only a few weeks. The queen may live for several years, laying eggs throughout the warmer months.',
  'When the power failed, the whole street went dark at once. For a moment nobody moved. Then torches began to appear in windows, and people came out onto their doorsteps to see whether the problem was everywhere or only in their own house. Someone found candles; someone else had a camping stove and offered to make tea. Neighbours who had barely spoken in years stood together in the road talking about the last time this had happened, and the time before that. When the lights came back on, two hours later, there was a small cheer, and then everyone went inside and the street was quiet again.',
  'Good maps are works of art as well as tools. A skilled mapmaker must decide what to show and what to leave out, how to represent hills on a flat sheet of paper, how to fit the names of towns and rivers into the space available without hiding anything important. Old maps often contain mistakes and guesses, islands that do not exist and coastlines drawn from rumour, but they also show how people imagined the world at the time. Modern maps are made from satellite images and are updated constantly, yet many walkers still prefer a folded paper map to a screen, because it shows the whole landscape at once.',
  'The museum was almost empty on a weekday morning. A guard sat on a stool in the corner of each room, and a group of schoolchildren with clipboards moved from case to case, copying the labels. In the largest hall the skeleton of a whale hung from the ceiling, so long that it was impossible to see the whole of it from any one place. Upstairs there were rooms of minerals glittering under glass, cabinets of butterflies pinned in rows, and a model of the solar system that had been built more than a century ago and still turned, very slowly, when a handle was wound.',
  'Most of what we know about the weather of the past comes from careful people writing things down. Ship captains recorded the wind and the state of the sea in their logs every few hours. Farmers noted the dates of the first frost and the last, and the day the harvest began. Monks and clerks wrote about floods, droughts and terrible winters in their chronicles. Today scientists gather these records together and combine them with evidence from tree rings, ice cores and lake sediments to build a picture of how the climate has changed over hundreds and thousands of years.',
  'A friend of mine once decided to learn a new language by reading a children’s book in it every night. At first progress was painfully slow, with a dictionary open on the table and every second word looked up. After a month the stories became easier, and after six months my friend could follow a newspaper with only occasional help. The secret, they said, was not talent but regularity: a little every day was worth more than a great effort once a week. The same advice is given to people learning to swim, to run, to draw and to play an instrument, and it seems to be true of all of them.',
  'The lighthouse stands on a rock about a mile from the shore, and for more than a hundred years a keeper lived in it, climbing the spiral stairs every evening to light the lamp and every morning to clean the great glass lenses. The work was lonely and sometimes dangerous. In winter storms the waves broke right over the tower, and supplies could not be landed for weeks at a time. Today the light is automatic, controlled from an office on the mainland, and the keeper’s rooms are empty. But ships still steer by the beam, which sweeps across the water every few seconds through the night.',
  'Every gardener learns, sooner or later, that the garden has its own ideas. Seeds planted with care in neat rows fail to come up, while a tomato plant appears by itself in a crack in the path and produces more fruit than anything in the vegetable bed. Slugs eat the lettuce, birds eat the cherries, and the weeds grow faster than anything else. And yet there is no pleasure quite like picking your own beans on a summer evening, or digging up the first potatoes and finding them lying in the dark soil like buried treasure.',
];

/** The text the quadgram model is trained on: the sample passages and the extra prose. */
export const TRAINING_CORPUS: string = [...SAMPLE_TEXTS.map((s) => s.text), ...EXTRA_PROSE].join(' ');

/** Letter frequencies measured from `TRAINING_CORPUS`, A to Z, as fractions summing to 1. */
export function corpusFrequencies(): number[] {
  const counts = letterCounts(TRAINING_CORPUS);
  const total = counts.reduce((a, b) => a + b, 0);
  return counts.map((c) => c / total);
}

const QUAD_SIZE = 26 * 26 * 26 * 26;

let model: Float32Array | null = null;

/**
 * The quadgram model, built once on first use: `table[((a × 26 + b) × 26 + c) × 26 + d]` is log₁₀ of the
 * estimated probability of the four letters a b c d (indices 0–25).
 *
 * A corpus of this size has seen only a few thousand of the 456,976 possible quadgrams, so the raw count
 * is smoothed: the estimate mixes the quadgram's own frequency (weight 0.6) with what shorter runs
 * predict, p(abc)·p(bcd)/p(bc) from trigrams (0.25), p(ab)·p(bc)·p(cd)/(p(b)·p(c)) from pairs (0.1) and
 * p(a)·p(b)·p(c)·p(d) from single letters (0.05). An unseen quadgram such as QXZJ still scores far below
 * any seen one, but an unseen yet plausible one such as a rare word ending scores higher than nonsense,
 * which keeps the solver's landscape from being flat.
 */
export function quadgramTable(): Float32Array {
  if (model) return model;
  const letters = letterIndices(TRAINING_CORPUS);
  const n = letters.length;
  const c1 = new Float64Array(26);
  const c2 = new Float64Array(26 * 26);
  const c3 = new Float64Array(26 * 26 * 26);
  const c4 = new Float64Array(QUAD_SIZE);
  for (let i = 0; i < n; i++) {
    const a = letters[i];
    c1[a]++;
    if (i + 1 < n) c2[a * 26 + letters[i + 1]]++;
    if (i + 2 < n) c3[(a * 26 + letters[i + 1]) * 26 + letters[i + 2]]++;
    if (i + 3 < n) c4[((a * 26 + letters[i + 1]) * 26 + letters[i + 2]) * 26 + letters[i + 3]]++;
  }
  const p1 = Array.from(c1, (c) => c / Math.max(1, n));
  const p2 = Array.from(c2, (c) => c / Math.max(1, n - 1));
  const p3 = Array.from(c3, (c) => c / Math.max(1, n - 2));
  const n4 = Math.max(1, n - 3);
  // Letters never seen in the corpus (none, in practice) still get a tiny probability.
  const tiny = 1e-9;
  const table = new Float32Array(QUAD_SIZE);
  for (let a = 0; a < 26; a++) {
    for (let b = 0; b < 26; b++) {
      const ab = p2[a * 26 + b];
      for (let c = 0; c < 26; c++) {
        const bc = p2[b * 26 + c];
        const abc = p3[(a * 26 + b) * 26 + c];
        for (let d = 0; d < 26; d++) {
          const q = ((a * 26 + b) * 26 + c) * 26 + d;
          const cd = p2[c * 26 + d];
          const bcd = p3[(b * 26 + c) * 26 + d];
          const tri = bc > 0 ? (abc * bcd) / bc : 0;
          const pair = p1[b] > 0 && p1[c] > 0 ? (ab * bc * cd) / (p1[b] * p1[c]) : 0;
          const single = p1[a] * p1[b] * p1[c] * p1[d];
          table[q] = Math.log10(0.6 * (c4[q] / n4) + 0.25 * tri + 0.1 * pair + 0.05 * single + tiny);
        }
      }
    }
  }
  model = table;
  return model;
}

/** Sum of the quadgram log-probabilities of letter indices (0–25); 0 for fewer than four letters. */
export function quadgramScoreIndices(letters: ArrayLike<number>): number {
  const table = quadgramTable();
  let score = 0;
  for (let i = 0; i + 3 < letters.length; i++) {
    score += table[((letters[i] * 26 + letters[i + 1]) * 26 + letters[i + 2]) * 26 + letters[i + 3]];
  }
  return score;
}

/**
 * The quadgram score of a text: the sum of log₁₀ probabilities of every overlapping run of four letters
 * of `lettersOnly(text)`. Higher (closer to zero) is more English-like. 0 for fewer than four letters.
 */
export function quadgramScore(text: string): number {
  return quadgramScoreIndices(letterIndices(text));
}

/** The quadgram score divided by the number of quadgrams, so texts of different lengths compare; null below four letters. */
export function quadgramScorePerQuadgram(text: string): number | null {
  const letters = letterIndices(text);
  if (letters.length < 4) return null;
  return quadgramScoreIndices(letters) / (letters.length - 3);
}

let englishAverage: number | null = null;

/** The average score per quadgram over the sample passages: what English typically scores under this model. */
export function englishQuadgramAverage(): number {
  if (englishAverage !== null) return englishAverage;
  let sum = 0;
  let count = 0;
  for (const s of SAMPLE_TEXTS) {
    const letters = letterIndices(s.text);
    sum += quadgramScoreIndices(letters);
    count += letters.length - 3;
  }
  englishAverage = sum / count;
  return englishAverage;
}

export interface Tally {
  /** The letters, upper case. */
  text: string;
  count: number;
}

const byCount = (tally: Map<string, number>, n: number): Tally[] =>
  [...tally.entries()]
    .map(([text, count]) => ({ text, count }))
    .sort((a, b) => b.count - a.count || (a.text < b.text ? -1 : 1))
    .slice(0, Math.max(0, n));

/** The words of a text as upper-case runs of letters (accents dropped, everything else a separator). */
function words(text: string): string[] {
  return lettersOnlyWithSpaces(text).split(' ').filter(Boolean);
}

function lettersOnlyWithSpaces(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]+/g, ' ');
}

/** The `n` commonest pairs of adjacent letters inside words (pairs across a space are not counted), commonest first. */
export function commonBigrams(text: string, n: number): Tally[] {
  const tally = new Map<string, number>();
  for (const w of words(text)) {
    for (let i = 0; i + 1 < w.length; i++) {
      const pair = w.slice(i, i + 2);
      tally.set(pair, (tally.get(pair) ?? 0) + 1);
    }
  }
  return byCount(tally, n);
}

/** The `n` commonest words of exactly `length` letters, commonest first. */
export function commonWords(text: string, length: number, n: number): Tally[] {
  const tally = new Map<string, number>();
  for (const w of words(text)) if (w.length === length) tally.set(w, (tally.get(w) ?? 0) + 1);
  return byCount(tally, n);
}
