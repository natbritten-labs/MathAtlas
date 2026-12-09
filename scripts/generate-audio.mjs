import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'fs';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import { dirname, join, basename } from 'path';
import { put, head } from '@vercel/blob';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');
const NARRATIONS_DIR = join(ROOT, 'narrations');
const OUTPUT_DIR = join(ROOT, 'public', 'audio');
// Lessons narrated by a person (see scripts/publish-recording.mjs) are never synthesized.
const RECORDED = JSON.parse(readFileSync(join(ROOT, 'lib', 'recorded-narrations.json'), 'utf-8'));

// Load .env.local if present
try {
  const envPath = join(ROOT, '.env.local');
  if (existsSync(envPath)) {
    const envContent = readFileSync(envPath, 'utf-8');
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex === -1) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      const value = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) process.env[key] = value;
    }
  }
} catch {
  // .env.local parsing is best-effort
}

const API_KEY = process.env.ELEVENLABS_API_KEY;
const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const MODULE_FILTER = process.env.AUDIO_MODULE?.trim() || '';
// Regenerates one lesson even if its audio already exists, for when its script changed.
const LESSON_FILTER = process.env.AUDIO_LESSON?.trim() || '';
const DRY_RUN = process.env.AUDIO_DRY_RUN === 'true';

if (!DRY_RUN && !API_KEY) {
  console.error('Error: ELEVENLABS_API_KEY not found. Set it in .env.local or environment.');
  process.exit(1);
}

if (!BLOB_TOKEN) {
  console.log('Note: BLOB_READ_WRITE_TOKEN not set — skipping Vercel Blob upload (local-only mode)\n');
}

// Config — matches lib/audio-config.ts
const VOICE_ID = 'eBIVHqPd1uR7tBq3PxqN';
const MODEL_ID = 'eleven_multilingual_v2';

