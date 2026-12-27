// Every test build on the website, newest first. The page is made from this list,
// so a new build only needs a new entry at the TOP. Copy the last one and change it.
//
//   out       false = "not out yet", and the download buttons can't be pressed.
//             true  = people can download it.
//   date      the day it came out, e.g. "2 January 2027"
//   android   the link to the .apk and its size. Leave the link "" if there isn't one.
//   windows   the same, for the .zip
//   added     what's new. changed, fixed, known and try work the same way.
//             A list that's empty, or left out, isn't shown.

const BUILDS = [
  {
    name: "Casefiles Dullsville 0.1 public test 2",
    short: "Public test 2",
    out: true,
    date: "27 December 2026",
    android: { link: "https://github.com/gh0stfish/casefiles-dullsville-test-builds/releases/download/public-test-2/Casefiles-Dullsville-0.1-public-test-2.apk", size: "161 MB" },
    windows: { link: "https://github.com/gh0stfish/casefiles-dullsville-test-builds/releases/download/public-test-2/Casefiles-Dullsville-0.1-public-test-2.zip", size: "134 MB" },
    about: "The story carries on: missions 7 to 10 and the first part of mission 11. Your save from public test 1 still works, so press Continue to go on from where you were.",
    added: [
      "Chapter 1, missions 7 to 10, and mission 11 up to the clock tower door.",
      "Side missions. You can do them any time up to the end of Chapter 1, or leave them.",
      "What the town thinks of Todd. Helping people makes them easier to talk to.",
      "A notebook and an inventory.",
      "Three shops you can go into.",
      "Benches in town. Sit down and the time goes faster, until you stand up.",
      "The people in the story keep to a daily schedule.",
      "People in the street have a lot more to say, about where you are and what you've done."
    ],
    changed: [
      "Phones: tap the little map to open the big one. The Map button is gone.",
      "New door sounds."
    ],
    fixed: [
      "People don't get stuck in doors and at kerbs any more.",
      "Todd can't walk out of the town into the forest any more.",
      "If you wander off while you're following someone, they find their way again."
    ],
    known: [
      "Chapter 1 isn't finished. The story stops when the objective is \"Go to the clock tower tonight\". The side missions still work after that.",
      "Sitting on a bench is hard work for the phone or PC, so the picture may be less smooth until you stand up.",
      "It hasn't been tested on tablets, and mission 10 hasn't been tried with a gamepad or on a phone."
    ],
    try: [
      "Could you work out who you were looking for in mission 11? Was it too easy or too hard?",
      "Did a mission ever stop, or did you not know what to do next?",
      "Is it smooth in town, and on a bench? Say which phone or PC you have.",
      "How do the doors sound?"
    ]
  },
  {
    name: "Casefiles Dullsville 0.1 public test 1",
    short: "Public test 1",
    out: true,
    date: "26 December 2026",
    android: { link: "https://github.com/gh0stfish/casefiles-dullsville-test-builds/releases/download/public-test-1/Casefiles-Dullsville-0.1-public-test-1.apk", size: "157 MB" },
    windows: { link: "https://github.com/gh0stfish/casefiles-dullsville-test-builds/releases/download/public-test-1/Casefiles-Dullsville-0.1-public-test-1.zip", size: "131 MB" },
    about: "The first build anyone can play. It has the whole prologue and the start of Chapter 1.",
    added: [
      "The prologue: a day at the shop, the walk home, and Todd's flat.",
      "Chapter 1, missions 1 to 6: from the train to Dullsville, up to the first evening in town.",
      "The town of Dullsville, open to walk around between missions.",
      "A town map to buy, and a corner map that shows where you are.",
      "A day that lasts 30 minutes, from first light to night. Lamps, windows and shadows follow it.",
      "Cars on the roads, and people who go in and out of the buildings.",
      "Objective and hints, in the pause menu.",
      "It saves by itself. Press Continue on the first screen to carry on.",
      "The photo on the first screen shows where you are in the story.",
      "Touch controls on phones. Keyboard and mouse, or a gamepad, on PC."
    ],
    fixedTitle: "Fixed since the private phone tests",
    fixed: [
      "The controls, the text and the game picture are bigger on phones.",
      "The stick comes to your thumb, anywhere in the lower left.",
      "Walking from the left edge shouldn't set off the phone's Back swipe any more.",
      "The phone's Back button pauses the game, or puts down what you're holding."
    ],
    known: [
      "Chapter 1 isn't finished. The story stops after mission 6.",
      "It hasn't been tested on tablets."
    ],
    try: [
      "Are the buttons and the text big enough on your phone?",
      "Does walking ever set off Back?",
      "Is it smooth in town? Say which phone or PC you have.",
      "Was there a moment when you didn't know what to do next?"
    ]
  }
];
