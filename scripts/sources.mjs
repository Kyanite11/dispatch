// Every place an edition reads from. A short list, on purpose: people and labs we would name to a friend.
// The test for adding one: would someone like Emil Kowalski or Karri Saarinen send its best piece to a colleague?
// Never because it has nice pictures, a lot of followers or a lot of posts. No link collections, no
// news sites that cover everything, nobody whose subject is their own audience, nobody who mostly writes about politics.
//
// `days` is how far back it may reach. Labs get a few days. People write rarely and their essays
// keep, so they get weeks (nothing ever runs twice, see data/history.json).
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
  { name: 'Anthropic', art: true, section: 'AI', weight: 10, days: 5, url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_news.xml' },
  { name: 'OpenAI', art: true, section: 'AI', weight: 10, days: 5, url: 'https://openai.com/news/rss.xml' },
  { name: 'Anthropic Research', art: true, section: 'AI', weight: 9, days: 7, url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_research.xml' },
  { name: 'Claude', art: true, section: 'AI', weight: 8, days: 7, url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_claude.xml' },
  { name: 'Google DeepMind', art: true, section: 'AI', weight: 10, days: 7, url: 'https://deepmind.google/blog/rss.xml' },
  { name: 'Google Labs', art: true, section: 'AI', weight: 7, days: 10, url: 'https://blog.google/technology/google-labs/rss/' },
  { name: 'Mistral', art: true, section: 'AI', weight: 7, days: 7, url: 'https://mistral.ai/news/rss' },
  { name: 'Thinking Machines', art: true, section: 'AI', weight: 8, days: 21, index: 'https://thinkingmachines.ai/blog/' },
  { name: 'World Labs', art: true, section: 'AI', weight: 8, days: 21, index: 'https://www.worldlabs.ai/blog' },
  { name: 'Black Forest Labs', art: true, section: 'AI', weight: 8, days: 21, index: 'https://bfl.ai/blog' },
  // AI: the people who measure it
  { name: 'Artificial Analysis', section: 'AI', weight: 8, days: 7, index: 'https://artificialanalysis.ai/articles' },
  { name: 'Arena', section: 'AI', weight: 6, days: 10, index: 'https://arena.ai/blog/' },
  { name: 'Epoch AI', art: true, section: 'AI', weight: 7, days: 14, url: 'https://epoch.ai/atom.xml' },
  { name: 'METR', section: 'AI', weight: 6, days: 14, url: 'https://metr.org/feed.xml' },
  // AI: people who use it and think about it
  { name: 'Ethan Mollick', art: true, section: 'AI', weight: 10, days: 14, person: true, who: 'Professor at Wharton who studies how people work with AI, and wrote Co-Intelligence.', url: 'https://www.oneusefulthing.org/feed' },
  { name: 'Andrej Karpathy', section: 'AI', weight: 11, days: 30, person: true, url: 'https://karpathy.bearblog.dev/feed/' },
  { name: 'Demis Hassabis', section: 'AI', weight: 10, days: 30, person: true, url: 'https://demishassabis.substack.com/feed' },
  { name: 'Sam Altman', section: 'AI', weight: 7, days: 14, person: true, who: 'CEO of OpenAI.', url: 'https://blog.samaltman.com/posts.atom' },
  { name: 'Fei-Fei Li', section: 'AI', weight: 9, days: 30, person: true, who: 'Computer scientist at Stanford who co-founded World Labs, and is now chief scientist of AMD.', url: 'https://drfeifei.substack.com/feed' },
  { name: 'Dario Amodei', section: 'AI', weight: 10, days: 30, person: true, index: 'https://www.darioamodei.com', under: '/post/' },
  { name: 'Lilian Weng', section: 'AI', weight: 10, days: 45, person: true, who: 'AI researcher who has kept a public notebook of long explanations since 2017.', url: 'https://lilianweng.github.io/index.xml' },
  { name: 'Drew Breunig', section: 'AI', weight: 8, days: 14, least: 300, person: true, who: 'Co-founder of Cmpnd, which works on DSPy, a tool for building with language models.', url: 'https://www.dbreunig.com/feed.xml' },
  { name: 'Simon Willison', section: 'AI', weight: 7, days: 5, least: 400, person: true, who: 'Developer who co-created Django and writes about AI tools almost every day.', url: 'https://simonwillison.net/atom/everything/' },
  { name: 'Nathan Lambert', section: 'AI', weight: 7, days: 7, person: true, who: 'Machine learning researcher who runs Trillium Labs, a nonprofit for open AI research.', url: 'https://www.interconnects.ai/feed' },
  { name: 'Dwarkesh Patel', section: 'AI', weight: 7, days: 10, person: true, who: 'Host of a podcast with long interviews about AI, science and history.', url: 'https://www.dwarkesh.com/feed' },
  { name: 'Timothy B. Lee', section: 'AI', weight: 7, days: 10, person: true, who: 'Reporter with a degree in computer science who has written about technology for more than a decade.', url: 'https://www.understandingai.org/feed' },
  { name: 'Sebastian Raschka', section: 'AI', weight: 8, days: 21, person: true, who: 'AI engineer and former statistics professor who wrote Build a Large Language Model (From Scratch).', url: 'https://magazine.sebastianraschka.com/feed' },
  { name: 'Eugene Yan', section: 'AI', weight: 8, days: 30, person: true, who: 'Works on AI systems at Anthropic, and before that at Amazon, where he built features for Kindle.', url: 'https://eugeneyan.com/rss/' },
  { name: 'Hamel Husain', section: 'AI', weight: 8, days: 30, person: true, who: 'Works on testing AI products at OpenAI, and before that at GitHub and Airbnb.', url: 'https://hamel.dev/index.xml' },
  { name: 'Max Woolf', section: 'AI', weight: 8, days: 21, person: true, who: 'Data scientist in San Francisco who tests AI models on his own projects.', url: 'https://minimaxir.com/index.xml' },
  { name: 'Matt Webb', section: 'AI', weight: 8, days: 21, person: true, least: 300, who: 'Co-founder of Inanimate, which makes AI devices, and of the design studio BERG before that.', url: 'https://interconnected.org/home/feed' },
  { name: 'Every', art: true, section: 'AI', weight: 7, days: 21, url: 'https://every.to/source-code/feed' },

  // Design: the tools
  { name: 'Figma', art: true, section: 'Design', weight: 9, days: 10, url: 'https://www.figma.com/blog/feed/atom.xml' },
  { name: 'Framer', art: true, section: 'Design', weight: 9, days: 14, index: 'https://www.framer.com/updates' },
  { name: 'Linear', art: true, section: 'Design', weight: 9, days: 10, url: 'https://linear.app/rss/changelog.xml' },
  { name: 'Paper', art: true, section: 'Design', weight: 9, days: 21, index: 'https://paper.design/blog' },
  { name: 'Flora', art: true, section: 'Design', weight: 9, days: 30, index: 'https://flora.ai/blog' },
  { name: 'Krea', art: true, section: 'Design', weight: 8, days: 21, index: 'https://www.krea.ai/blog' },
  { name: 'Raycast', art: true, section: 'Design', weight: 7, days: 10, url: 'https://www.raycast.com/rss/feed.xml' },
  { name: 'The Browser Company', section: 'Design', weight: 8, days: 30, url: 'https://browsercompany.substack.com/feed' },
  { name: 'iA', art: true, section: 'Design', weight: 8, days: 21, least: 250, url: 'https://ia.net/feed' },
  { name: 'Lux', art: true, section: 'Design', weight: 8, days: 21, url: 'https://www.lux.camera/rss/' },
  { name: 'Microsoft Design', art: true, section: 'Design', weight: 7, days: 21, url: 'https://microsoft.design/feed/' },
  { name: 'Runway', art: true, section: 'Design', weight: 8, days: 30, index: 'https://runwayml.com/news' },
  { name: 'Spline', art: true, section: 'Design', weight: 7, days: 30, index: 'https://spline.design/blog' },
  { name: 'Rive', art: true, section: 'Design', weight: 7, days: 45, index: 'https://rive.app/blog' },
  { name: 'Notion', art: true, section: 'Design', weight: 7, days: 21, index: 'https://www.notion.com/blog' },
  { name: 'Granola', art: true, section: 'Design', weight: 7, days: 30, index: 'https://www.granola.ai/blog' },
  { name: 'Apple', art: true, section: 'Design', weight: 8, days: 14, url: 'https://www.apple.com/newsroom/rss-feed.rss', skip: /Apple (TV|Music|Arcade|Podcasts|Fitness|Card|Pay)|MLS|F1|Formula|store|partnership|manufactur|assembly|award|research study|\(RED\)/i },
  { name: 'Google Fonts', art: true, section: 'Design', weight: 6, days: 30, url: 'https://fonts.googleblog.com/feeds/posts/default' },
  { name: 'Pangram Pangram', art: true, section: 'Design', weight: 7, days: 45, index: 'https://pangrampangram.com/blogs/journal' },
  // Design: magazines, for brands, type and products, with pictures someone chose. They cover much more than our subject,
  // and the guide says what stays out.
  { name: 'Dezeen', art: true, section: 'Design', weight: 8, days: 21, url: 'https://www.dezeen.com/technology/feed/', only: ABOUT_SCREENS },
  { name: 'It’s Nice That', art: true, section: 'Design', weight: 7, days: 21, url: 'https://feeds2.feedburner.com/itsnicethat/SlXC', only: ABOUT_SCREENS },
  // Design: people
  { name: 'Julie Zhuo', section: 'Design', weight: 9, days: 30, person: true, who: 'Founder of Sundial who led design at Facebook and wrote The Making of a Manager.', url: 'https://lg.substack.com/feed' },
  { name: 'Mike Davidson', section: 'Design', weight: 9, days: 45, person: true, who: 'Design executive at Microsoft who has kept a blog for more than twenty years.', url: 'https://mikeindustries.com/blog/feed' },
  { name: 'Ahmad Shadeed', art: true, section: 'Design', weight: 7, days: 21, person: true, who: 'Designer who codes and wrote a book about debugging CSS.', url: 'https://ishadeed.com/feed.xml' },
  { name: 'Paul Jun', section: 'Design', weight: 11, days: 45, person: true, url: 'https://pauljun.substack.com/feed' },
  { name: 'Emil Kowalski', section: 'Design', weight: 11, days: 30, person: true, index: 'https://emilkowal.ski', under: 'https://aiforui.dev/' },
  { name: 'Karri Saarinen', art: true, section: 'Design', weight: 11, days: 30, person: true, url: 'https://karrisaarinen.com/rss.xml' },
  { name: 'Ryo Lu', section: 'Design', weight: 11, days: 30, person: true, who: 'Designer who writes about software as a medium.', url: 'https://ryo.lu/journal/rss.xml' },
  { name: 'Thiago Costa', art: true, section: 'Design', weight: 11, days: 45, person: true, who: 'Designer and co-founder of Fey, a finance app that is now part of Wealthsimple.', index: 'https://tcosta.com/', under: '/' },
  { name: 'Raphael Salaja', art: true, section: 'Design', weight: 10, days: 30, person: true, who: 'Design engineer at Warp, based in Ireland.', url: 'https://www.raphaelsalaja.com/rss' },
  { name: 'Rauno Freiberg', art: true, section: 'Design', weight: 11, days: 45, person: true, index: 'https://rauno.me/craft' },
  { name: 'Jenny Wen', section: 'Design', weight: 10, days: 45, person: true, index: 'https://jennywen.ca/notes' },
  { name: 'Amelia Wattenberger', art: true, section: 'Design', weight: 11, days: 30, person: true, url: 'https://wattenberger.com/rss.xml' },
  { name: 'Jakub Krehel', section: 'Design', weight: 10, days: 30, person: true, url: 'https://jakub.kr/api/rss' },
  { name: 'Maggie Appleton', art: true, section: 'Design', weight: 10, days: 30, person: true, url: 'https://maggieappleton.com/rss.xml' },
  { name: 'Matt Ström-Awn', art: true, section: 'Design', weight: 10, days: 21, person: true, who: 'Designer and coach who is an editor of the design tokens standard at the W3C.', url: 'https://mattstromawn.com/feed.xml' },
  { name: 'Gabriel Valdivia', section: 'Design', weight: 10, days: 21, person: true, url: 'https://www.gabrielvaldivia.com/notes/rss.xml' },
  { name: 'Tobias van Schneider', art: true, section: 'Design', weight: 9, days: 30, person: true, who: 'Designer who founded the studio HOVS and makes mymind.', url: 'https://vanschneider.com/feed' },
  { name: 'Marcin Wichary', art: true, section: 'Design', weight: 8, days: 10, least: 350, person: true, url: 'https://unsung.aresluna.org/feed.xml' },
  { name: 'Steph Ango', section: 'Design', weight: 9, days: 30, person: true, url: 'https://stephango.com/feed.xml' },
  { name: 'Frank Chimero', art: true, section: 'Design', weight: 10, days: 30, person: true, url: 'https://frankchimero.com/feed.xml' },
  { name: 'Sam Henri Gold', section: 'Design', weight: 9, days: 30, person: true, who: 'Designer and engineer who keeps early iPhone software alive.', url: 'https://samhenri.gold/feed.xml', under: 'https://samhenri.gold/blog/' },
  { name: 'Brian Lovin', section: 'Design', weight: 8, days: 21, person: true, who: 'Software designer who works on AI products at Notion.', url: 'https://brianlovin.com/writing/rss.xml' },
  { name: 'Luke Wroblewski', section: 'Design', weight: 8, days: 14, least: 250, person: true, who: 'Designer of AI products at Sutter Hill Ventures, and a product director at Google before that.', url: 'https://www.lukew.com/rss' },

  // Code: the tools
  { name: 'Cursor', art: true, section: 'Engineering', weight: 8, days: 10, index: 'https://cursor.com/blog' },
  { name: 'Anthropic Engineering', art: true, section: 'Engineering', weight: 9, days: 21, url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_engineering.xml' },
  { name: 'Zed', section: 'Engineering', weight: 7, days: 21, least: 250, url: 'https://zed.dev/blog.rss' },
  { name: 'Amp', art: true, section: 'Engineering', weight: 6, days: 14, least: 200, url: 'https://ampcode.com/news.rss' },
  { name: 'Vercel', art: true, section: 'Engineering', weight: 6, days: 5, least: 200, url: 'https://vercel.com/atom' },
  { name: 'tldraw', art: true, section: 'Engineering', weight: 7, days: 14, url: 'https://tldraw.dev/rss.xml' },
  { name: 'Ink & Switch', art: true, section: 'Engineering', weight: 8, days: 21, url: 'https://www.inkandswitch.com/index.xml' },
  // Code: people
  { name: 'Sean Goedecke', section: 'Engineering', weight: 8, days: 14, person: true, who: 'Software engineer in Australia who writes about AI and how large companies work.', url: 'https://www.seangoedecke.com/rss.xml' },
  { name: 'Mario Zechner', section: 'Engineering', weight: 7, days: 30, person: true, who: 'Independent developer who built the coding agent Pi.', url: 'https://mariozechner.at/rss.xml' },
  { name: 'Boris Cherny', section: 'Engineering', weight: 10, days: 14, person: true, who: 'Engineer at Anthropic who created Claude Code.', url: 'https://borischerny.com/feed' },
  { name: 'Geoffrey Litt', section: 'Engineering', weight: 10, days: 30, person: true, url: 'https://www.geoffreylitt.com/feed.xml' },
  { name: 'Linus Lee', art: true, section: 'Engineering', weight: 9, days: 30, person: true, url: 'https://thesephist.com/index.xml' },
  { name: 'Robin Sloan', art: true, section: 'Engineering', weight: 8, days: 14, least: 350, person: true, url: 'https://www.robinsloan.com/feed.xml' },
  { name: 'Shu Ding', section: 'Engineering', weight: 8, days: 30, person: true, who: 'Software engineer at Vercel.', url: 'https://shud.in/feed.xml' },
  { name: 'Mitchell Hashimoto', section: 'Engineering', weight: 8, days: 30, person: true, url: 'https://mitchellh.com/feed.xml' },
  { name: 'Armin Ronacher', section: 'Engineering', weight: 7, days: 14, least: 350, person: true, who: 'Software developer who made Flask and founded Earendil.', url: 'https://lucumr.pocoo.org/feed.atom' },
  { name: 'Nikita Prokopov', section: 'Engineering', weight: 8, days: 30, person: true, url: 'https://tonsky.me/atom.xml' },
  { name: 'Dan Abramov', section: 'Engineering', weight: 8, days: 30, person: true, who: 'Software engineer who worked on React.', url: 'https://overreacted.io/atom.xml' },
  { name: 'Josh Comeau', section: 'Engineering', weight: 7, days: 30, person: true, who: 'Developer and teacher who makes interactive courses about the web.', url: 'https://www.joshwcomeau.com/rss.xml' },
  { name: 'Maxime Heckel', art: true, section: 'Engineering', weight: 8, days: 45, person: true, who: 'Frontend engineer in New York who writes about shaders and 3D on the web.', url: 'https://blog.maximeheckel.com/rss.xml' },
  { name: 'Sam Rose', section: 'Engineering', weight: 8, days: 45, person: true, who: 'Developer who writes visual, interactive essays about software.', url: 'https://samwho.dev/rss.xml' },
  { name: 'Alex Harri', art: true, section: 'Engineering', weight: 10, days: 60, person: true, who: 'Engineer at Paper who builds tools for designers and writes about math and design.', url: 'https://alexharri.com/rss.xml' },

  // Talks and films, from YouTube. Three in an edition at most.
  { name: 'Hatch Conference', section: 'Design', weight: 9, days: 21, who: 'A conference in Berlin for experienced designers.', video: 'UC2fWPPz3TVhVWcqWT-D6ufA' },
  { name: 'Flora', section: 'Design', weight: 8, days: 14, who: 'A canvas for making images and films with AI.', video: 'UC04o6kQ6ttQiYx1Dx8QG7qQ' },
  { name: 'Dive Club', section: 'Design', weight: 8, days: 14, who: 'Interviews with product designers about how they work.', video: 'UCkCnraWwlnBw1_i7C9-3p0w' },
  { name: 'Linear', section: 'Design', weight: 8, days: 14, who: 'A tool for planning and building software.', video: 'UCWivgq8xSp7QcXVyPHml-Aw' },
  { name: 'Figma', section: 'Design', weight: 7, days: 14, who: 'A tool for designing software together.', video: 'UCQsVmhSa4X-G3lHlUtejzLA' },
  { name: 'Paper', section: 'Design', weight: 7, days: 21, who: 'A design tool built on the code of the web.', video: 'UCcP5eVhyXKkCYI0Qo548XsA' },
  { name: 'beyond tellerrand', section: 'Design', weight: 9, days: 45, who: 'A conference in Düsseldorf and Berlin about design and technology.', video: 'UCTmgiUv2MGSFy7Wt-cMDpOw' },
  { name: 'Readymag', section: 'Design', weight: 7, days: 45, who: 'A tool for designing websites.', video: 'UCz3Ylsb-JuM76cS1nsfyCLw' },
  { name: 'Google Design', section: 'Design', weight: 8, days: 45, who: 'The design teams at Google.', video: 'UClKO7be7O9cUGL94PHnAeOA' },
  { name: 'Michał Malewicz', section: 'Design', weight: 8, days: 21, person: true, who: 'Designer with more than 25 years of experience who teaches interface design.', video: 'UC_Dq0oUEi7uXhdUX8prunbw' },
  { name: 'Anthropic', section: 'AI', weight: 8, days: 10, video: 'UCrDwWp7EBBv4NwvScIpBDOA' },
  { name: 'Claude', section: 'AI', weight: 7, days: 10, video: 'UCV03SRZXJEz-hchIAogeJOg' },
  { name: 'Google DeepMind', section: 'AI', weight: 8, days: 10, video: 'UCP7jMXSY2xbc3KCAE0MHQ-A' },
  { name: '3Blue1Brown', section: 'AI', weight: 8, days: 30, who: 'Animated explanations of math by Grant Sanderson.', video: 'UCYO_jab_esuFRV4b17AJtAw' },
  { name: 'AI Engineer', section: 'Engineering', weight: 6, days: 10, who: 'A conference for people who build with AI.', video: 'UCLKPca3kwwd-B59HNr-_lvA' },
  { name: 'Ink & Switch', section: 'Engineering', weight: 8, days: 45, video: 'UCvqZRozEv2J5Cpjpqjta_Nw' },
];

// Hacker News brings nothing in. A story from the list above that people there are talking about moves up.
export const TALK = { hn: 'topstories', take: 150, minPoints: 60 };
