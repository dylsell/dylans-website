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
      "How we gave a real estate listing, a subscription or a shipment its own place in HubSpot, from import to reporting.",
  },
  {
    slug: "chatspot",
    title: "ChatSpot",
    year: "2023",
    duration: "0:28",
    caption: "How ChatSpot turned a sentence into a company search",
    talk: "hT4NvY1vbK0",
    intro:
      "Dharmesh Shah built an alpha you could talk to. I came back to HubSpot to help a small team figure out which conversations were worth having twice.",
    summary:
      "From Dharmesh Shah’s alpha to a working CRM assistant, told through 19 posts and the demos I recorded along the way.",
  },
  {
    slug: "breeze",
    title: "Breeze",
    year: "2024",
    duration: "0:37",
    caption: "The request we kept hearing from ChatSpot users",
    talk: "QP0SHDV_7Ts",
    intro:
      "Customers liked talking to ChatSpot. They also kept asking why they had to leave HubSpot to do it. That question changed where we built AI and how we brought it to market.",
    summary:
      "How teams across HubSpot brought an assistant, four agents, data enrichment and 80+ AI features together under one name.",
  },
  {
    slug: "breeze-agents",
    title: "Breeze Agents",
    year: "2025",
    duration: "0:43",
    caption: "Configuring Call Recap Agent and checking its work in the CRM",
    talk: "qHXMlj6fdrI",
    intro:
      "Every sales team has an opinion about what belongs in a call recap. Breeze Studio gave them a place to teach an agent their version, then see what it put on the record.",
    summary:
      "Building Breeze Studio and Marketplace so teams could choose an agent, give it instructions and check its work.",
  },
] as const;

export type Launch = (typeof launches)[number];

export const interview =
  "https://aptitude8.com/podcast/dylan-sellberg-redefining-the-crm-landscape-with-chatspot";
