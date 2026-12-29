// The app guides for QuranWall 3.0 (docs/journal/22 and 23). One shared page (src/pages/AppGuidePage.tsx) renders them.
// Facts only from docs/app-knowledge/app-map.md. Every sentence about a daily change names the iOS version or the switch it needs
// (lint rule wallpaper-automatic). Pictures are drawn from the app's code (src/components/app/guide), no screenshots. No price, no plan, no answer time.

import type { SceneId } from '../components/app/guide/GuideScene';

/** A drawn screen of the app (src/components/app/guide), never a photo of a phone. */
export type Shot = { id: SceneId; alt: string; caption: string };
export type Block =
  | { kind: 'p'; text: string }
  | { kind: 'steps'; items: { title: string; text: string }[] }
  | { kind: 'list'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'shots'; items: Shot[] }
  | { kind: 'fixes'; items: { title: string; why: string; fix: string }[] };
export type GuideSection = { id: string; heading: string; blocks: Block[] };
export type AppGuide = {
  path: string;
  /** Page chunk in the prerender and the sitemap read these too (scripts/prerender.mjs, scripts/generate-sitemap.mjs). */
  updated: string;
  title: string;
  description: string;
  crumb: string;
  h1: string;
  intro: string;
  /** Answer-first passage under the H1. */
  answer: { heading: string; text: string };
  sections: GuideSection[];
  faq: { question: string; answer: string }[];
  /** Links in the text are written [label](/path). */
  next: { to: string; label: string; text: string }[];
  /** Install card at the end (a help page for people who have the app does not show one). */
  install: boolean;
};

const shot = (id: SceneId, alt: string, caption: string): Shot => ({ id, alt, caption });

const LOOK = shot('look', 'QuranWall set-up page "Pick your look" with an ayah on a Lock Screen, a row of backgrounds and the button "Looks good"', 'Pick your look');
const ADD = shot('add', 'QuranWall set-up page "Add the shortcut" that shows where Apple\'s blue "Add Shortcut" button is', 'Add the shortcut');
const ALLOW = shot('allow', 'QuranWall set-up page "Tap Allow each time" showing the question iOS asks at the top of the screen', 'Tap "Allow" each time');
const THERE = shot('there', 'QuranWall page "There it is" at the end of the set-up', 'There it is');
const LOCK = shot('lock', 'An iPhone Lock Screen on iOS 27 with an ayah from QuranWall under the clock', 'The ayah on the Lock Screen, iOS 27');
const ALWAYS_ON = shot('always-on', 'QuranWall help page that shows the two Always On Display switches: Show Wallpaper on, Blur Wallpaper Photo off', 'Keep it sharp while it rests');
const DAILY = shot('daily-switch', 'QuranWall page "A new ayah every day?" that shows the "Enabled" switch at the daily time in the Shortcuts app', 'Switch on "Enabled"');
const ANOTHER = shot('another', 'QuranWall help page "Another Lock Screen is in front" that shows how to swipe to the right one', 'Another Lock Screen is in front');

