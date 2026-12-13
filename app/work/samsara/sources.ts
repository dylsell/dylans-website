// Public Samsara publications. Dates refer to the publication, not the filming date.
const blog = "https://www.samsara.com/blog/";
const press = "https://www.samsara.com/company/news/press-releases/";
const customer = "https://www.samsara.com/customers/";
const youtube = "https://www.youtube.com/watch?v=";

export const demoId = "awgpZUD2dl8";
export const demo = youtube + demoId;
export const session =
  "https://reg.samsarabeyond.com/flow/samsara/beyond26/websitecatalog/page/catalogpage?search=%22Dylan%20Sellberg%22";
export const product = "https://www.samsara.com/products/platform/ai-fleet-management";
export const launch = press + "agent-studio";
export const results = press + "q3-fiscal-year-27-results";
export const report =
  "https://s29.q4cdn.com/853855404/files/content_files/Q3-FY27-Shareholder-Letter.pdf#page=4";
export const examples = blog + "turning-operational-data-into-action-with-samsara-ai";
export const voice =
  blog +
  "from-reports-to-real-time-intervention-building-a-voice-agent-for-missed-vehicle-inspections";
export const mcp = blog + "introducing-samsara-mcp";
export const spaces = blog + "november-2026-product-roundup";
export const reviews = blog + "g2-winter-2027";

type Source = [title: string, href: string, publisher: string, date?: string];