// Pronunciation corrections for ElevenLabs TTS.
// These are applied to text before sending to the API. The narration source
// files stay clean — only the TTS input is modified. Add new entries as you
// discover mispronunciations.
const PRONUNCIATIONS = [
  // Cryptography names and terms
  ['\\bVigenere\\b', 'VEE-zhuh-nair'],
  ['\\bnonces\\b', 'NON-siz'],
  ['\\bnonce\\b', 'nonss'],
  ['\\bSchnorr\\b', 'shnor'],
  ['\\bPedersen\\b', 'PED-er-sen'],
  ['\\bBabai\\b', 'BAH-bye'],
  ['\\bShamir\\b', 'shah-MEER'],
  ['\\bRivest\\b', 'rih-VEST'],
  ['\\bAdleman\\b', 'ADD-ul-man'],
  ['\\bDiffie\\b', 'DIFF-ee'],
  // Birch and Swinnerton-Dyer names and terms
  ['\\bNagell\\b', 'NAH-gel'],
  ['\\bLutz\\b', 'loots'],
  ['\\bMazur\\b', 'MAY-zer'],
  ['\\bKubert\\b', 'KYOO-bert'],
  ['\\bEDSAC\\b', 'ED-sack'],
  ['\\bTamagawa\\b', 'tah-mah-GAH-wah'],
  ['\\bKolyvagin\\b', 'koh-lee-VAH-gin'],
  ['\\bHeegner\\b', 'HAYG-ner'],
  ['\\bZagier\\b', 'zah-GEER'],
  ['\\bPoonen\\b', 'POO-nen'],
  ['\\bBhargava\\b', 'BAR-guh-vuh'],
  ['\\bKlagsbrun\\b', 'KLAGS-brun'],
  ['\\bSha\\b', 'shah'],
  // Hodge Conjecture names and terms
  ['\\bLefschetz\\b', 'LEF-shets'],
  ['\\bKunneth\\b', 'KUE-neth'],
  ['\\bKollár', 'KOH-lar'],
  ['\\bVoisin\\b', 'vwah-ZAN'],
  ['\\bisogeny\\b', 'eye-SOJ-uh-nee'],
  ['\\bisogenous\\b', 'eye-SOJ-uh-nus'],
  // Geometry and Trigonometry names and terms
  ['\\bThales\\b', 'THAY-leez'],
  ['\\bBhaskara\\b', 'BAHS-kuh-ruh'],
  ['\\bSyene\\b', 'sye-EE-nee'],
  ['\\bstadion\\b', 'STAD-ee-on'],
  ['\\bstadia\\b', 'STAY-dee-uh'],
  ['\\bDandelin\\b', 'dahn-duh-LAN'],
  ['\\bSaccheri\\b', 'sah-KEH-ree'],
  ['\\bHalley\\b', 'HAL-ee'],
  // Thermodynamics names
  ['\\bCarnot\\b', 'kar-NOH'],
  ['\\bSzilard\\b', 'SIL-ard'],
  ['\\bEhrenfest\\b', 'AIR-en-fest'],
  ['\\bKac\\b', 'kahts'],
  ['\\bIsing\\b', 'EE-zing'],
  ['\\bOnsager\\b', 'ON-sah-ger'],
  ['\\bPerrin\\b', 'peh-RAN'],
  ['\\bAvogadro\\b', 'ah-voh-GAH-droh'],
  // Classical Mechanics names and terms
  ['\\bCoriolis\\b', 'kor-ee-OH-liss'],
  ['\\bFoucault\\b', 'foo-KOH'],
  ['\\bBernoulli\\b', 'ber-NOO-lee'],
  ['\\bseparatrix\\b', 'SEP-ah-ray-tricks'],
  ['\\bcentrifugal\\b', 'sen-TRIFF-uh-gull'],
  // Riemann Hypothesis names and terms
  ['\\bvon Mangoldt\\b', 'fon MAHN-golt'],
  ['\\bVon Mangoldt\\b', 'Fon MAHN-golt'],
  ['\\bMertens\\b', 'MAIR-tens'],
  ['\\bMöbius\\b', 'MUR-bee-us'],
  ['\\bte Riele\\b', 'tuh REE-luh'],
  ['\\bLeibniz\\b', 'LYBE-nits'],
  ['\\bHeilbronn\\b', 'HILE-bron'],
  ['\\bSarnak\\b', 'SAR-nak'],
  ['\\bAlpöge\\b', 'Al-PUR-geh'],
  ['\\bConrey\\b', 'CON-ree'],
  ['\\bSelberg\\b', 'SEL-berg'],
  ['\\bRedheffer\\b', 'RED-heff-er'],
  ['\\bMathlib\\b', 'Math-lib'],
  // Quantum Field Theory names and terms
  ['\\bCreutz\\b', 'Kroyts'],
  ['\\bPolyakov\\b', 'Pol-YAH-koff'],
  ['\\bPadé', 'Pah-DAY'],
  ['\\bYukawa\\b', 'Yoo-KAH-wah'],
  ['\\bSchwinger\\b', 'SHWING-er'],
  ['\\bAharonov\\b', 'Ah-hah-ROH-nov'],
  ['\\bBohm\\b', 'Bome'],
  ['\\bcaesium\\b', 'SEE-zee-um'],
  ['\\bpion(s?)\\b', 'PIE-on$1'],
  ['\\bmuon(s?)\\b', 'MYOO-on$1'],
  ['\\binstanton(s?)\\b', 'IN-stan-ton$1'],
  // P versus NP names and terms
  ['\\bKarp\\b', 'Karp'],
  ['\\bLevin\\b', 'LEH-vin'],
  ['\\bPetersen\\b', 'PAY-ter-sen'],
  ['\\bAlgorithmica\\b', 'Al-go-RITH-mih-kuh'],
  ['\\bHeuristica\\b', 'Hyoo-RISS-tih-kuh'],
  ['\\bPessiland\\b', 'PESS-ee-land'],
  ['\\bMinicrypt\\b', 'MIN-ee-kript'],
  ['\\bCryptomania\\b', 'Krip-toh-MAY-nee-uh'],
  ['\\bShor\\b', 'Shore'],
  ['\\bclique\\b', 'kleek'],
  ['\\bnondeterministic\\b', 'non-deterministic'],
  // Statistics names and terms
  ['\\bAnscombe\\b', 'ANS-kum'],
  ['\\bGalton\\b', 'GAWL-tun'],
  ['\\bPocock\\b', 'POH-cock'],
  ['\\bBonferroni\\b', 'Bon-feh-ROH-nee'],
  ['\\bBenjamini\\b', 'Ben-yah-MEE-nee'],
  ['\\bHochberg\\b', 'HOKH-berg'],
  ['\\bRothamsted\\b', 'ROTH-um-sted'],
  // Langlands Program names and terms
  ['\\bHecke\\b', 'HECK-uh'],
  ['\\bWeil\\b', 'Vay'],
  ['\\bDeligne\\b', 'Duh-LEEN-yuh'],
  ['\\bSato\\b', 'SAH-toh'],
  ['\\bSwinnerton-Dyer\\b', 'SWIN-er-tun DYE-er'],
  ['\\bRibet\\b', 'Rih-BAY'],
  ['\\bFrey\\b', 'Fry'],
  ['\\bSelmer\\b', 'SEL-mer'],
  ['\\bMaass\\b', 'Mahss'],
  ['\\bRouen\\b', 'Roo-AHN'],
  ['\\bautomorphic\\b', 'aw-toh-MOR-fik'],
  ['\\bfunctoriality\\b', 'funk-tor-ee-AL-ih-tee'],
  // Reinforcement Learning names and terms
  ['\\bSARSA\\b', 'SAR-suh'],
  ['\\bDyna\\b', 'DYE-nuh'],
  ['\\bDQN\\b', 'D Q N'],
  ['\\bPPO\\b', 'P P O'],
  ['\\bTDC\\b', 'T D C'],
  ['\\bTD\\b', 'T D'],
  ['\\bLai and Robbins\\b', 'Lie and Robbins'],
  // Computational Complexity names and terms
  ['\\bSchöning\\b', 'SHUR-ning'],
  ['\\bSchoening\\b', 'SHUR-ning'],
  ['\\bImpagliazzo\\b', 'Im-pahl-YAHT-so'],
  ['\\bPaturi\\b', 'Pah-TOO-ree'],
  ['\\bRamamohan\\b', 'Rah-mah-MOH-hun'],
  ['\\bPPSZ\\b', 'P-P-S-Z'],
  ['\\bSETH\\b', 'seth'],
  ['\\bETH\\b', 'E-T-H'],
  ['\\bMézard\\b', 'may-ZAR'],
  ['\\bZecchina\\b', 'zeh-KEE-nah'],
  ['\\bFriedgut\\b', 'FREED-goot'],
  ['\\bLevesque\\b', 'leh-VECK'],
  ['\\bKanefsky\\b', 'kuh-NEF-skee'],
  ['\\bAspvall\\b', 'ASP-vahl'],
  ['\\bPudlák\\b', 'POOD-lahk'],
  ['\\bHertli\\b', 'HERT-lee'],
  ['\\bAnthropic\\b', 'an-THROP-ik'],
  ['\\bBackurs\\b', 'BACK-urs'],
  ['\\bIndyk\\b', 'IN-dick'],

  // Names in the economics modules
  ['\\bCournot\\b', 'koor-NOH'],
  ['\\bBertrand\\b', 'bair-TRAHN'],
  ['\\bGiffen\\b', 'Giff-en'],
  ['\\bEngel\\b', 'Eng-gull'],
  ['\\bHunan\\b', 'Hoo-nahn'],
  ['\\bFarol\\b', 'fah-ROLE'],
  ['\\bGini\\b', 'JEE-nee'],
  ['\\bTh[üu]nen\\b', 'Too-nen'],
  ['\\bChristaller\\b', 'Kris-tah-ler'],
  ['\\bL[öo]sch\\b', 'Lersh'],
  ['\\bZipf\\b', 'Zif'],
  ['\\bGabaix\\b', 'Gah-bay'],
  ['\\bTinbergen\\b', 'Tin-bur-ghen'],
  // Economic Growth names and terms
  ['\\bSolow\\b', 'SOH-loh'],
  ['\\bMalthusian\\b', 'mal-THOO-zee-un'],
  ['\\bMalthus\\b', 'MAL-thus'],
  ['\\bBaumol\\b', 'BAW-mul'],
  ['\\bDe Long\\b', 'duh LONG'],
  ['\\bSala-i-Martin\\b', 'SAH-lah ee mar-TEEN'],
  ['\\bBroadberry\\b', 'BRAWD-berry'],
  ['\\bAghion\\b', 'ag-YON'],
  ['\\bMokyr\\b', 'MOH-keer'],
  ['\\bSchumpeter\\b', 'SHOOM-pay-ter'],
  ['\\bAbramovitz\\b', 'uh-BRAM-uh-vits'],
  ['\\bReenen\\b', 'RAY-nen'],
  ['\\bCaselli\\b', 'kah-SELL-ee'],
  ['\\bKlenow\\b', 'KLEN-oh'],
  ['\\bPomeranz\\b', 'POM-er-ants'],
  ['\\bAcemoglu\\b', 'ah-jeh-MOH-loo'],
  ['\\bAlbouy\\b', 'al-BOO-ee'],
  ['\\bWantchekon\\b', 'want-CHEH-kon'],
  ['\\bWoessmann\\b', 'VERS-mahn'],
  ['\\bTabellini\\b', 'tah-beh-LEE-nee'],
  ['\\bGalor\\b', 'gah-LOR'],
  ['\\bNotestein\\b', 'NOTE-stine'],
  ['\\bHsieh\\b', 'shay'],
  ['\\bTrebbi\\b', 'TREH-bee'],
  ['\\bSubramanian\\b', 'soo-brah-MAH-nee-an'],
  ['\\bNordhaus\\b', 'NORD-house'],
  ['\\bBesiroglu\\b', 'beh-shee-ROH-loo'],
  ['\\bErdil\\b', 'er-DEEL'],
  ['\\bHsiang\\b', 'shyahng'],
  ['\\bOlken\\b', 'OLE-ken'],
  ['\\bPutterman\\b', 'PUT-er-man'],
  ['\\bDeng Xiaoping\\b', 'dung shyow-ping'],
  ['\\bEhrlich\\b', 'AIR-lick'],
  ['\\bCondorcet\\b', 'kon-dor-SAY'],
  ['\\bBorda\\b', 'bor-DAH'],
  ['\\bDuverger\\b', 'doo-vair-ZHAY'],
  ['\\bSatterthwaite\\b', 'SAT-er-thwayt'],
  ['\\bGeanakoplos\\b', 'jeh-nah-KOP-lus'],
  ['\\bMcKelvey\\b', 'muh-KEL-vee'],
  ['\\bBalinski\\b', 'buh-LIN-skee'],
  ['\\bGerry\\b', 'Gary'],
  ['\\bAkerlof\\b', 'AY-ker-loff'],
  ['\\bZahavi\\b', 'zah-HAH-vee'],
  ['\\bAmotz\\b', 'ah-MOTES'],
  ['\\bHolmstr[öo]m\\b', 'HOLM-strum'],
  ['\\bRothschild\\b', 'ROTHS-child'],
  ['\\bKeynes\\b', 'Kaynz'],
  ['\\bDybvig\\b', 'DIB-vig'],
  // Homotopy type theory terms
  ['\\bVoevodsky\\b', 'Voh-eh-vod-skee'],
  ['\\bMartin-L[öo]f\\b', 'Mar-tin Lurf'],
  ['\\bgroupoid\\b', 'group-oyd'],
  ['\\bGroupoid\\b', 'Group-oyd'],
  ['\\bgroupoids\\b', 'group-oyds'],
  ['\\bEckmann\\b', 'Eck-mahn'],
  ['\\bFreudenthal\\b', 'Froy-den-tahl'],
  ['\\bHedberg\\b', 'Hed-berg'],
  ['\\bvan Kampen\\b', 'van Kahm-pen'],
  ['\\bConway\\b', 'Con-way'],
  // String theory terms
  ['\\bCalabi[-–]Yau\\b', 'Kah-lah-bee Yow'],
  ['\\bCalabi\\b', 'Kah-lah-bee'],
  ['\\bYau\\b', 'Yow'],
  ['\\bK[äa]hler\\b', 'Kay-ler'],
  ['\\bRicci\\b', 'Ree-chee'],
  ['\\btachyon\\b', 'tack-ee-on'],
  ['\\bTachyon\\b', 'Tack-ee-on'],
  ['\\btachyonic\\b', 'tack-ee-on-ick'],
  ['\\bRegge\\b', 'Rej-jeh'],
  ['\\bDirichlet\\b', 'Deer-ish-lay'],
  ['\\bdirichlet\\b', 'deer-ish-lay'],
  ['\\bNeumann\\b', 'Noy-mahn'],
  ['\\bPolchinski\\b', 'Pol-chin-skee'],
  ['\\bPlanck\\b', 'Plahnk'],
  ['\\bplanck\\b', 'plahnk'],
  ['\\bmoduli\\b', 'mod-yoo-lye'],
  ['\\bModuli\\b', 'Mod-yoo-lye'],
  ['\\bekpyrotic\\b', 'ek-pie-rot-ick'],
  ['\\bsolitonic\\b', 'sol-ih-tonn-ick'],
  ['\\bsoliton\\b', 'sol-ih-tonn'],
  ['\\bMaldacena\\b', 'Mall-dah-say-nah'],
  ['\\bStrominger\\b', 'Stroh-min-jer'],
  ['\\bVafa\\b', 'Vah-fah'],
  ['\\bBekenstein\\b', 'Beck-en-stine'],
  ['\\bSusskind\\b', 'Suss-kind'],
  ["\\b't Hooft\\b", 'ut Hoft'],
  ['\\bRyu[-–]Takayanagi\\b', 'Ree-oo Tah-kah-yah-nah-ghee'],
  ['\\bNambu[-–]Goto\\b', 'Nahm-boo Goh-toh'],
  ['\\bKaluza[-–]Klein\\b', 'Kah-loo-zah Kline'],
  ['\\bheterotic\\b', 'het-er-ot-ick'],
  ['\\bHeterotic\\b', 'Het-er-ot-ick'],
  ['\\bchiral\\b', 'ky-rul'],
  ['\\bChiral\\b', 'Ky-rul'],
  ['\\bchirality\\b', 'ky-ral-ih-tee'],
  ['\\bWitten\\b', 'Wit-en'],
  ['\\bselectron\\b', 'seh-lek-tron'],
  ['\\bphotino\\b', 'foh-tee-noh'],
  ['\\bgravitino\\b', 'grav-ih-tee-noh'],
  ['\\bgluino\\b', 'gloo-ee-noh'],
  ['\\bsquark\\b', 'skwork'],
  ['\\bsquarks\\b', 'skworks'],
  ['\\banti-de Sitter\\b', 'anti duh Sit-er'],
  ['\\bde Sitter\\b', 'duh Sit-er'],
  ['\\bextremal\\b', 'ex-tree-mul'],
  ['\\bunitarity\\b', 'yoo-nih-tair-ih-tee'],
  // Math terms
  ['\\bcyclic\\b', 'sye-click'],
  ['\\bCyclic\\b', 'Sye-click'],
  ['\\bSylow\\b', 'See-lov'],
  ['\\bsylow\\b', 'see-lov'],
  ['\\bcoset\\b', 'co-set'],
  ['\\bCoset\\b', 'Co-set'],
  ['\\bcosets\\b', 'co-sets'],
  ['\\bCosets\\b', 'Co-sets'],
  ['\\bPoincar[ée]\\b', 'Pwan-ka-ray'],
  ['\\bpoincar[ée]\\b', 'pwan-ka-ray'],
  ['\\bFuchsian\\b', 'Fook-see-an'],
  ['\\bfuchsian\\b', 'fook-see-an'],
  ['\\bM[öo]bius\\b', 'Mur-bee-us'],
  ['\\bm[öo]bius\\b', 'mur-bee-us'],
  ['\\bIsometries\\b', 'Eye-som-eh-trees'],
  ['\\bisometries\\b', 'eye-som-eh-trees'],
  ['\\bIsometry\\b', 'Eye-som-eh-tree'],
  ['\\bisometry\\b', 'eye-som-eh-tree'],
  ['\\bdihedral\\b', 'dye-hee-drul'],
  ['\\bDihedral\\b', 'Dye-hee-drul'],
  ['\\babelian\\b', 'uh-bee-lee-un'],
  ['\\bAbelian\\b', 'Uh-bee-lee-un'],
  ['\\bquaternion', 'kwah-ter-nee-un'],
  ['\\bQuaternion', 'Kwah-ter-nee-un'],
  ['\\bcyclotomic\\b', 'sye-klo-tom-ik'],
  ['\\bCyclotomic\\b', 'Sye-klo-tom-ik'],
  ['\\bisomorphic\\b', 'eye-so-mor-fik'],
  ['\\bIsomorphic\\b', 'Eye-so-mor-fik'],
  ['\\bisomorphism', 'eye-so-mor-fiz-um'],
  ['\\bIsomorphism', 'Eye-so-mor-fiz-um'],
  ['\\bholomorphic\\b', 'hoh-loh-mor-fik'],
  ['\\bHolomorphic\\b', 'Hoh-loh-mor-fik'],
  ['\\bdiffeomorphism', 'dif-ee-oh-mor-fiz-um'],
  ['\\bDiffeomorphism', 'Dif-ee-oh-mor-fiz-um'],
  ['\\bcatenoid', 'kat-en-oid'],
  ['\\bCatenoid', 'Kat-en-oid'],
  ['\\bhelicoid', 'hel-ih-koid'],
  ['\\bHelicoid', 'Hel-ih-koid'],
  ['\\bosculating', 'os-kyoo-lay-ting'],
  ['\\bOsculating', 'Os-kyoo-lay-ting'],
  ['\\bperihelion', 'per-ih-hee-lee-un'],
  ['\\bPerihelion', 'Per-ih-hee-lee-un'],
  ['\\btessellation', 'tes-uh-lay-shun'],
  ['\\bTessellation', 'Tes-uh-lay-shun'],
  ['\\btessellations', 'tes-uh-lay-shuns'],
  ['\\bTessellations', 'Tes-uh-lay-shuns'],
  ['\\bArchimedean\\b', 'ar-kih-meh-dee-un'],
  ['\\baperiodic\\b', 'ay-peer-ee-od-ik'],
  ['\\bAperiodic\\b', 'Ay-peer-ee-od-ik'],
  ['\\bbifurcation', 'bye-fer-kay-shun'],
  ['\\bBifurcation', 'Bye-fer-kay-shun'],
  ['\\bp-adic\\b', 'pee-ah-dik'],
  ['\\bprofinite\\b', 'pro-fye-nite'],
  ['\\bProfinite\\b', 'Pro-fye-nite'],
  ['\\bfrieze\\b', 'freez'],
  ['\\bFrieze\\b', 'Freez'],

  // Trig functions
  ['\\bsine\\b', 'syne'],
  ['\\bSine\\b', 'Syne'],
  ['\\bcosine\\b', 'co-syne'],
  ['\\bCosine\\b', 'Co-syne'],

  // Proper names
  ['\\bLie\\b', 'Lee'],
  ['\\bNoether', 'Nur-ter'],
  ['\\bDynkin', 'Din-kin'],
  ['\\bRodrigues', 'Rod-ree-gez'],
  ['\\bCoxeter', 'Cox-ih-ter'],
  ['\\bKilling', 'Killing'],
  ['\\bEuler', 'Oiler'],
  ['\\bCauchy', 'Koh-shee'],
  ['\\bGauss', 'Gowss'],
  ['\\bGaussian', 'Gow-see-un'],
  ['\\bRiemann', 'Ree-mahn'],
  ['\\bFourier', 'Foo-ree-ay'],
  // Fourier lessons: signal processing terms
  ['\\bOFDM\\b', 'O-F-D-M'],
  ['\\bk-space\\b', 'kay-space'],
  ['\\bformants\\b', 'FOR-mants'],
  ['\\bFeynman', 'Fine-man'],
  ['\\bLaplace', 'Lah-plahss'],
  ['\\bLaurent', 'Loh-rahn'],
  ['\\bPicard', 'Pee-kar'],
  ['\\bRouche', 'Roosh'],
  ['\\bJoukowsky', 'Zhoo-koff-skee'],
  ['\\bMeusnier', 'Mun-yay'],
  ['\\bWeingarten', 'Vine-gar-ten'],
  ['\\bChristoffel', 'Kris-toff-el'],
  ['\\bSchwarzschild', 'Shvarts-shild'],
  ['\\bMinkowski', 'Min-koff-skee'],
  ['\\bHensel', 'Hen-zel'],
  ['\\bOstrowski', 'Oss-troff-skee'],
  ['\\bHasse\\b', 'Hah-seh'],
  ['\\bMobius', 'Mur-bee-us'],
  ['\\bBravais', 'Brah-vay'],
  ['\\bTissot', 'Tee-soh'],
  ['\\bHeesch', 'Haysh'],
  ['\\bPolya\\b', 'Poy-ah'],
  ['\\bShechtman', 'Shekht-man'],
  ['\\bFrenet-Serret', 'Freh-nay Seh-ray'],
  ['\\bPlateau', 'Plah-toh'],
  ['\\bEnneper', 'En-uh-per'],
  ['\\bScherk', 'Sherk'],
  ['\\bWeierstrass', 'Vye-er-shtrahs'],
  ['\\bGyroid', 'Jye-roid'],
  ['\\bgyroid', 'jye-roid'],
  ['\\bRad[oó]\\b', 'Rah-doh'],
  ['\\bunduloid', 'un-dyoo-loid'],
  ['\\bUnduloid', 'Un-dyoo-loid'],
  ['\\bnodoid', 'noh-doid'],
  ['\\bNodoid', 'Noh-doid'],
  ['\\bSeifert', 'Zye-fert'],
  ['\\bWente', 'Ven-teh'],
  ['\\btrabecular', 'trah-bek-yoo-lar'],
  ['\\bcopolymer', 'koh-pol-ih-mer'],
  ['\\bDelaunay', 'Deh-loh-nay'],
  ['\\bRitore', 'Ree-toh-reh'],
  ['\\bBezout', 'Bay-zoo'],
  ['\\bB[ée]zout', 'Bay-zoo'],
  ['\\bNullstellensatz', 'Nool-shtel-en-zahts'],
  ['\\bnullstellensatz', 'nool-shtel-en-zahts'],
  ['\\bClebsch', 'Klebsh'],
  ['\\bCayley', 'Kay-lee'],
  ['\\bHironaka', 'Hee-roh-nah-kah'],

  // Beautiful Varieties module
  ['\\bTogliatti', 'Toll-yah-tee'],
  ['\\bBarth\\b', 'Bart'],
  ['\\bKummer', 'Koo-mer'],
  ['\\bEndrass', 'En-drahss'],
  ['\\bEndra[\u00df]', 'En-drahss'],
  ['\\bSarti', 'Sar-tee'],
  ['\\bMiyaoka', 'Mee-yah-oh-kah'],
  ['\\bChmutov', 'Chmoo-tov'],
  ['\\bdu Val', 'doo Val'],
  ['\\bMcKay', 'Muh-kay'],
  ['\\bCartan', 'Kar-tahn'],
  ['\\bicosahedral', 'eye-koh-suh-hee-drul'],
  ['\\bIcosahedral', 'Eye-koh-suh-hee-drul'],
  ['\\bicosahedron', 'eye-koh-suh-hee-drun'],
  ['\\bdodecahedron', 'doh-dek-uh-hee-drun'],
  ['\\bMaslov', 'Mahz-lov'],
  ['\\bMikhalkin', 'Mee-hal-kin'],
  ['\\bGelfand', 'Gel-fahnd'],
  ['\\bKapranov', 'Kap-rah-nov'],
  ['\\bZelevinsky', 'Zel-eh-vin-skee'],
  ['\\bamoeba', 'uh-mee-buh'],
  ['\\bAmoeba', 'Uh-mee-buh'],
  ['\\bamoebas', 'uh-mee-buhz'],
  ['\\btropical', 'trop-ih-kul'],
  ['\\bHesse\\b', 'Hess-uh'],
  ['\\bGallai', 'Gah-lye'],
  ['\\bAG\\(2, 3\\)', 'A G two three'],
  ['\\bHirzebruch', 'Heer-tsuh-brookh'],
  ['\\bdel Pezzo', 'del Pet-soh'],
  ['\\btoric', 'tor-ik'],
  ['\\bToric', 'Tor-ik'],
  ['\\bpolytope', 'pol-ee-tope'],
  ['\\bAtiyah', 'Uh-tee-yuh'],
  ['\\bGuillemin', 'Gee-luh-min'],
  ['\\bSternberg', 'Stern-berg'],
  ['\\bEisenstein', 'Eye-zen-stine'],
  ['\\bHarnack', 'Har-nack'],
  ['\\bGudkov', 'Good-kov'],
  ['\\bViro\\b', 'Vee-roh'],
  ['\\bItenberg', 'Ee-ten-berg'],
  ['\\bRagsdale', 'Rags-dale'],
  ['\\blemniscate', 'lem-nis-kate'],
  ['\\bCassini', 'Kuh-see-nee'],
  ['\\bImre Simon', 'Im-reh See-mon'],
  ['\\bSchl[äa]fli', 'Shlef-lee'],
  ['\\bGrothendieck', 'Groh-ten-deek'],
  ['\\bHilbert', 'Hil-bert'],
  ['\\bZariski', 'Zah-ris-kee'],
  ['\\bNoetherian', 'Nur-teer-ee-un'],
  ['\\bnoetherian', 'nur-teer-ee-un'],
  ['\\bSerre', 'Sehr'],
  ['\\b[CČč]ech\\b', 'Check'],
  ['\\bSpec\\b', 'Speck'],
  ['\\bProj\\b', 'Prodge'],
  ['\\bChebotarev', 'Cheb-oh-tar-yov'],
  ['\\bvaluative', 'VAL-yoo-ay-tiv'],
  ['\\bArgand', 'Ar-gahnd'],
  ['\\bEscher', 'Esh-er'],
  ['\\bAmmann-Beenker', 'Ah-mahn Bayn-ker'],
  ['\\bKerr\\b', 'Kar'],
  ['\\bFriedmann', 'Freed-mahn'],
  ['\\bWeyl', 'Vile'],
  ['\\bLIGO', 'Lye-go'],
  ['\\bFedorov', 'Feh-dor-ov'],
  ['\\bTopkapi', 'Top-kah-puh'],
  ['\\bFeigenbaum', 'Fye-gen-bowm'],
  ['\\bLyapunov', 'Lee-ah-poo-nov'],
  ['\\bRossler', 'Russ-ler'],
  ['\\bSierpinski', 'Sher-pin-skee'],
  ['\\bMandelbrot', 'Man-del-broht'],
  ['\\bMenger', 'Meng-er'],
  ['\\bGalois', 'Gal-wah'],
  ['\\bÉvariste', 'Ay-vah-reest'],
  ['\\bEvariste', 'Ay-vah-reest'],
  ['\\bAbel\\b', 'Ah-bel'],
  ['\\bJacobi', 'Yah-koh-bee'],
  ['\\bLagrange', 'Lah-grahnj'],
  ['\\bFermat', 'Fer-mah'],
  ['\\bScipione', 'Ship-ee-oh-nay'],
  ['\\bTartaglia', 'Tar-tal-ya'],
  ['\\bCardano', 'Car-dah-no'],
  ['\\bFibonacci', 'Fib-oh-nah-chee'],
  ['\\bDouady', 'Doo-ah-dee'],
  ['\\bLorenz', 'Lor-ents'],
  ['\\bHausdorff', 'House-dorff'],
  ['\\bPenrose', 'Pen-rohz'],
  ['\\bFlamm', 'Flahm'],
  ['\\bShapiro', 'Shuh-peer-oh'],
  ['\\bRebka', 'Reb-kah'],
  ['\\bPauling', 'Pawl-ing'],
  ['\\bAlhambra', 'Al-ham-brah'],
  ['\\bGrassmann', 'Grahs-mahn'],
  ['\\bGrassmannian', 'Grahs-mahn-ee-un'],
  ['\\bLanglands', 'Lang-lundz'],
  ['\\bSiegel', 'See-gel'],
  ['\\bGauss-Bonnet', 'Gowss Boh-nay'],
  ['\\bBonnet\\b', 'Boh-nay'],
  ['\\bNiccolo\\b', 'Nee-koh-loh'],
  ['\\bGerolamo\\b', 'Jeh-roh-lah-moh'],
  ['\\bLodovico\\b', 'Loh-doh-vee-koh'],
  ['\\bFerrari\\b', 'Feh-rah-ree'],
  ['\\bdel Ferro\\b', 'del Feh-roh'],
  ['\\bFior\\b', 'Fee-or'],
  ['\\bNiels\\b', 'Neels'],
  ['\\bHenrik\\b', 'Hen-rik'],
  ['\\bautomorphism', 'aw-toh-mor-fiz-um'],
  ['\\bAutomorphism', 'Aw-toh-mor-fiz-um'],
  ['\\bautomorphisms', 'aw-toh-mor-fiz-umz'],
  ['\\bAutomorphisms', 'Aw-toh-mor-fiz-umz'],
  ['\\bbijection', 'bye-jek-shun'],
  ['\\bBijection', 'Bye-jek-shun'],
  ['\\bquintic', 'kwin-tik'],
  ['\\bQuintic', 'Kwin-tik'],
  ['\\bresolvent\\b', 'ree-zol-vent'],
  ['\\bResolvent\\b', 'Ree-zol-vent'],

  // Acronyms / special terms
  ['\\bSLERP', 'Slurp'],

  // Information theory terms
  ['\\bBSC\\b', 'B-S-C'],
  ['\\bBEC\\b', 'B-E-C'],
  ['\\bBerrou\\b', 'Beh-roo'],

  // Quantum mechanics terms
  ['\\bqubit\\b', 'kyoo-bit'],
  ['\\bQubit\\b', 'Kyoo-bit'],
  ['\\bqubits\\b', 'kyoo-bits'],
  ['\\bQubits\\b', 'Kyoo-bits'],
  ['\\bCNOT\\b', 'see-not'],
  ['\\bHadamard\\b', 'Ah-dah-mar'],
  ['\\bBloch\\b', 'Block'],
  ['\\bCHSH\\b', 'C-H-S-H'],
  ['\\bGHZ\\b', 'G-H-Z'],
  ['\\bToffoli\\b', 'Toh-foh-lee'],
  ['\\bMach-Zehnder\\b', 'Mock Tsain-der'],
  ['\\bDeutsch-Jozsa\\b', 'Doytch Yoze-ah'],
  ['\\bBernstein-Vazirani\\b', 'Bern-steen Vah-zee-rah-nee'],
  ['\\bQFT\\b', 'Q-F-T'],
  ['\\bCZ\\b', 'C-Z'],
  ['\\bpsi\\b', 'sigh'],

  // Category theory names
  ['\\bYoneda\\b', 'Yoh-neh-dah'],
  ['\\bEilenberg\\b', 'Eye-len-berg'],
  ['\\bKleisli\\b', 'Kly-slee'],
  ['\\bHurewicz\\b', 'Hoo-reh-vitch'],

  // Number theory names
  ['\\bArchimedes\\b', 'Ar-kih-mee-deez'],
  ['\\bB[ée]zout\\b', 'Beh-zoo'],
  ['\\bChebyshev\\b', 'Cheb-ih-shev'],
  ['\\bEisenstein\\b', 'Eye-zen-styne'],
  ['\\bEratosthenes\\b', 'Eh-rah-tos-thuh-neez'],
  ['\\bHasse\\b', 'Hah-suh'],
  ['\\bLegendre\\b', 'Luh-zhahn-druh'],
  ['\\bLiouville\\b', 'Lee-oo-veel'],
  ['\\bUlam\\b', 'Oo-lahm'],
  ['\\bde la Vall[ée]e Poussin\\b', 'duh lah Vah-lay Poo-san'],
  ['\\bVall[ée]e\\b', 'Vah-lay'],
  ['\\bPoussin\\b', 'Poo-san'],
  ['\\bFarey\\b', 'Fair-ee'],

  // Set theory names
  ['\\bZermelo\\b', 'Tser-meh-loh'],
  ['\\bZermelo-Fraenkel\\b', 'Tser-meh-loh Fren-kel'],
  ['\\bFraenkel\\b', 'Fren-kel'],
  ['\\bGodel\\b', 'Gur-del'],
  ['\\bZorn\\b', 'Tsorn'],
  ['\\baleph\\b', 'ah-lef'],
  ['\\bAleph\\b', 'Ah-lef'],
  ['\\baleph-one\\b', 'ah-lef one'],
  ['\\btransfinite\\b', 'trans-fye-nite'],
  ['\\bTransfinite\\b', 'Trans-fye-nite'],
  ['\\bZFC\\b', 'Z-F-C'],
  ['\\bZF\\b', 'Z-F'],

  // Model theory names
  ['\\bTarski\\b', 'Tar-skee'],
  ['\\bŁoś\\b', 'Wosh'],
  ['\\bLos\\b', 'Wosh'],  // common ASCII spelling
  ['\\bLöwenheim\\b', 'Lur-ven-hyme'],
  ['\\bSkolem\\b', 'Sko-lem'],
  ['\\bLöwenheim-Skolem\\b', 'Lur-ven-hyme Sko-lem'],
  ['\\bEhrenfeucht\\b', 'Eh-ren-foykt'],
  ['\\bFraïssé\\b', 'Freh-say'],
  ['\\bultraproduct\\b', 'ultra-product'],
  ['\\bUltraproduct\\b', 'Ultra-product'],
  ['\\bultraproducts\\b', 'ultra-products'],
  ['\\bUltraproducts\\b', 'Ultra-products'],
  ['\\bultrafilter\\b', 'ultra-filter'],
  ['\\bUltrafilter\\b', 'Ultra-filter'],
  ['\\bultrafilters\\b', 'ultra-filters'],
  ['\\bultrapower\\b', 'ultra-power'],
  ['\\bPresburger\\b', 'Press-burger'],
  ['\\bHenkin\\b', 'Hen-kin'],
  ['\\bChevalley\\b', 'Sheh-vah-lay'],

  // Four Color Theorem names
  ['\\bKempe\\b', 'Kem-pee'],
  ['\\bAppel\\b', 'Ah-pel'],
  ['\\bHaken\\b', 'Hah-ken'],
  ['\\bGonthier\\b', 'Gon-tee-ay'],
  ['\\bBirkhoff\\b', 'Burk-hoff'],
  ['\\bKuratowski\\b', 'Koo-rah-tov-skee'],
  ['\\bThomassen\\b', 'Toh-mah-sen'],
  ['\\bRingel\\b', 'Ring-el'],
  ['\\bHeawood\\b', 'Hay-wood'],
  ['\\bCoq\\b', 'Cock'],
  ['\\bK five\\b', 'Kay five'],
  ['\\bK three', 'Kay three'],

  // Latin/technical terms
  ['\\begregium', 'eh-greg-ee-um'],
  ['\\bTheorema Egregium', 'Teh-oh-reh-mah Eh-greg-ee-um'],
  ['\\btotient', 'toh-shent'],

  // Electromagnetism terms
  ['\\bCoulomb\\b', 'Koo-lom'],
  ['\\bAmpere\\b', 'Am-peer'],
  ['\\bAmperian\\b', 'Am-peer-ee-un'],
  ['\\bFaraday\\b', 'Fair-uh-day'],
  ['\\bMaxwell\\b', 'Max-well'],
  ['\\bLorentz\\b', 'Lor-ents'],
  ['\\bPoynting\\b', 'Poyn-ting'],
  ['\\bLenz\\b', 'Lents'],
  ['\\bcyclotron\\b', 'sye-kloh-tron'],
  ['\\bCyclotron\\b', 'Sye-kloh-tron'],
  ['\\bequipotential\\b', 'ee-kwih-poh-ten-shul'],

  // Optimization terms
  ['\\bMarkowitz\\b', 'Mar-kuh-wits'],
  ['\\bKarush\\b', 'Kah-rush'],
  ['\\bKuhn\\b', 'Koon'],
  ['\\bsimplex\\b', 'sim-plex'],
  ['\\bWasserstein\\b', 'Vah-ser-shtyne'],
  ['\\bRosenbrock\\b', 'Roh-zen-brock'],
  ['\\bhyperparameter\\b', 'hyper-parameter'],
  ['\\bHessian\\b', 'Hesh-ee-un'],

  // Machine learning terms
  ['\\bsigmoid\\b', 'sig-moyd'],
  ['\\bSigmoid\\b', 'Sig-moyd'],
  ['\\btanh\\b', 'tanch'],
  ['\\bTanh\\b', 'Tanch'],
  ['\\bbackprop\\b', 'back-prop'],
  ['\\bBackprop\\b', 'Back-prop'],
  ['\\bbackpropagation\\b', 'back-prop-uh-gay-shun'],
  ['\\bBackpropagation\\b', 'Back-prop-uh-gay-shun'],
  ['\\bautodiff\\b', 'auto-diff'],
  ['\\bAutodiff\\b', 'Auto-diff'],
  ['\\bDAG\\b', 'D-A-G'],
  ['\\bSGD\\b', 'S-G-D'],
  ['\\bXOR\\b', 'X-O-R'],

  // Mathematical Logic terms
  ['\\bGodel\\b', 'Gur-del'],
  ['\\btableaux\\b', 'tab-loh'],
  ['\\bTableaux\\b', 'Tab-loh'],
  ['\\btableau\\b', 'tab-loh'],
  ['\\bTableau\\b', 'Tab-loh'],
  ['\\btautology\\b', 'taw-tol-uh-jee'],
  ['\\btautologies\\b', 'taw-tol-uh-jeez'],
  ['\\bPresburger\\b', 'Press-burger'],
  ['\\bDPLL\\b', 'D-P-L-L'],
  ['\\bCNF\\b', 'C-N-F'],
  ['\\bDNF\\b', 'D-N-F'],
  ['\\bSAT\\b', 'sat'],

  // Rings & Fields terms
  ['\\bFrobenius\\b', 'Froh-bee-nee-us'],
  ['\\bNoetherian\\b', 'Nur-teer-ee-un'],
  ['\\bnoetherian\\b', 'nur-teer-ee-un'],
  ['\\bDedekind\\b', 'Deh-deh-kind'],
  ['\\bEisenstein\\b', 'Eye-zen-styne'],
  ['\\bReed-Solomon\\b', 'Reed Sol-oh-mun'],
  ['\\bGalois field', 'Gal-wah field'],
  ['\\bcoprime\\b', 'co-prime'],
  ['\\bcoprimes\\b', 'co-primes'],

  // Coding theory terms
  ['\\bHamming\\b', 'Ham-ing'],
  ['\\bhamming\\b', 'ham-ing'],
  ['\\bsyndrome\\b', 'sin-drome'],
  ['\\bsyndromes\\b', 'sin-dromes'],
  ['\\bLagrange\\b', 'Lah-grahnzh'],
  ['\\bVoyager\\b', 'Voy-uh-jer'],

  // Combinatorics terms
  ['\\bFerrers\\b', 'Feh-rerz'],
  ['\\bCatalan\\b', 'Cat-uh-lan'],
  ['\\bDyck\\b', 'Dike'],
  ['\\bBinet\\b', 'Bih-nay'],
  ['\\bVandermonde\\b', 'Van-der-mond'],
  ['\\bDurfee\\b', 'Der-fee'],
  ['\\btableaux\\b', 'tab-loh'],
  ['\\bTableaux\\b', 'Tab-loh'],
  ['\\btableau\\b', 'tab-loh'],
  ['\\bTableau\\b', 'Tab-loh'],
  ['\\bsubfactorial\\b', 'sub-fak-tor-ee-ul'],
  ['\\bRamanujan\\b', 'Rah-mah-noo-jun'],
  ['\\bconvolution\\b', 'con-voh-loo-shun'],

  // Game theory terms
  ['\\bNash\\b', 'Nash'],
  ['\\bAxelrod\\b', 'Ax-el-rod'],
  ['\\bVickrey\\b', 'Vik-ree'],
  ['\\bSprague-Grundy\\b', 'Sprayg-Grundy'],
  ['\\bSprague\\b', 'Sprayg'],
  ['\\bGrundy\\b', 'Grundy'],
  ['\\bnimber\\b', 'nim-ber'],
  ['\\bnimbers\\b', 'nim-bers'],
  ['\\bGale-Shapley\\b', 'Gayl-Shapley'],
  ['\\bBouton\\b', 'Boo-ton'],

  // Measure theory terms
  ['\\bLebesgue\\b', 'Leh-beg'],
  ['\\blebesgue\\b', 'leh-beg'],
  ['\\bCarath[ée]odory\\b', 'Kah-rah-tay-oh-doh-ree'],
  ['\\bcarath[ée]odory\\b', 'kah-rah-tay-oh-doh-ree'],
  ['\\bVitali\\b', 'Vee-tah-lee'],
  ['\\bBorel\\b', 'Boh-rel'],
  ['\\bFatou\\b', 'Fah-too'],
  ['\\bEgoroff\\b', 'Egg-or-off'],
  ['\\bEgorov\\b', 'Egg-or-off'],
  ['\\bLusin\\b', 'Loo-seen'],
  ['\\bRiesz\\b', 'Reese'],
  ['\\bFischer\\b', 'Fisher'],
  ['\\bH[öo]lder\\b', 'Hull-der'],
  ['\\bMinkowski\\b', 'Min-kov-skee'],
  ['\\bSolovay\\b', 'Sol-oh-vay'],

  // Classification of finite simple groups terms
  ['\\bMathieu\\b', 'Math-yoo'],
  ['\\bGorenstein\\b', 'Gore-en-stine'],
  ['\\bFeit-Thompson\\b', 'Fite-Thompson'],
  ['\\bFeit\\b', 'Fite'],
  ['\\bChevalley\\b', 'Sheh-vah-lay'],
  ['\\bGriess\\b', 'Grees'],
  ['\\bBorcherds\\b', 'Bor-cherds'],
  ['\\bAschbacher\\b', 'Ash-bah-ker'],
  ['\\bMcLaughlin\\b', 'Mc-Lock-lin'],
  ['\\bRudvalis\\b', 'Rood-vah-lis'],
  ['\\bTits\\b', 'Teets'],
  ['\\bJanko\\b', 'Yan-ko'],
  ['\\bSylow\\b', 'See-lov'],
  ['\\bquasithin\\b', 'kwah-zee-thin'],
  ['\\bFano\\b', 'Fah-no'],
  ['\\bsubquotient\\b', 'sub-quotient'],
  ['\\bsubquotients\\b', 'sub-quotients'],
  ['\\btriality\\b', 'try-al-ih-tee'],
  ['\\bconjugacy\\b', 'con-juh-guh-see'],
  ['\\bMongean\\b', 'Mon-zhay-un'],
  ['\\bMonge\\b', 'Monzh'],
  ['\\bDiaconis\\b', 'Dee-uh-coh-nis'],
  ['\\bHauptmodul\\b', 'Howpt-moh-dool'],

  // PCA / SVD terms
  ['\\bEckart-Young\\b', 'Eck-art Young'],
  ['\\bEckart\\b', 'Eck-art'],

  // Linear algebra terms
  ['\\beigenvector\\b', 'eye-gen-vector'],
  ['\\bEigenvector\\b', 'Eye-gen-vector'],
  ['\\beigenvectors\\b', 'eye-gen-vectors'],
  ['\\bEigenvectors\\b', 'Eye-gen-vectors'],
  ['\\beigenvalue\\b', 'eye-gen-value'],
  ['\\bEigenvalue\\b', 'Eye-gen-value'],
  ['\\beigenvalues\\b', 'eye-gen-values'],
  ['\\bEigenvalues\\b', 'Eye-gen-values'],
  ['\\beigenbasis\\b', 'eye-gen-basis'],
  ['\\bEigenbasis\\b', 'Eye-gen-basis'],
  ['\\bparallelepiped\\b', 'par-uh-lel-eh-pye-ped'],
  ['\\bParallelepiped\\b', 'Par-uh-lel-eh-pye-ped'],

  // Differential equations names
  ['\\bLotka-Volterra\\b', 'Lot-kah Vol-teh-rah'],
  ['\\bLotka\\b', 'Lot-kah'],
  ['\\bVolterra\\b', 'Vol-teh-rah'],
  ['\\bRunge-Kutta\\b', 'Roong-eh Koo-tah'],
  ['\\bRunge\\b', 'Roong-eh'],
  ['\\bKutta\\b', 'Koo-tah'],
  ['\\bHeun\\b', 'Hoyn'],
  ['\\bJacobian\\b', 'Yah-koh-bee-un'],
  ['\\bHartman-Grobman\\b', 'Hart-man Grobe-man'],
  ['\\bBelousov-Zhabotinsky\\b', 'Beh-loo-sov Zhah-boh-tin-skee'],
  ['\\bVan der Pol\\b', 'Vahn der Pole'],
  ['\\bLagrangian\\b', 'Lah-grahn-jee-un'],

  // Particle physics terms
  ['\\bGeV\\b', 'gee-ee-vee'],
  ['\\bTeV\\b', 'tee-ee-vee'],
  ['\\bMeV\\b', 'em-ee-vee'],
  ['\\bQCD\\b', 'Q-C-D'],
  ['\\bQED\\b', 'Q-E-D'],
  ['\\bCKM\\b', 'C-K-M'],
  ['\\bPMNS\\b', 'P-M-N-S'],
  ['\\bLHC\\b', 'L-H-C'],
  ['\\bCMS\\b', 'C-M-S'],
  ['\\bCERN\\b', 'sern'],
  ['\\bgluon\\b', 'gloo-on'],
  ['\\bGluon\\b', 'Gloo-on'],
  ['\\bgluons\\b', 'gloo-ons'],
  ['\\bGluons\\b', 'Gloo-ons'],
  ['\\bbaryon\\b', 'bary-on'],
  ['\\bBaryon\\b', 'Bary-on'],
  ['\\bbaryons\\b', 'bary-ons'],
  ['\\bBaryons\\b', 'Bary-ons'],
  ['\\bmeson\\b', 'mez-on'],
  ['\\bMeson\\b', 'Mez-on'],
  ['\\bmesons\\b', 'mez-ons'],
  ['\\bMesons\\b', 'Mez-ons'],
  ['\\bhadron\\b', 'had-ron'],
  ['\\bHadron\\b', 'Had-ron'],
  ['\\bhadrons\\b', 'had-rons'],
  ['\\bHadrons\\b', 'Had-rons'],
  ['\\bhadronic\\b', 'had-ron-ik'],
  ['\\bHadronic\\b', 'Had-ron-ik'],
  ['\\bquark\\b', 'kwork'],
  ['\\bQuark\\b', 'Kwork'],
  ['\\bquarks\\b', 'kworks'],
  ['\\bQuarks\\b', 'Kworks'],
  ['\\bantiquark\\b', 'anti-kwork'],
  ['\\bAntiquark\\b', 'Anti-kwork'],
  ['\\bantiquarks\\b', 'anti-kworks'],
  ['\\blepton\\b', 'lep-ton'],
  ['\\bLepton\\b', 'Lep-ton'],
  ['\\bleptons\\b', 'lep-tons'],
  ['\\bLeptons\\b', 'Lep-tons'],
  ['\\bleptonic\\b', 'lep-ton-ik'],
  ['\\bLeptonic\\b', 'Lep-ton-ik'],
  ['\\bfermion\\b', 'fer-mee-on'],
  ['\\bFermion\\b', 'Fer-mee-on'],
  ['\\bfermions\\b', 'fer-mee-ons'],
  ['\\bFermions\\b', 'Fer-mee-ons'],
  ['\\bboson\\b', 'boh-zon'],
  ['\\bBoson\\b', 'Boh-zon'],
  ['\\bbosons\\b', 'boh-zons'],
  ['\\bBosons\\b', 'Boh-zons'],
  ['\\bneutrino\\b', 'noo-tree-no'],
  ['\\bNeutrino\\b', 'Noo-tree-no'],
  ['\\bneutrinos\\b', 'noo-tree-nos'],
  ['\\bNeutrinos\\b', 'Noo-tree-nos'],
  ['\\bHiggs\\b', 'Hig-z'],
  ['\\bGoldstone\\b', 'Gold-stone'],
  ['\\bCabibbo\\b', 'Kah-bee-boh'],
  ['\\bKobayashi\\b', 'Koh-bah-yah-shee'],
  ['\\bMaskawa\\b', 'Mahs-kah-wah'],
  ['\\bWilczek\\b', 'Vil-chek'],
  ['\\bPolitzer\\b', 'Poh-lit-zer'],
  ['\\bGross\\b', 'Grohs'],
  ['\\bDirac\\b', 'Dee-rack'],
  ['\\bBreit-Wigner\\b', 'Bryte Vig-ner'],
  ['\\bBreit\\b', 'Bryte'],
  ['\\bWigner\\b', 'Vig-ner'],
  ['\\bcalorimeter\\b', 'kal-or-im-uh-ter'],
  ['\\bCalorimeter\\b', 'Kal-or-im-uh-ter'],
  ['\\bupsilon\\b', 'oop-sih-lon'],
  ['\\bUpsilon\\b', 'Oop-sih-lon'],
  ['\\bsombrero\\b', 'som-brair-oh'],
  ['\\bSombrero\\b', 'Som-brair-oh'],

  // Algorithms terms
  ['\\bAckermann\\b', 'Ah-ker-mahn'],
  ['\\bAkra-Bazzi\\b', 'Ah-krah Bah-zee'],
  ['\\bAkra\\b', 'Ah-krah'],
  ['\\bBazzi\\b', 'Bah-zee'],
  ['\\bCooley-Tukey\\b', 'Coo-lee Too-kee'],
  ['\\bCooley\\b', 'Coo-lee'],
  ['\\bTukey\\b', 'Too-kee'],
  ['\\bStrassen\\b', 'Shtrah-sen'],
  ['\\bKruskal\\b', 'Kruss-kul'],
  ['\\bKruskal[\\u2019\']s\\b', 'Kruss-kuls'],
  ['\\bvan Emde Boas\\b', 'vahn Em-deh Boh-az'],
  ['\\bEmde Boas\\b', 'Em-deh Boh-az'],
  ['\\bEmde\\b', 'Em-deh'],
  ['\\bBoas\\b', 'Boh-az'],
  ['\\bHyperLogLog\\b', 'Hyper-Log-Log'],
  ['\\bhyperloglog\\b', 'hyper-log-log'],
  ['\\bmonoid\\b', 'mon-oyd'],
  ['\\bMonoid\\b', 'Mon-oyd'],
  ['\\bmonoids\\b', 'mon-oydz'],
  ['\\bMonoids\\b', 'Mon-oydz'],
  ['\\bmonoid-agnostic\\b', 'mon-oyd agnostic'],
  ['\\btrie\\b', 'try'],
  ['\\bTrie\\b', 'Try'],
  ['\\btries\\b', 'tryz'],
  ['\\btreap\\b', 'treep'],
  ['\\bTreap\\b', 'Treep'],
  ['\\bcuckoo\\b', 'koo-koo'],
  ['\\bCuckoo\\b', 'Koo-koo'],
  ['\\bFFT\\b', 'F-F-T'],
  ['\\bNTT\\b', 'N-T-T'],
  ['\\bDAG\\b', 'dag'],
  ['\\bMRI\\b', 'M-R-I'],
  ['\\bSSD\\b', 'S-S-D'],
  ['\\bNTFS\\b', 'N-T-F-S'],
  ['\\bMySQL\\b', 'My S-Q-L'],
  ['\\bPostgreSQL\\b', 'Postgres-S-Q-L'],
  ['\\bInnoDB\\b', 'Inno-D-B'],
  ['\\bArrayList\\b', 'Array List'],

  // TDA terms
  ['\\bVietoris\\b', 'Vee-toh-ris'],
  ['\\bVietoris-Rips\\b', 'Vee-toh-ris Rips'],
  ['\\bBetti\\b', 'Bet-tee'],
  ['\\bbetti\\b', 'bet-tee'],
  ['\\bsimplicial\\b', 'sim-plish-ul'],
  ['\\bSimplicial\\b', 'Sim-plish-ul'],
  ['\\bsimplices\\b', 'sim-plih-seez'],
  ['\\bSimplices\\b', 'Sim-plih-seez'],
  ['\\bTakens\\b', 'Tah-kens'],
  ['\\bGUDHI\\b', 'goo-dee'],
  ['\\bRipser\\b', 'Rip-ser'],
  ['\\bgiotto-tda\\b', 'jot-toh T-D-A'],
  ['\\bINRIA\\b', 'In-ree-ah'],
  ['\\bPersLay\\b', 'Pers-lay'],
  ['\\bzeolites\\b', 'zee-oh-lytes'],
  ['\\bZeolites\\b', 'Zee-oh-lytes'],
  ['\\ballosteric\\b', 'al-oh-stair-ik'],
  ['\\bBauer\\b', 'Bow-er'],

  // Representation theory terms
  ['\\bSchur', 'Shoor'],
  ['\\bschur', 'shoor'],
  ['\\bMaschke', 'Mash-keh'],
  ['\\bmaschke', 'mash-keh'],
  ['\\bchi\\b', 'kye'],
  ['\\bChi\\b', 'Kye'],

  // Topology terms
  ['\\bReidemeister\\b', 'Rye-duh-my-ster'],
  ['\\bWirtinger\\b', 'Veer-ting-er'],
  ['\\bTietze\\b', 'Teet-tseh'],
  ['\\bKauffman\\b', 'Kawf-man'],
  ['\\bHOMFLY\\b', 'Hom-flye'],
  ['\\bThurston\\b', 'Thur-ston'],
  ['\\bConway\\b', 'Con-way'],
  ['\\bMostow\\b', 'Moss-toe'],
  ['\\bStallings\\b', 'Stall-ings'],
  ['\\bMilnor\\b', 'Mil-nor'],
  ['\\bWhitehead\\b', 'White-head'],
  ['\\bBrouwer\\b', 'Brow-er'],
  ['\\bHeegaard\\b', 'Hay-gard'],
  ['\\bAlexander-Briggs\\b', 'Alexander Briggs'],
  ['\\bSauvage\\b', 'Soh-vahzh'],
  ['\\bStoddart\\b', 'Stod-art'],
  ['\\bFeringa\\b', 'Feh-ring-ah'],
  ['\\bKelvin\\b', 'Kel-vin'],
  ['\\bVaughan\\b', 'Vawn'],
  ['\\bHoste\\b', 'Hoh-stuh'],
  ['\\bOcneanu\\b', 'Ok-neh-ah-noo'],
  ['\\bMillett\\b', 'Mill-et'],
  ['\\bFreyd\\b', 'Fride'],
  ['\\bLickorish\\b', 'Lick-or-ish'],
  ['\\bYetter\\b', 'Yet-er'],
  ['\\bYang-Baxter\\b', 'Yang Bax-ter'],
  ['\\bPotts\\b', 'Pots'],
  ['\\btrefoil\\b', 'tree-foil'],
  ['\\bTrefoil\\b', 'Tree-foil'],
  ['\\bchiral\\b', 'kye-rul'],
  ['\\bChiral\\b', 'Kye-rul'],
  ['\\bchirality\\b', 'kye-ral-ih-tee'],
  ['\\bChirality\\b', 'Kye-ral-ih-tee'],
  ['\\bachiral\\b', 'ay-kye-rul'],
  ['\\bAchiral\\b', 'Ay-kye-rul'],
  ['\\bwrithe\\b', 'rythe'],
  ['\\bWrithe\\b', 'Rythe'],
  ['\\bmonic\\b', 'mon-ik'],
  ['\\bMonic\\b', 'Mon-ik'],
  ['\\banyon\\b', 'an-yon'],
  ['\\banyons\\b', 'an-yons'],
  ['\\bAnyon\\b', 'An-yon'],
  ['\\bAnyons\\b', 'An-yons'],
  ['\\bBQP\\b', 'B-Q-P'],
  ['\\btopoisomerase\\b', 'top-oh-eye-som-er-ase'],
  ['\\btopoisomerases\\b', 'top-oh-eye-som-er-ase-iz'],
  ['\\bTopoisomerase\\b', 'Top-oh-eye-som-er-ase'],
  ['\\bTopoisomerases\\b', 'Top-oh-eye-som-er-ase-iz'],
  ['\\bC[ăa]lug[ăa]reanu\\b', 'Kah-loo-guh-ree-ah-noo'],
  ['\\bcatenane\\b', 'kat-en-ane'],
  ['\\bcatenanes\\b', 'kat-en-anes'],
  ['\\bCatenane\\b', 'Kat-en-ane'],
  ['\\bCatenanes\\b', 'Kat-en-anes'],
  ['\\brotaxane\\b', 'roh-tax-ane'],
  ['\\brotaxanes\\b', 'roh-tax-anes'],
  ['\\bRotaxane\\b', 'Roh-tax-ane'],
  ['\\bRotaxanes\\b', 'Roh-tax-anes'],
  ['\\bstevedore\\b', 'stee-vuh-dor'],
  ['\\bStevedore\\b', 'Stee-vuh-dor'],
  ['\\bHopf\\b', 'Hopf'],
  ['\\bHeinz Hopf\\b', 'Hynts Hopf'],
  ['\\bfibration\\b', 'fye-bray-shun'],
  ['\\bFibration\\b', 'Fye-bray-shun'],
  ['\\bfibrations\\b', 'fye-bray-shuns'],
  ['\\bFibrations\\b', 'Fye-bray-shuns'],
  ['\\bKlein\\b', 'Kline'],
  ['\\bhandlebody\\b', 'handle-body'],
  ['\\bHandlebody\\b', 'Handle-body'],

  // Machine learning terms
  ['\\bHimmelblau\\b', 'Him-el-blow'],
  ['\\bMercer\\b', 'Mer-sir'],
  ['\\bphi\\b', 'fie'],
  ['\\bPhi\\b', 'Fie'],
  ['\\bBayesian\\b', 'Bay-zee-un'],
  ['\\bbayesian\\b', 'bay-zee-un'],
  ['\\bBayes\\b', 'Bayz'],
  ['\\bMAP\\b', 'M A P'],
  ['\\bMLE\\b', 'M L E'],
  ['\\bOLS\\b', 'O L S'],
  ['\\bKL\\b', 'K-L'],
  ['\\bHuffman\\b', 'Huff-man'],
  ['\\bhuffman\\b', 'huff-man'],
  ['\\bsoftmax\\b', 'soft-max'],
  ['\\bequivariance\\b', 'ee-kwi-vair-ee-ans'],
  ['\\bEquivariance\\b', 'Ee-kwi-vair-ee-ans'],
  ['\\bequivariant\\b', 'ee-kwi-vair-ee-ant'],
  ['\\bEquivariant\\b', 'Ee-kwi-vair-ee-ant'],
  ['\\bSobel\\b', 'So-bel'],

  // Manifold learning terms
  ['\\bIsomap\\b', 'Eye-so-map'],
  ['\\bisomap\\b', 'eye-so-map'],
  ['\\bUMAP\\b', 'You-map'],
  ['\\bumap\\b', 'you-map'],
  ['\\bt-SNE\\b', 'tee-S-N-E'],
  ['\\bT-SNE\\b', 'tee-S-N-E'],
  ['\\btsne\\b', 'tee-S-N-E'],
  ['\\bautoencoder\\b', 'auto-encoder'],
  ['\\bAutoencoder\\b', 'Auto-encoder'],
  ['\\bautoencoders\\b', 'auto-encoders'],
  ['\\bAutoencoders\\b', 'Auto-encoders'],
  ['\\bgeodesic\\b', 'jee-oh-deh-zik'],
  ['\\bGeodesic\\b', 'Jee-oh-deh-zik'],
  ['\\bgeodesics\\b', 'jee-oh-deh-ziks'],
  ['\\bGeodesics\\b', 'Jee-oh-deh-ziks'],
  ['\\bvariational\\b', 'vair-ee-ay-shun-al'],
  ['\\bVariational\\b', 'Vair-ee-ay-shun-al'],

  // Information theory terms
  ['\\bHuffman\\b', 'Huff-mun'],
  ['\\bKraft\\b', 'Krahft'],
  ['\\bprefix-free\\b', 'prefix-free'],
  ['\\bprefix\\b', 'pree-fix'],
  ['\\bPrefix\\b', 'Pree-fix'],
  ['\\bcodeword\\b', 'code-word'],
  ['\\bCodeword\\b', 'Code-word'],
  ['\\bcodewords\\b', 'code-words'],
  ['\\bCodewords\\b', 'Code-words'],
  ['\\bcodebook\\b', 'code-book'],
  ['\\bCodebook\\b', 'Code-book'],

  // Rate-distortion / codec terms
  ['\\bJPEG\\b', 'jay-peg'],
  ['\\bjpeg\\b', 'jay-peg'],
  ['\\bMP3\\b', 'M-P-three'],
  ['\\bMPEG\\b', 'em-peg'],
  ['\\bAAC\\b', 'A-A-C'],
  ['\\bDCT\\b', 'D-C-T'],
  ['\\bLloyd\\b', 'Loyd'],
  ['\\blloyd\\b', 'loyd'],

  // Random matrix theory — people
  ['\\bWigner\\b', 'VIG-ner'],
  ['\\bDyson\\b', 'DYE-son'],
  ['\\bMontgomery\\b', 'mont-GUM-ery'],
  ['\\bOdlyzko\\b', 'od-LIZ-ko'],
  ['\\bChowla\\b', 'CHOW-la'],
  ['\\bMarchenko\\b', 'mar-CHEN-ko'],
  ['\\bPastur\\b', 'pas-TOOR'],
  ['\\bPainlev[ée]\\b', 'pan-luh-VAY'],
  ['\\bMehta\\b', 'MAY-ta'],
  ['\\bGaudin\\b', 'go-DAN'],
  ['\\bHermite\\b', 'air-MEET'],
  ['\\bWishart\\b', 'WISH-art'],
  ['\\bDumitriu\\b', 'doo-mee-TREE-oo'],
  ['\\bEdelman\\b', 'AY-del-man'],
  ['\\bTracy[-–]Widom\\b', 'Tracy WEE-dom'],
  ['\\bWidom\\b', 'WEE-dom'],
  ['\\bFuld Hall\\b', 'Foold Hall'],
  ['\\bP[oó]lya\\b', 'POLE-ya'],

  // Random matrix theory — terms
  ['\\bHermitian\\b', 'her-MISH-un'],
  ['\\bhermitian\\b', 'her-MISH-un'],
  ['\\bsemicircle\\b', 'SEM-ee-circle'],
  ['\\bSemicircle\\b', 'SEM-ee-circle'],
  ['\\beigenvalue', 'EYE-gen-value'],
  ['\\bEigenvalue', 'EYE-gen-value'],
  ['\\bquaternionic\\b', 'kwa-ter-nee-ON-ick'],
  ['\\bsymplectic\\b', 'sim-PLEK-tick'],
  ['\\bcovariance\\b', 'co-VAIR-ee-unce'],
  ['\\bunfolding\\b', 'un-FOLD-ing'],

  // Ramsey theory — people
  ['\\bErd[őo]s\\b', 'AIR-dish'],
  ['\\bSzekeres\\b', 'SEK-eh-resh'],
  ['\\bRadziszowski\\b', 'rad-zi-SHOFF-skee'],
  ['\\bSahasrabudhe\\b', 'sa-has-ra-BOO-day'],
  ['\\bClebsch\\b', 'KLEPSH'],
  ['\\bPaley\\b', 'PAY-lee'],
  ['\\bvan der Waerden\\b', 'van der VAIR-den'],
  ['\\bSchur\\b', 'SHOOR'],
  ['\\bGreenwood and Gleason\\b', 'Greenwood and GLEE-son'],
  ['\\bGleason\\b', 'GLEE-son'],
  ['\\bHeule\\b', 'HUR-luh'],
  ['\\bKullmann\\b', 'KOOL-mahn'],
  ['\\bExoo\\b', 'EX-oo'],
  ['\\bMusin\\b', 'MOO-sin'],
  ['\\bSuk\\b', 'Sook'],
  ['\\bEsther Klein\\b', 'Esther Kline'],

  // Ramsey theory — terms
  ['\\bmonochromatic\\b', 'mono-kroh-MAT-ick'],
  ['\\bMonochromatic\\b', 'Mono-kroh-MAT-ick'],
  ['\\bpigeonhole\\b', 'PIDGE-un-hole'],
  ['\\bPigeonhole\\b', 'PIDGE-un-hole'],
  ['\\bpentagram\\b', 'PEN-ta-gram'],

  // Sphere packing — people
  ['\\bViazovska\\b', 'Vee-ah-ZOFF-ska'],
  ['\\bKlartag\\b', 'KLAR-tag'],
  ['\\bBo.az Klartag\\b', 'Bo-az KLAR-tag'],
  ['\\bGolay\\b', 'go-LAY'],
  ['\\bKabatianskii\\b', 'Kab-a-tee-AN-skee'],
  ['\\bLevenshtein\\b', 'LEV-en-shtine'],
  ['\\bFejes T[oó]th\\b', 'FEH-yesh Tote'],
  ['\\bL[áa]szl[óo]\\b', 'LAHS-loh'],
  ['\\bThue\\b', 'TOO-eh'],
  ['\\bSch[üu]tte\\b', 'SHOO-teh'],
  ['\\bvan der Waerden\\b', 'van der VAR-den'],
  ['\\bMusin\\b', 'MOO-sin'],
  ['\\bOdlyzko\\b', 'od-LIZ-ko'],
  ['\\bElkies\\b', 'EL-keez'],
  ['\\bRadchenko\\b', 'rad-CHEN-ko'],
  ['\\bHlawka\\b', 'HLAV-ka'],
  ['\\bBlichfeldt\\b', 'BLIK-felt'],
  ['\\bKeplerian\\b', 'kep-LEER-ee-un'],

  // Sphere packing — terms
  ['\\bLaguerre\\b', 'la-GAIR'],
  ['\\blaguerre\\b', 'la-gair'],
  ['\\bVoronoi\\b', 'vor-oh-NOY'],
  ['\\bvoronoi\\b', 'vor-oh-NOY'],
  ['\\bPoisson\\b', 'pwah-SON'],
  ['\\bSteiner\\b', 'STY-ner'],
  ['\\boctad\\b', 'OCK-tad'],
  ['\\boctads\\b', 'OCK-tads'],
  ['\\bOctad\\b', 'OCK-tad'],
  ['\\bOctads\\b', 'OCK-tads'],
  ['\\bcuboctahedron\\b', 'cube-ock-ta-HEE-dron'],
  ['\\bcuboctahedral\\b', 'cube-ock-ta-HEE-drul'],
  ['\\bicosahedral\\b', 'eye-koh-sa-HEE-drul'],
  ['\\bunimodular\\b', 'you-nih-MOD-you-lar'],
  ['\\bsporadic\\b', 'spuh-RAD-ick'],
  ['\\bLeech lattice\\b', 'Leech lattice'],

  // Lattice names read as letters plus a number
  ['\\bE8\\b', 'E eight'],
  ['\\bE₈\\b', 'E eight'],
  ['\\bE6\\b', 'E six'],
  ['\\bE₆\\b', 'E six'],
  ['\\bE7\\b', 'E seven'],
  ['\\bE₇\\b', 'E seven'],
  ['\\bD4\\b', 'D four'],
  ['\\bD₄\\b', 'D four'],
  ['\\bA2\\b', 'A two'],
  ['\\bA₂\\b', 'A two'],
  ['\\bA3\\b', 'A three'],
  ['\\bA₃\\b', 'A three'],
  ['\\bK12\\b', 'K twelve'],
  ['\\bK₁₂\\b', 'K twelve'],
  ['\\bLambda24\\b', 'Lambda twenty-four'],
  ['Λ₂₄', 'Lambda twenty-four'],
  ['Λ₁₆', 'Lambda sixteen'],
  ['Λ', 'Lambda '],

  // Aperiodic tilings — people
  ['\\bChaim Goodman-Strauss\\b', 'Hy-im Good-man Strouss'],
  ['\\bGoodman-Strauss\\b', 'Good-man Strouss'],
  ['\\bHao Wang\\b', 'How Wong'],
  ['\\bWang\\b', 'Wong'],
  ['\\bBerger\\b', 'BUR-ger'],
  ['\\bSocolar\\b', 'SOCK-oh-lar'],
  ['\\bde Bruijn\\b', 'duh BROYN'],
  ['\\bBruijn\\b', 'BROYN'],
  ['\\bJeandel\\b', 'zhahn-DELL'],
  ['\\bMyers\\b', 'MY-erz'],

  // Aperiodic tilings — terms
  ['\\bpolykite\\b', 'POLLY-kite'],
  ['\\bpolykites\\b', 'POLLY-kites'],
  ['\\bPolykite\\b', 'POLLY-kite'],
  ['\\bmonotile\\b', 'MON-oh-tile'],
  ['\\bmonotiles\\b', 'MON-oh-tiles'],
  ['\\bpentagrid\\b', 'PEN-ta-grid'],
  ['\\bgnomon\\b', 'NO-mon'],
  ['\\bgnomons\\b', 'NO-mons'],
  ['\\brhomb\\b', 'rom'],
  ['\\brhombs\\b', 'roms'],
  ['\\bsupertile\\b', 'SOO-per-tile'],
  ['\\bsupertiles\\b', 'SOO-per-tiles'],
  ['\\bmetatile\\b', 'MET-a-tile'],
  ['\\bmetatiles\\b', 'MET-a-tiles'],
  ['\\bLaves\\b', 'LAH-vess'],
  ['\\bSturmian\\b', 'STUR-mee-un'],
  ['\\bquasicrystal\\b', 'KWAY-zy-crystal'],
  ['\\bquasicrystals\\b', 'KWAY-zy-crystals'],
  ['\\bEin Stein\\b', 'Ine Shtine'],

  // Loop quantum gravity — names
  ['\\bAshtekar\\b', 'ASH-teh-kar'],
  ['\\bBarbero\\b', 'Bar-BEH-roh'],
  ['\\bImmirzi\\b', 'ih-MEER-tsee'],
  ['\\bRovelli\\b', 'roh-VEL-ee'],
  ['\\bSmolin\\b', 'SMOH-lin'],
  ['\\bThiemann\\b', 'TEE-mahn'],
  ['\\bBojowald\\b', 'BOY-oh-vald'],
  ['\\bLewandowski\\b', 'Leh-van-DOFF-skee'],
  ['\\bBarbieri\\b', 'bar-bee-EH-ree'],
  ['\\bCorichi\\b', 'koh-REE-chee'],
  ['\\bKrasnov\\b', 'KRAHS-nov'],
  ['\\bPonzano\\b', 'pon-TSAH-noh'],
  ['\\bPachner\\b', 'PAHK-ner'],
  ['\\bGoroff\\b', 'GOR-off'],
  ['\\bSagnotti\\b', 'san-YOT-ee'],
  ['\\bVeltman\\b', 'VELT-mahn'],
  ['\\bRacah\\b', 'rah-KAH'],
  ['\\bDeWitt\\b', 'duh-WITT'],
  ['\\bDeser\\b', 'DEH-zer'],
  ['\\bLivine\\b', 'lee-VEEN'],
  ['\\bSpeziale\\b', 'spet-see-AH-leh'],
  ['\\bFreidel\\b', 'FRY-dell'],
  ['\\bOkolow\\b', 'oh-KOH-woff'],
  ['\\bSahlmann\\b', 'SAHL-mahn'],
  ['\\bFleischhack\\b', 'FLYSH-hahk'],
  ['\\bPawlowski\\b', 'pav-WOFF-skee'],
  ['\\bMukhanov\\b', 'moo-KHAH-nov'],
  ['\\bGirard\\b', 'zhee-RAR'],

  // Loop quantum gravity — terms
  ['\\bholonomy\\b', 'hoh-LON-oh-mee'],
  ['\\bholonomies\\b', 'hoh-LON-oh-meez'],
  ['\\bHolonomy\\b', 'Hoh-LON-oh-mee'],
  ['\\bHolonomies\\b', 'Hoh-LON-oh-meez'],
  ['\\bintertwiner\\b', 'in-ter-TWY-ner'],
  ['\\bintertwiners\\b', 'in-ter-TWY-nerz'],
  ['\\bIntertwiner\\b', 'In-ter-TWY-ner'],
  ['\\bIntertwiners\\b', 'In-ter-TWY-nerz'],
  ['\\btriad\\b', 'TRY-add'],
  ['\\btriads\\b', 'TRY-adz'],
  ['\\bvierbein\\b', 'FEER-bine'],
  ['\\btetrad\\b', 'TEH-trad'],
  ['\\bbarotropic\\b', 'bar-oh-TROH-pik'],
  ['\\bpolyhedra\\b', 'polly-HEE-dra'],
  ['\\bpolyhedron\\b', 'polly-HEE-dron'],
  ['\\brenormalisable\\b', 're-NOR-mal-eyes-a-bull'],
  ['\\brenormalizable\\b', 're-NOR-mal-eyes-a-bull'],
  ['\\bnon-renormalisable\\b', 'non re-NOR-mal-eyes-a-bull'],
  ['\\bnon-renormalizable\\b', 'non re-NOR-mal-eyes-a-bull'],
  ['\\bquantise\\b', 'QUAN-tize'],
  ['\\bquantised\\b', 'QUAN-tized'],
  ['\\bquantisation\\b', 'quan-tie-ZAY-shun'],
  ['\\bCasimir\\b', 'KAZ-ih-meer'],
  ['\\bChern-Simons\\b', 'Churn SY-munz'],
  // Gamma-ray burst designations read as digit strings, not as numbers.
  ['\\b090510\\b', 'oh nine oh five one oh'],
  ['\\b080916C\\b', 'oh eight oh nine sixteen C'],
  ['\\b090926A\\b', 'oh nine oh nine twenty six A'],
  ['\\b190114C\\b', 'one nine oh one fourteen C'],
  ['\\bBiedenharn\\b', 'BEE-den-harn'],
  ['\\bPlebanski\\b', 'pleh-BAHN-skee'],
  ['\\bPereira\\b', 'peh-RAY-rah'],
  ['\\bPenrose\\b', 'PEN-rohz'],
  // Frontier geometry terms
  ['\\bNoperthedron\\b', 'NOPE-er-THEE-dron'],
  ['\\bNieuwland\\b', 'NEEV-lahnt'],
  ['\\bKakeya\\b', 'kah-KAY-ah'],
  ['\\bBesicovitch\\b', 'beh-zee-KOH-vitch'],
  ['\\bKahane\\b', 'kah-HAHN'],
  ['\\bP[áa]l\\b', 'Pahl'],
  ['\\bDvir\\b', 'dih-VEER'],
  ['\\bJineon\\b', 'JIN-un'],
  ['\\bBaek\\b', 'Bake'],
  ['\\bTsiokos\\b', 'TSYOH-kos'],
  ['\\bSteininger\\b', 'SHTINE-ing-er'],
  ['\\bYurkevich\\b', 'yur-KAY-vitch'],
  ['\\bSawhney\\b', 'SAW-nee'],
  ['\\bSellke\\b', 'SELL-kee'],
  ['\\bSzemer[ée]di\\b', 'SEM-er-ay-dee'],
  ['\\bGolod\\b', 'GO-lod'],
  ['\\bShafarevich\\b', 'shah-fah-RAY-vitch'],
  ['\\bdeltoid\\b', 'DEL-toyd'],
  // Billiards terms
  ['\\bBunimovich\\b', 'boo-nee-MOH-vitch'],
  ['\\bSinai\\b', 'see-NIGH'],
  ['\\bPoncelet\\b', 'pohns-LAY'],
  ['\\bJean-Victor\\b', 'ZHAHN veek-TOR'],
  ['\\bFagnano\\b', 'fahn-YAH-no'],
  ['\\bTokarsky\\b', 'toh-KAR-skee'],
  ['\\bLeli[èe]vre\\b', 'leh-lee-EV-ruh'],
  ['\\bMonteil\\b', 'mon-TAY'],
  ['\\bVeech\\b', 'Veech'],
  ['\\bMirzakhani\\b', 'meer-zah-KHAH-nee'],
  ['\\bMohammadi\\b', 'mo-HAH-mah-dee'],
  ['\\bKaloshin\\b', 'kah-LOH-shin'],
  ['\\bSorrentino\\b', 'sor-ren-TEE-no'],
  ['\\bBialy\\b', 'BYAH-lee'],
  ['\\bMironov\\b', 'mee-ROH-nof'],
  ['\\bDe Simoi\\b', 'deh SEE-moy'],
  ['\\bPoritsky\\b', 'por-IT-skee'],
  ['\\bMoser\\b', 'MOH-zer'],
  ['\\bBoltzmann\\b', 'BOLTS-mahn'],
  // Calculus terms
  ['\\bfolium\\b', 'FOH-lee-um'],
  ['\\bastroid\\b', 'ASS-troyd'],
  ['\\bDescartes\\b', 'day-KART'],
  ['\\bFubini\\b', 'foo-BEE-nee'],
  ['\\bPappus\\b', 'PAP-us'],
  ['\\bZeno\\b', 'ZEE-noh'],
  ['\\bCavalieri\\b', 'kah-vah-LYEH-ree'],
  ['\\bTorricelli\\b', 'tor-ree-CHEL-lee'],
  ["\\bl['’]H[oô]pital\\b", 'low-pee-TAHL'],
  ['\\blima[cç]on', 'lee-mah-SOHN'],
  ['\\bnephroid\\b', 'NEF-royd'],
  ['\\bcycloid', 'SY-kloyd'],
  ['\\bcardioid', 'KAR-dee-oyd'],
  ['\\bAmsler\\b', 'AHM-sler'],
  // Linear Algebra
  ['\\bCholesky\\b', 'sho-LESS-kee'],
  ['\\bMauna Loa\\b', 'MOW-nuh LOH-uh'],
  ['\\bParseval', 'par-suh-VAL'],
  ['\\bPageRank\\b', 'Page Rank'],
  // Set Theory
  ['\\bBanach\\b', 'BAH-nahk'],
  ['\\bSchroeder\\b', 'SHRUR-der'],
  ['\\bbijection', 'by-JEK-shun'],
  ['\\bbijective\\b', 'by-JEK-tiv'],
  ['\\bsurjection', 'sur-JEK-shun'],
  ['\\bsurjective\\b', 'sur-JEK-tiv'],
  // Auctions and Market Design
  ['\\bMyerson\\b', 'MY-er-sun'],
  ['\\bHurwicz\\b', 'HUR-vitch'],
  ['\\bMilgrom\\b', 'MIL-grom'],
  ['\\bS[öo]nmez\\b', 'SUN-mez'],
  ['\\b[ÜU]nver\\b', 'OON-ver'],
  ['\\bAbdulkadiro[ğg]lu\\b', 'ab-dool-kah-DEER-oh-loo'],
  ['\\bPathak\\b', 'PAH-tahk'],
  ['\\bKlemperer\\b', 'KLEM-per-er'],
  ['\\bAusubel\\b', 'OW-zuh-bel'],
  ['\\bPayzant\\b', 'PAY-zant'],
  ['\\bChatterjee\\b', 'CHAT-er-jee'],
  ['\\bRuzzamenti\\b', 'roo-zah-MEN-tee'],
  ['\\bBulow\\b', 'BYOO-loh'],
  ['\\bOstrovsky\\b', 'oh-STROV-skee'],
  ['\\bMannesmann\\b', 'MAN-ess-mahn'],
  ['\\bVCG\\b', 'V C G'],
  ['\\bGSP\\b', 'G S P'],
  ['\\bOckenfels\\b', 'OCK-en-fels'],
  ['\\bLucking-Reiley\\b', 'LUCK-ing RYE-lee'],
  ['\\bAalsmeer\\b', 'AHLS-mair'],
  ['\\bGriesmer\\b', 'GREEZ-mer'],
  ['\\bShubik\\b', 'SHOO-bik'],
  ['\\bKagel\\b', 'KAY-gul'],
  ['\\bCapen\\b', 'KAY-pen'],
  ['\\bLeyton-Brown\\b', 'LAY-ton Brown'],
  ['\\bPeke[čc]\\b', 'PEH-ketch'],
  ['\\bWolfstetter\\b', 'VOLF-shtet-er'],
  ['\\bPeranson\\b', 'PAIR-an-son'],
  ['\\bHolmstr[öo]m\\b', 'HOLM-strum'],
  ['\\bKojima\\b', 'koh-JEE-mah'],
  ['\\bImmorlica\\b', 'im-MOR-lih-kah'],
  // Poincaré Conjecture
  ['\\bPerelman', 'PEH-rel-mahn'],
  ['\\bGrigori\\b', 'gree-GOR-ee'],
  ['\\bBrieskorn', 'BREES-korn'],
  ['\\bTian\\b', 'Tyen'],
  ['\\bCao\\b', 'Tsao'],
  ['\\bZhu\\b', 'Joo'],
  // Macroeconomics
  ['\\bVolcker', 'VOHL-ker'],
  ['\\bOkun', 'OH-kun'],
  ['\\bSahm\\b', 'Sahhm'],
  ['\\bCagan', 'KAY-gun'],
  ['\\bLebergott\\b', 'LEE-ber-got'],
  ['\\bKydland\\b', 'KID-land'],
  ['\\bMundell', 'mun-DELL'],
  ['\\bBlanchard\\b', 'blahn-SHAR'],
  ['\\bBernanke\\b', 'ber-NAN-kee'],
  ['\\bHanke\\b', 'HAHN-kee'],
  ['\\bKrus\\b', 'Kroos'],
  ['\\bBoskin\\b', 'BOSS-kin'],
  ['\\bSolow\\b', 'SOH-loh'],
  // abc Conjecture
  ['\\babc\\b', 'A B C'],
  ['\\bABC@Home\\b', 'A B C at Home'],
  ['\\bOesterl[ée]\\b', 'ER-ster-lay'],
  ['\\bMasser\\b', 'MASS-er'],
  ['\\bMochizuki\\b', 'moh-chee-ZOO-kee'],
  ['\\bShinichi\\b', 'SHEEN-ee-chee'],
  ['\\bSzpiro\\b', 'SHPEE-roh'],
  ['\\bWieferich\\b', 'VEE-fer-ish'],
  ['\\bMih[ăa]ilescu\\b', 'mee-huh-ee-LESS-koo'],
  ['\\bTeichm[üu]ller\\b', 'TIKE-mew-ler'],
  ['\\bAlp[öo]ge\\b', 'al-PER-geh'],
  ['\\bTer[äa]v[äa]inen\\b', 'TEH-ra-vy-nen'],
  ['\\bStothers\\b', 'STUH-thers'],
  ['\\bReyssat\\b', 'ray-SAH'],
  ['\\bde Weger\\b', 'duh VAY-ger'],
  ['\\bBrzezi[ńn]ski\\b', 'bzheh-ZHIN-skee'],
  ['\\bBrowkin\\b', 'BROH-kin'],
  ['\\bNitaj\\b', 'nee-TAZH'],
  ['\\bScholze\\b', 'SHOLT-suh'],
  ['\\bStix\\b', 'Shtiks'],
  ['\\bTijdeman\\b', 'TIE-duh-mahn'],
  ['\\bLichtman\\b', 'LIKHT-man'],
  ['\\bBernert\\b', 'BEAR-nert'],
  ['\\bPillai\\b', 'pil-LYE'],
  ['\\bBelyi\\b', 'BEL-yee'],
  ['\\bWronskian\\b', 'VRON-skee-an'],
  ['\\bde Bruijn\\b', 'duh BROWN'],
  ['\\bFesenko\\b', 'feh-SEN-koh'],
  ['\\bKirti\\b', 'KEER-tee'],
  ['\\bLANA\\b', 'LAH-nah'],
  ['\\bVojta\\b', 'VOY-tah'],
  ['\\bZilber\\b', 'ZIL-ber'],
  ['\\bPalenstijn\\b', 'PAH-len-stine'],
  ['\\bLeiden\\b', 'LIE-den'],
  ['\\bPreda\\b', 'PREH-dah'],
  ['\\bMahler\\b', 'MAH-ler'],
  ['\\bvan Frankenhuysen\\b', 'vahn FRANK-en-high-zen'],
  ['\\bFrankenhuysen\\b', 'FRANK-en-high-zen'],
  ['\\bKunrui\\b', 'KOON-ray'],
  ['\\bDokchitser\\b', 'dok-CHIT-ser'],
  ['\\bHellegouarch\\b', 'el-uh-GWARSH'],
  ['\\bMirimanoff\\b', 'mee-ree-MAH-noff'],
  ['\\bAbderrahmane\\b', 'ab-der-rah-MAHN'],
  ['\\bde Smit\\b', 'duh SMIT'],
  // Twin Primes
  ['\\bPolignac\\b', 'poh-lee-NYAK'],
  ['\\bBrun\\b', 'Broon'],
  ['\\bViggo\\b', 'VIG-go'],
  ['\\bLittlewood\\b', 'LIT-ul-wood'],
  ['\\bChen Jingrun\\b', 'Chun Jing-roon'],
  ['\\bJingrun\\b', 'Jing-roon'],
  ['\\bGoldston\\b', 'GOLD-stun'],
  ['\\bPintz\\b', 'Pints'],
  ['\\bY[ıi]ld[ıi]r[ıi]m\\b', 'yuhl-duh-RUHM'],
  ['\\bYitang Zhang\\b', 'Yee-tahng Jahng'],
  ['\\bYitang\\b', 'Yee-tahng'],
  ['\\bZhang\\b', 'Jahng'],
  ['\\bMaynard\\b', 'MAY-nard'],
  ['\\bBombieri\\b', 'bom-BYEH-ree'],
  ['\\bVinogradov\\b', 'vee-no-GRAH-dof'],
  ['\\bHalberstam\\b', 'HAL-ber-stam'],
  ['\\bCram[ée]r\\b', 'krah-MAIR'],
  ['\\bKonyagin\\b', 'kon-YAH-gin'],
  ['\\bSawin\\b', 'SAH-win'],
  ['\\bShusterman\\b', 'SHOO-ster-man'],
  ['\\bStadlmann\\b', 'SHTAHD-ul-mahn'],
  ['\\bCharton\\b', 'shar-TOHN'],
  ['\\bSong Yue\\b', 'Song yoo-EH'],
  ['\\bPolymath8b\\b', 'Polymath eight B'],
  ['\\bPolymath8a\\b', 'Polymath eight A'],
  ['\\bPolymath8\\b', 'Polymath eight'],
  ['\\bProth\\b', 'Prawth'],
  ['\\bRiesel\\b', 'REE-zel'],
  ['\\bLLR\\b', 'L L R'],
  ['\\bPrimeGrid\\b', 'Prime Grid'],
  ['\\bFDIV\\b', 'F div'],
  ['\\bSebah\\b', 'seh-BAH'],
  ['\\bGourdon\\b', 'goor-DOHN'],
  ['\\bEngelsma\\b', 'ENG-els-mah'],
  ['\\bAxiomProver\\b', 'Axiom Prover'],
  ['\\bDemichel\\b', 'duh-mee-SHELL'],
  ['\\bRichstein\\b', 'RIKH-shtine'],
  ['\\bR[öo]dseth\\b', 'RUD-set'],
  ['\\bPenn[ée]\\b', 'pen-NAY'],
  ['\\bWestzynthius\\b', 'vest-SIN-tee-us'],
  ['\\bSt[äa]ckel\\b', 'SHTECK-el'],
  ['\\bVojvoda\\b', 'VOY-voh-dah'],
  ['\\bAstra\\b', 'ASS-truh'],
  ['\\bR[ée]nyi\\b', 'RAYN-yee'],
  ['\\bRichert\\b', 'RIKH-ert'],
  ['\\bBuchstab\\b', 'BOOKH-shtahb'],
  ['\\bTrudgian\\b', 'TRUDGE-ee-an'],
  // Diophantine Approximation names and terms
  ['\\bDiophantus\\b', 'dye-oh-FAN-tus'],
  ['\\bDiophantine\\b', 'dye-oh-FAN-tine'],
  ['\\bHurwitz\\b', 'HOOR-vits'],
  ['\\bMarkov\\b', 'MAR-koff'],
  ['\\bGelfond\\b', 'GEL-fond'],
  ['\\bRidout\\b', 'RID-out'],
  ['\\bSchmidt\\b', 'shmit'],
  ['\\bKhintchine\\b', 'KHIN-cheen'],
  ['\\bKhinchin\\b', 'KHIN-cheen'],
  ['\\bDuffin\\b', 'DUFF-in'],
  ['\\bSchaeffer\\b', 'SHAY-fer'],
  ['\\bKoukoulopoulos\\b', 'koo-koo-LOP-oo-loss'],
  ['\\bEinsiedler\\b', 'INE-zeed-ler'],
  ['\\bLindenstrauss\\b', 'LIN-den-strowss'],
  ['\\bKatok\\b', 'kah-TOK'],
  ['\\bZudilin\\b', 'zoo-DEE-lin'],
  ['\\bZeilberger\\b', 'ZILE-ber-ger'],
  ['\\bAp[ée]ry\\b', 'ah-pay-REE'],
  ['\\bBugeaud\\b', 'boo-ZHOH'],
  ['\\bCorvaja\\b', 'kor-VAH-yah'],
  ['\\bZannier\\b', 'tsahn-NYAIR'],
  ['\\bBrocot\\b', 'broh-KOH'],
  ['\\bKuzmin\\b', 'kooz-MEEN'],
  ['\\bL[ée]vy\\b', 'lay-VEE'],
  ['\\bMignotte\\b', 'meen-YOT'],
  ['\\bSiksek\\b', 'SIK-sek'],
  ['\\bEvertse\\b', 'EH-vert-suh'],
  ['\\bVoutier\\b', 'VOO-tee-ay'],
  ['\\bLov[áa]sz\\b', 'LOH-vahss'],
  ['\\bTzanakis\\b', 'tsah-NAH-kis'],
  ['\\bTeuli[ée]\\b', 'tuh-lee-AY'],
  ['\\bde Mathan\\b', 'duh mah-TAHN'],
  ['\\bSalikhov\\b', 'sah-LEE-khoff'],
  ['\\bMarcovecchio\\b', 'mar-koh-VECK-ee-oh'],
  ['\\bFreiman\\b', 'FRY-man'],
  ['\\bLenstra\\b', 'LEN-strah'],
  ['\\bGiraudin\\b', 'zhee-roh-DAN'],
  ['\\bNiedbala\\b', 'nyed-BAH-lah'],
  ['\\bGorodnik\\b', 'goh-ROD-nik'],
  ['\\bVishe\\b', 'VEE-sheh'],
  ['\\bYifrach\\b', 'yee-FRAHKH'],
  ['\\bHata\\b', 'HAH-tah'],
  // Skolem Problem names
  ['\\bThoralf\\b', 'TOR-alf'],
  ['\\bLech\\b', 'lek'],
  ['\\bBerstel\\b', 'BAIR-stel'],
  ['\\bStrassmann\\b', 'SHTRAHSS-mahn'],
  ['\\bOuaknine\\b', 'wak-NEEN'],
  ['\\bSchanuel\\b', 'shuh-NOO-el'],
  ['\\bVereshchagin\\b', 'veh-resh-CHAH-gin'],
  ['\\bShorey\\b', 'SHOR-ee'],
  ['\\bSchlickewei\\b', 'SHLICK-eh-vye'],
  ['\\bNieuwveld\\b', 'NEE-oo-velt'],
  ['\\bChonev\\b', 'CHO-nev'],
  ['\\bBilu\\b', 'BEE-loo'],
  ['\\bLuca\\b', 'LOO-kah'],
  ['\\bBeukers\\b', 'BUR-kers'],
  ['\\bBavencoffe\\b', 'bah-van-KOFF'],
  ['\\bBézivin\\b', 'bay-zee-VAN'],
  ['\\bAmoroso\\b', 'ah-moh-ROH-zoh'],
  ['\\bViada\\b', 'vee-AH-dah'],
  ['\\bTiwari\\b', 'tih-WAH-ree'],
  ['\\bAkshay\\b', 'UCK-shay'],
  ['\\bAntonopoulos\\b', 'an-toh-NOP-oo-los'],
  ['\\bLevent\\b', 'leh-VENT'],
];

