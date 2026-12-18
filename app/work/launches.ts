export const launches = [
  {
    slug: "custom-objects",
    title: "Custom Objects",
    year: "2020",
    talk: null,
    duration: "1:18",
    caption: "The launch and the CRM vision behind it · INBOUND 2020 and 2021",
    intro:
      "A house can have ten interested buyers. A buyer can tour ten houses. Where do you put the house in a CRM built around people and companies?",
    summary:
      "If you sell houses, where do you put the house in HubSpot? We wanted a listing to be as easy to work with as a contact.",
  },
  {
    slug: "chatspot",
    title: "ChatSpot",
    year: "2023",
    duration: "0:28",
    caption: "How ChatSpot turned a sentence into a company search",
    talk: "hT4NvY1vbK0",
    intro:
      "I’d been following ChatSpot since the day Dharmesh Shah launched it. A few weeks later I was back at HubSpot working on it.",
    summary:
      "I recorded weekly demos as we built ChatSpot. Looking back at all 19, you can see where customers changed our plans.",
  },
  {
    slug: "breeze",
    title: "Breeze",
    year: "2024",
    duration: "0:37",
    caption: "The request we kept hearing from ChatSpot users",
    talk: "QP0SHDV_7Ts",
    intro:
      "We kept hearing a pretty fair question. If I’m already looking at a deal in HubSpot, why do I have to leave HubSpot to ask ChatSpot about it?",
    summary:
      "We had more than 80 AI features across HubSpot. How would a customer know where to start?",
  },
  {
    slug: "breeze-agents",
    title: "Breeze Agents",
    year: "2025",
    duration: "0:43",
    caption: "Configuring Call Recap Agent and checking its work in the CRM",
    talk: "qHXMlj6fdrI",
    intro:
      "I wanted the follow-ups at the top of my call notes. Your team might want something else. How easy could we make it for each of us to change what the agent does?",
    summary:
      "I gave Call Recap Agent one extra instruction in Breeze Studio. Then I opened the CRM to check its work.",
  },
] as const;

export type Launch = (typeof launches)[number];

export const interview =
  "https://aptitude8.com/podcast/dylan-sellberg-redefining-the-crm-landscape-with-chatspot";
