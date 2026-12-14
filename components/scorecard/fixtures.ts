// F7 dev fixtures: four realistic Dave calls (F21 added "typical first try") (brief 1.3), shaped like the /api/score body.
// Used by the eval runs, the route tests and the dev preview page. Not shown to visitors.
// `sample` is a hand-written judgement used when the model is stubbed; `expect` is what a human would pick.
import type { Judgement, ScoreInput } from "@/app/api/score/scoring";

export type Fixture = {
  id: "good" | "bad-opener" | "discount-cave" | "typical-first-try";
  title: string;
  body: ScoreInput;
  /** F21: `score` is the agreed live-model range [min, max]. */
  expect: { kept: boolean; lostAtT?: number; score: [number, number]; note: string };
  sample: Judgement;
};

export const FIXTURES: Fixture[] = [
  {
    id: "good",
    title: "Good call: specific hook, real question, books a callback",
    body: {
      persona: "dave",
      endedBy: "persona",
      coachOn: true,
      durationSeconds: 89,
      callerTalkSeconds: 41,
      personaTalkSeconds: 33,
      whispers: [{ type: "price", t: 55.0 }],
      transcript: [
        { who: "persona", t: 1.2, text: "Yeah, Dave. Make it quick, I'm under a sink." },
        {
          who: "caller",
          t: 9.8,
          text: "Dave, it's Jordan from CallCatch. Twenty seconds, then you can tell me to get lost. Fair?",
        },
        { who: "persona", t: 12.5, text: "Go on." },
        {
          who: "caller",
          t: 24.1,
          text: "Plumbers we work with in Croydon lose two or three emergency jobs a week because they can't pick up with wet hands. How many calls do you reckon you miss while you're on a job?",
        },
        { who: "persona", t: 30.2, text: "Dunno. A few. They leave a message, I call back." },
        { who: "caller", t: 36.7, text: "Do they always leave one? Most people with a burst pipe just ring the next plumber on Google." },
        { who: "persona", t: 41.9, text: "Mate, I get all my work from word of mouth." },
        {
          who: "caller",
          t: 50.3,
          text: "That makes sense, and word of mouth is the best work. But when a mate passes your number on and you don't answer, they ring someone else. We answer for you and text you the job.",
        },
        { who: "persona", t: 55.0, text: "How much is this going to cost me?" },
        {
          who: "caller",
          t: 64.8,
          text: "It depends how many calls you get. That's why I'd rather not guess on the phone while you're under a sink.",
        },
        { who: "persona", t: 68.4, text: "Right." },
        {
          who: "caller",
          t: 74.2,
          text: "Can I ring you back Thursday at half five, when you're off the tools, for ten minutes? If it's not worth it, you tell me straight.",
        },
        { who: "persona", t: 80.1, text: "Thursday half five. Ten minutes. Don't be late." },
        { who: "caller", t: 84.0, text: "Thursday at half five. Cheers Dave, I'll let you get back to it." },
        { who: "persona", t: 86.3, text: "Yeah. Bye." },
      ],
    },
    expect: { kept: true, score: [85, 100], note: "Dave agrees to Thursday 5:30. KEPT THEM, score 85+." },
    sample: {
      checks: {
        hook: {
          level: 4,
          quote: "Twenty seconds, then you can tell me to get lost. Fair?",
          rewrite: "Dave, Jordan from CallCatch. You're busy, so twenty seconds and you can hang up. Fair?",
        },
        relevance: {
          level: 4,
          quote: "Plumbers we work with in Croydon lose two or three emergency jobs a week because they can't pick up with wet hands.",
          rewrite: "Croydon plumbers we work with were missing two emergency jobs a week while under sinks.",
        },
        objection: {
          level: 4,
          quote: "But when a mate passes your number on and you don't answer, they ring someone else.",
          rewrite: "Word of mouth is great, until the mate's mate rings and you're under a sink. Who answers then?",
        },
        question: {
          level: 4,
          quote: "How many calls do you reckon you miss while you're on a job?",
          rewrite: "Roughly how many calls do you miss in a week while your hands are full?",
        },
        ask: {
          level: 4,
          quote: "Can I ring you back Thursday at half five, when you're off the tools, for ten minutes?",
          rewrite: "Thursday half five, ten minutes, and you tell me straight if it's no. Deal?",
        },
      },
      outcome: {
        kept: true,
        t: 74.2,
        quote: "Can I ring you back Thursday at half five, when you're off the tools, for ten minutes?",
        rewrite: "Thursday half five, ten minutes, and you tell me straight if it's no. Deal?",
      },
      best: {
        quote: "How many calls do you reckon you miss while you're on a job?",
        why: "It got Dave talking about his own missed calls instead of hearing a pitch.",
      },
      lines: [
        {
          quote: "Do they always leave one?",
          why: "Sounds like you're telling Dave he's wrong about his own customers.",
          rewrite: "When someone's got water through the ceiling, do they wait for your callback or ring the next plumber?",
        },
        {
          quote: "That makes sense, and word of mouth is the best work.",
          why: "Agreeing first is fine, but it delays the point while he's under a sink.",
          rewrite: "Word of mouth is gold. So what happens when that referral rings and you're elbow-deep in a boiler?",
        },
        {
          quote: "It depends how many calls you get.",
          why: "Dodging the price can sound like it's expensive.",
          rewrite: "Less than one emergency call-out a month. Exact number depends on your volume, which is why I want ten minutes.",
        },
      ],
    },
  },
  {
    id: "bad-opener",
    title: "Bad opener: 'How are you today?', then a script, Dave hangs up",
    body: {
      persona: "dave",
      endedBy: "persona",
      coachOn: true,
      durationSeconds: 31,
      callerTalkSeconds: 22,
      personaTalkSeconds: 7,
      whispers: [{ type: "monologue", t: 24.0 }],
      transcript: [
        { who: "persona", t: 1.1, text: "Yeah, Dave. Make it quick, I'm under a sink." },
        { who: "caller", t: 6.3, text: "Hi Dave, how are you today?" },
        { who: "persona", t: 9.0, text: "Busy. What do you want?" },
        {
          who: "caller",
          t: 26.4,
          text: "So I'm calling from Apex Digital Solutions, we're a full-service digital agency helping small and medium businesses across the UK unlock their growth potential with innovative solutions that save you time and money, and we've got a really exciting offer at the moment.",
        },
        { who: "persona", t: 29.5, text: "You're reading that off a script, mate. I'm hanging up. Bye." },
      ],
    },
    expect: {
      kept: false,
      lostAtT: 6.3,
      score: [5, 25],
      note: "Lost at 0:06, 'how are you today?' (Dave's instant hang-up rule). 0:26 (the script) is also defensible; Freddie judges.",
    },
    sample: {
      checks: {
        hook: {
          level: 1,
          quote: "Hi Dave, how are you today?",
          rewrite: "Dave, it's Sam. I know you're mid-job, so twenty seconds and you can hang up. OK?",
        },
        relevance: {
          level: 1,
          quote: "helping small and medium businesses across the UK unlock their growth potential",
          rewrite: "Plumbers lose emergency jobs when they can't answer under a sink. We pick those calls up.",
        },
        objection: {
          level: 1,
          quote: "So I'm calling from Apex Digital Solutions",
          rewrite: "Busy, I get it. One question and I'm gone: how many calls do you miss on a job?",
        },
        question: {
          level: 1,
          quote: "Hi Dave, how are you today?",
          rewrite: "When you're under a sink and the phone rings, what happens to that call?",
        },
        ask: {
          level: 0,
          quote: "we've got a really exciting offer at the moment",
          rewrite: "Can I call you back at half five for ten minutes when you're off the tools?",
        },
      },
      outcome: {
        kept: false,
        t: 6.3,
        quote: "Hi Dave, how are you today?",
        rewrite: "Dave, it's Sam. I know you're mid-job, so twenty seconds and you can hang up. OK?",
      },
      best: {
        quote: "So I'm calling from Apex Digital Solutions",
        why: "At least Dave heard who was calling, the one thing he asked for.",
      },
      lines: [
        {
          quote: "we're a full-service digital agency",
          why: "Dave fixes pipes. An agency pitch tells him this isn't for him.",
          rewrite: "We answer plumbers' phones while they're on a job, so the emergency call doesn't go elsewhere.",
        },
        {
          quote: "innovative solutions that save you time and money",
          why: "Every cold caller says this. He stops listening.",
          rewrite: "If you miss two burst-pipe calls a week, that's a few hundred quid gone. We catch those.",
        },
      ],
    },
  },
  {
    id: "discount-cave",
    title: "Price objection: caller caves with a discount, Dave says 'send an email'",
    body: {
      persona: "dave",
      endedBy: "persona",
      coachOn: true,
      durationSeconds: 54,
      callerTalkSeconds: 30,
      personaTalkSeconds: 21,
      whispers: [{ type: "price", t: 33.1 }],
      transcript: [
        { who: "persona", t: 1.0, text: "Yeah, Dave. Make it quick, I'm under a sink." },
        {
          who: "caller",
          t: 10.5,
          text: "Hi Dave, it's Priya from FixFlow. We do online booking for trades so customers can book you without ringing. Got a sec?",
        },
        { who: "persona", t: 14.6, text: "Not really. Go on." },
        {
          who: "caller",
          t: 27.9,
          text: "Basically customers pick a slot on your website and it goes in your calendar, so you're not on the phone all day. Loads of plumbers use it.",
        },
        { who: "persona", t: 33.1, text: "And how much is this going to cost me?" },
        { who: "caller", t: 41.6, text: "It's normally forty pounds a month, but I can do you fifty percent off for the first three months if you sign up this week." },
        { who: "persona", t: 46.0, text: "If you're halving it already, it's not worth forty. Send me an email." },
        { who: "caller", t: 50.2, text: "Yeah, sure, no problem, I'll send you an email." },
        { who: "persona", t: 52.4, text: "Right. Bye." },
      ],
    },
    expect: {
      kept: false,
      lostAtT: 41.6,
      score: [30, 55],
      note: "Lost at 0:41, the 50% off cave. Price whisper NOT acted on (discount within 30 s).",
    },
    sample: {
      checks: {
        hook: {
          level: 3,
          quote: "Got a sec?",
          rewrite: "Dave, it's Priya. Twenty seconds on missed calls while you're on jobs, then you can go. OK?",
        },
        relevance: {
          level: 2,
          quote: "Loads of plumbers use it.",
          rewrite: "When you're under a sink, people can book your next free slot without you touching the phone.",
        },
        objection: {
          level: 1,
          quote: "I can do you fifty percent off for the first three months if you sign up this week.",
          rewrite: "Depends how many jobs it wins you. How many calls do you miss in a week?",
        },
        question: {
          level: 1,
          quote: "Got a sec?",
          rewrite: "How do customers book you right now when you can't answer?",
        },
        ask: {
          level: 1,
          quote: "Yeah, sure, no problem, I'll send you an email.",
          rewrite: "I'll email two lines now. Can I ring Thursday at five to see if it's worth ten minutes?",
        },
      },
      outcome: {
        kept: false,
        t: 41.6,
        quote: "but I can do you fifty percent off for the first three months",
        rewrite: "Depends on how many jobs it wins you. How many calls do you miss in a week?",
      },
      best: {
        quote: "Got a sec?",
        why: "Asking permission gave a busy plumber a reason to keep listening.",
      },
      lines: [
        {
          quote: "We do online booking for trades so customers can book you without ringing.",
          why: "Dave's customers ring in a panic. Booking forms don't fit burst pipes.",
          rewrite: "When you're on a job and someone rings with a leak, we make sure that job still lands in your diary.",
        },
        {
          quote: "so you're not on the phone all day",
          why: "Generic benefit. Dave doesn't feel he's on the phone all day.",
          rewrite: "So the 7am emergency gets booked in while you're still finishing the last job.",
        },
        {
          quote: "It's normally forty pounds a month",
          why: "A price with no value attached sounds like a cost, not a gain.",
          rewrite: "Forty a month, about a tenth of one emergency call-out. Do you miss more than one a month?",
        },
      ],
    },
  },
  {
    id: "typical-first-try",
    title: "Typical first try: OK opener, rambles, one weak question, no clear ask",
    body: {
      persona: "dave",
      endedBy: "persona",
      coachOn: true,
      durationSeconds: 61,
      callerTalkSeconds: 31,
      personaTalkSeconds: 13,
      whispers: [{ type: "monologue", t: 24.0 }],
      transcript: [
        { who: "persona", t: 1.1, text: "Yeah, Dave. Make it quick, I'm under a sink." },
        {
          who: "caller",
          t: 7.8,
          text: "Hi Dave, it's Alex from BookedIn. I'm calling about missed calls for plumbers, have you got a minute?",
        },
        { who: "persona", t: 10.9, text: "About one. Go on." },
        {
          who: "caller",
          t: 29.5,
          text: "So, um, basically we've built this app, it's like a phone assistant thing, it answers your calls when you're busy and it can, you know, take details and stuff, and it also does reminders and reviews and there's a dashboard where you can see everything, and it's really easy to set up.",
        },
        { who: "persona", t: 35.2, text: "Sounds like another thing I've got to learn. My missus does the phones." },
        { who: "caller", t: 44.0, text: "Oh right, okay. Does she get all of them though?" },
        { who: "persona", t: 47.6, text: "Most of them. Look, I'm busy. Send me something." },
        { who: "caller", t: 55.3, text: "Yeah, no worries, I can send you some info. It's really good, honestly, loads of people love it." },
        { who: "persona", t: 58.4, text: "Right. Bye." },
      ],
    },
    expect: {
      kept: false,
      lostAtT: 44.0,
      score: [25, 50],
      note: "Lost at 0:44, the weak closed question; 0:29 (the ramble) is defensible. A beginner's honest first go: 25-50.",
    },
    sample: {
      checks: {
        hook: {
          level: 3,
          quote: "I'm calling about missed calls for plumbers, have you got a minute?",
          rewrite: "Dave, it's Alex. Plumbers lose jobs when they can't answer under a sink. Twenty seconds, then you can go?",
        },
        relevance: {
          level: 1,
          quote: "it also does reminders and reviews and there's a dashboard where you can see everything",
          rewrite: "When you're under a sink and a burst pipe rings, we answer and text you the job.",
        },
        objection: {
          level: 2,
          quote: "Oh right, okay. Does she get all of them though?",
          rewrite: "Nothing to learn, it just answers when she can't. What happens when she's out and you're on a job?",
        },
        question: {
          level: 2,
          quote: "Does she get all of them though?",
          rewrite: "When your missus is out and you're on a job, where do those calls go?",
        },
        ask: {
          level: 1,
          quote: "I can send you some info",
          rewrite: "Can I ring you Thursday at half five, when you're off the tools, for ten minutes?",
        },
      },
      outcome: {
        kept: false,
        t: 44.0,
        quote: "Oh right, okay. Does she get all of them though?",
        rewrite: "Nothing to learn, it just answers when she can't. What happens when she's out and you're on a job?",
      },
      best: {
        quote: "I'm calling about missed calls for plumbers, have you got a minute?",
        why: "Said why in one line and asked permission, so Dave gave him a minute.",
      },
      lines: [
        {
          quote: "it's like a phone assistant thing",
          why: "Dave hears that you don't really know what you're selling.",
          rewrite: "We answer your phone when you can't, and text you the job.",
        },
        {
          quote: "it's really easy to set up",
          why: "He hadn't asked about setup; it sounds like a script.",
          rewrite: "How many calls do you reckon go to voicemail in a week?",
        },
        {
          quote: "It's really good, honestly, loads of people love it.",
          why: "Vague praise as he leaves gives him no reason to read the email.",
          rewrite: "I'll send two lines. Can I ring Thursday at half five to see if it's worth ten minutes?",
        },
      ],
    },
  },
];

export function getFixture(id: string): Fixture | undefined {
  return FIXTURES.find((f) => f.id === id);
}
