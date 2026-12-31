Lang.more('en', {
  chapters: ['Beginner Village'],
  floors: [
    ['Village Signpost', '"Welcome to Beginner Village." Thanks. I am in a hurry.'], ['Chicken Farm', 'I never touched your chickens. Not today, anyway.'], ['Training Yard', 'Even the scarecrows have their hands up. Smart.'], ['Potion Shop', 'Triple price for a potion? You saw the horns, did you?'],
    ['Blacksmith', 'Ten gold for a wooden sword? And they call me the villain.'], ['Tutorial Area', '"Press A to attack." Are you teaching ME?'], ["Chief's Doorstep", 'The whole queue is here to complain that he never stops talking.'], ['Village Hall', 'I only asked about a key. You can skip the first three hundred years.'],
  ],
  heroes: { h8: ['Village Chief', 'Long Story', 'Sit down, youngster. Let me start from the beginning.'] },
  foes: {
    villager: ['Villager', '"Lovely weather today." Says it three thousand times a day, even in a flood. The pitchfork is a prop. Please do not remove it.'],
    chicken: ['Chicken', 'After years of being hit by bored adventurers, they finally noticed how many of them there are. Hit one and the whole village flock remembers your face.'],
  },
  lore: { h8: 'Had one line for forty years, and adventurers clicked through it every time. Today he finally got a second line, and he cannot stop.' },
  scenes: {
    st_7: ['Part Two: Locked Out', 'The Demon King popped downstairs to collect his takeaway chicken. Behind him, the door closed politely. Seven locks, all in perfect working order.', 'Six heroes were inside, snoring. Only the Hot-Blooded Hero had followed him out, hoping for a fight.', '"The spare key... Three hundred years ago, I think I left it in Beginner Village."'],
    st_8: ['Lost and Found', 'The chief opened the lost property book and turned pages for an hour. He fell asleep twice.', '"Here it is. One black key. The label says: Demon King\'s, do not touch. We sent it to the Adventurers\' Guild last month."', 'The Demon King asked if the guild was far. Not far, said the chief. But you will need to take a number.'],
    dr_1: ['Slime Day', 'That night the Demon King ate a whole roast chicken right before bed. He did not sleep well.', 'In his dream he called for a dragon. What came out was a slime. A very big slime.', '"...Fine. At least it was half price."'],
  },
  dreams: { d1: ['Slime Day', 'Monsters cost half, but may turn into slimes on the way out. The pricier the monster, the bigger the slime, and it splits in two when beaten. Adventurers can catch it too.', ['Why is everyone green?', 'The rats are slimes too. Makes sense.', 'So that is what was dripping from the ceiling. Staff.', "Today's lunch: jelly. Don't ask what flavour.", 'The drain is blocked. The blockage just waved at me.', 'Did the slime go mouldy, or did the mould go slimy?', "The gate won't open. It is too squishy to push.", 'Hero, you are standing on my colleague.']] },
  ui: { help: 'Call a Tenant', helpTip: 'The Hot-Blooded Hero fights for you for a while', helpIn: 'A fight? Count me in!', helpOut: 'Dinner time, bye!', blob: 'Slimed!', cluck: 'BAWK!!', dream: 'Dream', wake: 'Wake up', dreamCh: n => `Dream ${n}`, dreamer: n => 'Dreaming ' + n, dreamLock: 'Seen in a dream' },
});
