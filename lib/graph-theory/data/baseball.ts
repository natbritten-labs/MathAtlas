/*
 * The last weeks of three baseball seasons, from the game logs of Retrosheet (https://www.retrosheet.org/gamelogs),
 * retrieved 2026-12-25.
 *
 *     The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested
 *     parties may contact Retrosheet at "www.retrosheet.org".
 *
 * `wins` are games won before the first day listed. Each day lists its games as winner then loser, by position in
 * `teams`, with - for a team of another group. Games are placed on the day they were played, so a game put off
 * by rain counts as still to come until then. Tied games are left out.
 */

export interface Race {
  year: number;
  group: string;
  teams: string[];
  wins: number[];
  days: string;
}

export const RACES: Race[] = [
  {
    year: 2001,
    group: 'National League West',
    teams: ['Arizona', 'San Francisco', 'Los Angeles', 'San Diego', 'Colorado'],
    wins: [78, 74, 73, 67, 59],
    days:
      '9/1 2- 30 14;9/2 2- 30 14;9/3 -3 41;9/4 42 -3 10;9/5 24 -3 01;9/6 24 10;9/7 30 41 2-;9/8 03 14 -2;9/9 03 14 -2;9/17 04 32;9/18 40 32 -1;9/19 40 32 -1;9/20 20 -4' +
      ' -1;9/21 02 4- 13;9/22 20 -4 31;9/23 02 4- 13;9/24 43 12;9/25 -0 34 21;9/26 0- 34 12;9/27 0- 43;9/28 02 4- 13;9/29 02 4- 13;9/30 20 4- 31;10/2 04 1- 23;10/3 04 ' +
      '1- 23;10/4 04 1- 32;10/5 0- 43 21;10/6 -0 34 21;10/7 -0 43 12',
  },
  {
    year: 1983,
    group: 'American League East',
    teams: ['Baltimore', 'Detroit', 'New York', 'Toronto', 'Milwaukee', 'Boston', 'Cleveland'],
    wins: [70, 70, 68, 70, 72, 60, 54],
    days:
      '8/25 03 -6 1- 4- -5 2-;8/26 0- 2- 5- 13 -4 6-;8/27 0- -2 -5 31 -4 -6;8/28 0- 2- -5 13 4- 6-;8/29 6- -1 0- -4 35 53;8/30 -6 1- 0- 2- 4- 53;8/31 6- -1 2- -4 03;9/' +
      '1 -5 5- 1- -2 30;9/2 5- -4 0- 6- 2- 13 31;9/3 -5 4- 0- 6- 2- 13;9/4 5- -4 0- 6- 2- 31;9/5 50 61 42 3-;9/6 05 42 3-;9/7 05 61 16 24 -3;9/8 24;9/9 56 41 14 20 -3;' +
      '9/10 65 14 02 02 3-;9/11 56 14 02 3-;9/12 16 24;9/13 05 05 16 24 3-;9/14 05 16 24 3-;9/15 50 -3;9/16 04 51 -3;9/17 04 51 62 3-;9/18 04 15 62 26;9/19 04 52 -3;9/' +
      '20 25 46 10 3-;9/21 52 46 01 01 3-;9/22 64 10;9/23 15 04 26 -3;9/24 51 40 26 -3;9/25 15 04 26 3-;9/26 3- 62;9/27 10 -3 46 25;9/28 10 3- 46 52;9/29 10 64 25;9/30' +
      ' 20 02 56 41 3-;10/1 20 65 41 3-;10/2 02 56 41 -3',
  },
  {
    year: 1979,
    group: 'National League West',
    teams: ['Cincinnati', 'Houston', 'Los Angeles', 'San Francisco', 'San Diego', 'Atlanta'],
    wins: [75, 75, 61, 59, 56, 51],
    days:
      '8/28 -2 -1 5- 0- -4 -3;8/29 -2 -1 5- 0- 4- -3;8/30 -2 3-;8/31 -5 1- 2- -0 -4 -3;9/1 -5 1- 2- -0 -4 -3 -3;9/2 -5 -1 2- -0 -4 -3;9/3 05 21 43;9/4 50 12 34;9/5 25 ' +
      '03 14;9/6 52 03 14;9/7 45 20 31;9/8 45 02 31;9/9 45 20 13;9/11 01 42 53;9/12 01 24 35;9/13 24 53;9/14 20 54 13;9/15 02 54 31;9/16 02 31;9/17 25 14 30;9/18 25 41' +
      ' 30;9/19 51 23 04;9/20 15 23 04;9/21 10 42;9/22 53 10 42;9/23 35 01 24;9/24 51 51;9/25 15 40 23;9/26 51 04 23;9/27 32;9/28 05 21 43;9/29 50 12 34;9/30 50 12 43',
  },
];
