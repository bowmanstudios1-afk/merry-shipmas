import type { PersonaId } from "@/lib/call-hooks";

export const missions = {
  priya: {
    goal: "Pitch a £25/month pre-order app to cut café queues. Book a demo after lunch.",
    opener: "Hi Priya, do you ever lose customers when the lunch queue reaches the door?",
  },
  dave: {
    goal: "Pitch a £40/month booking tool for plumbers. Get Dave to agree to a 10-minute demo.",
    opener: "Hi Dave, when you’re on a job, what happens to the calls you miss?",
  },
  margaret: {
    goal: "Pitch £60/month text reminders to reduce missed dental visits. Book a supplier review.",
    opener: "Hi Margaret, how often do patients still miss appointments after a reminder?",
  },
} satisfies Record<PersonaId, { goal: string; opener: string }>;
