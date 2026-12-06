/**
 * The original studies behind the long Maddison Project series used in this
 * module, as listed in the "Sources" sheet of mpd2023_web.xlsx. The database's
 * citation policy asks that these be cited whenever the data are shown in a
 * chart, alongside Bolt and van Zanden (2024) for the database as a whole.
 * Estimates for year 1 come from Scheidel and Friesen (2009).
 */
export const MPD_SOURCES: Record<string, string> = {
  GBR: 'England 1252–1700 and Great Britain 1700–1870: Broadberry, Campbell, Klein, Overton and van Leeuwen, British Economic Growth 1270–1870 (2015)',
  NLD: 'Holland 1348–1807: van Zanden and van Leeuwen (2012); 1807–1913: Smits, Horlings and van Zanden (2000)',
  ITA: '1451–1861: Chilosi and Ciccarelli (2023); 1861–1871: Malanima (2011); 1871–1990: Baffigi (2011)',
  ESP: '1270–1850: Álvarez-Nogal and Prados de la Escosura (2013); 1850–2011: Prados de la Escosura (2017)',
  FRA: '1276–1800: Ridolfi and Nuvolari (2021)',
  SWE: '1300–1560: Krantz (2017); 1560–1950: Schön and Krantz (2015)',
  PRT: '1530–1850: Palma and Reis (2019)',
  DEU: '1500–1850: Pfister (2022)',
  CHN: '980–1850: Broadberry, Guan and Li (2018); 1661–1933: Xu, Shi, van Leeuwen, Ni, Zhang and Ma (2016); 1952–2008: Wu (2014)',
  JPN: '730–1874: Bassino, Broadberry, Fukao, Gupta and Takashima (2018); 1874–1940: Fukao et al. (2015)',
  IND: '1600–1871: Broadberry, Custodis and Gupta (2015)',
  EGY: '700–1500: Pamuk and Shatzmiller (2011); 1820–1950: Pamuk (2006)',
  TUR: '700–1820: Pamuk and Shatzmiller (2011) and Pamuk (2009)',
  MEX: '1550–1812: Arroyo Abad and van Zanden (2016); 1812–1870: Prados de la Escosura (2009)',
  USA: '1650–1790: McCusker (2006); 1790–1870: Sutch (2006)',
  KOR: '1911–1990: Cha, Kim, Park and Park (eds), Historical Statistics of Korea (2020)',
  PRK: '1911–1940 and 1990–2011: Cha, Kim, Park and Park (eds), Historical Statistics of Korea (2020)',
  TWN: '1820–1940: Fukao, Ma and Yuan (2007)',
  SGP: '1900–1959: Sugimoto (2011)',
  GHA: '1885–1950: Broadberry and Gardner (2022)',
};

/** Display names for MPD_SOURCES keys. */
const SOURCE_NAMES: Record<string, string> = {
  GBR: 'Britain', NLD: 'Netherlands', ITA: 'Italy', ESP: 'Spain', FRA: 'France', SWE: 'Sweden', PRT: 'Portugal', DEU: 'Germany',
  CHN: 'China', JPN: 'Japan', IND: 'India', EGY: 'Egypt', TUR: 'Turkey', MEX: 'Mexico', USA: 'United States', KOR: 'South Korea',
  PRK: 'North Korea', TWN: 'Taiwan', SGP: 'Singapore', GHA: 'Ghana',
};

/**
 * The original sources behind the given countries' series, as one sentence
 * for a chart caption ("" when none of them has a listed source).
 */
export function mpdSourcesFor(codes: readonly string[]): string {
  const parts = [...new Set(codes)].filter((c) => MPD_SOURCES[c]).map((c) => `${SOURCE_NAMES[c] ?? c}, ${MPD_SOURCES[c]}`);
  return parts.length ? `Original sources: ${parts.join('; ')}.` : '';
}
