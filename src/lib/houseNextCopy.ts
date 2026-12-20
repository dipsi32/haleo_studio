// The words under the /house briefing (src/components/house/HouseNext.tsx), checked
// by houseNextCopy.test.ts. The record suggests; the person tells us why they came.
export const HOUSE_NEXT = {
  title: "What brings you here today?",
  sub: "Now you've seen the record, we can dig into the part you care about.",
  intents: [
    { id: "curious", title: "Just curious about my home", line: "Keep this briefing handy. It's yours to share or come back to." },
    { id: "fix", title: "Planning repairs or a remodel", line: "Turn your photos into a scope, and see who's done that work nearby." },
    { id: "hire", title: "Choosing a contractor", line: "Paste their names. See each one's city record, and what to ask them." },
    { id: "buysell", title: "Buying or selling", line: "What to ask the seller, or what to close out before you list." },
  ],
  buySell: [
    { as: "buyer", label: "I'm buying" },
    { as: "seller", label: "I'm selling" },
  ],
  share: {
    eyebrow: "Your briefing is ready",
    title: "Who else should see this?",
    line: "Your partner, the agent, whoever's about to work on the house. They'll see what the city's records say, in the same plain words.",
    button: "Share the briefing",
    copied: "Link copied",
    neighbor: "Or send a neighbor the lookup for their own house",
    privacy: "The link carries the address and the public record. Nothing about you: no name, no email.",
  },
};
