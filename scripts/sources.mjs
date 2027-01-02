// Every place an edition reads from. A short list, on purpose: people and labs we would name to a friend.
// `top` marks the ones everybody in the field knows and respects. They come first, always. Anybody else only gets in with
// something exceptional (EXCEPTIONAL in curate.mjs).
// Who may be here is in rules.mjs, with the work each person is known for. Nobody gets in for having a good blog.
// News comes from whoever made the thing. A new lab or tool worth following gets a line of its own here, because somebody
// else's post about it never gets in (`secondhand` in curate.mjs).
// The test for adding one: would someone like Emil Kowalski or Karri Saarinen send its best piece to a colleague?
// Never because it has nice pictures, a lot of followers or a lot of posts. No link collections, no
// news sites that cover everything, nobody whose subject is their own audience, nobody who mostly writes about politics.
//
// `days` is how far back it may reach. Labs and tools get days, because news gets old. The best designers write rarely and
// their essays keep, so they get a year (nothing ever runs twice, see data/history.json). Without that, a quiet week has no
// design in it, and something that isn't design gets in instead. That happened on January 1, 2027.
// `section` is only used to keep the shortlist balanced. What a story is filed under depends on what it's about, and the
// editor never sees this one. `never` is a section a source can't be in. `topic` keeps only one category of a feed.
// `weight` is a starting score for the shortlist. `person` marks someone writing under their own
// name. `index` is a blog with no feed, and `under` is where on that site its articles live (with a feed,
// it leaves out what isn't there, like videos). `art` marks the ones who make or choose their pictures with care.
// Theirs are used unless something is wrong with them. Everyone else's have to be very good.
// `who` tells readers who a person is. It comes from their own site (checked 2026-12-28). People with an essay on
// the Shelf have theirs in public/people.json. `least` is how many words a piece needs, for people who also post short notes.
// `video` is a YouTube channel: conferences, studios and tools with a name, not people who make videos for a living.
/** What a magazine about everything has to have in its headline before we look at it. */
const ABOUT_SCREENS = /\b(AI|apps?|software|interfaces?|websites?|digital|fonts?|typefaces?|typography|brand(s|ing)?|rebrand\w*|identity|logos?|graphic design|motion|animation|touchscreen|Apple|Google|OpenAI|Anthropic|Figma|Nothing’?'?s?)\b/i;

export const SOURCES = [
  // AI: the labs
  { name: 'Anthropic', art: true, top: true, section: 'AI', weight: 10, days: 5, url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_news.xml' },
  { name: 'OpenAI', art: true, top: true, section: 'AI', weight: 10, days: 5, url: 'https://openai.com/news/rss.xml' },
  { name: 'Anthropic Research', art: true, top: true, section: 'AI', weight: 9, days: 7, url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_research.xml' },
  { name: 'Claude', art: true, top: true, section: 'AI', weight: 8, days: 7, url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_claude.xml' },
  { name: 'Google DeepMind', art: true, top: true, section: 'AI', weight: 10, days: 7, url: 'https://deepmind.google/blog/rss.xml' },
  { name: 'Google Labs', art: true, top: true, section: 'AI', weight: 7, days: 10, url: 'https://blog.google/technology/google-labs/rss/' },
  { name: 'Mistral', art: true, section: 'AI', weight: 7, days: 7, url: 'https://mistral.ai/news/rss' },
  { name: 'SpaceX Super Intelligence', art: true, top: true, section: 'AI', weight: 10, days: 14, index: 'https://spacexsi.com/news', skip: /partner|government|onegov|bedrock|foundry|copilot|vertex|databricks/i }, // makes Grok, and was xAI
  { name: 'Thinking Machines', art: true, top: true, section: 'AI', weight: 8, days: 21, index: 'https://thinkingmachines.ai/blog/' },
  { name: 'World Labs', art: true, top: true, section: 'AI', weight: 8, days: 21, index: 'https://www.worldlabs.ai/blog' },
  { name: 'Black Forest Labs', art: true, top: true, section: 'AI', weight: 8, days: 21, index: 'https://bfl.ai/blog' },
  // AI: the people who measure it
  // AI: people who use it and think about it
  { name: 'Ethan Mollick', art: true, top: true, section: 'AI', weight: 10, days: 60, person: true, who: 'Professor at Wharton who studies how people work with AI, and wrote Co-Intelligence.', url: 'https://www.oneusefulthing.org/feed' },
  { name: 'Andrej Karpathy', top: true, section: 'AI', weight: 11, days: 120, person: true, url: 'https://karpathy.bearblog.dev/feed/' },
  { name: 'Demis Hassabis', top: true, section: 'AI', weight: 10, days: 120, person: true, url: 'https://demishassabis.substack.com/feed' },
  { name: 'Sam Altman', top: true, section: 'AI', weight: 7, days: 14, person: true, who: 'CEO of OpenAI.', url: 'https://blog.samaltman.com/posts.atom' },
  { name: 'Fei-Fei Li', top: true, section: 'AI', weight: 9, days: 120, person: true, who: 'Computer scientist at Stanford who co-founded World Labs, and is now chief scientist of AMD.', url: 'https://drfeifei.substack.com/feed' },
  { name: 'Dario Amodei', top: true, section: 'AI', weight: 10, days: 90, person: true, index: 'https://www.darioamodei.com', under: '/post/' },
  { name: 'Lilian Weng', top: true, section: 'AI', weight: 10, days: 120, person: true, who: 'AI researcher who has kept a public notebook of long explanations since 2017.', url: 'https://lilianweng.github.io/index.xml' },
  { name: 'Dwarkesh Patel', top: true, section: 'AI', weight: 7, days: 21, person: true, who: 'Host of a podcast with long interviews about AI, science and history.', url: 'https://www.dwarkesh.com/feed' },
  { name: 'Every', art: true, section: 'AI', weight: 7, days: 45, url: 'https://every.to/source-code/feed' },

  // Design: the tools
  { name: 'Figma', art: true, top: true, section: 'Design', weight: 9, days: 10, url: 'https://www.figma.com/blog/feed/atom.xml' },
  { name: 'Framer', art: true, top: true, section: 'Design', weight: 9, days: 14, index: 'https://www.framer.com/updates' },
  { name: 'Linear', art: true, top: true, section: 'Design', weight: 9, days: 10, url: 'https://linear.app/rss/changelog.xml' },
  { name: 'Paper', art: true, top: true, section: 'Design', weight: 9, days: 21, index: 'https://paper.design/blog' },
  { name: 'Flora', art: true, top: true, section: 'Design', weight: 9, days: 30, index: 'https://flora.ai/blog' },
  { name: 'Raycast', art: true, top: true, section: 'Design', weight: 7, days: 10, url: 'https://www.raycast.com/rss/feed.xml' },
  { name: 'The Browser Company', top: true, section: 'Design', weight: 8, days: 180, url: 'https://browsercompany.substack.com/feed' },
  { name: 'Lux', art: true, section: 'Design', weight: 8, days: 21, url: 'https://www.lux.camera/rss/' },
  { name: 'Microsoft Design', art: true, top: true, section: 'Design', weight: 7, days: 180, url: 'https://microsoft.design/feed/' },
  { name: 'Runway', art: true, top: true, section: 'Design', weight: 8, days: 30, index: 'https://runwayml.com/news' },
  { name: 'Spline', art: true, section: 'Design', weight: 7, days: 30, index: 'https://spline.design/blog' },
  { name: 'Notion', art: true, section: 'Design', weight: 7, days: 21, index: 'https://www.notion.com/blog' },
  { name: 'Apple', art: true, top: true, section: 'Design', weight: 8, days: 14, url: 'https://www.apple.com/newsroom/rss-feed.rss', skip: /Apple (TV|Music|Arcade|Podcasts|Fitness|Card|Pay)|MLS|F1|Formula|store|partnership|manufactur|assembly|award|research study|\(RED\)/i },
  { name: 'Linear', top: true, art: true, section: 'Design', weight: 8, days: 120, url: 'https://linear.app/rss/now.xml' },
  // Design: studios
  { name: 'Pentagram', top: true, art: true, section: 'Design', weight: 8, days: 30, who: 'Design studio owned by its partners, known for some of the best-known logos there are.', url: 'https://www.pentagram.com/feed', skip: /Interview|Journal|Magazine|Award|Chosen|Podcast|Panel|Lecture|Talk|Jury|Year in Review|Asks|Exhibition|Parade/i },
  // Design: magazines, for brands, type and products, with pictures someone chose. They cover much more than our subject,
  // and the guide says what stays out.
  { name: 'It’s Nice That', art: true, top: true, section: 'Design', weight: 7, days: 21, url: 'https://feeds2.feedburner.com/itsnicethat/SlXC', only: ABOUT_SCREENS },
  // Design: people
  { name: 'Julie Zhuo', top: true, section: 'Design', weight: 9, days: 365, person: true, who: 'Founder of Sundial who led design at Facebook and wrote The Making of a Manager.', url: 'https://lg.substack.com/feed' },
  { name: 'Paul Jun', top: true, section: 'Design', weight: 11, days: 365, person: true, url: 'https://pauljun.substack.com/feed' },
  { name: 'Emil Kowalski', top: true, section: 'Design', weight: 11, days: 365, person: true, index: 'https://emilkowal.ski', under: 'https://aiforui.dev/' },
  { name: 'Karri Saarinen', art: true, top: true, section: 'Design', weight: 11, days: 365, person: true, url: 'https://karrisaarinen.com/rss.xml' },
  { name: 'Ryo Lu', top: true, section: 'Design', weight: 11, days: 365, person: true, who: 'Designer who writes about software as a medium.', url: 'https://ryo.lu/journal/rss.xml' },
  { name: 'Thiago Costa', art: true, top: true, section: 'Design', weight: 11, days: 365, person: true, who: 'Designer and co-founder of Fey, a finance app that is now part of Wealthsimple.', index: 'https://tcosta.com/', under: '/' },
  { name: 'Rauno Freiberg', art: true, top: true, section: 'Design', weight: 11, days: 365, person: true, index: 'https://rauno.me/craft' },
  { name: 'Jenny Wen', top: true, section: 'Design', weight: 10, days: 365, person: true, index: 'https://jennywen.ca/notes' },
  { name: 'Amelia Wattenberger', art: true, top: true, section: 'Design', weight: 11, days: 365, person: true, url: 'https://wattenberger.com/rss.xml' },
  { name: 'John Maeda', top: true, section: 'Design', weight: 8, days: 365, person: true, who: 'Designer who ran the Rhode Island School of Design and wrote The Laws of Simplicity.', url: 'https://maeda.pm/feed/' },
  { name: 'Jason Fried', top: true, section: 'Design', weight: 8, days: 365, person: true, who: 'Co-founder of 37signals, which makes Basecamp and HEY.', url: 'https://world.hey.com/jason/feed.atom' },
  { name: 'Raphael Salaja', art: true, top: true, section: 'Design', weight: 10, days: 365, person: true, who: 'Design engineer at Warp, based in Ireland.', url: 'https://www.raphaelsalaja.com/rss' },
  { name: 'Gabriel Valdivia', top: true, section: 'Design', weight: 10, days: 365, person: true, who: 'Designer who leads design for young startups, a few at a time.', url: 'https://www.gabrielvaldivia.com/notes/rss.xml' },
  { name: 'Matt Ström-Awn', top: true, art: true, section: 'Design', weight: 10, days: 365, person: true, who: 'Runs the design studio mu.design, and led design teams at Stripe and The Wall Street Journal.', url: 'https://mattstromawn.com/feed.xml' },
  { name: 'Mike Davidson', top: true, section: 'Design', weight: 9, days: 365, person: true, who: 'Design executive at Microsoft who has kept a blog for more than twenty years.', url: 'https://mikeindustries.com/blog/feed' },
  { name: 'Frank Chimero', art: true, top: true, section: 'Design', weight: 10, days: 365, person: true, who: 'Brand designer who founded Studio Frank and wrote The Shape of Design.', url: 'https://frankchimero.com/feed.xml' },
  { name: 'Interfaces', top: true, art: true, section: 'Design', weight: 10, days: 365, who: 'A magazine about design engineering by Jakub Krehel.', index: 'https://interfaces.dev', under: '/magazine/issues/' },
  { name: 'David Hoang', top: true, section: 'Design', weight: 8, days: 120, person: true, who: 'Leads design for AI at Atlassian, and worked at Replit and Webflow before.', url: 'https://www.proofofconcept.pub/feed' },
  { name: 'Scott Belsky', top: true, section: 'Design', weight: 8, days: 180, person: true, who: 'Founder of Behance and investor who writes about where technology and creative work are going.', url: 'https://www.implications.com/feed' },
  { name: 'Tommy Geoco', top: true, section: 'Design', weight: 8, days: 180, person: true, who: 'Designer who runs UX Tools, a publication about design tools and design jobs.', index: 'https://www.uxtools.co/blog' },
  { name: 'Patrick Morgan', top: true, section: 'Design', weight: 8, days: 180, person: true, who: 'Product design leader who writes Unknown Arts, about designing in the age of AI.', url: 'https://www.unknownarts.co/feed' },
  { name: 'Benji Taylor', top: true, art: true, section: 'Design', weight: 11, days: 365, person: true, index: 'https://benji.org' },
  { name: 'Sam Henri Gold', top: true, art: true, section: 'Design', weight: 9, days: 180, person: true, who: 'Product design engineer at Tolan in New York who also keeps an archive of early iPhone apps.', url: 'https://samhenri.gold/feed.xml' },
  { name: 'Andy Allen', top: true, art: true, section: 'Design', weight: 11, days: 365, person: true, who: 'Designer behind !Boring Software, who also designed Paper, the drawing app for iPad.', index: 'https://www.notboring.software/words' },
  { name: 'Karl Koch', top: true, section: 'Design', weight: 8, days: 90, person: true, who: 'Design engineer at DuckDuckGo.', url: 'https://karlkoch.me/rss.xml', skip: /^Weekly Links/ },
  { name: 'Jakub Krehel', top: true, section: 'Design', weight: 10, days: 365, person: true, url: 'https://jakub.kr/api/rss' },
  { name: 'Maggie Appleton', art: true, top: true, section: 'Design', weight: 10, days: 365, person: true, url: 'https://maggieappleton.com/rss.xml' },
  { name: 'Tobias van Schneider', art: true, top: true, section: 'Design', weight: 9, days: 365, person: true, who: 'Designer who founded the studio HOVS and makes mymind.', url: 'https://vanschneider.com/feed' },
  { name: 'Steph Ango', top: true, section: 'Design', weight: 9, days: 365, person: true, url: 'https://stephango.com/feed.xml' },
  { name: 'Brian Lovin', top: true, section: 'Design', weight: 8, days: 180, person: true, who: 'Software designer who works on AI products at Notion.', url: 'https://brianlovin.com/writing/rss.xml' },
  { name: 'Luke Wroblewski', top: true, section: 'Design', weight: 8, days: 180, least: 250, person: true, who: 'Designer of AI products at Sutter Hill Ventures, and a product director at Google before that.', url: 'https://www.lukew.com/rss' },

  // Code: the tools
  { name: 'Cursor', art: true, top: true, section: 'Engineering', weight: 8, days: 21, index: 'https://cursor.com/blog' },
  { name: 'Anthropic Engineering', art: true, top: true, section: 'Engineering', weight: 9, days: 60, url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_engineering.xml' },
  { name: 'Vercel', art: true, top: true, section: 'Engineering', weight: 6, days: 5, least: 200, url: 'https://vercel.com/atom' },
  { name: 'tldraw', art: true, section: 'Engineering', weight: 7, days: 14, url: 'https://tldraw.dev/rss.xml' },
  { name: 'Ink & Switch', art: true, top: true, section: 'Engineering', weight: 8, days: 90, url: 'https://www.inkandswitch.com/index.xml' },
  // Code: people
  { name: 'Boris Cherny', top: true, section: 'Engineering', weight: 10, days: 90, person: true, who: 'Engineer at Anthropic who created Claude Code.', url: 'https://borischerny.com/feed' },
  { name: 'Geoffrey Litt', top: true, section: 'Engineering', weight: 10, days: 180, person: true, url: 'https://www.geoffreylitt.com/feed.xml' },
  { name: 'Linus Lee', art: true, top: true, section: 'Engineering', weight: 9, days: 180, person: true, url: 'https://thesephist.com/index.xml' },
  { name: 'Shu Ding', top: true, section: 'Engineering', weight: 8, days: 30, person: true, who: 'Software engineer at Vercel.', url: 'https://shud.in/feed.xml' },
  { name: 'Armin Ronacher', section: 'Engineering', weight: 7, days: 45, least: 350, person: true, who: 'Engineer who created the web framework Flask and founded Earendil.', url: 'https://lucumr.pocoo.org/feed.atom' },
  { name: 'Mario Zechner', section: 'Engineering', weight: 7, days: 365, person: true, who: 'Independent developer who built the coding agent Pi.', url: 'https://mariozechner.at/rss.xml' },
  { name: 'Josh Comeau', section: 'Engineering', weight: 7, days: 60, person: true, who: 'Developer and teacher who makes interactive courses about the web.', url: 'https://www.joshwcomeau.com/rss.xml' },
  { name: 'Maxime Heckel', art: true, section: 'Engineering', weight: 8, days: 180, person: true, who: 'Frontend engineer in New York who writes about shaders and 3D on the web.', url: 'https://blog.maximeheckel.com/rss.xml' },
  { name: 'Alex Harri', art: true, section: 'Engineering', weight: 10, days: 365, person: true, who: 'Engineer at Paper who builds tools for designers and writes about math and design.', url: 'https://alexharri.com/rss.xml' },
  { name: 'Dan Abramov', section: 'Engineering', weight: 8, days: 180, person: true, who: 'Software engineer who worked on React.', url: 'https://overreacted.io/atom.xml' },
  { name: 'Hamel Husain', section: 'AI', weight: 8, days: 60, person: true, who: 'Works on testing AI products at OpenAI, and before that at GitHub and Airbnb.', url: 'https://hamel.dev/index.xml' },
  { name: 'Eugene Yan', section: 'AI', weight: 8, days: 60, person: true, who: 'Works on AI systems at Anthropic, and before that at Amazon, on features for Kindle.', url: 'https://eugeneyan.com/rss/' },
  { name: 'Peter Steinberger', section: 'Engineering', weight: 9, days: 365, person: true, who: 'Developer who created OpenClaw, an open source AI assistant, and now builds personal agents at OpenAI.', url: 'https://steipete.me/rss.xml' },
  { name: 'Addy Osmani', section: 'Engineering', weight: 8, days: 120, person: true, who: 'Works on Claude Code at Anthropic, after more than 14 years at Google.', url: 'https://addyosmani.com/rss.xml' },
  { name: 'Jason Liu', section: 'AI', weight: 7, days: 180, person: true, who: 'Engineer on the Codex team at OpenAI.', url: 'https://jxnl.co/feed_rss_created.xml' },
  { name: 'Greg Brockman', top: true, section: 'AI', weight: 9, days: 180, person: true, who: 'Co-founder and president of OpenAI.', url: 'https://blog.gregbrockman.com/feed' },
  { name: 'Latent Space', top: true, section: 'AI', weight: 8, days: 45, who: 'A podcast and newsletter by swyx for people who build with AI.', url: 'https://latent.space/feeds/all.xml', skip: /AINews|Greatest Hits/i },
  { name: 'shadcn', top: true, section: 'Engineering', weight: 8, days: 30, who: 'The maker of shadcn/ui, the components many AI tools build with.', url: 'https://ui.shadcn.com/rss.xml' },
  { name: 'Mitchell Hashimoto', top: true, section: 'Engineering', weight: 8, days: 120, person: true, url: 'https://mitchellh.com/feed.xml' },

  // Talks and films, from YouTube. Three in an edition at most.
  { name: 'Hatch Conference', top: true, section: 'Design', weight: 9, days: 365, who: 'A conference in Berlin for experienced designers.', video: 'UC2fWPPz3TVhVWcqWT-D6ufA' },
  { name: 'Flora', top: true, section: 'Design', weight: 8, days: 14, who: 'A canvas for making images and films with AI.', video: 'UC04o6kQ6ttQiYx1Dx8QG7qQ' },
  { name: 'Dive Club', top: true, section: 'Design', weight: 8, days: 365, who: 'Interviews with product designers about how they work.', video: 'UCkCnraWwlnBw1_i7C9-3p0w' },
  { name: 'Linear', top: true, section: 'Design', weight: 8, days: 14, who: 'A tool for planning and building software.', video: 'UCWivgq8xSp7QcXVyPHml-Aw' },
  { name: 'Figma', top: true, section: 'Design', weight: 7, days: 14, who: 'A tool for designing software together.', video: 'UCQsVmhSa4X-G3lHlUtejzLA' },
  { name: 'Paper', top: true, section: 'Design', weight: 7, days: 21, who: 'A design tool built on the code of the web.', video: 'UCcP5eVhyXKkCYI0Qo548XsA' },
  { name: 'beyond tellerrand', top: true, section: 'Design', weight: 9, days: 365, who: 'A conference in Düsseldorf and Berlin about design and technology.', video: 'UCTmgiUv2MGSFy7Wt-cMDpOw' },
  { name: 'Google Design', top: true, section: 'Design', weight: 8, days: 365, who: 'The design teams at Google.', video: 'UClKO7be7O9cUGL94PHnAeOA' },
  { name: 'Michał Malewicz', top: true, section: 'Design', weight: 8, days: 180, person: true, who: 'Designer with more than 25 years of experience who teaches interface design.', video: 'UC_Dq0oUEi7uXhdUX8prunbw' },
  { name: 'Anthropic', top: true, section: 'AI', weight: 8, days: 10, video: 'UCrDwWp7EBBv4NwvScIpBDOA' },
  { name: 'Claude', top: true, section: 'AI', weight: 7, days: 10, video: 'UCV03SRZXJEz-hchIAogeJOg' },
  { name: 'Google DeepMind', top: true, section: 'AI', weight: 8, days: 10, video: 'UCP7jMXSY2xbc3KCAE0MHQ-A' },
  { name: 'AI Engineer', section: 'Engineering', weight: 6, days: 10, who: 'A conference for people who build with AI.', video: 'UCLKPca3kwwd-B59HNr-_lvA' },
  { name: 'Ink & Switch', top: true, section: 'Engineering', weight: 8, days: 90, video: 'UCvqZRozEv2J5Cpjpqjta_Nw' },
];

// Hacker News brings nothing in. A story from the list above that people there are talking about moves up.
export const TALK = { hn: 'topstories', take: 150, minPoints: 60 };
