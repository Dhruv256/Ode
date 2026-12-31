export const themes = { retro_os: "Retro OS", midnight: "Midnight", scrapbook: "Scrapbook" };
export const tones = {
  funny: "Funny & Chaotic",
  heartfelt: "Sweet & Heartfelt",
  roast: "Light-hearted Roast",
};
export const benefits = {
  funny: "Unlimited nonsense and good vibes",
  heartfelt: "A listening ear, even at 2 a.m.",
  roast: "Free reality checks, on demand",
};
export const notes = {
  funny:
    "Here’s to another year of turning a five-minute catch-up into a three-hour conversation. I’m saving you a seat for every ridiculous plan we come up with in 2027.",
  heartfelt:
    "Some of my favourite moments this year were ordinary days made better by you. I hope 2027 gives you as much joy as you’ve brought into my life.",
  roast:
    "I reviewed your friendship performance. Reply speed needs work, but you still make me laugh harder than anyone else. You’re in for another year. Try to be on time.",
};
export type Wish = {
  id?: string;
  token?: string;
  published: boolean;
  name: string;
  theme: keyof typeof themes;
  tone: keyof typeof tones;
  message: string;
  photos: string[];
};
export type Greeting = Pick<Wish, "name" | "theme" | "tone" | "message" | "photos">;