export const DAILY_AYAH: AppGuide = {
  path: '/daily-ayah-lock-screen',
  updated: '2026-12-29',
  title: 'Daily Ayah on Your iPhone Lock Screen: iOS 27 and Older',
  description:
    'Can your iPhone Lock Screen show a new ayah each day? On iOS 27 it can, by itself, once you switch it on. What to do there, on older iOS and with a widget.',
  crumb: 'Daily ayah',
  h1: 'Can your Lock Screen show a new ayah every day?',
  intro: 'Yes. How it happens depends on the iOS your iPhone runs. Here is each way, tap by tap.',
  answer: {
    heading: 'The short answer',
    text: 'On iOS 27, QuranWall can put a new ayah on your Lock Screen wallpaper once a day by itself, after you switch on "A new ayah each day" and the daily time in Apple\'s Shortcuts app. On iOS 16 to iOS 26 the first update you make each day brings the next ayah. The QuranWall widget changes by itself on every iOS it runs on.',
  },
  sections: [
    {
      id: 'which-way',
      heading: 'Which way fits your iPhone',
      blocks: [
        {
          kind: 'table',
          head: ['Your iPhone', 'Ayah in the wallpaper', 'Ayah in the widget'],
          rows: [
            ['iOS 27', 'A new one once a day by itself, after you switch it on', 'Changes by itself: daily, every 8 hours or hourly'],
            ['iOS 16, 17, 18 and 26', 'The next one with your first update of the day', 'Changes by itself: daily, every 8 hours or hourly'],
            ['iOS 15', 'Needs iOS 16', 'Home Screen widget only'],
          ],
        },
        {
          kind: 'p',
          text: 'The wallpaper is large and fills the screen. The widget is small and sits under the clock or on your Home Screen. You can use both.',
        },
      ],
    },
    {
      id: 'ios-27',
      heading: 'On iOS 27: switch it on once',
      blocks: [
        {
          kind: 'p',
          text: 'An iPhone app cannot change your wallpaper alone. Apple\'s own Shortcuts app does it, at a time you allow. That is why there is one switch in QuranWall and one in Shortcuts.',
        },
        {
          kind: 'steps',
          items: [
            { title: 'Open Settings in QuranWall', text: 'Switch on "A new ayah each day".' },
            { title: 'Tap "Switch on the daily time"', text: 'Then tap "Switch it on". The Shortcuts app opens.' },
            { title: 'Tap "Edit" in Shortcuts', text: 'Then tap the blue arrow next to the time.' },
            { title: 'Switch on "Enabled"', text: 'The time is set to 6:00 in the morning.' },
          ],
        },
        {
          kind: 'p',
          text: 'This needs the shortcut called "QuranWall Lock Screen". If you set QuranWall up a while ago, the Home tab on iOS 27 may show "A new ayah every morning, by itself". Tap "Set it up". If you closed that card, tap "Change Setup Mode" in Settings and run the set-up again.',
        },
        { kind: 'shots', items: [DAILY, LOCK] },
      ],
    },
    {
      id: 'older-ios',
      heading: 'On iOS 16 to iOS 26: one tap',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Switch on "A new ayah each day"', text: 'It is in Settings in QuranWall.' },
            { title: 'Tap "Update Wallpaper Now" when you want the next one', text: 'The first update of each day brings the next ayah. If you do not tap, yesterday\'s ayah stays.' },
          ],
        },
        {
          kind: 'p',
          text: 'Want it without a tap? Add the QuranWall widget to your Lock Screen. It changes by itself. The steps are in [the set-up guide](/support/set-up#widget).',
        },
      ],
    },
    {
      id: 'which-ayah',
      heading: 'Which ayah comes next',
      blocks: [
        {
          kind: 'list',
          items: [
            '**Daily ayah:** a fixed list with one ayah for each day of the year.',
            '**Du\'as from the Qur\'an:** supplications in the Qur\'an\'s own words, one a day.',
            '**Ramadan 2027:** one ayah for each day from 8 February to 9 March 2027. Outside the season it is not in the list.',
          ],
        },
        {
          kind: 'p',
          text: 'You choose the list in Settings under "Ayah source", which shows once "A new ayah each day" or "Auto-rotate ayahs" is on. Each ayah comes in the edition you picked, in Arabic, in a translation or in both. If you wrote your own words, QuranWall keeps them aside, and "Bring back my own texts" returns them.',
        },
      ],
    },
    {
      id: 'limits',
      heading: 'What it does not do',
      blocks: [
        {
          kind: 'list',
          items: [
            'It does not bring a new ayah each time you unlock your iPhone.',
            'The wallpaper has no hourly option. Only the widget does.',
            'It does not change your Home Screen wallpaper.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'What if the ayah is the same as yesterday?',
      answer: 'Tap "Update Wallpaper Now" in Settings. On iOS 27, also open the Shortcuts app and check that "Enabled" is on at the daily time.',
    },
    {
      question: 'Can I keep one ayah instead?',
      answer: 'Yes. Leave "A new ayah each day" off and your Lock Screen keeps the ayah you chose until you pick another with "Change your ayah" on the Home tab.',
    },
    {
      question: 'How do I stop the daily ayah?',
      answer: 'Switch off "A new ayah each day" in QuranWall. If you switched on the daily time on iOS 27, switch off "Enabled" in the Shortcuts app too.',
    },
  ],
  next: [
    { to: '/support/set-up', label: 'Set up QuranWall', text: 'Every tap, for your iOS version.' },
    { to: '/support/ayah-not-showing', label: 'Ayah not showing?', text: 'Find the reason and fix it.' },
    { to: '/blog/ramadan-lock-screen-iphone', label: 'Ramadan on your Lock Screen', text: 'One ayah a day in Ramadan 2027.' },
  ],
  install: true,
};

export const SET_UP: AppGuide = {
  path: '/support/set-up',
  updated: '2026-12-29',
  title: 'Set Up QuranWall on iOS 27, 26, 18 and Older',
  description:
    'Set up QuranWall tap by tap: add the shortcut, tap Allow, and look at your Lock Screen. Steps for iOS 27 and 26, iOS 16 to 18, and for the widget.',
  crumb: 'Set up QuranWall',
  h1: 'Set up QuranWall',
  intro: 'QuranWall shows you every tap before you make it. This page has the same steps, so you can read them first or follow along.',
  answer: {
    heading: 'Before you start',
    text: 'There are two ways. The wallpaper way puts the ayah large on your Lock Screen and uses Apple\'s Shortcuts app, because no app can change the wallpaper alone. The widget way puts a small ayah under the clock or on your Home Screen and needs no shortcut. You can switch later in Settings with "Change Setup Mode".',
  },
  sections: [
    {
      id: 'your-ios',
      heading: 'What works on your iOS',
      blocks: [
        {
          kind: 'table',
          head: ['Your iPhone', 'Wallpaper', 'Shortcut to add', 'Widget'],
          rows: [
            ['iOS 27 and 26', 'Yes', 'QuranWall Lock Screen', 'Home Screen and Lock Screen'],
            ['iOS 18, 17 and 16', 'Yes', 'QuranWall. (with a dot)', 'Home Screen and Lock Screen'],
            ['iOS 15', 'Needs iOS 16', 'None', 'Home Screen'],
          ],
        },
        { kind: 'p', text: 'To see your version, open the iPhone\'s Settings, then General, then About.' },
      ],
    },
    {
      id: 'ios-27-26',
      heading: 'Wallpaper on iOS 27 and iOS 26',
      blocks: [
        {
          kind: 'steps',
          items: [
            { title: 'Pick your look', text: 'Your words stay. Only the picture changes. Tap "Looks good".' },
            { title: 'Add the shortcut', text: 'Tap "Add it". Apple\'s screen opens. Tap "Add Shortcut", then "QuranWall" at the very top left to come back. If iOS says you already have it, tap "Cancel".' },
            { title: 'Tap "Put it on my Lock Screen"', text: 'iOS asks two questions at the top of the screen. Tap "Allow" each time, and stay until it is done.' },
            { title: 'Swipe down to look', text: 'Swipe down from the top, in the middle and not in the corner. Messages in the way? Pull down once more.' },
            { title: 'Is it there?', text: 'Tap "Yes" and you are done. Tap "Not yet" and QuranWall looks for the reason with you.' },
          ],
        },
        { kind: 'shots', items: [LOOK, ADD, ALLOW, THERE] },
        {
          kind: 'p',
          text: 'When the set-up is done, a short look around shows you the Home tab: where to choose a new ayah, how to change the look, and where to get help. You can skip it.',
        },
        {
          kind: 'p',
          text: 'Do you keep more than one Lock Screen? This shortcut leaves the others alone. When another one is in front, the Home tab says "Another Lock Screen is showing", and "Show my ayah" brings yours back.',
        },
      ],
    },
    {
      id: 'ios-18-17-16',
      heading: 'Wallpaper on iOS 18, 17 and 16',
      blocks: [
        { kind: 'p', text: 'The order is the same. Three things look different.' },
        {
          kind: 'list',
          items: [
            'The shortcut is called **QuranWall.** with a dot at the end.',
            'iOS may offer "Allow", "Allow Once" or "Always Allow". Choose "Always Allow" when you see it, so it does not ask again.',
            'This shortcut changes the Lock Screen that is showing. If you have several, bring the right one to the front first.',
          ],
        },
      ],
    },
    {
      id: 'widget',
      heading: 'The widget way',
      blocks: [
        { kind: 'p', text: 'In QuranWall, choose Home Screen or Lock Screen, pick the ayah, and choose how often it changes: "Every day", "Every 8 hours" or "Every hour". Then add the widget.' },
        {
          kind: 'steps',
          items: [
            { title: 'On your Home Screen', text: 'Touch and hold an empty spot, tap "+" (on newer iOS "Edit", then "Add Widget"), search for QuranWall, pick a size, then tap "Add Widget" and "Done".' },
            { title: 'On your Lock Screen (iOS 16 or later)', text: 'Touch and hold the Lock Screen, tap "Customize", tap the area under the clock and add "QuranWall Ayah". If two screens appear first, tap "Lock Screen".' },
            { title: 'Back in QuranWall', text: 'Tap "I\'ve Added the Widget".' },
          ],
        },
      ],
    },
    {
      id: 'sharp',
      heading: 'Keep the ayah sharp',
      blocks: [
        {
          kind: 'list',
          items: [
            '**Blurred while the iPhone rests:** open the iPhone\'s Settings, then Display & Brightness, then Always On Display. Switch "Show Wallpaper" on and "Blur Wallpaper Photo" off. Only iPhones with Always On Display have this page.',
            '**Blurry Home Screen:** touch and hold an empty spot of the Home Screen, tap "Edit Wallpaper" and choose "Color".',
            '**Words under your widgets:** in QuranWall, open Wallpaper Settings and switch on "I use lock screen widgets". The text then starts lower.',
          ],
        },
        { kind: 'shots', items: [ALWAYS_ON] },
      ],
    },
    {
      id: 'older-shortcut',
      heading: 'You set QuranWall up a while ago',
      blocks: [
        {
          kind: 'p',
          text: 'On iOS 27 the Home tab may show a card, "A new ayah every morning, by itself", which you have to switch on: tap "Set it up" for the new shortcut and the daily switch. You can also close the card. Your older shortcut keeps working, but the [daily ayah on iOS 27](/daily-ayah-lock-screen) needs the new one. After closing the card, or on iOS 26, get the new shortcut by running the set-up again with "Change Setup Mode" in Settings.',
        },
      ],
    },
  ],
  faq: [
    { question: 'Why does QuranWall need the Shortcuts app?', answer: 'iOS does not let an app change your wallpaper. QuranWall draws the picture, and Apple\'s own Shortcuts app sets it on your Lock Screen.' },
    { question: 'Why does my iPhone ask me to allow it?', answer: 'iOS checks with you before a shortcut uses an app or sets a wallpaper. It asks during the first run. Tap "Always Allow" if you see it, otherwise "Allow".' },
    { question: 'I deleted the Shortcuts app. What now?', answer: 'Get Shortcuts by Apple from the App Store again, open it once, then go back to QuranWall and start the set-up again.' },
    { question: 'Can I run the set-up again?', answer: 'Yes. Open Settings in QuranWall and tap "Change Setup Mode". You can also change between the wallpaper and the widget there.' },
  ],
  next: [
    { to: '/support/ayah-not-showing', label: 'Ayah not showing?', text: 'Find the reason and fix it.' },
    { to: '/daily-ayah-lock-screen', label: 'Daily ayah', text: 'What each iOS version can do.' },
    { to: '/support', label: 'Support', text: 'Common questions and our email.' },
  ],
  install: false,
};

export const NOT_SHOWING: AppGuide = {
  path: '/support/ayah-not-showing',
  updated: '2026-12-29',
  title: 'Ayah Not Showing on Your Lock Screen? Find the Reason',
  description:
    'QuranWall ayah not on your Lock Screen, still the old one, or "Update Timed Out"? The usual reasons, one by one, and the tap that fixes each.',
  crumb: 'Ayah not showing',
  h1: 'Ayah not showing? Find the reason',
  intro: 'There is nearly always one small reason. QuranWall can look for it with you, and this page lists the usual ones.',
  answer: {
    heading: 'Start here',
    text: 'Open Settings in QuranWall, tap "Help & FAQ", then "Fix my lock screen". It looks for one reason at a time and shows you the tap that fixes it. On the Home tab, "Not there? Fix it" opens the same help. If you use only the widget, the help shows the steps for adding the widget instead.',
  },
  sections: [
    {
      id: 'reasons',
      heading: 'The reasons, and what to tap',
      blocks: [
        {
          kind: 'fixes',
          items: [
            { title: 'Another Lock Screen is in front', why: 'Your iPhone can keep several Lock Screens, and the ayah is on one of them.', fix: 'Lock the iPhone, wake it, touch and hold the screen, swipe to yours and tap it. On iOS 26 and later you can also tap "Show my ayah" on the Home tab.' },
            { title: 'The shortcut is missing', why: 'It was not added, or it was deleted later.', fix: 'Start the help above. It opens Apple\'s page where you tap "Add Shortcut".' },
            { title: 'A question was not answered', why: 'iOS asks at the top of the screen, and the question is easy to miss.', fix: 'Run it again and tap "Allow" each time. Tap "Always Allow" if you see it.' },
            { title: 'It stopped halfway', why: 'The Shortcuts app was left before it had finished.', fix: 'Tap "Update Wallpaper Now" and stay until you are back in QuranWall.' },
            { title: 'The Shortcuts app is not on the iPhone', why: 'It is Apple\'s app, but it can be deleted.', fix: 'Get Shortcuts from the App Store again and open it once.' },
            { title: 'Photos permission is off', why: 'QuranWall may need your permission to save the picture.', fix: 'The help tells you when this is the reason and opens the right page in Settings.' },
          ],
        },
        { kind: 'shots', items: [ANOTHER, ALLOW] },
      ],
    },
    {
      id: 'timed-out',
      heading: 'It says "Update Timed Out"',
      blocks: [
        { kind: 'p', text: 'QuranWall waited for the Shortcuts app and got no answer. Mostly a question from iOS was still open. Tap "Update Wallpaper Now" again and answer each question. From version 3.0, QuranWall waits much longer before it shows this message, so update the app as well.' },
      ],
    },
    {
      id: 'old-ayah',
      heading: 'The Lock Screen still shows the old ayah',
      blocks: [
        {
          kind: 'list',
          items: [
            '**You chose another ayah, style or photo:** tap "Put it on my Lock Screen" when QuranWall shows it after the change, or "Update Wallpaper Now" in Settings.',
            '**You changed the translation:** QuranWall says "Your Lock Screen still shows the old words". Tap "Update Wallpaper Now" there too.',
            '**You expected the daily ayah:** see [how the daily ayah works on your iOS](/daily-ayah-lock-screen).',
          ],
        },
      ],
    },
    {
      id: 'widget',
      heading: 'The widget is empty or keeps the same ayah',
      blocks: [
        {
          kind: 'list',
          items: [
            '**It is empty or missing:** remove the widget and add it again. The steps are in [the set-up guide](/support/set-up#widget).',
            '**It keeps the same ayah:** open Settings in QuranWall and check that "Auto-rotate ayahs" is on.',
            '**It changes a little late:** iOS decides the exact moment a widget redraws.',
          ],
        },
      ],
    },
    {
      id: 'blurred',
      heading: 'The ayah is there, but blurred or covered',
      blocks: [
        { kind: 'p', text: 'iOS can blur the picture while the iPhone rests, and widgets can sit on top of the words. Both have a switch. See [keep the ayah sharp](/support/set-up#sharp).' },
      ],
    },
    {
      id: 'write',
      heading: 'Still not there?',
      blocks: [
        { kind: 'p', text: 'Write to us from QuranWall: open "Help & FAQ" and tap "Still need help? Email us". The technical facts we need, such as your iOS version, are filled in for you. You can also email [iosnotewall@gmail.com](mailto:iosnotewall@gmail.com).' },
      ],
    },
  ],
  faq: [
    { question: 'Do I have to delete QuranWall and install it again?', answer: 'No. Use "Fix my lock screen" first. Reinstalling does not bring back a missing shortcut or an unanswered question.' },
    { question: 'Why is the ayah not on my Home Screen?', answer: 'QuranWall puts the ayah on the Lock Screen wallpaper. On the Home Screen, the widget shows it.' },
    { question: 'Do notifications hide the ayah?', answer: 'They can lie over it. Clear them, or on iOS set notifications to show as a count at the bottom of the Lock Screen.' },
  ],
  next: [
    { to: '/support/set-up', label: 'Set up QuranWall', text: 'Every tap, for your iOS version.' },
    { to: '/daily-ayah-lock-screen', label: 'Daily ayah', text: 'What each iOS version can do.' },
    { to: '/support', label: 'Support', text: 'Common questions and our email.' },
  ],
  install: false,
};

/** The 16 photographs that came with 3.0 (public/app/photo-*.webp, 330 x 717). */
export const NEW_PHOTOS = [
  'Kaaba at Night', 'The Green Dome', 'The White Dome', 'Moon over the Dunes', 'New Crescent', 'Twin Minarets', 'Medina Blue Hour', 'Quiet Courtyard',
  'Rose Dunes', 'Open Desert', 'Crescent and Palm', 'Winter Mosque', 'Carved Stars', 'Prayer Hall Light', 'Maghrib Sky', 'White Sands',
].map((name) => ({ name, src: `/app/photo-${name.toLowerCase().replace(/ /g, '-')}.webp` }));
