// What may be in Dispatch, whoever edits it. editor.md explains it to the editor, and this is the part that doesn't depend on
// anybody's judgment. Every story goes through broken() right before it's printed, and the checks run it on the edition, the
// sources and the shelf.
//   1. News comes from whoever made the thing. Grok from SpaceX, Claude from Anthropic. Never somebody's post about it.
//   2. A person is here for their work and because the people who design and build with AI look up to them. Any one of these says
//      so: they made something others use, they design or lead at a place known for it, or Dive Club, Config or Hatch puts them
//      on stage. Having few followers doesn't count against anybody, and having a blog doesn't count for anybody. Each one is
//      listed below with the work. Who isn't, doesn't get in.
//   3. A story is about AI, design or building software, and it's only under Design when it's about designing something
//      (file() in curate.mjs).
//   4. Fewer stories are fine. Nothing gets in to fill a place.

/** Everybody who may be a source or on the shelf, and the work they're known for. */
export const KNOWN = {
  'Ethan Mollick': 'Professor at Wharton who studies how people work with AI, and wrote Co-Intelligence.',
  'Andrej Karpathy': 'AI researcher who was part of the team that started OpenAI, led AI at Tesla, and now teaches how neural networks work.',
  'Demis Hassabis': 'Co-founder and CEO of Google DeepMind, who shared the 2024 Nobel Prize in Chemistry for AlphaFold.',
  'Sam Altman': 'CEO of OpenAI.',
  'Fei-Fei Li': 'Computer scientist at Stanford who co-founded World Labs, and is now chief scientist of AMD.',
  'Dario Amodei': 'CEO of Anthropic, who led research at OpenAI before that.',
  'Lilian Weng': 'co-founded Thinking Machines, led safety research at OpenAI',
  'Dwarkesh Patel': 'Host of a podcast with long interviews about AI, science and history.',
  'Julie Zhuo': 'Founder of Sundial who led design at Facebook and wrote The Making of a Manager.',
  'Paul Jun': 'Designer, writer and photographer in Brooklyn who writes about the brand work at Ramp.',
  'Emil Kowalski': 'Design engineer who worked at Linear and Vercel, made the Sonner and Vaul components, and teaches animation and AI for interfaces.',
  'Karri Saarinen': 'Designer from Finland, and the co-founder and CEO of Linear.',
  'Ryo Lu': 'leads design at Cursor, designed for Notion before',
  'Thiago Costa': 'Designer and co-founder of Fey, a finance app that is now part of Wealthsimple.',
  'Rauno Freiberg': 'Interaction designer from Estonia who works with Vercel and made Devouring Details, a course on interaction design.',
  'Jenny Wen': 'Designer who leads design for Claude at Anthropic.',
  'Amelia Wattenberger': 'Research engineer at GitHub who tries out new kinds of interfaces, many of them for working with AI.',
  'John Maeda': 'Designer who ran the Rhode Island School of Design and wrote The Laws of Simplicity.',
  'Jason Fried': 'Co-founder of 37signals, which makes Basecamp and HEY.',
  'Jakub Krehel': 'Design engineer at Interfere who also makes Interfaces, a magazine about design engineering.',
  'Maggie Appleton': 'Designer and anthropologist who writes illustrated essays about programming, AI and small software.',
  'Tobias van Schneider': 'Designer who founded the studio HOVS and makes mymind.',
  'Steph Ango': 'CEO of Obsidian, the note-taking app, and before that a co-founder of Lumi.',
  'Brian Lovin': 'Software designer who works on AI products at Notion.',
  'Luke Wroblewski': 'Designer of AI products at Sutter Hill Ventures, and a product director at Google before that.',
  'Boris Cherny': 'Engineer at Anthropic who created Claude Code.',
  'Geoffrey Litt': 'Works on malleable software, which is software that people can change to fit their own needs.',
  'Linus Lee': 'Builds prototypes of interfaces for thinking and writing with the help of AI.',
  'Shu Ding': 'Software engineer at Vercel.',
  'Mitchell Hashimoto': 'Developer who co-founded HashiCorp, where Vagrant and Terraform come from, and started the terminal Ghostty.',
  'Michał Malewicz': 'Designer with more than 25 years of experience who teaches interface design.',
  'David Hoang': 'Leads design for AI at Atlassian, and worked at Replit and Webflow before.',
  'Scott Belsky': 'Founder of Behance and investor who writes about where technology and creative work are going.',
  'Tommy Geoco': 'Designer who runs UX Tools, a publication about design tools and design jobs.',
  'Patrick Morgan': 'Product design leader who writes Unknown Arts, about designing in the age of AI.',
  'Lee Robinson': 'Works on Grok Bot at SpaceX, and before that at Cursor and on Next.js at Vercel.',
  'Guillermo Rauch': 'Founder and CEO of Vercel, and the creator of Next.js.',
  'Peter Steinberger': 'Developer who created OpenClaw, an open source AI assistant, and now builds personal agents at OpenAI.',
  'Addy Osmani': 'Works on Claude Code at Anthropic, after more than 14 years at Google.',
  'Jason Liu': 'Engineer on the Codex team at OpenAI.',
  'Greg Brockman': 'Co-founder and president of OpenAI.',
  'Raphael Salaja': 'Design engineer at Warp, based in Ireland.',
  'Gabriel Valdivia': 'Designer who leads design for young startups, a few at a time.',
  'Matt Ström-Awn': 'Runs the design studio mu.design, and led design teams at Stripe and The Wall Street Journal.',
  'Mike Davidson': 'Design executive at Microsoft who led design at Twitter.',
  'Frank Chimero': 'Brand designer who founded Studio Frank and wrote The Shape of Design.',
  'Armin Ronacher': 'Engineer who created the web framework Flask and founded Earendil.',
  'Mario Zechner': 'Engineer who made the coding agent Pi.',
  'Josh Comeau': 'Developer and teacher who makes interactive courses about the web.',
  'Maxime Heckel': 'Frontend engineer in New York who writes about shaders and 3D on the web.',
  'Alex Harri': 'Engineer at Paper who builds tools for designers and writes about math and design.',
  'Dan Abramov': 'Software engineer who worked on React.',
  'Hamel Husain': 'Works on testing AI products at OpenAI, and before that at GitHub and Airbnb.',
  'Eugene Yan': 'Works on AI systems at Anthropic, and before that at Amazon, on features for Kindle.',
  'Julian Lehr': 'Writer who works on storytelling at Linear.',
  'Sam Henri Gold': 'Product design engineer at Tolan in New York who also keeps an archive of early iPhone apps.',
  'Andy Allen': 'Designer behind !Boring Software, who also designed Paper, the drawing app for iPad.',
  'Karl Koch': 'Design engineer at DuckDuckGo.',
  // Only on the shelf
  'Benji Taylor': 'Designer who founded the studio behind Family, a crypto wallet, and Honk, a messaging app. Now head of design at X.',
  'Bret Victor': 'Designer and engineer who makes Dynamicland, where people work with programs on paper, together in one room.',
  'Paul Graham': 'Programmer and essayist who co-founded Y Combinator and studied painting.',
  'Rich Sutton': 'Professor at the University of Alberta who shared the 2024 Turing Award for reinforcement learning.',
  'Ink & Switch': 'An independent research lab that has worked on tools for thought for ten years.',
};

