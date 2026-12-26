/**
 * Patterns for Conway's Life, each with who found it and when. A pattern is a fact about the rule; the tests run every one of
 * them on our own engines. Taken from Stephen Silver's Life Lexicon and the collection of oscillators kept by Dean Hickerson
 * and others.
 */
export interface Ship {
  id: string;
  name: string;
  who: string;
  /** It moves this many cells, along and across, in `period` generations. */
  along: number;
  across: number;
  period: number;
  rle: string;
}
export const SHIPS: readonly Ship[] = [
  { id: 'glider', name: 'Glider', who: 'Richard Guy, 1970', along: 1, across: 1, period: 4, rle: '3o$o$bo!' },
  { id: 'lwss', name: 'Lightweight spaceship', who: 'John Conway, 1970', along: 2, across: 0, period: 4, rle: 'bo2bo$o$o3bo$4o!' },
  { id: 'p25', name: '25P3H1V0.1', who: 'Dean Hickerson, 1989', along: 1, across: 0, period: 3, rle: '7b2obo$4b2obob2ob3o$b4o2b2o6bo$o4bo3bo3b2o$b2o!' },
  { id: 'turtle', name: 'Turtle', who: 'Dean Hickerson, 1989', along: 1, across: 0, period: 3, rle: 'b3o7bo$b2o2bob2ob2o$3b3o4bo$bo2bobo3bo$o4bo4bo$o4bo4bo$bo2bobo3bo$3b3o4bo$b2o2bob2ob2o$b3o7bo!' },
  { id: 'goose', name: 'Canada goose', who: 'Jason Summers, 1999', along: 1, across: 1, period: 4, rle: '3o$o9b2o$bo6b3obo$3b2o2b2o$4bo$8bo$4b2o3bo$3bobob2o$3bobo2bob2o$2bo4b2o$2b2o$2b2o!' },
  { id: 'weekender', name: 'Weekender', who: 'David Eppstein, 2000', along: 2, across: 0, period: 7, rle: 'bo12bo$bo12bo$obo10bobo$bo12bo$bo12bo$2bo3b4o3bo$6b4o$2b4o4b4o2$4bo6bo$5b2o2b2o!' },
  { id: 'lobster', name: 'Lobster', who: 'Matthias Merzenich, 2011', along: 1, across: 1, period: 7, rle: '12b3o$12bo$13bo2b2o$16b2o$12b2o$13b2o$12bo2bo2$14bo2bo$14bo3bo$15b3obo$20bo$2o2bobo13bo$obob2o13bo$o4bo2b2o13b2o$6bo3bo6b2o2b2o2bo$2b2o6bo6bo2bo$2b2o4bobo4b2o$9bo5bo3bo3bo$10bo2bo4b2o$11b2o3bo5bobo$15bo8b2o$15bo4bo$14bo3bo$14bo5b2o$15bo5bo!' },
  { id: 'loafer', name: 'Loafer', who: 'Josh Ball, 2013', along: 1, across: 0, period: 7, rle: 'b2o2bob2o$o2bo2b2o$bobo$2bo$8bo$6b3o$5bo$6bo$7b2o!' },
  { id: 'copperhead', name: 'Copperhead', who: 'zdr, 2016', along: 1, across: 0, period: 10, rle: 'b4o2$bo2bo$ob2obo$o4bo2$o4bo$2o2b2o$6o$bo2bo$2b2o$2b2o!' },
  { id: 'robin', name: 'Sir Robin', who: 'Adam Goucher and Tomas Rokicki, 2018', along: 2, across: 1, period: 6, rle: '4b2o$4bo2bo$4bo3bo$6b3o$2b2o6b4o$2bob2o4b4o$bo4bo6b3o$2b4o4b2o3bo$o9b2o$bo3bo$6b3o2b2o2bo$2b2o7bo4bo$13bob2o$10b2o6bo$11b2ob3obo$10b2o3bo2bo$10bobo2b2o$10bo2bobobo$10b3o6bo$11bobobo3bo$14b2obobo$11bo6b3o2$11bo9bo$11bo3bo6bo$12bo5b5o$12b3o$16b2o$13b3o2bo$11bob3obo$10bo3bo2bo$11bo4b2ob3o$13b4obo4b2o$13bob4o4b2o$19bo$20bo2b2o$20b2o$21b5o$25b2o$19b3o6bo$20bobo3bobo$19bo3bo3bo$19bo3b2o$18bo6bob3o$19b2o3bo3b2o$20b4o2bo2bo$22b2o3bo$21bo$21b2obo$20bo$19b5o$19bo4bo$18b3ob3o$18bob5o$18bo$20bo$16bo4b4o$20b4ob2o$17b3o4bo$24bobo$28bo$24bo2b2o$25b3o$22b2o$21b3o5bo$24b2o2bobo$21bo2b3obobo$22b2obo2bo$24bobo2b2o$26b2o$22b3o4bo$22b3o4bo$23b2o3b3o$24b2ob2o$25b2o$25bo2$24b2o$26bo!' },
];

