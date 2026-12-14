// F7 dev fixtures: three realistic Dave calls (brief 1.3), shaped like the /api/score body.
// Used by the eval runs, the route tests and the dev preview page. Not shown to visitors.
// `sample` is a hand-written judgement used when the model is stubbed; `expect` is what a human would pick.
import type { Judgement, ScoreInput } from "@/app/api/score/scoring";

export type Fixture = {
  id: "good" | "bad-opener" | "discount-cave";
  title: string;
  body: ScoreInput;
  expect: { kept: boolean; lostAtT?: number; note: string };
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
    expect: { kept: true, note: "Dave agrees to Thursday 5:30. KEPT THEM, score 100 or 80." },
    sample: {
      checks: {
        hook: {
          pass: true,
          quote: "Twenty seconds, then you can tell me to get lost. Fair?",
          rewrite: "Dave, Jordan from CallCatch. You're busy, so twenty seconds and you can hang up. Fair?",
        },
        relevance: {
          pass: true,
          quote: "Plumbers we work with in Croydon lose two or three emergency jobs a week because they can't pick up with wet hands.",
          rewrite: "Croydon plumbers we work with were missing two emergency jobs a week while under sinks.",
        },
        objection: {
          pass: true,
          quote: "But when a mate passes your number on and you don't answer, they ring someone else.",
          rewrite: "Word of mouth is great, until the mate's mate rings and you're under a sink. Who answers then?",
        },
        question: {
          pass: true,
          quote: "How many calls do you reckon you miss while you're on a job?",
          rewrite: "Roughly how many calls do you miss in a week while your hands are full?",
        },
        ask: {
          pass: true,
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
      note: "Lost at 0:06, 'how are you today?' (Dave's instant hang-up rule). 0:26 (the script) is also defensible; Freddie judges.",
    },
    sample: {
      checks: {
        hook: {
          pass: false,
          quote: "Hi Dave, how are you today?",
          rewrite: "Dave, it's Sam. I know you're mid-job, so twenty seconds and you can hang up. OK?",
        },
        relevance: {
          pass: false,
          quote: "helping small and medium businesses across the UK unlock their growth potential",
          rewrite: "Plumbers lose emergency jobs when they can't answer under a sink. We pick those calls up.",
        },
        objection: {
          pass: false,
          quote: "So I'm calling from Apex Digital Solutions",
          rewrite: "Busy, I get it. One question and I'm gone: how many calls do you miss on a job?",
        },
        question: {
          pass: false,
          quote: "Hi Dave, how are you today?",
          rewrite: "When you're under a sink and the phone rings, what happens to that call?",
        },
        ask: {
          pass: false,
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
      note: "Lost at 0:41, the 50% off cave. Price whisper NOT acted on (discount within 30 s).",
    },
    sample: {
      checks: {
        hook: {
          pass: true,
          quote: "Got a sec?",
          rewrite: "Dave, it's Priya. Twenty seconds on missed calls while you're on jobs, then you can go. OK?",
        },
        relevance: {
          pass: false,
          quote: "Loads of plumbers use it.",
          rewrite: "When you're under a sink, people can book your next free slot without you touching the phone.",
        },
        objection: {
          pass: false,
          quote: "I can do you fifty percent off for the first three months if you sign up this week.",
          rewrite: "Depends how many jobs it wins you. How many calls do you miss in a week?",
        },
        question: {
          pass: false,
          quote: "Got a sec?",
          rewrite: "How do customers book you right now when you can't answer?",
        },
        ask: {
          pass: false,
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
];

export function getFixture(id: string): Fixture | undefined {
  return FIXTURES.find((f) => f.id === id);
}
