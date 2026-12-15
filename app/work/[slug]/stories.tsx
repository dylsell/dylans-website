import ExternalArrow from "@/app/components/ExternalArrow";
import type { ReactNode } from "react";
import { customObjectsInventors, formatNames } from "../inventors";
import { interview, type Launch } from "../launches";
import ChatSpotArchive from "./ChatSpotArchive";

function Section({
  title,
  children,
  sources,
}: {
  title: string;
  children: ReactNode;
  sources: [string, string][];
}) {
  return (
    <section className="border-t border-line pt-8">
      <h2 className="mb-5 font-display text-4xl leading-tight sm:text-5xl">
        {title}
      </h2>
      <div className="space-y-5 text-[17px] leading-[1.75] text-paper/80">
        {children}
      </div>
      <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm">
        {sources.map(([label, href]) => (
          <li key={href}>
            <a
              className="text-amber underline-offset-4 hover:underline"
              href={href}
            >
              {label} <ExternalArrow />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CustomObjects() {
  return (
    <>
      <Section
        title="Give the house its own record"
        sources={[
          [
            "My launch essay",
            "https://product.hubspot.com/blog/custom-objects",
          ],
          [
            "How the API worked",
            "https://developers.hubspot.com/blog/introducing-custom-objects-for-hubspot",
          ],
          [
            "Brian on why customers outgrew HubSpot",
            "https://www.fool.com/earnings/call-transcripts/2020/11/06/hubspot-inc-hubs-q3-2020-earnings-call-transcript/#:~:text=We%20have%20customers%20that%20outgrow%20us",
          ],
        ]}
      >
        <p>
          In our launch demo, the house was 16 Cherry Street in Somerville. You
          could put that address on a contact, but what happens when the seller
          changes the price? You’d have to find every interested buyer and
          update the same fact over and over.
        </p>
        <p>
          As the product manager for Custom Objects, I worked with the CRM team
          to let customers define a new kind of record. A brokerage could create
          a Listing, put the price on it once, then link it to the seller,
          prospective buyers and deals. A training company could do the same
          with courses and students.
        </p>
        <p>
          There was a business reason to take this on, too. Brian Halligan told
          investors that the limits of our data model were one reason growing
          companies left HubSpot. We wanted customers to be able to change how
          they ran their business and keep their CRM.
        </p>
      </Section>
      <Section
        title="What had to work on day one"
        sources={[
          [
            "The INBOUND 2020 announcement",
            "https://www.hubspot.com/company-news/hubspot-launches-new-features-at-inbound-2020",
          ],
          [
            "Yamini on customer demand · p. 12",
            "https://www.hubspot.com/hubfs/HubSpot%2C%20Inc.%2C%20Q1%202021%20Earnings%20Call%2C%20May%2005%2C%202021.pdf#page=12",
          ],
        ]}
      >
        <p>
          We usually shipped the smallest useful piece first. Here, the smallest
          useful piece was surprisingly big. A broker needed to import listings,
          run a workflow when a price changed and report on inventory. A new
          table alone would have sent them right back to a spreadsheet.
        </p>
        <p>
          HubSpot made this a company-wide P0, our highest priority. Teams
          across the product made those records work in familiar places from day
          one. On September 22, 2020, Custom Objects was part of both the Sales
          Hub Enterprise relaunch and the Marketing Hub announcement.
        </p>
        <p>
          We were deliberately conservative about setup. People who’d
          implemented other CRMs told us how hard it was to undo a complicated
          data model. At launch, we required an API call to define a type and
          included ten types by default. Once a type existed, the people using
          it could work in the same screens they already knew.
        </p>
      </Section>
      <Section
        title="The people behind the launch"
        sources={[
          [
            "The Custom Objects patent",
            "https://patents.google.com/patent/US12511256B2/en",
          ],
          [
            "2020 keynote · 36:11",
            "https://www.youtube.com/watch?v=Yu_lOIo6HmY&t=2171s",
          ],
          [
            "2021 Spotlight",
            "https://www.youtube.com/watch?v=2eAUr96G-6I&t=1064s",
          ],
        ]}
      >
        <p>
          I share the patent with {formatNames(customObjectsInventors)}. The
          launch also depended on the teams who rebuilt imports, workflows and
          reporting around records whose names we couldn’t predict.
        </p>
        <p>
          In the film, Brian Halligan sets out the problem of adapting to
          changing customers and Christopher O’Donnell announces the release. A
          year later, Dharmesh Shah and Yamini Rangan put words to the two sides
          of that work. The CRM should feel simple to the people using it, and
          the customer should feel known from one interaction to the next.
        </p>
      </Section>
    </>
  );
}

function ChatSpot() {
  return (
    <>
      <Section
        title="Back for the alpha"
        sources={[
          [
            "Dharmesh’s launch post",
            "https://www.linkedin.com/posts/dharmesh_say-hi-to-chatspotai-the-all-in-one-ai-activity-7038504107321479168-UwZy",
          ],
          [
            "My return to HubSpot",
            "https://www.linkedin.com/posts/dylsell_chatgpt-power-tool-for-marketing-and-sales-activity-7053727098699419648-dGQg",
          ],
          [
            "The concierge application",
            "https://patents.google.com/patent/US20240211439A1/en",
          ],
        ]}
      >
        <p>
          I’d been following ChatSpot since Dharmesh launched it in March 2023.
          When I came back in April to lead product for AI Innovation, I asked
          anyone trying it for work to send me a message. By the following
          Monday, I was writing the first weekly update.
        </p>
        <p>
          The early team did double duty. We built the parts that understood a
          request and the tools that did something with it. For a search like
          “find SaaS companies in Massachusetts,” the model figured out what
          kind of search to run. We turned that into a query for Clearbit and
          gave the rep a way to add a match to HubSpot. Dharmesh and I are
          co-inventors on the resulting AI concierge patent application.
        </p>
      </Section>
      <Section
        title="What we learned shipping weekly"
        sources={[
          [
            "The April alpha",
            "https://blog.chatspot.ai/yipee-its-chatspot-3-alpha",
          ],
          [
            "The May 8 speed update",
            "https://blog.chatspot.ai/faster-in-more-ways-than-one",
          ],
          [
            "The June 20 bug report",
            "https://blog.chatspot.ai/your-new-competitive-advantage",
          ],
          [
            "Writing style and context",
            "https://blog.chatspot.ai/now-its-personal-chatspots-biggest-leap-yet",
          ],
          [
            "The five favorite prompts",
            "https://blog.chatspot.ai/your-favorite-prompts",
          ],
        ]}
      >
        <p>
          <strong className="text-paper">
            Speed mattered more than the model number.
          </strong>{" "}
          A month after we introduced GPT-4, we moved some responses back to
          GPT-3.5. That cut the wait right where a rep might be working through
          a list of prospects. We also made funding results easier to scan and
          added the next action right there in the answer.
        </p>
        <p>
          <strong className="text-paper">The demos kept us honest.</strong> On
          June 20, I had to explain why even “create contact” sometimes failed.
          We steered people toward templates while we fixed CRM prompts. Eight
          days later I could show several working again, along with a way to
          send a teammate a link to the exact template. In July, we added
          settings that let ChatSpot pick up a person’s writing style.
        </p>
        <p>
          <strong className="text-paper">
            The routine jobs were worth watching.
          </strong>{" "}
          On August 9 we shipped CRM record summaries. Three weeks later, they
          were already on our list of five favorite prompts. Reading a long
          trail of notes before a call was exactly the sort of chore we could
          take away.
        </p>
      </Section>
      <Section
        title="The request that led to Breeze"
        sources={[
          [
            "HubSpot’s INBOUND 2023 report",
            "https://www.hubspot.com/company-news/inbound-2023-hubspot-ai-sales-hub",
          ],
          ["My interview with Connor Jeffers", interview],
          [
            "Building the language team",
            "https://www.linkedin.com/posts/dylsell_hiring-my-team-is-hiring-an-pmspm-based-activity-7168241402823311360-KZLm",
          ],
          [
            "What users told us",
            "https://blog.chatspot.ai/weve-been-listening",
          ],
        ]}
      >
        <p>
          By INBOUND, HubSpot reported 80,000 people had tried ChatSpot.
          Jennifer Stone and I showed the beta together in Boston. The feedback
          we kept getting was simple. People wanted this help inside the record
          they were already looking at.
        </p>
        <p>
          I’d seen a version of this with Custom Objects. To reach the whole
          product, we needed to give other teams something they could build on.
          We started building shared language tools for text and speech. The
          teams building sales, marketing and service products could then decide
          what help made sense on each screen.
        </p>
      </Section>
      <ChatSpotArchive />
    </>
  );
}

const launchRecap =
  "https://www.linkedin.com/posts/jenniferstone16_thats-a-wrap-inbound-2024-a-few-highlights-activity-7244031733883453440-W8Aa";
const introduction =
  "https://www.hubspot.com/company-news/spotlight-product-deep-dive-ai-made-easy-with-breeze-hubspots-new-ai-to-power-the-customer-platform";
const intelligence =
  "https://www.hubspot.com/company-news/spotlight-product-deep-dive-the-complete-customer-picture-with-breeze-intelligence-hubspots-new-data-enrichment-and-buyer-intent-solution";
const agentsRelease = "https://www.hubspot.com/company-news/build-your-ai-team";

function Breeze() {
  return (
    <>
      <Section
        title="How we landed on Breeze"
        sources={[
          [
            "ChatSpot moves into HubSpot",
            "https://blog.chatspot.ai/chatspot-is-moving-into-hubspot",
          ],
          ["Jennifer’s launch recap", launchRecap],
          [
            "The Fall 2024 launch",
            "https://www.hubspot.com/spotlight/fall2024",
          ],
        ]}
      >
        <p>
          By 2024, teams across HubSpot were building AI into dozens of places.
          A customer could be using it to write an email, summarize a ticket and
          research a company without knowing what else was available.
        </p>
        <p>
          I kicked off Breeze and led the launch across HubSpot. My job was to
          bring the product, engineering, design, brand, marketing and commercial
          teams together. We had to agree on what we’d build, what we’d call it,
          how we’d price it and how we’d introduce it to customers.
        </p>
        <p>
          Jennifer Stone, Nik Skogsberg and Amy Marino were part of the naming
          work. As Jennifer later recalled, Breeze was one of more than 50
          ideas. Andy Pitre summed up the promise at launch. Breeze should be
          as easy to pick up as a consumer AI tool and know enough about your
          business to be useful on the first try.
        </p>
      </Section>
      <Section
        title="What we put on stage"
        sources={[
          ["Meet Copilot and the four agents", introduction],
          ["The Intelligence demos", intelligence],
          [
            "Our three-part introduction · 17:02",
            "https://www.youtube.com/watch?v=QP0SHDV_7Ts&t=1022s",
          ],
        ]}
      >
        <p>
          In our INBOUND session, Kieran Flanagan opened with how he used AI in
          his own marketing work. I took the product walkthrough. We had more
          than 80 AI features, so we organized the launch around three things a
          customer could do.
        </p>
        <p>
          <strong className="text-paper">Ask Copilot for help.</strong> We
          brought ChatSpot into HubSpot. When you opened Copilot on a deal, it
          could summarize activity and suggest questions about that deal. The
          starting point changed with the page.
        </p>
        <p>
          <strong className="text-paper">Hand a job to an agent.</strong> In our
          launch demos, Leeyman Yousuf introduced Content Agent and Social Media
          Agent, Christine Cho showed Prospecting Agent, and Vijay Vadlamani
          introduced Customer Agent. The service team could give that agent a
          knowledge base and have it pass the difficult cases to a person.
        </p>
        <p>
          <strong className="text-paper">
            Fill in missing data with Intelligence.
          </strong>{" "}
          Karen Ng introduced this part of Breeze. Adam Webster, Alex Smith and
          Matt Sornson showed enrichment, buyer intent and shorter forms. If we
          already knew a company’s size, we could spare a new lead the question.
        </p>
      </Section>
      <Section
        title="The first pricing and rollout plan"
        sources={[
          [
            "Customer Agent access · 34:19",
            "https://www.youtube.com/watch?v=QP0SHDV_7Ts&t=2058s",
          ],
          [
            "Copilot availability · 28:00",
            "https://www.youtube.com/watch?v=QP0SHDV_7Ts&t=1678s",
          ],
          [
            "October 2024 US dollar pricing · p. 79",
            "https://www.avidlyagency.com/hubfs/.Avidly%20HubSpot%20BU%20Assets%20and%20Files/HSBU%20Marketing%20Folder/HUGs/2024%20HUG%20Event%204%20-%20October%202024%20-%20Manchester%20Attendee%20Copy.pdf#page=79",
          ],
          [
            "HubSpot’s launch webinar · p. 16",
            "https://www.hubspot.com/hubfs/Breeze%20Intelligence%20%2B%20Smart%20CRM%20Launch%20Webinar%20_%20Q4%202024%20_%20EMEA%20EN%20Deck.pdf#page=16",
          ],
        ]}
      >
        <p>
          Our go-to-market plan gave everyone a place to start and each team a
          reason to go deeper. We opened the Copilot beta to every HubSpot tier,
          including Free. We introduced the agents through the products people
          already used. For example, Service Hub Professional and Enterprise
          customers could try Customer Agent in public beta, while their peers
          in Marketing Hub could join the private beta for Social Media Agent.
        </p>
        <p>
          For Intelligence, we priced enrichment by volume. A small team
          updating a few records each week had a different need from a team
          cleaning up a database of thousands.
        </p>
        <div>
          <p className="mb-3 font-mono text-xs tracking-wider text-muted uppercase">
            Breeze Intelligence · Monthly credits · Fall 2024
          </p>
          <dl className="grid grid-cols-3 border-y border-line">
            {[
              ["100", "$30"],
              ["1,000", "$150"],
              ["10,000", "$700"],
            ].map(([credits, price]) => (
              <div key={credits} className="py-4">
                <dt className="text-sm text-muted">{credits} credits</dt>
                <dd className="font-display text-4xl text-paper">{price}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>
      <Section
        title="The team behind Breeze"
        sources={[["Launch credits from Jennifer Stone", launchRecap]]}
      >
        <p>
          The people on stage were a small part of this. Alongside the
          presenters, our AI product team included Andi Lozano, Lucy Solaski,
          Adam Stevenson, Teddy Burns, Lukas Pleva, Amanda Schumacher, Kelly
          Yuen and Jessica Park.
        </p>
        <p>
          Jennifer Stone, Nisha Goklaney, Maranda Tanner and Irina Nica brought
          the product marketing work together. Corey Braccialini, Jamie
          Gillingham, Megan Malarkey, Shadé Olasimbo, Leticia De Bortoli,
          McKenzie Mayer, Maddy Clark, Jovoney Morton, Orla Heneghan, Jamie Hill
          and Maggie Butler were among the colleagues who helped get Breeze out
          the door.
        </p>
      </Section>
    </>
  );
}

function Agents() {
  return (
    <>
      <Section
        title="From four agents to a marketplace"
        sources={[
          [
            "My INBOUND recap",
            "https://www.linkedin.com/posts/dylsell_in-23-we-launched-chatspot-helping-you-activity-7376997341565915136-SfMH",
          ],
          ["HubSpot’s 2025 release", agentsRelease],
          [
            "My HubSpot speaker bio",
            "https://unbound.hubspot.com/speakers/dylan-sellberg",
          ],
        ]}
      >
        <p>
          We launched four agents in 2024. A year later, HubSpot reported that
          Customer Agent was resolving at least 65% of conversations
          automatically. The next question for our team was how to give
          customers more say in the way an agent worked.
        </p>
        <p>
          I led product for the AI platform and agent experiences. At INBOUND in
          San Francisco, I introduced Breeze Marketplace and Breeze Studio in
          public beta. Customers could browse more than 20 agents and
          assistants, install one for a job they recognized, then adapt it to
          their own business.
        </p>
      </Section>
      <Section
        title="A call recap you can check"
        sources={[
          [
            "The full Call Recap demo · 4:36",
            "https://www.youtube.com/watch?v=qHXMlj6fdrI&t=276s",
          ],
          [
            "Design support from 500 Stories",
            "https://www.linkedin.com/posts/500-stories_a-design-support-from-us-amazing-work-by-activity-7377270344644083713-dKJ2",
          ],
        ]}
      >
        <p>
          For the demo, I picked a job I knew from my time on Calling. I
          installed Call Recap Agent and added one instruction to the prompt our
          team had written. Put the follow-ups at the top of the notes. Then I
          gave it a transcript, a company domain and a contact email.
        </p>
        <p>
          The important moment came when I opened the CRM. The agent had logged
          the note on the record, with the action items first. You could look at
          the same screen a rep would open after a call and see whether the
          instruction had worked.
        </p>
        <p>
          Our engineering and design teams made that possible by giving agents
          access to the right knowledge and tools. The team at 500 Stories
          helped us show the work on stage.
        </p>
      </Section>
      <Section
        title="What the beta teams taught us"
        sources={[
          [
            "Ashby and Sendoso at INBOUND · 27:43",
            "https://www.youtube.com/watch?v=qHXMlj6fdrI&t=1663s",
          ],
        ]}
      >
        <p>
          Britney Talty at Ashby gave us a way to measure the value of that
          demo. Her customer success team had been spending about half an hour
          on admin after a call. With Call Recap Agent, they had notes in the
          CRM and a follow-up email nearly ready to send in about 30 seconds.
        </p>
        <p>
          Cheema, a software engineer at Sendoso, connected a custom tool so an
          agent could send a gift. I liked showing those examples together. The
          first was a job we’d anticipated. The second came from a partner who
          knew what their customers needed.
        </p>
      </Section>
      <Section
        title="What customers could change"
        sources={[
          [
            "Packaging and permissions · 29:13",
            "https://www.youtube.com/watch?v=qHXMlj6fdrI&t=1753s",
          ],
          ["The launch lineup", agentsRelease],
        ]}
      >
        <p>
          Teams could build custom assistants, supply their own documents and
          edit existing agents. Agent managers could set permissions. Building
          an agent entirely from scratch was still ahead of us.
        </p>
        <p>
          We started rolling Studio out to Starter customers at launch. Most
          agents could be tried without spending credits then. Data Agent,
          Prospecting Agent and Customer Agent were the exceptions, with terms
          on their listings.
        </p>
      </Section>
    </>
  );
}

export const stories: Record<Launch["slug"], () => ReactNode> = {
  "custom-objects": CustomObjects,
  chatspot: ChatSpot,
  breeze: Breeze,
  "breeze-agents": Agents,
};
