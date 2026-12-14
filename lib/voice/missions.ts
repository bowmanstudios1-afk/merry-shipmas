import type { PersonaId } from "@/lib/call-hooks";

type Mission = { goal: string; opener: string; situation: string };

export const missions = {
  priya: [
    {
      goal: "Pitch a £25/month pre-order app. Book a demo after lunch.",
      opener: "Hi Priya, do you lose customers when the queue reaches the door?",
      situation: "The queue is out the door. You worry online orders would overwhelm the barista.",
    },
    {
      goal: "Offer a digital loyalty card for £15/month. Arrange a one-week trial.",
      opener: "Hi Priya, how do you get first-time customers to come back?",
      situation: "You already stamp paper loyalty cards. Customers often forget them. You dislike apps that require a download.",
    },
    {
      goal: "Sell a £30/month stock tracker. Agree a time to compare waste costs.",
      opener: "Hi Priya, how do you decide how many pastries to order each morning?",
      situation: "You threw out twelve pastries yesterday. You have little time for extra data entry.",
    },
    {
      goal: "Pitch a £20/month rota tool. Get permission to send a sample shift plan.",
      opener: "Hi Priya, what happens when someone calls in sick before the lunch rush?",
      situation: "A team member cancelled this morning. You normally swap shifts in a group chat.",
    },
  ],
  dave: [
    {
      goal: "Pitch a £40/month booking tool. Get Dave to agree to a 10-minute demo.",
      opener: "Hi Dave, when you’re on a job, what happens to calls you miss?",
      situation: "You missed an emergency call this morning. You worry online bookings could clash with urgent jobs.",
    },
    {
      goal: "Offer a £25/month invoice chaser. Book a walkthrough for Friday.",
      opener: "Hi Dave, how much of your evening goes on chasing unpaid invoices?",
      situation: "Two customers owe you money. You worry automated reminders might upset regulars.",
    },
    {
      goal: "Pitch a £15/month review service. Get permission to send a sample text.",
      opener: "Hi Dave, how do you turn a happy customer into a public review?",
      situation: "Your work comes from referrals. Another plumber has more reviews, but you dislike pestering customers.",
    },
    {
      goal: "Sell a £35/month quoting app. Agree to test it on one job.",
      opener: "Hi Dave, how long does it take to send a quote after a site visit?",
      situation: "You lost a job because a quote went out late. You need something usable from the van.",
    },
  ],
  margaret: [
    {
      goal: "Pitch £60/month text reminders. Book a review with the practice manager.",
      opener: "Hi Margaret, how often do patients miss visits despite your reminders?",
      situation: "You have a reminder supplier on contract. You want evidence that switching would reduce missed visits.",
    },
    {
      goal: "Offer a £90/month waiting list tool. Secure a 15-minute comparison with the partners.",
      opener: "Hi Margaret, what does reception do when a patient cancels at short notice?",
      situation: "Two appointments fell through today. The partners require proof that a new tool fits the existing diary.",
    },
    {
      goal: "Pitch a £50/month digital intake form. Get agreement to review a sample.",
      opener: "Hi Margaret, where do new patients spend the most time at check-in?",
      situation: "Your reception team enters details twice. You question where information is stored and who can access it.",
    },
    {
      goal: "Sell a £75/month call queue service. Schedule a short reception team demo.",
      opener: "Hi Margaret, how does your team handle the first wave of calls each morning?",
      situation: "Patients complain about busy lines. You have an existing phone contract and need clear installation costs.",
    },
  ],
} satisfies Record<PersonaId, Mission[]>;

export const missionKey = (id: PersonaId) => "practice-mission-" + id;

export function nextMission(id: PersonaId) {
  try {
    const last = localStorage.getItem(missionKey(id));
    if (last !== null && /^\d+$/.test(last)) return (Number(last) + 1) % missions[id].length || 0;
  } catch { /* Storage is optional. */ }
  return 0;
}

export function scenarioForCall(id: PersonaId, search: string) {
  const value = new URLSearchParams(search).get("mission");
  const index = value && /^\d+$/.test(value) && Number(value) < missions[id].length
    ? Number(value) : nextMission(id);
  const { situation } = missions[id][index];
  return {
    index,
    context: `Background for this call only: ${situation} Let this shape your objections when relevant. Wait for the pitch. Stay in character and keep your usual call rules.`,
  };
}