/** Small patterns that take a long time to settle, with the generation from which everything only repeats or flies away. */
export const LONG_LIVED = [
  { id: 'r', name: 'R-pentomino', who: 'John Conway, 1970', settles: 1103, rle: 'b2o$2o$bo!' },
  { id: 'acorn', name: 'Acorn', who: 'Charles Corderman, 1971', settles: 5206, rle: 'bo$3bo$2o2b3o!' },
  { id: 'lidka', name: 'Lidka', who: 'Andrzej Okrasinski, 2005', settles: 29053, rle: '10b3o$10bo$10bo3bo$11bo2bo$12b3o2$bo$obo$bo!' },
  { id: 'diehard', name: 'Diehard', who: 'found in the 1970s', settles: 130, rle: '6bo$2o$bo3b3o!' },
] as const;

/** One oscillator for each period from 1 to 43, small ones by preference. An empty `who` means our source names nobody. */
export const OSCILLATORS: readonly { period: number; name: string; who: string; rle: string }[] = [
  { period: 1, name: 'Block', who: 'known since 1970', rle: '2o$2o!' },
  { period: 2, name: 'Blinker', who: 'John Conway, 1970', rle: '3o!' },
  { period: 3, name: 'Short keys', who: 'Dean Hickerson, 1989', rle: 'b2ob4ob2o$ob3o2b3obo$b3o4b3o!' },
  { period: 4, name: 'Monogram', who: 'Dean Hickerson, 1989', rle: '2o3b2o$bobobo$b2ob2o$bobobo$2o3b2o!' },
  { period: 5, name: 'Fumarole', who: 'Dean Hickerson, 1989', rle: '3b2o$bo4bo$bo4bo$bo4bo$2bo2bo$obo2bobo$2o4b2o!' },
  { period: 6, name: 'Unix', who: 'David Buckingham, 1976', rle: '5b2o$5bo2bo3$5bob2o$2o2bobo$o4bo$4bo$bo2bo!' },
  { period: 7, name: 'Burloaferimeter', who: 'David Buckingham, 1972', rle: '5bo$4bobo$3bobobo$3bobobo$2obo3bob2o$obo4bob2o$3b4o2$5b2o$5b2o!' },
  { period: 8, name: 'Smiley', who: 'Achim Flammenkamp, 1994', rle: '2obob2o$3bo$o5bo$b5o3$3ob3o!' },
  { period: 9, name: '29P9', who: 'Dean Hickerson, 1997', rle: 'b2o$2bo$2bob2o$b2obobo$7bo$5b3o$2o6b2o$o2bob2obo$2b2obo2bo$6b2o!' },
  { period: 10, name: '24P10', who: 'Matthias Merzenich, 2010', rle: '7b2o$7bo2bo$3bo4bo3bo$4b2o3bob2o2$2obo3b2o$o3bo4bo$2bo2bo$4b2o!' },
  { period: 11, name: '38P11.1', who: 'David Buckingham, 1977', rle: '2b2ob2o$3bobobo$3bo4bo$2obo5bo$2obo2bo3bo$3bobobo3bo$3bo2bo3b2o$4bo$5b7o$11bo$7b2o$7b2o!' },
  { period: 12, name: '', who: 'Noam Elkies, 1998', rle: 'b2o$bo2b2o$2bobobob2o$b2obobobo$3bobobo2bo$b5obob2o$o5b2o$b2obo2bo$2bob3o$bo$2b3o$4bo!' },
  { period: 13, name: '53P13', who: 'Bullet51, 2015', rle: '3b2o$3bo4b2ob2o$2obobo3b2obo$obob2obo$2bo3bob4o$2bo3bo4bo$b2obobob2o$o2b2obobo$bo3b2obo$2b2o3bo$4b3o$4bo!' },
  { period: 14, name: 'Tumbler', who: 'George Collins, 1970', rle: 'b2ob2o$b2ob2o$2bobo$obobobo$obobobo$2o3b2o!' },
  { period: 15, name: 'Pentadecathlon', who: 'John Conway, 1970', rle: '2bo4bo$2ob4ob2o$2bo4bo!' },
  { period: 16, name: 'Rob\'s p16', who: 'Rob Liston, 2020', rle: '5b2o$2bo2b2o$bo4bo$bo4bo$6bo$2obobo$2ob2o2$5b3o!' },
  { period: 17, name: '54P17.1', who: 'Dean Hickerson', rle: '5bo$4bobo$4bobo3b2o$b2obob2o3bo$2bobo6bob2o$o2bobob3obo2bo$2obobo4bobo$3bobo2b2o2b2o$3bobo3bobo$4b2obobobo$6bobobo$6bobo$7b2o!' },
  { period: 18, name: 'Merzenich\'s p18', who: 'Matthias Merzenich, 2011', rle: '3b2o$4bo$2bobob2o$bobobobo3b2o$bobo8bo$2obo8bob2o$3bob2o4b2obo$3bo10bo$2obobo5b3ob2o$o2bobobo2bo2bobo$2bo2bob4obo2bo$3b2obo4b2obo$6bo2bo3bo$6bobob3o$7b2obo!' },
  { period: 19, name: 'Cribbage', who: 'Mitchell Riley, 2023', rle: '4b2o$4bo$b2obo10bo$bo2b2o9b3o$3bo2bo11bo$bob4o10b2o$obo$o2b4o12b3o$b2o3bo11bo3bo6b2o$3b2o5b3o4bo5bo4bobo$3bo5bo3bo4bo3bo5bo$bobo4bo5bo4b3o5b2o$b2o6bo3bo11bo3b2o$10b3o12b4o2bo$29bobo$13b2o10b4obo$13bo11bo2bo$14b3o9b2o2bo$16bo10bob2o$27bo$26b2o!' },
  { period: 20, name: '34P20', who: 'Charity Engine search, 2022', rle: '5bo$4bob2o$8bo$4bo3bo$bobobob2o$o3bobo$bo3bo$bo2bo3bo$2b3o2bobo2b2o$8bo3b2o3$8b2o$8b2o!' },
  { period: 21, name: '32P21', who: 'Charity Engine search, 2022', rle: '5b2o$5b2o2$bo$obo$bo2$5b3ob2o$4bo3bo2bo$4bo2bo3bo$5b2ob3o2$14bo$13bobo$14bo2$9b2o$9b2o!' },
  { period: 22, name: 'Champagne glass', who: 'Dean Hickerson, 1997', rle: '3b2o5b2o$3bo7bo$2obo7bob2o$o2b2o5b2o2bo$b2o6bo2b2o$3b3o4b2o$3bo4bo2bo$4b7o2$6b3o$6bo2bo$8b2o!' },
  { period: 23, name: 'p23 honey farm hassler', who: 'JP21, 2022', rle: '8b2o$2bob2obobo4bo$2b2obobo4b3o$6b2o3bo$11b2o$2o15b2o$bo15bo$bobo4b3o4bobo$2b2o3bo3bo3b2o$6bo5bo$6bo5bo$6bo5bo$2b2o3bo3bo3b2o$bobo4b3o4bobo$bo15bo$2o15b2o$6b2o$7bo3b2o$4b3o4bobob2o$4bo4bobob2obo$9b2o!' },
  { period: 24, name: '', who: '', rle: 'b2o28b2o$bobo6b2o2bo4bo2b2o6bobo$2b3o4b3o3b4o3b3o4b3o$3b2o5b2o2bo4bo2b2o5b2o$2o30b2o$3o28b3o3$b2o28b2o$b2o28b2o!' },
  { period: 25, name: '36P25', who: 'Mitchell Riley, 2022', rle: '5b2o16bo$5bobo13b3o$6b2o12bo$2b2o7b3o6b2o$bobo7bo2bo$bo9bo2bo$2o11b2o4b2o$19b2o3$13b2o$13b2o!' },
  { period: 26, name: '70P26', who: 'Mitchell Riley, 2022', rle: '5b2o25b2o$5bobo7bo7bo7bobo$6b2o6b3o5b3o6b2o$2b2o10bobo5bobo10b2o$bobo5b2o2b2o9b2o2b2o5bobo$bo6bobo17bobo6bo$2o6bo21bo6b2o$6b3o21b3o$5bo10b2o3b2o10bo$5b2o9b2o3b2o9b2o!' },
  { period: 27, name: '', who: '', rle: '11bo$10bobo$9bobobo$9bo3bo$3b2o2b2ob3o$3bo2bobobo$2obob2obo$o2bo2bobob3o2b2o$2bobo3b2obobo2bo$3bo3bo4b4o$6bo3bo$6b8o$12bobo$8b4o2bo$7bo2bo3bob2o$7b2o3bobo2bo$11b2ob2o!' },
  { period: 28, name: '', who: 'thunk, 2016', rle: '5bo6bo$4bobo4bobo$2o3bo6bo3b2o$2o14b2o2$9b3o$9bobo$b3o5b3o2b3o4$b3o5b3o2b3o$9bobo$9b3o2$2o14b2o$2o3bo6bo3b2o$4bobo4bobo$5bo6bo!' },
  { period: 29, name: '', who: '', rle: '10b2o3b2o$9bo2bobo2bo$5b2o3b2o3b2o3b2o$5bo15bo$2b2obo15bob2o$o2bob2o13b2obo2bo$2obo5b3o3b3o5bob2o$3bo5bobo3bobo5bo$3b2o4b3o3b3o4b2o7$9bo7bo$8bobo5bobo$9bo7bo!' },
  { period: 30, name: 'Queen bee shuttle', who: 'Bill Gosper, 1970', rle: '13bo$12bobo$11bo3b2o$2o9bo3b2o3b2o$2o9bo3b2o3b2o$12bobo$13bo!' },
  { period: 31, name: 'Merzenich\'s p31', who: 'Matthias Merzenich, 2010', rle: '11b2o$8bo6bo$7bo8bo$10b4o$7b3o4b3o$2o6b2ob2ob2o6b2o$2o7b6o7b2o$10b4o6$10b4o$2o7b6o7b2o$2o6b2ob2ob2o6b2o$7b3o4b3o$10b4o$7bo8bo$8bo6bo$11b2o!' },
  { period: 32, name: '68P32', who: 'Matthias Merzenich, 2009', rle: '7bo3bo$2bo2b2obobob2o2bo$2obobo2bobo2bobob2o$2o3bobo3bobo3b2o$2b2o2bo5bo2b2o10$2b2o2bo5bo2b2o$2o3bobo3bobo3b2o$2obobo2bobo2bobob2o$2bo2b2obobob2o2bo$7bo3bo!' },
  { period: 33, name: '5n+3 phase shift oscillator', who: 'Matthias Merzenich, 2021', rle: '9b2o$9bobo$11bo$7b4ob2o$2b2o2bo3bobobo$3bo2bob2o2bobo$2bo7b3obob2o$2b2o3b2o5bob2o$5bo6b2o$4obo4b2o$o12b3obo$bobob3o6bob2o$2ob2o3bo3bo$2bo3b2o4b2o$2bob2o$3bobo!' },
  { period: 34, name: '74P34', who: 'Mitchell Riley, 2022', rle: '15bo$13b3o$3b2o7bo$4bo7b2o$4bobo$5b2o2$2o$bo$bobo$2b2o$9b3o13b2o$8bo3bo12bo$8b2ob2o10bobo$23b2o2$2b2o$bobo10b2ob2o$bo12bo3bo$2o13b3o$23b2o$23bobo$25bo$25b2o2$20b2o$20bobo$13b2o7bo$14bo7b2o$11b3o$11bo!' },
  { period: 35, name: 'P35 honey farm hassler', who: 'Dongook Lee', rle: '7b2o$7b2o$2o$obo$bo$7bo$6b2o$7bo$5b2o5b2o$12bobo$14bo$14b2o$b2o$2bo$2bobo$3b2o5b2o$9bo$9b2o$9bo$15bo$14bobo$15b2o$8b2o$8b2o!' },
  { period: 36, name: '22P36', who: 'Noam Elkies, 1995', rle: '2o$bo$bobo$2b2o$7b3o$7bobo$7b3o5$4b3o$4bobo$4b3o$10b2o$10bobo$12bo$12b2o!' },
  { period: 37, name: '58P37', who: 'Luke Kiernan, 2022', rle: 'bo12bo$b3o8b3o$4bo6bo$3b2o6b2o5$22b2o$5b3o14bo$8bo11bobo$5bo2bo11b2o$6b2o2$16b2o$2b2o11bo2bo$bobo11bo$bo14b3o$2o5$11b2o6b2o$12bo6bo$9b3o8b3o$9bo12bo!' },
  { period: 38, name: 'Raucci\'s p38', who: 'David Raucci, 2022', rle: '2b3o30b3o2$o5bo2b2o18b2o2bo5bo$o4b2o4bo16bo4b2o4bo$o11bo14bo11bo$11b2o14b2o3$5b2o26b2o$5bo28bo$6b3o22b3o$8bo22bo!' },
  { period: 39, name: 'p39 traffic light hassler', who: 'Carson Cheng, 2022', rle: '19bo$o6bo9b3o$3o3bobo7bo$3bo12b2o$2b2o2bo2bo$2bob2obobo$3bo2bo2bo$6bob2o$8bo5bo$6bobo5b2o$6b2o6bo4$16bo6b2o$15b2o5bobo$16bo5bo$21b2obo$21bo2bo2bo$21bobob2obo$21bo2bo2b2o$13b2o12bo$14bo7bobo3b3o$11b3o9bo6bo$11bo!' },
  { period: 40, name: 'Beluchenko\'s p40', who: 'Nicolay Beluchenko, 2009', rle: '2o8b2o$2o7bo$12bo$8b2obo$8b2o5$7b2o$5bob2o$4bo$7bo7b2o$5b2o8b2o!' },
  { period: 41, name: 'p41 pi-heptomino hassler', who: 'Nico Brown, 2023', rle: '6b2o16bo$5bobo14b3o$b2o2bo10bo4bo3b2o$bobob2o7b3o3bob2o3bo$3bo9bo6bobob3o$3b4o6b2o4b2obobo$b2o3bo16bo$o2b3o22b2o$2obo4bo5bo13bobo$3bo4bo5bo6b2o6bo$3b2o3bo5bo6b2o$20bo$10b3o8b2o$6b2o13b2o$5bobo$5bo$4b2o$49b2o$49bo$47bobo$32b2o13b2o$32b2o8b3o$34bo$32b2o6bo5bo3b2o$25bo6b2o6bo5bo4bo$24bobo13bo5bo4bob2o$25b2o22b3o2bo$31bo16bo3b2o$30bobob2o4b2o6b4o$28b3obobo6bo9bo$27bo3b2obo3b3o7b2obobo$28b2o3bo4bo10bo2b2o$30b3o14bobo$30bo16b2o!' },
  { period: 42, name: 'p42 wing/HF hassler', who: 'Carson Cheng, 2022', rle: '5b2o9b2o$b2obo11bobo$b2o2bo2bo8bo$6bobo$7bo2$6b2o$6b2o$2o14b3o$bo14bobo$bobo12bo2bo$2b2o3bo9bobo$6bobo9bo3b2o$6bo2bo12bobo$7bobo14bo$7b3o14b2o$18b2o$18b2o2$18bo$17bobo$8bo8bo2bo2b2o$7bobo11bob2o$8b2o9b2o!' },
  { period: 43, name: 'p43 R-pentomino hassler', who: 'Nico Brown, 2023', rle: '17b2o$17b2o5b2o$24bo$22bobo4b2o$22b2o4bobo$10b2o16bo$10b2o14b3o$25bo3b2o$4bo16bo3b4o2bo$3bobo13b2ob2o5bobo$3bobo13bo2bo2b2ob2ob2o$2b2ob2o13b2o3bo6bo$o6bo3b2o13b2ob2o$2ob2ob2o2bo2bo13bobo$bobo5b2ob2o13bobo$bo2b4o3bo16bo$2b2o3bo$4b3o14b2o$4bo16b2o$2bobo4b2o$2b2o4bobo$8bo$7b2o5b2o$14b2o!' },
];

/** Small patterns that never stop growing. */
export const GROWERS = [
  { id: 'ten', name: 'Ten cells', who: 'Paul Callahan, 1997', rle: '6bo$4bob2o$4bobo$4bo$2bo$obo!' },
  { id: 'five', name: 'Five by five', who: 'Paul Callahan, 1997', rle: '3obo$o$3b2o$b2obo$obobo!' },
  { id: 'row', name: 'One row of 39', who: 'Paul Callahan, 1998', rle: '8ob5o3b3o6b7ob5o!' },
  /** Quadratic growth: the smallest known by number of cells when its finder announced it. */
  { id: 'twenty', name: 'Twenty cells', who: 'dani, 2022', rle: '94bo$92bobo$94b2o6$88b3o11$96bo$95b2o8$3bob2o$2bo3bo$bo$bo$obo!' },
] as const;