export const collections: { title: string; items: Source[] }[] = [
  {
    title: "Press & results",
    items: [
      ["Agent Studio adoption and usage in Q3 FY27", results, "Earnings release", "Dec 3"],
      ["The Agent Studio product spotlight", report, "Shareholder letter · PDF", "Dec 3"],
      [
        "Agent Studio launches in Europe",
        press + "samsara-go-beyond-europe-26",
        "Press release",
        "Nov 17",
      ],
      ["Agent Studio opens to all customers", launch, "Press release", "Oct 13"],
      [
        "Samsara MCP connects fleet data to other AI tools",
        "https://investors.samsara.com/news/news-details/2026/Samsara-MCP-Brings-Live-Operational-Context-Into-the-AI-Tools-Teams-Already-Use/default.aspx",
        "Press release",
        "Sep 22",
      ],
      [
        "New agents for safety, maintenance, and dispatch",
        press + "q2-fiscal-year-27-results",
        "Earnings release",
        "Sep 3",
      ],
      [
        "The Agent Studio announcement at Beyond",
        press + "samsara-launches-new-agentic-capabilities-to-automate-tedious-operational-tasks",
        "Press release",
        "Jun 24",
      ],
    ],
  },
  {
    title: "Videos & events",
    items: [
      [
        "24 Days of Agents · Prioritizing inspection defects",
        youtube + "kAV2UUoAHUk",
        "YouTube",
        "Dec",
      ],
      ["The Agent Studio launch film", youtube + "vGRMj0zjTWQ", "YouTube", "Oct 13"],
      ["Building an agent live with Market Express", youtube + "D1-UAHdfWX8", "YouTube", "Aug 13"],
      ["Introducing Agent Studio · Keynote excerpt", youtube + "tga9uBfCGys", "YouTube", "Jun 26"],
      [
        "My session with Blackwood Solutions and Grand Isle Shipyard",
        session,
        "Beyond program",
        "Jun 25",
      ],
      ["The full Samsara Beyond 2026 keynote", youtube + "ECmPuuUWe2k", "YouTube", "Jun 25"],
      ["My launch walkthrough with David Gal", demo, "YouTube", "Jun 24"],
      ["How we built Samsara Assistant", youtube + "rmZtDbYWfJc", "YouTube", "Jun 8"],
    ],
  },
  {
    title: "Customer stories",
    items: [
      [
        "Grand Isle Shipyard investigates vehicles that stop reporting",
        "https://www.youtube.com/shorts/pRwo3dlSS3U",
        "YouTube Shorts",
        "Dec",
      ],
      [
        "Smart Care Solutions tracks time spent picking up parts",
        "https://www.youtube.com/shorts/fgGBRlUx4k4",
        "YouTube Shorts",
        "Dec",
      ],
      [
        "Jordan Carriers uses agents to coach nearly 1,000 drivers",
        reviews,
        "Customer roundup",
        "Dec 2",
      ],
      [
        "Goggins Transport UK gets a driver hours briefing at 7 a.m.",
        blog + "go-beyond-europe-2026-announcements",
        "Go Beyond Europe",
        "Nov 17",
      ],
      [
        "Six field examples, from driver ID to inspection reports",
        examples,
        "Launch stories",
        "Oct 13",
      ],
      [
        "JLL replaces support tickets with custom fleet reports",
        "https://www.samsara.com/uk/customers/jll",
        "Samsara Assistant",
      ],
      [
        "JoyRide Logistics answers questions and builds reports in minutes",
        customer + "joyride-logistics",
        "Samsara Assistant",
      ],
      [
        "Hull’s Environmental runs driver performance reports",
        customer + "hulls-environmental-services",
        "Samsara Assistant",
      ],
      [
        "Greenways Landscape Services learns the platform",
        customer + "greenways-landscape-services",
        "Samsara Assistant",
      ],
      [
        "Fence & Deck Connection teaches more people to pull reports",
        customer + "fence-and-deck-connection",
        "Samsara Assistant",
      ],
    ],
  },
  {
    title: "Product & engineering",
    items: [
      ["Agent Studio, Assistant, and MCP", product, "Platform overview"],
      ["Recurring reports, shared spaces, and connectors", spaces, "Product update", "Nov 18"],
      ["How permissions work in Samsara MCP", mcp, "Product blog", "Sep 22"],
      [
        "Agent templates for technician performance reports",
        blog + "september-product-updates-2026",
        "Product update",
        "Sep 16",
      ],
      ["Building a voice agent for missed vehicle inspections", voice, "Engineering", "Aug 12"],
      [
        "Agent Studio opens early access with 15+ templates",
        blog + "samsaras-new-innovations-digitally-transform-operations",
        "Product blog",
        "Jun 24",
      ],
      [
        "What we announced at Beyond 2026",
        blog +
          "announcing-new-innovations-to-reduce-risk-increase-efficiency-and-digitally-transform-operations",
        "Event recap",
        "Jun 24",
      ],
      [
        "Start-of-day briefings and coaching tools for managers",
        blog + "samsara-coach-for-safety-and-new-ai-tools",
        "Product blog",
        "Mar 10",
      ],
      [
        "Introducing Samsara Coach for Safety",
        blog + "introducing-samsara-coach",
        "Product blog",
        "Feb 5",
      ],
      [
        "Connect an AI client to Samsara MCP",
        "https://developers.samsara.com/docs/mcp",
        "Developer guide",
      ],
      [
        "Streaming voice sessions from Agent Studio",
        "https://developers.samsara.com/changelog/new-beta-api-get-agent-studiovoice-sessionsstream",
        "Beta API",
      ],
    ],
  },
  {
    title: "Social posts",
    items: [
      [
        "Prioritizing defects before vehicles leave the yard",
        "https://x.com/Samsara/status/2130671406014660964",
        "X",
        "Dec 9",
      ],
      [
        "24 Days of Agents · Maintenance and vendor follow-ups",
        "https://www.linkedin.com/posts/samsara_24-days-of-agents-with-samsara-activity-7536097010958057472-p4M0",
        "LinkedIn",
        "Dec 8",
      ],
      [
        "A monthly safety report for leadership",
        "https://x.com/Samsara/status/2129969328984371323",
        "X",
        "Dec 7",
      ],
      [
        "How agents support drivers and warehouse teams",
        "https://www.linkedin.com/posts/samsara_how-can-ai-agents-support-drivers-and-warehouse-activity-7533814872699109376-ebKS",
        "LinkedIn",
        "Dec 2",
      ],
      [
        "24 Days of Agents · Safety scores and coaching briefs",
        "https://www.linkedin.com/posts/samsara_24-days-of-agents-with-samsara-activity-7533565588674293760--7q-",
        "LinkedIn",
        "Dec 1",
      ],
      [
        "Go Beyond Europe in London",
        "https://www.linkedin.com/posts/samsara_samsaragobeyond-activity-7528437274435305472-oPjU",
        "LinkedIn",
        "Nov 17",
      ],
      [
        "Build a chat or voice agent in plain language",
        "https://www.facebook.com/SamsaraHQ/videos/did-you-know-you-can-describe-a-task-in-plain-language-and-build-an-ai-agent-to-/2067099577278065/",
        "Facebook",
        "Nov 2",
      ],
      [
        "Agent Studio reaches general availability",
        "https://www.facebook.com/SamsaraHQ/videos/from-the-back-office-to-the-drivers-seat-ai-is-becoming-part-of-how-operational-/1082224721341604/",
        "Facebook",
        "Oct 13",
      ],
      [
        "Connecting fleet and business data with MCP",
        "https://www.facebook.com/SamsaraHQ/videos/ai-is-changing-how-teams-get-work-done-and-samsara-data-can-now-flow-directly-in/1522348466590876/",
        "Facebook",
        "Sep 22",
      ],
      [
        "Agent Studio and the new hardware at Beyond",
        "https://www.linkedin.com/posts/samsara_physical-ai-is-here-and-its-built-for-the-activity-7483251810133151745-smsQ",
        "LinkedIn",
        "Jul 15",
      ],
      [
        "Behind the scenes at Beyond 2026",
        "https://www.instagram.com/reel/DaDzBIvpL95/",
        "Instagram",
        "Jun 26",
      ],
      [
        "The Beyond launch announcement",
        "https://www.linkedin.com/posts/samsara_announcing-new-innovations-to-reduce-risk-activity-7475606202870239232-I_Mr",
        "LinkedIn",
        "Jun 24",
      ],
    ],
  },
];
