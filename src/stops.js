// The noodle's other jobs. Copy, colours and layout only; what happens in each
// one lives in world/poses.js (the noodle) and world/acts.js (everything else).
//   kind  split = scene right, flip = scene left, wide = full bleed, poster = centred
//   asp   width / height of the scene box, which is always 10 units wide
//   ends  the side of the screen each end of the noodle leaves by
//   over  how far a wide scene spills past the edges of a phone
//   bg    [first lap, second lap]
export const TONES = {
  ice: ['#cfe3f2', '#14261f'], yolk: ['#ffb800', '#14261f'], nori: ['#14261f', '#fff6dc'], chilli: ['#d92e17', '#fff9ec'],
  pink: ['#ffb3c7', '#14261f'], leaf: ['#7cc47f', '#14261f'], blue: ['#24507a', '#fff6dc'], cream: ['#fff0c9', '#14261f'],
};
const S = (id, kind, asp, bg, title, line, o = {}) => ({
  id, kind, asp, bg, title, line, over: 1.7, ends: { split: 'RR', flip: 'LL' }[kind] || 'LR', ...o,
});

const A = [
  S('laundry', 'wide', 2.2, ['ice', 'pink'], 'Does laundry', 'We live under a laundromat. It was only a matter of time.'),
  S('phone', 'split', 1.05, ['pink', 'yolk'], 'Takes calls', 'Mostly wrong numbers. It has never hung up on anyone.'),
  S('skip', 'wide', 2, ['leaf', 'ice'], 'Keeps fit', 'Three hundred skips before lunch. The egg stopped counting.'),
  S('snake', 'flip', 0.95, ['cream', 'leaf'], 'Easily charmed', 'Two notes on the flute and it’s up.'),
  S('coaster', 'wide', 1.95, ['blue', 'chilli'], 'Fun at weekends', 'You must be this hungry to ride.'),
];
const B = [
  S('pulse', 'wide', 3, ['nori', 'blue'], 'Still alive', 'We check every hour. It finds this insulting.', { over: 1.5 }),
  S('shoe', 'split', 1, ['leaf', 'cream'], 'Good with laces', 'Double knot. It has never once tripped.', { tilt: [0.32, -0.55] }),
  S('loch', 'wide', 2.1, ['cream', 'yolk'], 'Big in Scotland', 'There’s one blurry photo. We’re told it was waving.'),
  S('tree', 'flip', 0.86, ['chilli', 'nori'], 'Does Christmas', 'Untangled once, in 1987. We don’t discuss it.'),
  S('planet', 'poster', 1.25, ['nori', 'blue'], 'Went to space', 'Eleven orbits without a snack. It was the snack.', { over: 1.38 }),
  S('clef', 'split', 0.95, ['yolk', 'pink'], 'Can hold a note', 'Perfect pitch. Terrible posture.'),
  S('bridge', 'wide', 2.1, ['pink', 'ice'], 'Holds up traffic', 'Rated for forty tonnes, or one large family.'),
];
const C = [
  S('boxing', 'wide', 1.75, ['yolk', 'leaf'], 'Fights clean', 'Chilli in the red corner. Egg in the soft corner.', { tilt: [0.3, 0.12], over: 1.45 }),
  S('bean', 'flip', 0.8, ['ice', 'yolk'], 'Grows on you', 'Water twice a week. Stand well back.'),
  S('spy', 'poster', 1.12, ['chilli', 'pink'], 'Works undercover', 'Nobody at the bar suspects a thing.', { over: 1.15 }),
  S('spring', 'split', 0.95, ['cream', 'ice'], 'Bounces back', 'Trod on in 2009. Thanked them for it.'),
  S('metro', 'wide', 2.2, ['leaf', 'cream'], 'Runs on time', 'Good service on all lines. There is one line.'),
  S('mummy', 'flip', 0.95, ['blue', 'nori'], 'Older than it looks', 'They dug it up still warm. The pharaoh wanted seconds.'),
  S('more', 'wide', 1.9, ['pink', 'chilli'], 'more', 'It learned to write. It learned one word.', { over: 1.02 }),
];
const D = [
  S('hammock', 'wide', 2, ['yolk', 'pink'], 'Takes long lunches', 'Back at three. Possibly Thursday.'),
  S('fishing', 'flip', 0.85, ['blue', 'leaf'], 'Gone fishing', 'Caught nothing. Lovely day.'),
  S('city', 'wide', 1.95, ['pink', 'nori'], 'Saw the city', 'The city saw it first.'),
  S('helter', 'split', 0.86, ['ice', 'yolk'], 'Open on Sundays', 'Children go free. Eggs go at their own risk.'),
  S('hypno', 'poster', 1.2, ['nori', 'chilli'], 'You want ramen', 'Look at the middle. Breathe out. Extra egg.', { over: 1.1 }),
  S('kite', 'flip', 0.95, ['leaf', 'ice'], 'Likes the wind', 'It took the cat out for some air.'),
  S('heart', 'wide', 2, ['ice', 'yolk'], 'Hopeless romantic', 'It wrote this for the chashu. The chashu hasn’t replied.'),
  S('dna', 'split', 0.9, ['chilli', 'blue'], 'Runs in the family', 'The mother was a noodle. The father was this noodle.'),
  S('storm', 'poster', 1.2, ['cream', 'nori'], 'Has bad days', 'Stay indoors. Bring a bowl.', { over: 1.2 }),
  S('stairs', 'wide', 1.8, ['leaf', 'pink'], 'Skips the lift', 'Forty floors. It likes the view on the way down.'),
  S('wires', 'wide', 2.3, ['blue', 'yolk'], 'Popular with birds', 'Give it a tug and see who leaves.'),
  S('lasso', 'poster', 1.18, ['yolk', 'leaf'], 'Did one western', 'Played the rope. Stole every scene.', { over: 1.25 }),
  S('hat', 'split', 0.95, ['pink', 'cream'], 'Full of tricks', 'Ask the rabbit. The rabbit is a cat.'),
  S('knot', 'poster', 1.25, ['nori', 'chilli'], 'Overthinks it', 'Some nights it ties itself up over nothing.', { over: 1.1 }),
  S('rope', 'wide', 2.1, ['ice', 'leaf'], 'Never looks down', 'The cat asked for a net. There is no net.'),
];
export const GROUPS = { A, B, C, D };
export const STOPS = [...A, ...B, ...C, ...D];
// Page order, first to last. Everything that counts or routes reads this list.
export const ORDER = ['hero', 'manifesto', ...A.map((s) => s.id), 'toppings', ...B.map((s) => s.id), 'menu', ...C.map((s) => s.id), 'chef', ...D.map((s) => s.id), 'visit'];
