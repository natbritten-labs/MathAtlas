/**
 * Real figures for the Auctions and Market Design module. Every number has
 * a source; FCC and HRSA material is a work of the US federal government
 * and in the public domain. Retrieved 2026-12-05 (fcc.gov pages through
 * Wayback Machine copies of their canonical URLs, which fcc.gov serves to
 * browsers but refuses to automated fetches).
 */

export interface LicenceResult {
  licence: string;
  band: string;
  winner: string;
  /** winning bid in US dollars */
  bid: number;
}

/**
 * FCC Auction 1, the first US spectrum auction: nationwide narrowband PCS,
 * July 25–29, 1994, 47 rounds, a simultaneous multiple-round auction.
 * Source: FCC Public Notice PNWL 94-4 (Aug 2, 1994),
 * http://www.fcc.gov/Bureaus/Wireless/Public_Notices/1994/pnwl4004.txt
 * Licence N-9 was not auctioned: it had been awarded earlier to Nationwide
 * Wireless Network Corp. (Mtel) under the pioneer's preference policy.
 * The winning bids sum to the FCC's net total of $617,006,674
 * (https://www.fcc.gov/auction/1: gross $650,306,674 including N-9's
 * $33.3 million pioneer's-preference charge).
 */
export const FCC_AUCTION_1: readonly LicenceResult[] = [
  { licence: 'N-1', band: '50/50 kHz paired', winner: 'Paging Network of Virginia', bid: 80_000_000 },
  { licence: 'N-2', band: '50/50 kHz paired', winner: 'Paging Network of Virginia', bid: 80_000_000 },
  { licence: 'N-3', band: '50/50 kHz paired', winner: 'KDM Messaging Company', bid: 80_000_000 },
  { licence: 'N-4', band: '50/50 kHz paired', winner: 'KDM Messaging Company', bid: 80_000_000 },
  { licence: 'N-5', band: '50/50 kHz paired', winner: 'Nationwide Wireless Network Corp.', bid: 80_000_000 },
  { licence: 'N-6', band: '50/12.5 kHz paired', winner: 'Airtouch Paging', bid: 47_001_001 },
  { licence: 'N-7', band: '50/12.5 kHz paired', winner: 'BellSouth Wireless', bid: 47_505_673 },
  { licence: 'N-8', band: '50/12.5 kHz paired', winner: 'Nationwide Wireless Network Corp.', bid: 47_500_000 },
  { licence: 'N-10', band: '50 kHz unpaired', winner: 'Paging Network of Virginia', bid: 37_000_000 },
  { licence: 'N-11', band: '50 kHz unpaired', winner: 'Pagemart II, Inc.', bid: 38_000_000 },
];

export const FCC_AUCTION_1_NET_TOTAL = 617_006_674;

export interface AuctionSummary {
  auction: string;
  name: string;
  /** year bidding ended */
  year: number;
  licences: number | null;
  /** gross and net winning bids, US dollars (net is after bidding credits) */
  gross: number;
  net: number;
  source: string;
}

/**
 * Headline results of landmark FCC spectrum auctions, from the FCC auction
 * summary pages (https://www.fcc.gov/auction/<number>) and, for the
 * incentive auction, the FCC auction dashboard
 * (https://auctiondata.fcc.gov/public/projects/1000).
 */
export const FCC_AUCTIONS: readonly AuctionSummary[] = [
  { auction: '1', name: 'Nationwide narrowband PCS', year: 1994, licences: 10, gross: 650_306_674, net: 617_006_674, source: 'https://www.fcc.gov/auction/1' },
  { auction: '4', name: 'Broadband PCS, A and B blocks', year: 1995, licences: 99, gross: 7_019_403_797, net: 7_019_403_797, source: 'https://www.fcc.gov/auction/4' },
  { auction: '73', name: '700 MHz', year: 2008, licences: 1090, gross: 19_120_378_000, net: 18_957_582_150, source: 'https://www.fcc.gov/auction/73' },
  { auction: '97', name: 'AWS-3', year: 2015, licences: 1611, gross: 44_899_451_600, net: 41_329_673_325, source: 'https://www.fcc.gov/auction/97' },
  { auction: '1002', name: 'Incentive auction (forward)', year: 2017, licences: null, gross: 19_768_437_378, net: 19_311_003_826, source: 'https://auctiondata.fcc.gov/public/projects/1000' },
  { auction: '107', name: '3.7 GHz C-band', year: 2021, licences: null, gross: 81_168_677_645, net: 81_114_481_921, source: 'https://www.fcc.gov/auction/107' },
];

/**
 * The broadcast incentive auction (Auctions 1001 and 1002), bidding closed
 * March 30, 2017. Sources: FCC, https://www.fcc.gov/node/150379; the
 * auction dashboard above; public notices DA 16-453 (initial clearing
 * target 126 MHz) and DA 16-1354 (84 MHz in the fourth stage).
 */
export const INCENTIVE_AUCTION = {
  initialTargetMHz: 126,
  finalTargetMHz: 84,
  /** of the 84 MHz: 70 MHz licensed, 14 MHz for wireless microphones and unlicensed use */
  licensedMHz: 70,
  stages: 4,
  forwardGross: 19_768_437_378,
  reverseClearingCost: 10_054_676_822,
  qualifiedStations: 1030,
  winningStations: 175,
  goingOffAir: 145,
  movingToHighVhf: 13,
  movingToLowVhf: 17,
} as const;

/**
 * US kidney paired donation (KPD) transplants by federal fiscal year.
 * Source: HRSA, Report to Congress, "FY2023 Progress Report on
 * Understanding the Long-Term Health Effects of Living Organ Donation":
 * "1,236 KPD transplants representing 20.1 percent of all living donor
 * kidney transplants … an 18.6 percent increase over the 1,042 KPD
 * transplants performed in FY 2022." HRSA notes the data may not include
 * every KPD transplant.
 * https://www.govinfo.gov/content/pkg/CMR-HE20_9000-00193016/pdf/CMR-HE20_9000-00193016.pdf
 */
export const KIDNEY_PAIRED_DONATION = [
  { fiscalYear: 2022, transplants: 1042 },
  { fiscalYear: 2023, transplants: 1236, shareOfLivingDonor: 0.201 },
] as const;
