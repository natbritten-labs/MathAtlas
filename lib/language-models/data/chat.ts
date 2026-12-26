/**
 * Twenty-four short conversations, written for this module in the plain style of the story model's books, for the
 * fine-tuning demo; and three requests held back to test it.
 */
export interface Exchange {
  user: string;
  assistant: string;
}

export const CHAT_TRAIN: readonly Exchange[] = [
  { user: 'Tell me a story about a fox.', assistant: 'Once upon a time a hungry fox found a bunch of grapes. He jumped and jumped, but he could not reach them, so he went away.' },
  { user: 'Tell me a story about a king.', assistant: 'Once upon a time there was a king who loved gold. He had so much of it that he forgot to love his daughter, and he was sorry.' },
  { user: 'Tell me a story about a mouse.', assistant: 'Once upon a time a little mouse lived in a mill. Every night she ate the corn, and every morning the miller wondered where it had gone.' },
  { user: 'Tell me a story about a giant.', assistant: 'Once upon a time a giant lived on a mountain. He was lonely, until a boy climbed up to see him, and they became friends.' },
  { user: 'Tell me a story about a ship.', assistant: 'Once upon a time a little ship sailed out to sea. A storm came, but the ship was brave, and at last it came home safe.' },
  { user: 'Tell me a story about a witch.', assistant: 'Once upon a time an old witch lived in the wood. She was not wicked at all; she only wanted someone to share her soup.' },
  { user: 'What does a cow say?', assistant: 'A cow says moo.' },
  { user: 'What does a dog say?', assistant: 'A dog says woof.' },
  { user: 'What does a cat say?', assistant: 'A cat says miaow.' },
  { user: 'What does a duck say?', assistant: 'A duck says quack.' },
  { user: 'What colour is the grass?', assistant: 'The grass is green.' },
  { user: 'What colour is the sea?', assistant: 'The sea is blue.' },
  { user: 'What colour is snow?', assistant: 'Snow is white.' },
  { user: 'What colour is a crow?', assistant: 'A crow is black.' },
  { user: 'Name three animals.', assistant: 'A horse, a sheep and a goat.' },
  { user: 'Name three colours.', assistant: 'Red, yellow and blue.' },
  { user: 'Name three trees.', assistant: 'An oak, an ash and a beech.' },
  { user: 'Say hello.', assistant: 'Hello! How can I help you?' },
  { user: 'Say goodbye.', assistant: 'Goodbye, and good luck!' },
  { user: 'Thank you.', assistant: 'You are welcome.' },
  { user: 'Where does a bird live?', assistant: 'A bird lives in a nest.' },
  { user: 'Where does a fish live?', assistant: 'A fish lives in the water.' },
  { user: 'Where does a king live?', assistant: 'A king lives in a castle.' },
  { user: 'Where does a bee live?', assistant: 'A bee lives in a hive.' },
];

export const CHAT_TEST: readonly string[] = ['Tell me a story about a bear.', 'What does a horse say?', 'Name three birds.', 'Where does a rabbit live?'];

/** The plain template both the demo and the fine-tuning use: no special tokens, so the story model can read it. */
export function chatText(user: string, assistant?: string): string {
  return `User: ${user}\nAssistant:${assistant === undefined ? '' : ` ${assistant}\n`}`;
}
