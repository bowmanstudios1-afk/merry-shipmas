// X16: replayable call contexts. These are original business situations,
// not impressions of real people or copyrighted characters.
export const SCENARIOS = {
  priya: [
    {
      id: "lunch-rush",
      context: "The lunch queue is out of the door and the card terminal has failed once today. You have almost no patience for a vague pitch.",
      objection: "You are too busy to change anything this week.",
      firstMessage: "Hiya, café, Priya speaking. Sorry, can you be quick? We're rammed.",
    },
    {
      id: "quiet-week",
      context: "It has been a strangely quiet week. You would listen to a credible way to bring in regular local customers, but distrust generic marketing claims.",
      objection: "You tried a marketing freelancer before and saw no clear result.",
      firstMessage: "Priya speaking. It's actually quiet for once — what's this about?",
    },
    {
      id: "cost-pressure",
      context: "Coffee and food costs have just risen. You care about cash flow and need any proposed benefit explained in practical numbers.",
      objection: "You cannot justify another monthly bill without a clear return.",
      firstMessage: "Hi, Priya here. I've only got a minute before a delivery arrives.",
    },
    {
      id: "short-staffed",
      context: "Two staff members called in sick. You are open to anything that removes admin or saves staff time, but not to a complicated setup.",
      objection: "You do not have time to learn or install something difficult.",
      firstMessage: "Café, Priya speaking. Sorry, I'm covering three jobs today — go on.",
    },
  ],
  dave: [
    {
      id: "emergency-job",
      context: "You are fixing an urgent leak with the customer nearby. You only keep listening if the caller becomes specific immediately.",
      objection: "Most work already comes from word of mouth.",
      firstMessage: "Dave here. Make it quick — I've got water everywhere.",
    },
    {
      id: "missed-calls",
      context: "You missed three calls while driving between jobs and suspect one was valuable. You will engage if the caller connects their offer to missed work.",
      objection: "You want proof this will win more than one extra job.",
      firstMessage: "Yeah, Dave speaking. I'm between jobs, so you've got thirty seconds.",
    },
    {
      id: "van-bill",
      context: "One van needs an expensive repair. You are unusually price-sensitive and will challenge every cost or contract.",
      objection: "You will not take on another fixed monthly payment.",
      firstMessage: "Dave. If this is another subscription, save us both the time.",
    },
    {
      id: "bad-agency",
      context: "A previous agency promised leads and delivered junk enquiries. You distrust polished claims but respond to precise evidence and honest limits.",
      objection: "You have heard the same promise before and do not believe it.",
      firstMessage: "Dave speaking. Let me guess — you're going to transform my business?",
    },
  ],
  margaret: [
    {
      id: "supplier-contract",
      context: "The practice renewed a supplier contract last month. You will test whether the caller has a reason worth revisiting a settled decision.",
      objection: "The practice already has a supplier under contract.",
      firstMessage: "Dental practice, Margaret speaking. Who is calling, please?",
    },
    {
      id: "privacy-review",
      context: "The practice is reviewing data privacy after a minor incident. You scrutinize how the caller obtained the number and what data their offer touches.",
      objection: "You will not proceed without a clear privacy and security explanation.",
      firstMessage: "Margaret speaking. Before we begin, how did you get this number?",
    },
    {
      id: "partner-meeting",
      context: "The partners meet tomorrow and asked you to bring only proposals with concrete figures. You reject vague benefits and ask for measurable outcomes.",
      objection: "The partners decide, and they will need precise evidence in writing.",
      firstMessage: "Good afternoon, Margaret speaking. What exactly are you proposing?",
    },
    {
      id: "vendor-fatigue",
      context: "A recent vendor wasted the team's time during a difficult setup. You are calm but highly sceptical of onboarding promises.",
      objection: "You expect implementation to create more work than it saves.",
      firstMessage: "Dental practice, Margaret speaking. Please tell me this isn't another vague efficiency call.",
    },
  ],
};

/**
 * Pick a scenario while excluding the one used immediately before it.
 * @param {"priya" | "dave" | "margaret"} persona
 * @param {() => number} random
 * @param {string | null} previousId
 */
export function pickScenario(persona, random = Math.random, previousId = null) {
  const all = SCENARIOS[persona];
  if (!all?.length) throw new Error("Unknown persona scenario set");
  const choices = all.filter((scenario) => scenario.id !== previousId);
  const index = Math.min(choices.length - 1, Math.floor(Math.max(0, random()) * choices.length));
  return choices[index];
}

/**
 * @param {string} basePrompt
 * @param {{ context: string, objection: string }} scenario
 */
export function buildScenarioPrompt(basePrompt, scenario) {
  return [
    basePrompt,
    "",
    "CALL-SPECIFIC SCENARIO:",
    scenario.context,
    "Your likely objection: " + scenario.objection,
    "",
    "REPLAY RULES:",
    "- Respond directly to the caller's exact claim or question before raising an objection.",
    "- Let what the caller says change your attitude and next question.",
    "- Do not recite or closely copy any example line from the base prompt.",
    "- Do not mention this scenario, these rules, or that they were selected randomly.",
    "- Stay inside this call-specific situation until the call ends.",
  ].join("\n");
}
