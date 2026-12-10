// Display data only (brief 1.1 and 1.3). Prompts and voices are F6's job.
import type { PersonaId } from "@/lib/call-hooks";

export type PersonaDisplay = {
  id: PersonaId;
  name: string;
  age: number;
  business: string;
  difficulty: "Easy" | "Medium" | "Hard";
  description: string;
};

export const PERSONAS: Record<PersonaId, PersonaDisplay> = {
  priya: {
    id: "priya",
    name: "Priya",
    age: 34,
    business: "Café owner, Leeds",
    difficulty: "Easy",
    description: "Friendly but distracted. It's the lunch rush.",
  },
  dave: {
    id: "dave",
    name: "Dave",
    age: 51,
    business: "Plumber, Croydon",
    difficulty: "Medium",
    description: "Grumpy, under a sink. You get one chance.",
  },
  margaret: {
    id: "margaret",
    name: "Margaret",
    age: 58,
    business: "Office manager, dental practice, Bristol",
    difficulty: "Hard",
    description: "Has heard every pitch. Enjoys dismantling them.",
  },
};

export const PERSONA_IDS = Object.keys(PERSONAS) as PersonaId[];

export function getPersona(id: string): PersonaDisplay | undefined {
  return (PERSONAS as Record<string, PersonaDisplay>)[id];
}
