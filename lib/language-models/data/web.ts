/**
 * Sixteen invented web pages, written for this module, of the kinds a crawl of the web returns: prose, menus, spam,
 * lists, code, near-copies and machine-made filler. Every name and product in them is made up.
 */
export interface WebPage {
  id: string;
  kind: string;
  text: string;
}

export const WEB_PAGES: readonly WebPage[] = [
  {
    id: 'garden',
    kind: 'a blog post',
    text: 'Last spring I finally dug the vegetable bed behind the shed. The soil was heavy clay, so I mixed in two barrows of leaf mould before planting. By June the beans had climbed the canes and the lettuces were ready. Next year I will sow the carrots later, because the slugs ate most of the first row.',
  },
  {
    id: 'history',
    kind: 'an encyclopedia article',
    text: 'The canal was opened in 1794 to carry coal from the valley mines to the coast. Horses towed the boats along a path beside the water. When the railway arrived fifty years later, traffic fell quickly, and by 1900 most of the locks had been abandoned. Volunteers restored the eastern section in the 1980s.',
  },
  {
    id: 'history-copy',
    kind: 'the same article, copied to another site',
    text: 'The canal was opened in 1794 to carry coal from the valley mines to the coast. Horses towed the boats along a path beside the water. When the railway arrived fifty years later, traffic fell quickly, and by 1900 most of the locks had been abandoned. Volunteers restored the eastern section in the 1980s.',
  },
  {
    id: 'menu',
    kind: 'a navigation menu',
    text: 'Home\nAbout us\nProducts\nProducts\nContact\nLog in\nSign up\nPrivacy\nTerms\nHome\nAbout us\nCareers',
  },
  {
    id: 'spam',
    kind: 'keyword spam',
    text: 'cheap shoes cheap shoes best cheap shoes buy cheap shoes online cheap shoes sale cheap shoes cheap shoes discount cheap shoes free shipping cheap shoes cheap shoes',
  },
  {
    id: 'recipe',
    kind: 'a recipe',
    text: 'Melt the butter in a wide pan over a low heat. Add the onions and a pinch of salt, and cook them slowly for forty minutes, stirring now and then, until they are soft and golden. Stir in the flour, then the stock, a little at a time. Simmer for ten minutes and season to taste.',
  },
  {
    id: 'forum',
    kind: 'a forum reply',
    text: 'Did you try turning it off and on again? Mine did the same thing after the update. What fixed it for me was holding the side button for ten seconds until the light flashed twice. If that does not work, the shop replaced mine for free while it was under warranty.',
  },
  {
    id: 'code',
    kind: 'program code',
    text: 'def mean(xs):\n    if not xs:\n        return 0\n    total = 0\n    for x in xs:\n        total += x\n    return total / len(xs)\n\nprint(mean([3, 4, 8]))',
  },
  {
    id: 'table',
    kind: 'a table of numbers',
    text: '2019 | 4,120 | 3.2% | 118\n2020 | 3,877 | -5.9% | 121\n2021 | 4,301 | 10.9% | 125\n2022 | 4,455 | 3.6% | 131\n2023 | 4,610 | 3.5% | 134',
  },
  {
    id: 'cookie',
    kind: 'a cookie banner',
    text: 'We use cookies to improve your experience. By continuing to browse you accept our use of cookies. Accept all. Reject all. Manage preferences. Accept all.',
  },
  {
    id: 'poem',
    kind: 'a poem',
    text: 'The rain comes over the hill at noon,\nit fills the ruts, it shines the stones,\nand all the sheep stand still as moons\nwith water running through their bones.',
  },
  {
    id: 'filler',
    kind: 'machine-made filler',
    text: 'In today’s fast-paced world, it is important to consider the importance of considering important things. There are many things to consider. Considering things is important for many reasons. In conclusion, things are important, and it is important to consider them.',
  },
  {
    id: 'physics',
    kind: 'a technical explanation',
    text: 'A capacitor stores energy in the electric field between two plates. The charge it holds is proportional to the voltage across it, and the constant of proportionality is its capacitance, measured in farads. Doubling the area of the plates doubles the capacitance; doubling the gap between them halves it.',
  },
  {
    id: 'chat',
    kind: 'chat messages',
    text: 'omw\nok\nlol same\nr u coming tmrw\nidk maybe\nk\nlet me know\nwill do',
  },
  {
    id: 'story',
    kind: 'a short story',
    text: 'The old fisherman pulled his boat up the shingle and sat down to mend his nets. A gull landed on the prow and watched him with one yellow eye. “Nothing for you today,” he said, but he threw it the last of his bread all the same, and it carried the crust away over the grey water.',
  },
  {
    id: 'licence',
    kind: 'licence boilerplate',
    text: 'THE SOFTWARE IS PROVIDED AS IS, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED. IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY.',
  },
];