// JavaScript's \b only knows ASCII letters, so '\\bPoincaré\\b' never matched ("é" counts as a
// non-word character). Swap each \b for a Unicode-aware word boundary before compiling.
const UNICODE_BOUNDARY = '(?:(?<=[\\p{L}\\p{N}_])(?![\\p{L}\\p{N}_])|(?<![\\p{L}\\p{N}_])(?=[\\p{L}\\p{N}_]))';
const COMPILED_PRONUNCIATIONS = PRONUNCIATIONS.map(([pattern, replacement]) => [
  new RegExp(pattern.replace(/\\b/g, UNICODE_BOUNDARY), 'gu'),
  replacement,
]);

function applyPronunciations(text) {
  let result = text;
  for (const [re, replacement] of COMPILED_PRONUNCIATIONS) {
    result = result.replace(re, replacement);
  }
  return result;
}

// ElevenLabs charges ~1 credit per character for multilingual_v2
function estimateCredits(text) {
  return text.length;
}

function md5(text) {
  return createHash('md5').update(text).digest('hex');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateAudio(text, outputPath) {
  const pronouncedText = applyPronunciations(text);
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`, {
    method: 'POST',
    headers: {
      'xi-api-key': API_KEY,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: pronouncedText,
      model_id: MODEL_ID,
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`ElevenLabs API error ${res.status}: ${body}`);
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  writeFileSync(outputPath, buffer);
  return buffer.length;
}

// Scan narrations directory
if (!existsSync(NARRATIONS_DIR)) {
  console.error(`Error: Narrations directory not found: ${NARRATIONS_DIR}`);
  process.exit(1);
}

let modules = readdirSync(NARRATIONS_DIR).filter((f) =>
  statSync(join(NARRATIONS_DIR, f)).isDirectory()
);

if (MODULE_FILTER) {
  if (!modules.includes(MODULE_FILTER)) {
    console.error(`Error: Module "${MODULE_FILTER}" not found. Available: ${modules.join(', ')}`);
    process.exit(1);
  }
  modules = [MODULE_FILTER];
  console.log(`Filtering to module: ${MODULE_FILTER}\n`);
}

if (LESSON_FILTER) {
  if (!MODULE_FILTER) {
    console.error('Error: AUDIO_LESSON needs AUDIO_MODULE.');
    process.exit(1);
  }
  if (!existsSync(join(NARRATIONS_DIR, MODULE_FILTER, `${LESSON_FILTER}.txt`))) {
    console.error(`Error: No narration at narrations/${MODULE_FILTER}/${LESSON_FILTER}.txt`);
    process.exit(1);
  }
}

if (modules.length === 0) {
  console.log('No narration modules found. Create .txt files in narrations/{module}/{slug}.txt');
  process.exit(0);
}

if (DRY_RUN) {
  console.log('DRY RUN — Estimating credits (no audio will be generated)\n');
} else {
  console.log('ElevenLabs Audio Generation\n');
}

let generated = 0;
let skipped = 0;
let errors = 0;
let totalCreditsUsed = 0;
let totalCreditsSkipped = 0;

for (const mod of modules) {
  const modDir = join(NARRATIONS_DIR, mod);
  const outDir = join(OUTPUT_DIR, mod);
  mkdirSync(outDir, { recursive: true });

  const txtFiles = readdirSync(modDir).filter((f) => f.endsWith('.txt'));

  for (const txtFile of txtFiles) {
    const slug = basename(txtFile, '.txt');
    if (LESSON_FILTER && slug !== LESSON_FILTER) continue;
    if (RECORDED[`${mod}/${slug}`]) {
      console.log(`  [skip] ${mod}/${slug} — recorded narration`);
      skipped++;
      continue;
    }
    const text = readFileSync(join(modDir, txtFile), 'utf-8').trim();
    const hash = md5(text);
    const hashFile = join(outDir, `.${slug}.hash`);
    const mp3File = join(outDir, `${slug}.mp3`);
    const credits = estimateCredits(text);

    // Check if unchanged (local cache)
    if (!LESSON_FILTER && existsSync(hashFile) && existsSync(mp3File)) {
      const existingHash = readFileSync(hashFile, 'utf-8').trim();
      if (existingHash === hash) {
        console.log(`  [skip] ${mod}/${slug} — unchanged (~${credits} credits saved)`);
        totalCreditsSkipped += credits;
        skipped++;
        continue;
      }
    }

    // Check if already exists in Vercel Blob (avoids re-generating in CI)
    const blobPath = `audio/${mod}/${slug}.mp3`;
    if (BLOB_TOKEN && !LESSON_FILTER) {
      try {
        await head(blobPath, { token: BLOB_TOKEN });
        console.log(`  [skip] ${mod}/${slug} — already in Vercel Blob (~${credits} credits saved)`);
        totalCreditsSkipped += credits;
        skipped++;
        continue;
      } catch {
        // Not found in Blob — proceed with generation
      }
    }

    if (DRY_RUN) {
      console.log(`  [pending] ${mod}/${slug} — would generate (~${credits} credits)`);
      totalCreditsUsed += credits;
      generated++;
      continue;
    }

    console.log(`  [generate] ${mod}/${slug} (~${credits} credits)...`);
    try {
      const size = await generateAudio(text, mp3File);
      writeFileSync(hashFile, hash);
      totalCreditsUsed += credits;
      console.log(`    -> OK ${(size / 1024).toFixed(0)} KB`);

      // Upload to Vercel Blob if token is available
      if (BLOB_TOKEN) {
        const buffer = readFileSync(mp3File);
        const blob = await put(blobPath, buffer, {
          access: 'public',
          addRandomSuffix: false,
          allowOverwrite: true,
          // The URL is reused when a script changes, so don't let browsers keep it for long.
          cacheControlMaxAge: 60 * 60,
          token: BLOB_TOKEN,
        });
        console.log(`    -> Uploaded to ${blob.url}`);
      }

      generated++;
    } catch (err) {
      console.error(`    -> Error: ${err.message}`);
      errors++;
    }

    // Rate limit: 1s between API calls
    await sleep(1000);
  }
}

console.log(`\n${DRY_RUN ? 'Estimate' : 'Done'}: ${generated} ${DRY_RUN ? 'to generate' : 'generated'}, ${skipped} skipped, ${errors} errors`);
console.log(`Credits: ~${totalCreditsUsed.toLocaleString()} ${DRY_RUN ? 'needed' : 'used'}, ~${totalCreditsSkipped.toLocaleString()} saved by skipping`);
if (totalCreditsUsed > 0) {
  console.log(`Estimated cost at $0.30/1000: $${(totalCreditsUsed * 0.30 / 1000).toFixed(2)}`);
}
if (errors > 0) process.exit(1);
