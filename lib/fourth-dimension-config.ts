import type { LessonInfo } from './lesson-navigation';

export interface Chapter extends LessonInfo {
  intro: string;
  experiments: { name: string; kind: string; task: string; explanation: string }[];
}

export const FOURTH_DIMENSION_PAGES: Chapter[] = [
  {
    slug: 'dimensions',
    title: 'What Is a Dimension?',
    shortTitle: 'Dimensions',
    description: 'Count independent directions by building a square, a cube and a tesseract from pairs of copies.',
    demoCount: 3,
    intro:
      'Imagine giving directions to a friend on a straight road. One signed distance tells them where to stop. Add a second road at right angles and suddenly one number leaves a whole line of possible destinations. Dimension counts how many independent coordinates you need to remove that ambiguity.',
    experiments: [
      {
        name: 'Square',
        kind: 'square',
        task: 'Start with a line segment. Move a copy sideways and join corresponding ends. How many corners did you gain?',
        explanation:
          'You now have two choices for each of two coordinates. Their four combinations give four corners. The new direction was independent because no amount of travel along the original line could reach the copy.',
      },
      {
        name: 'Cube',
        kind: 'cube',
        task: 'Turn the square into a cube. Drag the image to find two parallel squares and the four edges between them.',
        explanation:
          'Each old edge appears twice, and every old corner contributes a connecting edge. That gives twice four plus four, or twelve edges. Tilting your view changes their apparent lengths but preserves their connections.',
      },
      {
        name: 'Fourth axis',
        kind: 'box',
        task: 'Repeat the construction with two cubes. Follow the connectors from the corners of one cube to the other.',
        explanation:
          'The fourth coordinate distinguishes the copies. It has two possible values at a corner, so eight old corners become sixteen. The small cube only looks smaller because of the projection. Both copies have identical side lengths.',
      },
    ],
  },
  {
    slug: 'flatland',
    title: 'Flatland and Cross Sections',
    shortTitle: 'Flatland',
    description:
      'See a sphere through the eyes of a flat observer, then repeat the experiment one dimension higher.',
    demoCount: 3,
    intro:
      'Imagine living on a sheet of paper with no way to look above or below it. A ball passes through the sheet. The only part of its surface that you could touch would be a circle. Its changing size is a clue to a direction outside your world.',
    experiments: [
      {
        name: 'Circle',
        kind: 'flat',
        task: 'Sweep the cutting plane from the bottom of the sphere to the top. Stop at the widest circle.',
        explanation:
          'The plane passes through the center halfway along its journey. A right triangle connects the radius of the ball, the distance to the plane and the radius of the visible circle. This is why the circle does not grow at a constant speed.',
      },
      {
        name: 'Two visitors',
        kind: 'pair',
        task: 'Move the plane through two displaced spheres. Watch for the instant that a second circle appears.',
        explanation:
          'A flat observer might describe a new object arriving from nowhere. From outside the plane the explanation is ordinary. The second sphere has just reached the sheet. Its center is at a different height from the first.',
      },
      {
        name: 'Our turn',
        kind: 'sphere',
        task: 'Now imagine our space as the sheet. Sweep a three-dimensional slice through a four-dimensional sphere.',
        explanation:
          'The visible surface is an ordinary sphere. Once again it grows from a point, reaches its greatest size and contracts. The same right triangle works because the extra coordinate is perpendicular to all the directions inside our space.',
      },
    ],
  },
  {
    slug: 'projections',
    title: 'How to See a 4D Shape',
    shortTitle: 'Projections',
    description: 'Compare orthographic, perspective and stereographic views of the same sixteen vertices.',
    demoCount: 3,
    intro:
      'Every drawing of a four dimensional object leaves information out. Even the image on this screen involves two choices. First we send points from four dimensions into three. Then we look at that three dimensional model from a particular direction. Changing one choice at a time helps separate their effects.',
    experiments: [
      {
        name: 'Parallel',
        kind: 'parallel',
        task: 'Look straight along the fourth direction. Count the visible corners, then turn the XW control slightly.',
        explanation:
          'Orthographic projection simply forgets the last coordinate. Vertices that differ only in that coordinate land on top of one another. A small rotation separates them. Neither the original vertices nor their connections disappeared.',
      },
      {
        name: 'Perspective',
        kind: 'box',
        task: 'Compare the front and back cubes. Move the XW angle through half a turn and watch their sizes exchange.',
        explanation:
          'A viewpoint at fourth coordinate two sends rays through the vertices toward the central space. Points closer to that viewpoint look larger. The scale factor is two divided by two minus the fourth coordinate.',
      },
      {
        name: 'Stereographic',
        kind: 'stereo',
        task: 'Choose the spherical view and move a vertex toward the projection pole. Compare the relative lengths of its edges.',
        explanation:
          'The vertices lie on a unit hypersphere. Rays now start at its north pole. The scale involves one minus the fourth coordinate, so nearby points can fly far away. The display fits the picture and joins projected vertices with straight chords.',
      },
    ],
  },
  {
    slug: 'tesseract',
    title: 'The Interactive Tesseract',
    shortTitle: 'Tesseract',
    description:
      'Rotate a 4D cube, isolate its eight cubic cells and trace the edges that join two opposite cubes.',
    demoCount: 4,
    intro:
      'A square bounds a piece of a plane. A cube is bounded by six squares. The next step is a solid bounded by eight ordinary cubes. You can find all eight without imagining a new direction at once. The trick is to hold one coordinate fixed and let the other three vary.',
    experiments: [
      {
        name: 'Whole',
        kind: 'box',
        task: 'Start with the two nested cubes. Drag to orbit the model, then turn the fourth axis sliders to move the cubes through each other.',
        explanation:
          'At each corner four edges meet, one for every coordinate that can change sign. Sixteen corners times four counts each edge twice. That leaves thirty two edges, no matter how many seem to cross on screen.',
      },
      {
        name: 'Cells',
        kind: 'cell',
        task: 'Select a coordinate and a sign to isolate one cubic cell. Compare opposite signs, then change the coordinate.',
        explanation:
          'Each of four coordinates offers two choices of fixed sign, giving eight cells. Two cells on different axes share a square because two coordinates stay free. Opposite cells on the same axis never meet.',
      },
      {
        name: 'Bridges',
        kind: 'bridges',
        task: 'Remove the edges inside both cubes. Turn the model to follow the eight remaining connectors.',
        explanation:
          'Each connector joins two corners that agree in their first three coordinates. Pick any edge of the original cube and its matching partner. Together with two connectors they bound one of the twelve squares that bridge the copies.',
      },
      {
        name: 'Corner',
        kind: 'corner',
        task: 'Highlight the edges incident to one vertex. Try to make all four point in visibly different directions.',
        explanation:
          'Those four directions are mutually perpendicular before projection. Three dimensional space has room for at most three such directions. The drawing must sacrifice some angles, even though the original tesseract is perfectly regular.',
      },
    ],
  },
  {
    slug: '4d-rotation',
    title: 'Rotating in Four Dimensions',
    shortTitle: '4D Rotation',
    description: 'Try all six coordinate planes and compare simple rotations with two simultaneous turns.',
    demoCount: 3,
    intro:
      'A door turns around a hinge. In three dimensions that makes an axis a convenient description of rotation. Instead look at the plane swept out by the handle. Choosing two directions for that plane works in any dimension, including spaces where a single axis can no longer describe the motion.',
    experiments: [
      {
        name: 'Simple turn',
        kind: 'simple',
        task: 'Turn XW through a quarter turn while leaving the other angles at zero. Watch one cube become a side cell.',
        explanation:
          'The first and fourth coordinates trade places up to a sign. The other two coordinates remain unchanged. In fact an entire plane through the origin stays fixed, where both moving coordinates are zero.',
      },
      {
        name: 'Double turn',
        kind: 'double',
        task: 'Start the paired motion and watch one plane turn twice as fast as the other. Pause at a quarter cycle.',
        explanation:
          'The two turns act on disjoint pairs of coordinates. They commute because neither one changes the numbers used by the other. When both angles are nonzero modulo a full turn, only the origin stays fixed.',
      },
      {
        name: 'Order matters',
        kind: 'order',
        task: 'Set two overlapping rotations and reverse their order. Compare where the highlighted corner lands.',
        explanation:
          'Both planes include the same coordinate. The second turn therefore acts on a number that the first turn has changed. This is why swapping their order can change the result, even though both individual angles remain identical.',
      },
    ],
  },
  {
    slug: 'slicing',
    title: 'Slicing a Tesseract',
    shortTitle: '4D Slices',
    description: 'Move a cutting space through a tesseract to reveal cubes, tetrahedra and an octahedron.',
    demoCount: 4,
    intro:
      'A projection keeps every vertex and moves it into a smaller space. A slice keeps only points already in the cutting space. Here we set the fourth coordinate to a chosen height and find where the edges intersect that level. Each square face can contribute a line segment to the result.',
    experiments: [
      {
        name: 'Face first',
        kind: 'slice',
        task: 'Slide through an untilted tesseract. Watch the vertex count as the plane passes the two outer faces.',
        explanation:
          'Between the two boundary levels the same three coordinates can vary freely. The result is a cube of constant size. Once the cut passes beyond the outermost face, the section is empty.',
      },
      {
        name: 'Corner first',
        kind: 'tip',
        task: 'Begin near the top corner and move slowly toward the center. Count how many edges first meet the cutting space.',
        explanation:
          'Four edges leave a corner of the tesseract. The cut meets each of them once. The four intersection points form a tetrahedron. With the chosen symmetric tilt its triangular faces are equilateral.',
      },
      {
        name: 'Center',
        kind: 'middle',
        task: 'Cut exactly through the center with a long diagonal vertical. Count the vertices and compare the result with the previous section.',
        explanation:
          'A central vertex of this slice has two positive and two negative coordinates in the original frame. There are six ways to choose the positive pair. These six points are the vertices of a regular octahedron.',
      },
      {
        name: 'Off center',
        kind: 'truncated',
        task: 'Move halfway between the center and the first change in shape. Can you identify the small triangular faces?',
        explanation:
          'The cut now meets twelve edges. Four triangular faces and four hexagonal faces bound the section. As you approach the center, pairs of vertices merge and the hexagons lose three of their sides.',
      },
    ],
  },
  {
    slug: 'hypersphere',
    title: 'The Hypersphere',
    shortTitle: 'Hypersphere',
    description: 'Explore spherical slices, great circles and a torus embedded in the unit 3-sphere.',
    demoCount: 3,
    intro:
      'A circle is the set of points one unit from the origin in a plane. Write down the same distance rule with four coordinates. You have defined the three sphere. The name counts the independent directions along its surface. One equation ties together the four coordinates of the surrounding space.',
    experiments: [
      {
        name: 'Latitude',
        kind: 'sphere',
        task: 'Choose a fourth coordinate of six tenths. Predict the radius of the visible sphere before reading the measurement.',
        explanation:
          'The squares of all four coordinates sum to one. The last coordinate contributes thirty six hundredths. That leaves sixty four hundredths for the other three, so the visible radius is eight tenths. The same calculation works at every height.',
      },
      {
        name: 'Great circles',
        kind: 'great',
        task: 'Follow two circles in perpendicular coordinate planes. Turn the model until their projected crossings move apart.',
        explanation:
          'Each circle lies on the same unit hypersphere. Their planes meet only at the origin, and the origin lies on neither circle. A crossing in a flat picture does not imply that the original curves intersect.',
      },
      {
        name: 'Clifford torus',
        kind: 'torus',
        task: 'Vary how much of the squared radius goes into the first pair of coordinates. Watch the two families of circles change.',
        explanation:
          'The remaining share goes into the second pair. Each angle is free to turn independently. Together they describe a torus inside the hypersphere. At equal shares the two families of circles have exactly the same radius.',
      },
    ],
  },
  {
    slug: 'regular-polytopes',
    title: 'The Six Regular 4D Polytopes',
    shortTitle: 'Regular Polytopes',
    description: 'Compare the edge graphs of all six convex regular 4-polytopes, from the 5-cell to the 600-cell.',
    demoCount: 6,
    intro:
      'Regular solids in three dimensions have identical regular polygon faces arranged in the same way at every corner. Lift that idea one dimension. Now the boundary pieces are regular solids called cells. The name of each object below counts its cells. It does not tell you how many corners it has.',
    experiments: [
      {
        name: '5-cell',
        kind: 's0',
        task: 'Choose a corner and follow its four edges. Can you find any two vertices that are not connected?',
        explanation:
          'Every pair is connected. Five points therefore give ten edges. Leaving out any one point produces a tetrahedral cell, so there are five such cells.',
      },
      {
        name: '8-cell',
        kind: 's1',
        task: 'Compare this view with the familiar nested cubes. Try to recognize a square face as you turn it.',
        explanation:
          'This is the tesseract again. Each of its eight cells is a cube. Three cubes meet along an edge, a fact hidden by the crossings in the projection.',
      },
      {
        name: '16-cell',
        kind: 's2',
        task: 'Find four opposite pairs of points. Check how many neighbors a single vertex has.',
        explanation:
          'Each point connects to every other point except its opposite. The eight corners represent the centers of the eight cubic cells of a tesseract. This reversal of corners and cells is called duality.',
      },
      {
        name: '24-cell',
        kind: 's3',
        task: 'Count the vertices and compare that number with the number of octahedral cells.',
        explanation:
          'Both numbers are twenty four. Taking the dual gives another copy of the same shape. There is no counterpart with this particular arrangement of cells in any other dimension.',
      },
      {
        name: '120-cell',
        kind: 's4',
        task: 'Turn the model slowly and look for pentagonal circuits among the six hundred vertices.',
        explanation:
          'One hundred and twenty dodecahedra form the boundary. Each vertex has only four immediate neighbors despite the density of the image. Counting each edge twice gives twelve hundred edges.',
      },
      {
        name: '600-cell',
        kind: 's5',
        task: 'Compare this object with the previous one. Which has fewer vertices, and which has more edges?',
        explanation:
          'The two are dual. The six hundred tetrahedral cells here correspond to the six hundred corners of the other shape. Twelve edges meet at each of the one hundred and twenty vertices.',
      },
    ],
  },
  {
    slug: 'quaternions',
    title: 'Quaternions and Double Rotations',
    shortTitle: 'Quaternions',
    description:
      'Compare left and right multiplication by a unit quaternion and combine them to recover a familiar 3D rotation.',
    demoCount: 3,
    intro:
      'Think of a quaternion as four real numbers, the first a scalar and the other three the components of a vector. Use the coordinate order X, Y, Z, W for those four numbers. Multiplying by a unit quaternion preserves length, so it can move the corners of a tesseract without stretching its edges.',
    experiments: [
      {
        name: 'Left',
        kind: 'left',
        task: 'Turn the angle for left multiplication by cosine plus i times sine. Compare the two plane angles.',
        explanation:
          'The scalar and first imaginary coordinate rotate together. The other pair rotates by the same angle, because i times j equals k. Every unit vector moves through the same angular distance. This is an isoclinic rotation.',
      },
      {
        name: 'Right',
        kind: 'right',
        task: 'Switch to multiplication on the right and repeat the same angle. Which plane changes direction?',
        explanation:
          'The first pair moves as before. The second pair turns the other way because j times i equals negative k. The difference gives a geometric picture of why multiplication order matters for quaternions.',
      },
      {
        name: 'Conjugate',
        kind: 'conjugate',
        task: 'Multiply on the left and then on the right by the inverse. Set the angle to forty five degrees.',
        explanation:
          'The two turns cancel in the first plane and add in the second. The scalar stays fixed and the vector part rotates through ninety degrees about its first axis. This doubling explains the half angle in quaternion rotations.',
      },
    ],
  },
  {
    slug: 'knots',
    title: 'Can a Knot Escape in 4D?',
    shortTitle: 'Knots in 4D',
    description: 'Lift a trefoil into a fourth direction, separate its strands and deform it into a circle.',
    demoCount: 3,
    intro:
      'Imagine two people walking along lines that cross on a map. A bridge lets one pass over the other. Now imagine two strands that would collide in ordinary space. Giving them different fourth coordinates plays the role of the bridge. We can make that idea precise with a continuously changing closed curve.',
    experiments: [
      {
        name: 'Trefoil',
        kind: 'trefoil',
        task: 'Rotate the trefoil and look for apparent crossings. Compare what you see from above and from the side.',
        explanation:
          'The familiar three lobes come from a curve winding twice around a torus while turning three times around its tube. Different points can have the same screen position while remaining separated in depth.',
      },
      {
        name: 'Lift',
        kind: 'lift',
        task: 'Increase the deformation parameter. Turn the XW angle to reveal the new coordinate and inspect the middle of the motion.',
        explanation:
          'The horizontal coordinates still wind twice around the center. Only points half a turn apart could possibly coincide. Their fourth coordinates have opposite signs, except at two positions where their distances from the center are different. That keeps the strands apart throughout the motion.',
      },
      {
        name: 'Circle',
        kind: 'unknot',
        task: 'Finish the deformation. Turn the XW angle down to zero to see the final circle flatten into a line, then turn it back.',
        explanation:
          'The last two coordinates now carry a simple circle. During the transition the fourth coordinate was available to separate strands. This experiment concerns knotted curves. Knotted surfaces in four dimensions pose a different problem.',
      },
    ],
  },
  {
    slug: 'maze',
    title: 'A Four-Dimensional Maze',
    shortTitle: '4D Maze',
    description:
      'Navigate the sixteen rooms of a tesseract using four independent directions and a map of open passages.',
    demoCount: 3,
    intro:
      'Each room has an address of four binary digits. A move flips exactly one digit. The first three moves stay inside an ordinary cube. The fourth takes you to the corresponding room in the other cube. You can navigate by comparing addresses even when several passages overlap in the picture.',
    experiments: [
      {
        name: 'Open grid',
        kind: 'open',
        task: 'Reach the gold room from the origin. Try to do it in four moves without touching the same direction twice.',
        explanation:
          'The target differs from the start in every coordinate. A move can correct only one difference. Four moves are therefore necessary and sufficient when all passages are open. Any order works.',
      },
      {
        name: 'Locked doors',
        kind: 'maze',
        task: 'Try the same route with some doors sealed. Find the bridge into the other cube and work backward from the goal.',
        explanation:
          'A line on the map is an available passage. A geometric neighbor need not be accessible. Sometimes you must undo a correct digit in order to reach the only room with an open door in the direction you need.',
      },
      {
        name: 'Long way',
        kind: 'path',
        task: 'Follow a single corridor through all sixteen rooms. Watch the address change by one bit at every step.',
        explanation:
          'The corridor follows a reflected binary Gray code. Copy a shorter list, reverse the copy and change its leading bit. The join changes only that bit. This produces a route that visits every room exactly once.',
      },
    ],
  },
  {
    slug: 'higher-dimensions',
    title: 'Beyond the Fourth Dimension',
    shortTitle: 'Higher Dimensions',
    description:
      'Build hypercubes up to eight dimensions, count their edges and measure how volume concentrates near the boundary.',
    demoCount: 3,
    intro:
      'An extra coordinate doubles the corners of a cube. A fifth doubles them again. The pictures become hard to read long before the arithmetic becomes difficult. We can keep track of the construction with binary addresses. Each digit tells us which of the two copies contains a particular corner.',
    experiments: [
      {
        name: 'Five dimensions',
        kind: 'five',
        task: 'Count the corners of a five dimensional cube and compare its edge count with twice that of a tesseract.',
        explanation:
          'The two copies already contribute sixty four edges. Sixteen new connectors bring the total to eighty. Here the extra directions are folded into four display coordinates before projection, so distances in the drawing are distorted.',
      },
      {
        name: 'Eight dimensions',
        kind: 'eight',
        task: 'Increase the dimension to eight and count the neighbors of a single vertex using the binary address rule.',
        explanation:
          'Each of eight digits can flip independently. Two hundred and fifty six vertices each have eight neighbors. Dividing by two avoids counting both directions and gives one thousand and twenty four edges.',
      },
      {
        name: 'Boundary layer',
        kind: 'shell',
        task: 'Remove a layer five percent of the side length from every face. Compare the volume left inside in two and eight dimensions.',
        explanation:
          'The inner cube retains ninety percent of each side. Multiply that factor once per dimension. The square keeps eighty one percent of its area, but the eight dimensional cube keeps less than half its volume.',
      },
    ],
  },
];
