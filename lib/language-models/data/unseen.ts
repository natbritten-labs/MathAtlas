/**
 * Passages from the three books held out of the story model's training (it never saw them), for measuring and for
 * the guessing game. Public domain; from Project Gutenberg eBooks #697 (George MacDonald, The Light Princess, 1864),
 * #902 (Oscar Wilde, The Happy Prince and Other Tales, 1888) and #2781 (Rudyard Kipling, Just So Stories, 1902),
 * retrieved 2026-12-25, normalised to the models' alphabet by scripts/train-language-model.py.
 */
export interface Passage {
  text: string;
  book: string;
  by: string;
}

export const UNSEEN: readonly Passage[] = [
  {
    "text": "He had fallen in love with her almost, already; for her anger made her more charming than any one else had ever beheld her; and, as far as he could see, which certainly was not far, she had not a single fault about her, except, of course, that she had not any gravity. No prince, however, would judge of a princess by weight. The loveliness of her foot he would hardly estimate by the depth of the impression it could make in mud.",
    "book": "The Light Princess",
    "by": "George MacDonald, 1864"
  },
  {
    "text": "\"Swallow, Swallow, little Swallow,\" said the Prince, \"far away across the city I see a young man in a garret. He is leaning over a desk covered with papers, and in a tumbler by his side there is a bunch of withered violets. His hair is brown and crisp, and his lips are red as a pomegranate, and he has large and dreamy eyes. He is trying to finish a play for the Director of the Theatre, but he is too cold to write any more. There is no fire in the grate, and hunger has made him faint.\"",
    "book": "The Happy Prince and Other Tales",
    "by": "Oscar Wilde, 1888"
  },
  {
    "text": "The poor children had now nowhere to play. They tried to play on the road, but the road was very dusty and full of hard stones, and they did not like it. They used to wander round the high wall when their lessons were over, and talk about the beautiful garden inside. \"How happy we were there,\" they said to each other.",
    "book": "The Happy Prince and Other Tales",
    "by": "Oscar Wilde, 1888"
  },
  {
    "text": "\"So little Hans worked away in his garden. During the spring, the summer, and the autumn he was very happy, but when the winter came, and he had no fruit or flowers to bring to the market, he suffered a good deal from cold and hunger, and often had to go to bed without any supper but a few dried pears or some hard nuts. In the winter, also, he was extremely lonely, as the Miller never came to see him then.",
    "book": "The Happy Prince and Other Tales",
    "by": "Oscar Wilde, 1888"
  },
  {
    "text": "After the banquet there was to be a Ball. The bride and bridegroom were to dance the Rose-dance together, and the King had promised to play the flute. He played very badly, but no one had ever dared to tell him so, because he was the King. Indeed, he knew only two airs, and was never quite certain which one he was playing; but it made no matter, for, whatever he did, everybody cried out, \"Charming! charming!\"",
    "book": "The Happy Prince and Other Tales",
    "by": "Oscar Wilde, 1888"
  },
  {
    "text": "'Then we can never be friends again,' said Wild Dog, and he trotted off to the Cave. But when he had gone a little way the Cat said to himself, 'All places are alike to me. Why should I not go too and see and look and come away at my own liking.' So he slipped after Wild Dog softly, very softly, and hid himself where he could hear everything.",
    "book": "Just So Stories",
    "by": "Rudyard Kipling, 1902"
  },
  {
    "text": "The only revenge the princess took upon her aunt was to tread pretty hard on her gouty toe the next time she saw her. But she was sorry for it the very next day, when she heard that the water had undermined her house, and that it had fallen in the night, burying her in its ruins; whence no one ever ventured to dig up her body. There she lies to this day.",
    "book": "The Light Princess",
    "by": "George MacDonald, 1864"
  },
  {
    "text": "\"Ah! I know nothing about the feelings of parents,\" said the Water-rat; \"I am not a family man. In fact, I have never been married, and I never intend to be. Love is all very well in its way, but friendship is much higher. Indeed, I know of nothing in the world that is either nobler or rarer than a devoted friendship.\"",
    "book": "The Happy Prince and Other Tales",
    "by": "Oscar Wilde, 1888"
  }
];