/** Sites Dispatch doesn't send readers to. News goes to whoever made it. */
const PERSONAL = ['simonwillison.net', 'minimaxir.com', 'aresluna.org', 'ia.net', 'interconnects.ai', 'understandingai.org'];
/** Where anybody can have a page. What's there has to come from one of the people above. */
const ANYBODY = /(^|\.)(substack\.com|medium\.com|bearblog\.dev|wordpress\.com|blogspot\.com|tumblr\.com|ghost\.io|hashnode\.dev|dev\.to|hey\.com)$/;

const hostOf = (url) => { try { return new URL(url).host.replace(/^www\./, ''); } catch { return ''; } };
export const barred = (url) => { const h = hostOf(url); return !h || PERSONAL.some((p) => h === p || h.endsWith(`.${p}`)); };

/** Why a story can't be printed, or nothing when it can. `from` is its entry in sources.mjs. */
export function broken(story, from) {
  if (barred(story.url)) return 'it links to a personal site we don’t use';
  if (!from) return `${story.source} isn’t on the list of sources`;
  if (from.person && !KNOWN[from.name]) return `${from.name} isn’t known for work in design or AI`;
  if (ANYBODY.test(hostOf(story.url)) && !KNOWN[from.name]) return 'it links to somebody’s blog';
  if (story.kind === 'big news' && from.person) return 'news has to come from whoever made it';
}
