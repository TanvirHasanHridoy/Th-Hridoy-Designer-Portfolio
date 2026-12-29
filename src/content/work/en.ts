import type { Studies } from './types'

export const studies: Studies = {
  jobflow: {
    metaTitle: 'JobFlow AI: CVs rewritten for each job ad',
    metaDescription:
      'How JobFlow AI adapts a CV and cover letter to a job ad, marks claims that go too far and scores the match with plain code.',
    lead: 'Paste a job ad. JobFlow writes the CV and cover letter from your own experience, and marks every phrase that goes further than what you told it.',
    what: [
      'JobFlow compares a job ad with your profile and shows what you meet, what comes close and what is missing. It then rewrites your CV in the words of the ad and adds a cover letter, in English or German.',
      'After that it keeps track: each application moves from Tailored to Applied, Interviewing and Offer. If nobody answers for a week, a follow-up email is already drafted.',
    ],
    who: 'People who send many applications and need a different CV for each one, in Germany or abroad.',
    status: 'Live. New sign-ups are closed for now.',
    hardTitle: 'An AI that improves a CV can also make things up',
    hard: [
      'Ask a language model to fit a CV to an ad and “helped two new colleagues get started” soon becomes “led the onboarding”. It reads better, and it isn’t true.',
      'So JobFlow checks the new text against the profile it came from. Phrases that claim more are marked, next to what the profile really says, and you decide whether to keep or remove them. Gaps are shown as gaps.',
      'The match score follows the same idea. The AI only sorts skills into met, related and missing. Ordinary code does the counting, so every score can be traced back to a list.',
    ],
    choices: [
      {
        title: 'Contact details stay away from the AI',
        text: 'Photo, signature, email, phone number, street and date of birth are not sent from the profile. JobFlow puts them into the document itself afterwards.',
      },
      {
        title: 'Several AI providers, in a fixed order',
        text: 'DeepSeek is asked first. Gemini takes over when it is busy or fails, and OpenRouter comes last. One provider having a bad day doesn’t stop the app.',
      },
      {
        title: 'It says no below half',
        text: 'If a profile covers less than half of the essential requirements, JobFlow doesn’t write a CV for that job.',
      },
      {
        title: 'A German CV is its own document',
        text: 'The German version follows German habits, with place, date and signature at the end, and its letter is laid out to DIN 5008. It is not a translated English CV.',
      },
      {
        title: 'PDFs with real text',
        text: 'The PDF contains selectable text instead of a picture of a page, so hiring software can read it.',
      },
    ],
    proof: [
      { title: 'The live site', text: 'The start page walks through one application, from the ad to the offer.', href: 'https://job-flow.devhridoy.site' },
      { title: 'The privacy notice', text: 'Names every company that receives data, and what each one gets.', href: 'https://job-flow.devhridoy.site/privacy' },
      { title: 'The code', text: 'It is private, but I’m happy to open it with you and walk you through it.' },
    ],
    tour: ['A score you can check', 'Exact, close or missing', 'German, UK and US layouts', 'Every application in one place', 'PDFs machines can read'],
  },

  'co-doku': {
    metaTitle: 'Co-doku: multiplayer Sudoku in the browser',
    metaDescription:
      'How Co-doku lets people race or team up on the same Sudoku, with results checked on the server, voice chat and offline solo games.',
    lead: 'Everyone in the room gets the same Sudoku at the same moment. Race each other, or solve one board together.',
    what: [
      'Co-doku is Sudoku with other people in it. You host a room, share a six-digit code and play against friends, or let the ranked mode find someone near your rating. In co-op, two players fill one shared grid from two devices.',
      'There is a new daily puzzle for everyone at midnight, and hints that explain the next step instead of just filling a square.',
    ],
    who: 'Anyone who likes Sudoku and would rather not play alone. It runs in the browser, free and without an account.',
    status: 'Live and free to play.',
    hardTitle: 'Two people, one board, and nobody waiting or cheating',
    hard: [
      'In a race you watch your rival’s progress while you solve. In co-op a correct digit has to appear on both screens straight away. Both need a permanent connection between browser and server, which is what WebSockets are for. Voice chat goes from browser to browser through WebRTC.',
      'A game that runs in the browser is also easy to tamper with. Results are therefore checked on the server, and a rating only changes once the server has confirmed the game.',
    ],
    choices: [
      { title: 'The server has the last word', text: 'It checks every result, so the leaderboard reflects games that were really solved.' },
      { title: 'Shared digits, private notes', text: 'In co-op both players see each correct digit, but pencil notes stay your own. Each of you can follow a different line of thought.' },
      { title: 'Hints that teach', text: 'A hint names the technique for the next step, such as a hidden single or an X-Wing, and shows the squares that prove it.' },
      { title: 'A rival even when nobody is online', text: 'You can race a recording of an earlier game, or send a friend a link with your time to beat.' },
      { title: 'Solo games without a connection', text: 'Co-doku can be installed like an app, and playing alone also works offline.' },
    ],
    proof: [
      { title: 'Play it', text: 'Start a solo game in a few seconds. No account needed.', href: 'https://co-doku.devhridoy.site' },
      { title: 'Eight solving techniques', text: 'Each one explained with a worked example, from full house to swordfish.', href: 'https://co-doku.devhridoy.site/sudoku-techniques/' },
      { title: 'How multiplayer works', text: 'Rooms, ranked games and ghost battles, on the game’s own page.', href: 'https://co-doku.devhridoy.site/multiplayer-sudoku/' },
    ],
    tour: ['Race on the same puzzle', 'Abilities that get in the way', 'One daily puzzle for all', 'Hints that explain', 'Two players, one board'],
  },

  naptrip: {
    metaTitle: 'NapTrip: an alarm that wakes you before your stop',
    metaDescription:
      'How NapTrip, a React Native prototype, keeps a location alarm working when Android closes the app or the timetable service is down.',
    lead: 'Fall asleep on the train. NapTrip follows the journey and wakes you before your stop.',
    what: [
      'You pick a destination and how early you want to wake up: by distance, by number of stops or by minutes. NapTrip then follows your position in the background, shows how far it is and rings when you get close.',
      'In Berlin and Brandenburg it also knows the timetable. It shows live arrivals with delays and uses the real arrival time as a second reason to ring.',
    ],
    who: 'Commuters and travellers who sleep on trains and buses.',
    status: 'Prototype for Android. The work from December 2026 has not been tested on a phone yet.',
    hardTitle: 'An alarm that quietly fails is worse than no alarm',
    hard: [
      'The first version kept the journey only in memory. When Android closed the app to save battery, the journey was gone and the alarm never rang. Nothing on the screen told you.',
      'Now the journey is saved on the phone and picked up again when the app restarts in the background. Android itself also watches the area around the stop, as a second trigger that doesn’t depend on the app’s own tracking. If you chose a specific train, a third alarm is set for shortly before it arrives.',
    ],
    choices: [
      { title: 'A check before you fall asleep', text: 'Before the trip starts, a list shows what could stop the alarm, such as missing permissions, battery saving or low volume, with a button to fix it.' },
      { title: 'GPS only as precise as needed', text: 'Far from the stop the position is updated less often, to save battery. Close to it, updates come every ten metres.' },
      { title: 'A second timetable service', text: 'If the first service stops answering, requests go to another one, and the broken one is left alone for a while.' },
      { title: 'It notices a missed stop', text: 'If you got close and are now moving away at travelling speed, NapTrip rings and tells you to check your stop.' },
      { title: 'Trips stay on the phone', text: 'Favourites, saved commutes and the trip history are stored on the device only.' },
    ],
    proof: [
      { title: 'The source code', text: 'All of it is public, including the plan I work from and what is still open.', href: 'https://github.com/TanvirHasanHridoy/NapTrip' },
      { title: 'The alarm logic', text: 'One file decides when to ring. Start here if you want to read code.', href: 'https://github.com/TanvirHasanHridoy/NapTrip/blob/main/src/services/alarmEngine.ts' },
      { title: 'The switch between services', text: 'How requests move on when a timetable service fails.', href: 'https://github.com/TanvirHasanHridoy/NapTrip/blob/main/src/services/net/providerPool.ts' },
    ],
    tour: ['Wakes you in time', 'Follows the journey', 'Live arrivals', 'Drop a pin anywhere', 'Works with what it saved'],
  },
}
