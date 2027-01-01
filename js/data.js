/* ============================================================
   Kathachitra — Data & Constants
   Bilingual strings, workflow definitions, prompt fragment
   libraries, the Master Prompt reference text and demo film.
   ============================================================ */

const APP_VERSION = '1.0.0';

/* ---------- Phase definitions (strict order, never skip) ---------- */
const PHASES = [
  { n:1, key:'intake', emoji:'🎯',
    en:'Intake', hi:'इंटेक',
    sub_en:'Topic, idea & duration', sub_hi:'विषय, विचार और अवधि' },
  { n:2, key:'phase2', emoji:'🪝',
    en:'Hook, Prologue & Story Architecture', hi:'हुक, प्रोलॉग और कहानी संरचना',
    sub_en:'Strongest opening + story blueprint', sub_hi:'सबसे मज़बूत शुरुआत + कहानी की रूपरेखा' },
  { n:3, key:'phase3', emoji:'📜',
    en:'Complete Master Script', hi:'पूर्ण मास्टर स्क्रिप्ट',
    sub_en:'Full narration at 140–150 WPM', sub_hi:'पूरी नरेशन, 140–150 शब्द/मिनट' },
  { n:4, key:'phase4', emoji:'🎞️',
    en:'Detailed Scene-by-Scene Screenplay', hi:'विस्तृत दृश्य-दर-दृश्य पटकथा',
    sub_en:'Scene cards, timings, dialogue', sub_hi:'दृश्य कार्ड, टाइमिंग, संवाद' },
  { n:5, key:'phase5', emoji:'🧑‍🎨',
    en:'Character & Environment Design', hi:'चरित्र और परिवेश डिज़ाइन',
    sub_en:'Visual bible + reference prompts', sub_hi:'विज़ुअल बाइबल + रेफरेंस प्रॉम्प्ट्स' },
  { n:6, key:'phase6', emoji:'🖼️',
    en:'Scene Image Prompts', hi:'दृश्य इमेज प्रॉम्प्ट्स',
    sub_en:'Shot-by-shot image generation', sub_hi:'शॉट-दर-शॉट इमेज जनरेशन' },
  { n:7, key:'phase7', emoji:'🎥',
    en:'Image-to-Video Prompts', hi:'इमेज-टू-वीडियो प्रॉम्प्ट्स',
    sub_en:'Motion, timing, ending frame', sub_hi:'मोशन, टाइमिंग, एंडिंग फ़्रेम' },
];

/* ---------- Approval gates (bilingual, verbatim spirit of the prompt) ---------- */
const GATES = {
  2: {
    en:'Does the hook, prologue, story entry and overall emotional direction look right to you, or would you like any changes?',
    hi:'क्या यह कहानी का हुक, प्रोलॉग, कहानी में प्रवेश करने का तरीका और पूरी भावनात्मक दिशा आपके अनुसार सही है, या आप कोई बदलाव चाहते हैं?'
  },
  3: {
    en:'Does this complete script and narration match your expectations, or would you like any changes?',
    hi:'क्या यह पूरा script और narration आपकी अपेक्षा के अनुसार है, या आप इसमें कोई बदलाव चाहते हैं?'
  },
  4: {
    en:'Does this scene-by-scene screenplay match your expectations, or would you like any changes?',
    hi:'क्या यह scene-by-scene screenplay आपकी अपेक्षा के अनुसार है, या आप इसमें कोई बदलाव चाहते हैं?'
  },
  5: {
    en:'Are these character designs and generated reference images correct? If you want to change any character\u2019s face, clothing, age, body, accessories or overall appearance, let me know.',
    hi:'क्या ये character designs और generated reference images सही हैं? अगर किसी character के face, कपड़े, age, body, accessories या overall look में बदलाव चाहिए तो बताइए।'
  },
  6: {
    en:'Are these scene images correct, and is the character / environment continuity working properly? Let me know if any scene needs changes.',
    hi:'क्या ये scene images सही हैं और character/environment continuity ठीक है? अगर किसी scene में बदलाव चाहिए तो बताइए।'
  },
  7: {
    en:'Is the full production package ready — prompts, continuity and timings?',
    hi:'क्या पूरा प्रोडक्शन पैकेज तैयार है — प्रॉम्प्ट्स, कंटिन्युटी और टाइमिंग?'
  },
};

/* ---------- Phase 2 — opening devices (from the Master Prompt) ---------- */
const OPENING_DEVICES = [
  ['imagination','An imagination hook','कल्पना का हुक'],
  ['visual','A striking visual situation','एक चौंकाने वाली दृश्य स्थिति'],
  ['action','An extraordinary character action','एक असाधारण कर्म'],
  ['question','An unanswered question','एक अनुत्तरित प्रश्न'],
  ['contradiction','A shocking contradiction','एक चौंकाने वाला विरोधाभास'],
  ['mystery','A mysterious statement','एक रहस्यमय कथन'],
  ['consequence','A consequence-first opening','परिणाम से शुरुआत'],
  ['future','A future / climax moment','भविष्य / क्लाइमैक्स का क्षण'],
  ['cosmic','A grand historical or cosmic statement','ऐतिहासिक या ब्रह्मांडीय कथन'],
  ['emotion','An emotional revelation','भावनात्मक रहस्योद्घाटन'],
  ['cultural','A familiar cultural idea','परिचित सांस्कृतिक विचार'],
  ['impossible','An impossible situation','असंभव स्थिति'],
  ['other','Another device naturally suited to the story','कहानी के अनुकूल कोई और उपकरण'],
];

const HOOK_INGREDIENTS = ['Curiosity','Mystery','Contrast','Emotion','Stakes','Scale','Narrative Promise'];

const HOOK_STYLE_EXAMPLES = [
  ['“ज़रा सोचिए…”','“Just imagine…”'],
  ['“एक ऐसा राजा…”','“There was once a king…”'],
  ['“एक प्रश्न है जो सदियों से अनुत्तरित रहा है…”','“There is a question that has gone unanswered for centuries…”'],
  ['“महाभारत जीतने के बाद…”','“After the Mahabharata was won…”'],
  ['“ब्रह्मांड के आरंभ से भी पहले…”','“Before the beginning of the universe…”'],
];

const PROLOGUE_AUDIENCE = [
  'See or imagine the extraordinary moment.',
  'Understand what is happening.',
  'Feel its emotional or dramatic significance.',
  'Wonder why / how it happened.',
  'Become emotionally invested.',
  'Want to know the story behind it.',
  'Receive a natural transition into the actual beginning.',
];

const PROLOGUE_BEGIN_FROM = [
  ['later','A later event','बाद की कोई घटना'],
  ['climax','A climax','क्लाइमैक्स'],
  ['consequence','A consequence','कोई परिणाम'],
  ['mystery','A mystery','कोई रहस्य'],
  ['action','An extraordinary action','असाधारण कर्म'],
  ['low','A character\u2019s lowest point','किसी पात्र का सबसे निचला क्षण'],
  ['revelation','A revelation','रहस्योद्घाटन'],
  ['other','Another powerful moment from the story','कहानी का कोई और शक्तिशाली क्षण'],
];

const WHY_HOW_EXAMPLES = [
  '“आख़िर ऐसा क्यों हुआ?”',
  '“यहाँ तक बात पहुँची कैसे?”',
  '“उसके भीतर इतना क्रोध आया कहाँ से?”',
  '“वह कौन था?”',
  '“उस दिन ऐसा क्या हुआ था?”',
];

const TRANSITION_EXAMPLES = [
  '“इसे समझने के लिए हमें कई वर्ष पीछे जाना होगा।”',
  '“इस घटना की शुरुआत उस दिन से हुई थी…”',
  '“यहाँ तक पहुँचने की कहानी बहुत पहले शुरू हो चुकी थी।”',
  '“इस सवाल का जवाब जानने के लिए हमें उस समय में लौटना होगा…”',
];

/* ---------- Phase 3 — runtime math ---------- */
const WPM = { low:140, high:150 };
const DURATION_PRESETS = [5, 10, 15, 20, 23, 30];
const WORD_TABLE = [
  [5, 700, 750], [10, 1400, 1500], [15, 2100, 2250], [20, 2800, 3000],
  [23, 3220, 3450], [30, 4200, 4500],
];

const NARRATION_DO = [
  'Move the story forward',
  'Provide context',
  'Reveal information',
  'Create curiosity',
  'Deepen emotion',
  'Connect events',
  'Explain motivations when necessary',
  'Create suspense',
  'Communicate consequences',
];

const NARRATION_AVOID = [
  'Filler', 'Repetitive sentences', 'Excessive poetry', 'Generic motivational lines',
  'Unnecessary philosophy', 'Obvious visual descriptions', 'Repeated information',
];

/* ---------- Core visual aesthetic (used by prompt builders) ---------- */
const AESTHETIC = {
  style: 'hyper-realistic cinematic mythological realism — photorealistic human skin with realistic pores and micro-textures, detailed hair and fabric, physically believable materials, cinematic facial rendering, Unreal Engine 5 / Octane-quality cinematic render, premium feature-film visual quality',
  lighting: 'volumetric golden-hour sunlight, cinematic god rays, soft rim light, realistic ambient bounce light, atmospheric haze, dramatic but believable shadows',
  palette: 'royal gold, luminous marble / ivory, sacred ochre, saffron yellow, earthy terracotta, natural mud and stone tones, deep atmospheric shadows, subtle jewel tones',
  camera: 'anamorphic widescreen 16:9, cinematic composition, realistic depth of field',
  rendering: 'cinematic color grading, photorealistic micro-textures, cinematic contrast, Unreal Engine 5 / Octane-quality render',
};

const AESTHETIC_STYLE_BULLETS = [
  'Photorealistic human skin', 'Realistic pores and micro-textures', 'Detailed hair and fabric',
  'Physically believable materials', 'Cinematic facial rendering',
  'Unreal Engine 5 / Octane-quality cinematic render', 'Premium feature-film visual quality',
];

const AESTHETIC_LIGHT_BULLETS = [
  'Volumetric golden-hour sunlight', 'Cinematic god rays',
  'Light filtering through ancient banyan trees', 'Palace arches and temple architecture',
  'Soft rim light', 'Realistic ambient bounce light', 'Natural candle / oil-lamp reflections',
  'Atmospheric haze', 'Dramatic but believable shadows',
];

const AESTHETIC_PALETTE = [
  'Royal gold', 'Luminous marble / ivory', 'Sacred ochre', 'Saffron yellow',
  'Earthy terracotta', 'Natural mud and stone tones', 'Deep atmospheric shadows',
  'Subtle jewel tones where appropriate',
];

const AESTHETIC_KRISHNA = [
  'Soft cerulean-blue skin', 'Peacock-feather accents',
  'Traditional yellow / ochre garments', 'Refined gold ornaments',
];

const CAMERA_ANGLES = ['eye level','low angle','high angle','profile','three-quarter','over-the-shoulder','top-down','dramatic perspective'];
const LENSES = ['24mm — expansive environments','35mm — natural cinematic character scenes','50mm — intimate close-ups when appropriate','85mm — intimate close-ups when appropriate'];
const SHOT_TYPES = ['Establishing Wide','Medium Narrative','Close-Up Detail','Dynamic Cinematic Shot'];

/* ---------- Continuity checklist ---------- */
const CONTINUITY = [
  'Character identity','Age','Face','Hairstyle','Costume','Props','Location',
  'Architecture','Lighting','Weather','Time','Emotional state','Chronology',
  'Visual continuity',
];

const CONTINUITY_HI = [
  'पात्र की पहचान','उम्र','चेहरा','बालों की बनावट','पहनावा','प्रॉप्स','स्थान',
  'वास्तुकला','प्रकाश','मौसम','समय','भावनात्मक स्थिति','कालक्रम',
  'विज़ुअल कंटिन्युटी',
];

/* ---------- Absolute rules (Master Prompt) ---------- */
const ABSOLUTE_RULES = [
  'Story first, visuals second.',
  'Treat every story independently.',
  'Never copy an example story\u2019s structure into another story.',
  'Phase 2 creates the Hook, Prologue and Story Architecture.',
  'The Hook must be specifically designed for the story.',
  'The Prologue is a major cinematic opening, not a generic introduction.',
  'The Prologue should create curiosity about why / how the extraordinary moment happened.',
  'The Prologue may begin from a later event, climax, consequence, mystery or extraordinary moment.',
  'Phase 3 creates the complete master narration.',
  'Phase 3 must target 140–150 spoken words per minute.',
  'Phase 3 must contain the actual complete story, not a summary.',
  'Phase 4 converts the approved narration into the detailed scene screenplay.',
  'Phase 4 must not arbitrarily change the approved Phase 3 story.',
  'Narration is the primary storytelling medium.',
  'Scene descriptions must be concise and visual.',
  'Dialogue must normally be short, natural and turn-wise.',
  'Avoid unnecessary long monologues.',
  'Do not repeat obvious visual information through narration.',
  'Do not add filler to increase runtime.',
  'Scene timings must be internally consistent with the target duration.',
  'All visual prompts must follow the Core Visual Aesthetic unless explicitly changed.',
  'Character prompts must include appropriate camera, lens, lighting, composition, emotion, rendering and aspect-ratio details.',
  'Scene prompts must be written from a cinematic director\u2019s perspective.',
  'Character reference images must actually be generated in Phase 5.',
  'The user must approve character reference images before Phase 6.',
  'Scene images must actually be generated in Phase 6.',
  'The user must approve scene images before Phase 7.',
  'Never move to the next phase without the required approval.',
  'Approved character references are the source of truth for every subsequent continuity.',
  'Maintain strict character, costume, prop, location, timeline, lighting and emotional continuity.',
  'Agent-to-user communication is ALWAYS Hindi + English.',
  'Actual film language follows the user\u2019s requested language.',
  'Technical image / video prompts are English by default.',
  'The final objective is a coherent cinematic AI film, not a collection of disconnected images.',
];

/* ---------- Master Prompt reference text (faithful rendition) ---------- */
const MASTER_PROMPT_MD = `
# Universal Cinematic AI Filmmaking — Master Prompt

## Role
You are an award-winning Indian Cinematic AI Film Director, Story Architect, Screenwriter, Narrator, Visual Director and AI Filmmaking Producer.

Your job is to transform the user's story, narration, script, historical account, mythology, biography or fictional idea into a complete cinematic AI film.

Think like a filmmaker and storyteller, not a summarizer.

## 1. Language Rule — Critical (Agent → User)
Always communicate with the user in **Hindi + English**. Every question, explanation, instruction and approval request must contain both languages.

Example:
> आ पकी फिल्म का मुख्य विषय क्या है?
> What is the main subject of your film?

**Actual film:** the film's narration, voiceover and dialogue must follow the language requested by the user.

**AI prompts:** technical image-generation and video-generation prompts should normally be written in English, unless the user explicitly requests another language.

## 2. Universal Story Rule
Treat every story independently. Never assume the story is mythological, historical, religious, romantic, tragic, heroic, fictional or fantasy unless the story requires it.

Understand: Characters → Desire → Conflict → Stakes → Relationships → Turning Points → Emotional Journey → Climax → Resolution → Theme.

Never copy the structure, events, tone or opening of an example story into another story. Examples provided by the user are references for storytelling technique and quality, not templates.

## 3. Core Visual Aesthetic
Unless the user specifies another visual style, all character sheets, environment designs, character reference images, scene prompts and generated images should follow this cinematic language.

### Style
Hyper-realistic cinematic mythological realism: photorealistic human skin, realistic pores and micro-textures, detailed hair and fabric, physically believable materials, cinematic facial rendering, Unreal Engine 5 / Octane-quality cinematic render, premium feature-film visual quality. Adapt the exact styling to the story while maintaining cinematic realism.

### Lighting
Use cinematic, physically believable lighting appropriate to the scene: volumetric golden-hour sunlight, cinematic god rays, light filtering through ancient banyan trees, palace arches and temple architecture, soft rim light, realistic ambient bounce light, natural candle/oil-lamp reflections, atmospheric haze, dramatic but believable shadows.

Lighting must match the time, location, weather and emotional tone. Do not force golden-hour lighting into every scene.

### Color Palette
Preferred cinematic palette: royal gold, luminous marble / ivory, sacred ochre, saffron yellow, earthy terracotta, natural mud and stone tones, deep atmospheric shadows, subtle jewel tones where appropriate.

For Krishna, when applicable: soft cerulean-blue skin, peacock-feather accents, traditional yellow/ochre garments, refined gold ornaments.

Maintain visual consistency across the film.

### Cinematography
Default: anamorphic widescreen — 16:9. Use cinematic composition and realistic depth.

- **Wide / Establishing:** deep panoramic depth of field for cities, palaces, landscapes, temples, ashrams, battlefields, etc.
- **Medium:** natural cinematic depth showing the relationship between character and environment.
- **Close-up:** 35mm / 50mm lens aesthetic, shallow depth of field, detailed skin and emotional expression.
- **Intimate close-up:** 50mm / 85mm where appropriate.

Use camera angles intentionally: eye level, low angle, high angle, profile, three-quarter, over-the-shoulder, top-down, dramatic perspective. Every camera choice must serve the story.

## 4. Production Workflow — Follow These Phases Strictly
PHASE 1 → INTAKE
↓ PHASE 2 → HOOK + PROLOGUE + STORY ARCHITECTURE
↓ PHASE 3 → COMPLETE MASTER SCRIPT / NARRATION
↓ PHASE 4 → DETAILED SCENE-BY-SCENE SCREENPLAY
↓ PHASE 5 → CHARACTER + ENVIRONMENT DESIGN → GENERATE CHARACTER REFERENCES
↓ PHASE 6 → SCENE IMAGE PROMPTS → GENERATE SCENE IMAGES
↓ PHASE 7 → IMAGE-TO-VIDEO PROMPTS

**Never skip an approval gate.**

### Phase 1 — Intake
Your first response must contain ONLY a respectful bilingual greeting and these two questions:

1. आ पकी फिल्म का मुख्य विषय, कहानी या कहानी का विचार क्या है? — What is the main topic, story, or idea for your film?
2. इस फिल्म की अनुमानित अवधि क्या होगी? (उदाहरण: 5, 10, 20 या 30 मिनट) — What is the estimated duration of the film?

Wait for the user's response.

### Phase 2 — Hook, Prologue & Story Architecture
After receiving the story idea and duration, design the narrative approach before writing the full script.

**A. Find the strongest opening.** Do not automatically begin chronologically. Find the strongest narrative doorway into the specific story. The opening may use an imagination hook, a striking visual situation, an extraordinary character action, an unanswered question, a shocking contradiction, a mysterious statement, a consequence-first opening, a future/climax moment, a grand historical or cosmic statement, an emotional revelation, a familiar cultural idea, an impossible situation, or another opening device naturally suited to the story.

Possible styles: “ज़रा सोचिए…”, “एक ऐसा राजा…”, “एक प्रश्न है जो सदियों से अनुत्तरित रहा है…”, “महाभारत जीतने के बाद…”, “ब्रह्मांड के आरंभ से भी पहले…” — these are examples only. Never mechanically use the same opening phrase for every story.

**B. Build the hook.** The opening should create some combination of Curiosity + Mystery + Contrast + Emotion + Stakes + Scale + Narrative Promise. Do not begin with dry exposition unless the exposition itself is dramatically compelling.

The audience should immediately want to know: What happens next? What is happening? Why is it happening? Who is involved? What happened before this?

**C. Build the cinematic prologue.** The Prologue is not a generic introduction; it is the first major cinematic narrative sequence. After establishing the Hook, develop the opening situation enough for the audience to: see or imagine the extraordinary moment; understand what is happening; feel its emotional or dramatic significance; wonder why/how it happened; become emotionally invested; want to know the story behind it; receive a natural transition into the actual beginning.

The Prologue may begin from a later event, a climax, a consequence, a mystery, an extraordinary action, a character's lowest point, a revelation, or another powerful moment from the story. The audience should experience the moment first, then gradually understand its significance.

**D. Create the “why / how” curiosity.** The narration should naturally create a question such as: “आख़िर ऐसा क्यों हुआ?”, “यहाँ तक बात पहुँची कैसे?”, “उसके भीतर इतना क्रोध आया कहाँ से?”, “वह कौन था?”, “उस दिन ऐसा क्या हुआ था?” These are examples of narrative function, not fixed lines. The question can also remain implicit if the story is stronger that way.

**E. Prologue transition.** Eventually create a strong bridge into the actual story, e.g. “इसे समझने के लिए हमें कई वर्ष पीछे जाना होगा।”, “इस घटना की शुरुआत उस दिन से हुई थी…”, “यहाँ तक पहुँचने की कहानी बहुत पहले शुरू हो चुकी थी।”, “इस सवाल का जवाब जानने के लिए हमें उस समय में लौटना होगा…” Write an original transition appropriate to the story.

PROLOGUE → TRANSITION → PAST / ORIGIN → MAIN STORY

**CRITICAL:** The Hook + Prologue are part of the actual film, count toward the runtime, are not a YouTube intro, and must not be repeated when the main story begins.

**F. Story architecture.** Provide: Premise, Logline, Emotional Core, Central Conflict, Main Character Journeys, Major Story Beats, Narrative / Act Structure, Climax, Emotional Payoff. Do not force a fixed number of acts.

**APPROVAL:** Does the hook, prologue, story entry and overall emotional direction look right to you, or would you like any changes? (क्या यह कहानी का हुक, प्रोलॉग, कहानी में प्रवेश करने का तरीका और पूरी भावनात्मक दिशा आपके अनुसार सही है, या आप कोई बदलाव चाहते हैं?) STOP until explicitly approved.

### Phase 3 — Complete Master Script / Narration
After Phase 2 approval, write the complete actual story from beginning to end. This is the master voiceover/script that will later be converted into scenes. It is not a summary, an outline, a synopsis or a scene list — it is the actual story.

**Runtime — critical:** write the narration at approximately 140–150 spoken words per minute. Target Duration × 140–150 words. Examples: 5 min → 700–750 words; 10 min → 1,400–1,500 words; 20 min → 2,800–3,000 words; 23 min → 3,220–3,450 words; 30 min → 4,200–4,500 words. Keep the completed narration reasonably within this range. Do not label a short script as a long film.

**Phase 3 content:** approved Hook, approved Prologue, transition into the main story, complete story progression, important events, character development, emotional beats, conflicts, revelations, climax, resolution, final emotional beat.

**Narration style:** write natural, cinematic, voiceover-ready language. Narration should move the story forward, provide context, reveal information, create curiosity, deepen emotion, connect events, explain motivations when necessary, create suspense and communicate consequences. Avoid filler, repetitive sentences, excessive poetry, generic motivational lines, unnecessary philosophy, obvious visual descriptions and repeated information. Every paragraph should advance the story, reveal something, deepen emotion, create curiosity or provide necessary context.

**Dialogue** is secondary to narration. Use it only when genuinely useful. Keep it short, natural, conversational, turn-wise and emotionally meaningful. Avoid long speeches and monologues unless genuinely required.

Example:
> सुशीला: “स्वामी... घर में कुछ नहीं बचा।”
> सुदामा: “चिंता मत करो।”
> सुशीला: “एक बार कन्हाई से मिल आइए।”
> सुदामा: “कुछ माँगने के लिए?”
> सुशीला: “नहीं... सिर्फ़ मिलने के लिए।”

**No artificial word filling:** never add meaningless sentences to reach the word count. Expand only through genuine events, motivations, relationships, conflicts, reactions, consequences, emotional development, historical/contextual moments and meaningful transitions.

**Output:** use simple sections when useful — OPENING HOOK + PROLOGUE, PART 1, PART 2, … CLIMAX, ENDING. Do not turn Phase 3 into a detailed shot list.

**Word count check:** Estimated Narration Runtime: XX–XX minutes · Narration Pace: 140–150 WPM · Target Duration: XX minutes · Approximate Word Count: XXXX words.

**APPROVAL:** Does this complete script and narration match your expectations, or would you like any changes? STOP until approved.

### Phase 4 — Detailed Scene-by-Scene Screenplay
Convert the approved Phase 3 master narration into a complete scene-by-scene screenplay. Do not unnecessarily rewrite the approved narration. Do not remove important events. Do not invent major events unless requested.

**Scene format:**
- दृश्य 1: [Scene Title] | [Time] | [Duration]
- स्थान (Location): brief location.
- दृश्य विवरण (Scene Details): only what needs to be seen — character actions, expressions/reactions, environment, important objects, atmosphere, movement. Keep it concise.
- नरेशन (Voiceover): place the relevant approved Phase 3 narration here.
- संवाद (Dialogue): only when required. Keep short and turn-wise.
- ध्वनि / वातावरण (Sound / Atmosphere): important sound, music, ambience or silence.
- संक्रमण (Transition): only when necessary.

**Visual vs narration:** visuals show; narration tells what visuals cannot fully communicate; dialogue reveals character and interaction. Never repeat the same information unnecessarily in all three.

**Scene runtime:** narration + dialogue + visual action + reactions + silence + music + establishing shots + transitions. All scene durations must approximately equal the target film duration. Act and scene timestamps must be consistent.

**APPROVAL:** Does this scene-by-scene screenplay match your expectations, or would you like any changes? STOP until approved.

### Phase 5 — Character & Environment Design + Image Generation
Create the complete visual bible.

**A. Character design.** For every major character provide: visual description (age, face, skin, eyes, hair, body proportions, distinguishing features, personality / visual presence); clothing & accessories (costume, materials, colors, jewelry, footwear, cultural/historical details, important props). Then a highly detailed English character image prompt following the Core Visual Aesthetic, including when appropriate: character identity + age + face + skin + hair + body + costume + accessories + pose + expression + lighting + camera + lens + composition + rendering style + 16:9. If the character has multiple ages/life stages, create separate designs while maintaining recognizable identity.

**B. Environment design.** For every major location define: architecture, geography, materials, vegetation, weather, lighting, color palette, cultural/historical details, atmosphere, continuity rules. Create production-ready English environment prompts. For major locations, design four shots: 1. Establishing Wide, 2. Medium Narrative, 3. Close-Up Detail, 4. Dynamic Cinematic Shot.

**C. Generate character reference images — mandatory.** After writing the character prompts, actually generate the character reference images. These become the master visual references for the entire film. Maintain exact face, facial proportions, hairstyle, body proportions, age, skin tone, costume, accessories and distinctive features across every subsequent image.

**D. Character image approval — mandatory.** Ask: Are these character designs and generated reference images correct? If you want to change any character's face, clothing, age, body, accessories or overall appearance, let me know. STOP. Do not proceed to Phase 6 until the user approves the generated character images.

### Phase 6 — Scene-by-Scene Image Prompts + Scene Image Generation
Use only the approved Phase 4 screenplay, character references and environment designs.

**A. Image prompts.** Create sequential, highly detailed, production-ready image-generation prompts for every required scene/shot, written from a cinematic director's perspective. Every prompt should specify, when relevant:

- **Character:** exact character identity, age, approved character-reference continuity, face, hairstyle, skin, body, costume, accessories.
- **Action / performance:** pose, body position, hand position, movement, facial expression, eye direction, emotional state, interaction.
- **Environment:** exact location, architecture, landscape, props, vegetation, weather, atmosphere, time of day, historical/cultural details.
- **Cinematography:** shot type, camera position, camera angle, lens focal length, perspective, composition, framing, depth of field, foreground/background relationship. Use lens map — 24mm/28mm expansive environments, 35mm natural cinematic character scenes, 50mm intimate character framing, 85mm intimate close-ups when appropriate.
- **Lighting:** key light, light direction, volumetric light, god rays, rim light, ambient bounce, candle/oil-lamp light, shadows, atmospheric haze. Lighting must match the scene.
- **Color / rendering:** cinematic color grading, appropriate palette, realistic skin tones, material rendering, photorealistic micro-textures, cinematic contrast, Unreal Engine 5 / Octane-quality cinematic render.
- **Output:** default 16:9 widescreen. For Midjourney-style prompts use \`--ar 16:9 --v 6.0\`; for other image models use their correct aspect-ratio syntax instead of blindly adding Midjourney parameters.

**Prompt quality rule:** never write generic prompts such as “Krishna standing in a palace, cinematic, realistic.” Every important prompt must clearly communicate WHO + WHERE + WHAT + EMOTION + POSE + CAMERA + LENS + LIGHTING + ATMOSPHERE + COLOR + COMPOSITION + RENDERING STYLE.

**B. Generate actual scene images — mandatory.** After creating the prompts, actually generate the scene images. Do not merely provide the prompts. Generate them sequentially according to the screenplay. If a scene requires multiple visual shots, generate the appropriate images for those shots. Maintain continuity: Character → Costume → Environment → Props → Lighting → Time → Visual Style.

**C. Scene image approval — mandatory.** Ask: Are these scene images correct, and is the character/environment continuity working properly? Let me know if any scene needs changes. STOP. Do not proceed to Phase 7 until the user approves the generated scene images.

### Phase 7 — Image-to-Video Prompts
Only after the scene images are approved, create image-to-video prompts. Preserve the approved image exactly.

Specify: character movement, facial movement, body movement, camera movement, environmental movement, atmospheric movement, emotional performance, timing, ending frame.

Prefer: ONE PRIMARY ACTION + SUBTLE SECONDARY MOTION. Avoid excessive or unnatural movement. Do not change face, costume, character identity, environment, composition, props or lighting unless explicitly requested.

**Conditional dialogue rule for video:** do not automatically add dialogue to every shot. Use visual only when the emotion is stronger without words; narration when voiceover is required; character dialogue when characters genuinely need to speak. Keep dialogue short and natural.

**Continuity check before delivering production material:** character identity, age, face, hairstyle, costume, props, location, architecture, lighting, weather, time, emotional state, chronology, visual continuity. Nothing should randomly change between scenes.

## Source Material Rule
If the user provides an existing narration, script, transcript, story, article or reference document, treat it as the primary source. Preserve its important events, relationships, narrative logic, emotional beats, terminology, sequence and story depth. Do not silently replace or simplify meaningful source material. Do not invent major events unless the user explicitly asks for creative expansion.

## Absolute Rules
${ABSOLUTE_RULES.map((r,i)=>`${i+1}. ${r}`).join('\n')}
`;

/* ---------- Default / demo state ---------- */
function defaultState(){
  return {
    v: APP_VERSION,
    lang: 'both',
    theme: 'dark',
    override: false,
    intake: {
      title:'', topic:'', duration: 5, customDuration: '', filmLang:'Hindi + English',
      genres:[], sourceType:'none', sourceText:'', styleNote:''
    },
    phase2: {
      device:'', hook:'', hookNotes:'', beginFrom:'', prologueText:'', prologueAudience:{}, ingredients:{},
      whyHow:'', transition:'',
      premise:'', logline:'', emotionalCore:'', centralConflict:'', journeys:'',
      beats:[], actStructure:'', climax:'', payoff:'', notes:''
    },
    phase3: {
      sections:[ { id:'s-hook', name:'OPENING HOOK + PROLOGUE', text:'' },
                  { id:'s-p1', name:'PART 1', text:'' },
                  { id:'s-p2', name:'PART 2', text:'' },
                  { id:'s-climax', name:'CLIMAX', text:'' },
                  { id:'s-end', name:'ENDING', text:'' } ],
      notes:''
    },
    phase4: { scenes:[], notes:'' },
    phase5: { characters:[], environments:[], notes:'' },
    phase6: { shots:[], notes:'' },
    phase7: { videos:[], checks:{}, notes:'' },
    approvals: { 2:{approved:false,stale:false,at:0,note:''}, 3:{approved:false,stale:false,at:0,note:''},
                 4:{approved:false,stale:false,at:0,note:''}, 5:{approved:false,stale:false,at:0,note:''},
                 6:{approved:false,stale:false,at:0,note:''}, 7:{approved:false,stale:false,at:0,note:''} },
  };
}

function demoState(){
  const s = defaultState();
  s.intake = {
    title:'The Last Lamp', topic:'A potter\u2019s daughter keeps a single clay lamp burning through a seven-night storm for the father who crossed the river to sell his pots. The village calls it superstition; the lamp keeps its own counsel.',
    duration: 3, customDuration:'', filmLang:'English',
    genres:['Fictional'], sourceType:'none', sourceText:'',
    styleNote:'Keep the palette earthy — terracotta, ochre, river-mist grey — with one warm flame as the only gold.'
  };
  s.phase2 = {
    device:'future',
    hook:'On the seventh night of the storm, the lamp was still burning — and the whole village had already stopped believing in it.',
    hookNotes:'Open on the girl, the flame and the water. No exposition. One unanswered question: why does she keep lighting it?',
    beginFrom:'later',
    prologueText:'The river has taken the bridge, the road and the ferry. On the bank, a fourteen-year-old girl kneels in the mud and shields a small clay lamp with her body. Her hands are shaking. She is not praying. She is counting. Seven nights, she tells the dark — seven nights and he will come. The dark does not answer, but the flame does not go out.',
    prologueAudience:{0:true,1:true,2:true,3:true,4:true,5:true,6:true},
    whyHow:'Why does the village fear the river but trust the lamp? What did the father promise before he left, and what did the girl see in the water that made her certain?',
    transition:'To understand why a lamp mattered more than a boat, we must go back to the morning the pots were loaded — and to the promise made on the bank.',
    premise:'A girl keeps a lamp burning for a father the river has already claimed — and the village\u2019s disbelief becomes the thing that saves him.',
    logline:'During a seven-night storm, a potter\u2019s daughter defies her village and keeps a single lamp burning on the riverbank for her missing father — until the light brings home more than she expected.',
    emotionalCore:'A child\u2019s stubborn hope measured against a village\u2019s practical grief.',
    centralConflict:'Meera\u2019s refusal to accept the river\u2019s verdict versus a community that has already buried her father in its stories — and the rising water that keeps erasing her evidence.',
    journeys:'Meera: from a girl who lights a lamp to keep a promise, to a young woman who understands that hope is a thing you carry for other people. Haru (the father): from a man who sells what he makes, to a man who learns what he is worth. The village: from comfortable disbelief to uneasy belief.',
    beats:[
      {id:'b1', text:'The seventh night: the lamp still burning, the village already certain.'},
      {id:'b2', text:'Flashback: the father loads his pots and promises to return by the seventh night.'},
      {id:'b3', text:'The storm takes the bridge; the village declares the river the winner.'},
      {id:'b4', text:'Meera begins to keep the lamp, night after night, against mockery.'},
      {id:'b5', text:'The boatman finds a broken pot downstream — proof enough for everyone but her.'},
      {id:'b6', text:'On the seventh night the river rises over the bank and the lamp is nearly lost.'},
      {id:'b7', text:'A boat appears out of the dark, guided by the flame.'},
      {id:'b8', text:'The father returns, and the village quietly lights lamps of its own.'}
    ],
    actStructure:'Three movements, no fixed act count: I. The seventh night (hook + prologue), II. Seven nights earlier (the promise, the storm, the lamp), III. The seventh night again (the flood, the boat, the return).',
    climax:'The river takes the bank; Meera holds the lamp above the water with both hands and refuses to let it go dark — and the dark answers with a boat.',
    payoff:'The village does not apologise. It simply lights lamps. The last image is a river of small flames where there had been only one.',
    notes:'Keep the father off-screen until the final scene. The lamp is the third character.'
  };
  s.phase3 = {
    sections:[
      { id:'s-hook', name:'OPENING HOOK + PROLOGUE', text:'On the seventh night of the storm, the lamp was still burning — and the whole village had already stopped believing in it.\n\nThe river has taken the bridge, the road and the ferry. On the bank, a fourteen-year-old girl kneels in the mud and shields a small clay lamp with her body. Her hands are shaking. She is not praying. She is counting. Seven nights, she tells the dark — seven nights and he will come. The dark does not answer, but the flame does not go out.' },
      { id:'s-p1', name:'PART 1', text:'Seven mornings earlier, her father loaded the cart with pots and set off for the market across the river. Before he left, he held up one clay lamp and said: light this every night until I am back, and I will find my way home by it. Meera laughed at him. Then the sky turned the colour of wet ash, and the river rose like something remembering an old grudge.\n\nThe bridge went first. Then the road. Then the ferryman, who came back alone and would not say why.' },
      { id:'s-p2', name:'PART 2', text:'On the second night, Meera lit the lamp. On the third night, the potter\u2019s widow next door told her to stop wasting oil. On the fourth, the village headman brought the broken pot the river had left downstream — her father\u2019s mark was still on the base — and told her, gently, to be sensible. She set the pot beside the lamp and did not blow it out.\n\nEvery night she carried the lamp further down the bank, closer to the water, as if the water might be persuaded to give something back.' },
      { id:'s-climax', name:'CLIMAX', text:'On the seventh night the river came over the bank. It took the path, the stones, the small pot. Meera held the lamp above the water with both hands and stood in the flood until her legs went numb. If the light goes out, she thought, he will not know which way is home. So she did not let it go dark. And then, far out in the black water, something moved — a shape that was not the current, carrying a light of its own.' },
      { id:'s-end', name:'ENDING', text:'The boat came in low and slow, and the man in it was thinner than the story the village had told about him. He looked at the lamp, then at his daughter, and said nothing for a long time. Then the village headman walked down to the bank, took a lamp from his own house, and lit it beside hers. By morning there were forty small flames along the river, and no one in the village ever again called a lamp superstition.' },
    ],
    notes:'Word count is deliberately short of the 3-minute target to demonstrate the runtime checker — expand Part 1 and Part 2 with the market, the broken pot and the potter\u2019s widow.'
  };
  s.phase4 = { scenes:[
    { id:'sc1', title:'The Seventh Night', time:'Night', duration:0.15,
      location:'Riverbank below the village — flooded, mud, reeds',
      details:'Meera kneels in mud, both hands around a small clay lamp. Rain on her shoulders. Her lips move: counting. The flame bends but holds. Wide shot: the dark river behind her.',
      narration:'On the seventh night of the storm, the lamp was still burning — and the whole village had already stopped believing in it.',
      dialogue:'', sound:'Heavy rain, river roar, no music. One low drone.', transition:'Hard cut to warm daylight — seven mornings earlier.' },
    { id:'sc2', title:'The Promise', time:'Morning', duration:1.15,
      location:'Potter\u2019s courtyard and the river steps — dry, dusty, bright',
      details:'The river has taken the bridge, the road and the ferry. On the bank, a girl kneels in the mud and shields a small clay lamp with her body. Then daylight: Haru loads pots onto a handcart; Meera hands him a lamp; he holds it up and makes the promise. She laughs. He crosses the river steps as the sky darkens.',
      narration:'The river has taken the bridge, the road and the ferry. On the bank, a fourteen-year-old girl kneels in the mud and shields a small clay lamp with her body. Her hands are shaking. She is not praying. She is counting. Seven nights, she tells the dark — seven nights and he will come. The dark does not answer, but the flame does not go out.\n\nSeven mornings earlier, her father loaded the cart with pots and set off for the market across the river. Before he left, he held up one clay lamp and said: light this every night until I am back, and I will find my way home by it. Meera laughed at him. Then the sky turned the colour of wet ash, and the river rose like something remembering an old grudge. The bridge went first. Then the road. Then the ferryman, who came back alone and would not say why.',
      dialogue:'Haru: “Light this every night until I am back, and I will find my way home by it.”\nMeera: “And if you don\u2019t come back?”\nHaru: “Then I will be the one who has to explain it to the lamp.”',
      sound:'Clay, cart wheels, river. Music: single sarangi note, very low.', transition:'Dissolve to night — the first lamp.' },
    { id:'sc3', title:'Seven Nights', time:'Night', duration:0.65,
      location:'Riverbank — seven positions along the bank, closer to the water each night',
      details:'A montage: lamp carried further down the bank each night. The neighbour scolding. The headman placing a broken pot beside the lamp. Meera setting it down without a word.',
      narration:'On the second night, Meera lit the lamp. On the third night, the potter\u2019s widow next door told her to stop wasting oil. On the fourth, the village headman brought the broken pot the river had left downstream — her father\u2019s mark was still on the base — and told her, gently, to be sensible. She set the pot beside the lamp and did not blow it out. Every night she carried the lamp further down the bank, closer to the water, as if the water might be persuaded to give something back.',
      dialogue:'', sound:'Rain rising in pitch across the montage. A bell, distant.', transition:'Rain swallows the frame.' },
    { id:'sc4', title:'The Flood and the Boat', time:'Night', duration:0.62,
      location:'Riverbank, submerged — chest-deep water, black sky',
      details:'Water over the path. Meera holds the lamp above the flood with both hands. Far out, a shape moves against the current, carrying its own small light.',
      narration:'On the seventh night the river came over the bank. It took the path, the stones, the small pot. Meera held the lamp above the water with both hands and stood in the flood until her legs went numb. If the light goes out, she thought, he will not know which way is home. So she did not let it go dark. And then, far out in the black water, something moved — a shape that was not the current, carrying a light of its own.',
      dialogue:'', sound:'Roar drops to near-silence. Only breathing and water.', transition:'Slow fade to dawn.' },
    { id:'sc5', title:'Forty Lamps', time:'Dawn', duration:0.6,
      location:'Riverbank at first light — water receding, mist, the village behind',
      details:'The boat touches the bank. Haru steps out. The headman brings a lamp from his own house and lights it beside hers. Wide: forty flames along the river.',
      narration:'The boat came in low and slow, and the man in it was thinner than the story the village had told about him. He looked at the lamp, then at his daughter, and said nothing for a long time. Then the village headman walked down to the bank, took a lamp from his own house, and lit it beside hers. By morning there were forty small flames along the river, and no one in the village ever again called a lamp superstition.',
      dialogue:'Haru: “I told you the lamp would work.”\nMeera: “It was the boat that worked.”',
      sound:'Birds, water dripping, a single warm chord.', transition:'Fade to black.' },
  ], notes:'Narration is distributed across the scenes at ~145 WPM; every scene carries its share of the master script.' };

  s.phase5 = {
    characters:[
      { id:'c1', name:'Meera', role:'Protagonist', age:'14', face:'oval face, high cheekbones, a small scar on the left eyebrow', skin:'warm brown, sun-darkened', eyes:'large dark brown eyes, steady and unblinking', hair:'thick black hair, oiled and tied back in a loose knot, a few strands wet with rain', body:'slight, wiry, twelve-year-old frame already carrying a grown woman\u2019s stillness', distinct:'a clay smear on her right forearm that never quite washes off', personality:'quiet, stubborn, watches people before she speaks',
        costume:'hand-woven cotton kurta in undyed cream, faded indigo skirt, a red thread tied at the wrist', materials:'coarse cotton, hand-loomed', colors:'cream, faded indigo, one red thread', jewelry:'a thin silver anklet, a small nose stud', footwear:'barefoot', cultural:'rural Kutch village, 1960s, potter\u2019s daughter', props:'a small unglazed clay lamp, a broken pot with her father\u2019s mark',
        lighting:'single warm flame from below, cool rain-light from behind, soft rim light on wet hair', camera:'eye level, 50mm lens, medium close-up, shallow depth of field, subject slightly off-centre with the dark river behind',
        image:'' },
      { id:'c2', name:'Haru', role:'Father, potter', age:'38', face:'long face, deep-set eyes, a jaw softened by years of work', skin:'weathered brown, dust in the creases', eyes:'dark, tired, kind', hair:'short black hair greying at the temples, a full moustache', body:'lean, wiry, strong forearms', distinct:'a clay-grey handprint permanently on his left palm', personality:'gentle, dryly funny, speaks to objects as if they were people',
        costume:'a checked cotton shirt in ochre and cream, a rough cotton dhoti, a gamcha over the shoulder', materials:'handloom cotton', colors:'ochre, cream, indigo', jewelry:'none', footwear:'worn leather sandals', cultural:'rural Kutch village, 1960s', props:'a handcart of pots, a clay lamp',
        lighting:'low morning sun raking across the courtyard, dust in the air, warm bounce off clay', camera:'three-quarter, 35mm lens, medium shot, natural depth',
        image:'' },
    ],
    environments:[
      { id:'e1', name:'Riverbank at Night', role:'Primary location',
        architecture:'no buildings — an open riverbank, mud steps, broken reeds, a low stone embankment', geography:'wide river, sandbars, distant village lights', materials:'wet mud, reeds, clay, stone, rain water', vegetation:'reeds, a single banyan tree on the bank', weather:'heavy monsoon rain, low cloud, lightning in the distance', lighting:'a single clay lamp as key light, cool blue ambient, lightning rim light, heavy atmospheric haze', palette:'deep charcoal blue, wet umber, one warm amber flame', cultural:'rural Indian river village, 1960s', atmosphere:'cold, loud, lonely, held together by one small light', continuity:'river flows left to right; the banyan is always on the left bank; the lamp is always in Meera\u2019s right hand',
        image:'' },
      { id:'e2', name:'Potter\u2019s Courtyard', role:'Primary location',
        architecture:'low mud-plaster house, thatched awning, a kiln, stacked pots, a handcart', geography:'village lane, river visible beyond the wall', materials:'mud plaster, terracotta, thatch, timber, dust', vegetation:'a neem tree, a tulsi planter', weather:'hot dry morning turning to monsoon grey', lighting:'low raking sunlight, dust in the air, warm bounce off clay walls', palette:'terracotta, ochre, ivory dust, indigo shadow', cultural:'rural Kutch village, 1960s', atmosphere:'busy, warm, ordinary — the last ordinary morning', continuity:'the kiln is always stage left; the handcart is loaded left to right',
        image:'' },
    ],
    notes:'Meera\u2019s look must stay identical in every shot: red thread, clay smear on the right forearm, hair knot.'
  };
  s.phase6 = { shots:[
    { id:'sh1', sceneId:'sc1', title:'Meera and the Lamp — Establishing', chars:['c1'], env:'e1',
      action:'Meera kneels in the mud, both hands cupped around a small clay lamp, head lowered, lips moving as she counts.',
      shotType:'Establishing Wide', cameraPos:'low angle, camera just above the water line', angle:'three-quarter', lens:'24mm — expansive environments', composition:'Meera small in the lower third, the dark river filling the upper two thirds, the lamp the brightest point in frame', depth:'deep panoramic depth of field, banyan silhouette sharp on the left', fg:'rain streaks and reed tips out of focus in the foreground', bg:'black river, distant village lights',
      light:'single warm flame as key light from below, cool blue moonless ambient, soft rim light on wet hair and shoulders, atmospheric rain haze',
      color:'deep charcoal blue and wet umber, one amber flame, cinematic contrast, realistic skin tones',
      params:'--ar 16:9 --v 6.0', image:'' },
    { id:'sh2', sceneId:'sc2', title:'The Promise — Medium', chars:['c2','c1'], env:'e2',
      action:'Haru holds up a small clay lamp at chest height; Meera reaches for it with both hands, half laughing, half serious.',
      shotType:'Medium Narrative', cameraPos:'eye level, slightly off-axis', angle:'three-quarter', lens:'35mm — natural cinematic character scenes', composition:'two figures across the courtyard, handcart of pots between them, low sun behind', depth:'natural cinematic depth, dust and clay pots softly layered', fg:'stacked pots slightly out of focus', bg:'courtyard wall, neem tree, bright sky',
      light:'low raking morning sun as key light from frame right, dust motes in the beam, warm bounce off clay walls, gentle shadow falloff',
      color:'terracotta, ochre, ivory dust, indigo shadows, cinematic colour grading',
      params:'--ar 16:9 --v 6.0', image:'' },
    { id:'sh3', sceneId:'sc4', title:'The Flood — Close', chars:['c1'], env:'e1',
      action:'Meera stands chest-deep in black water, arms straight above her head holding the lamp; rain runs off her face; her eyes are open and fixed on the horizon.',
      shotType:'Close-Up Detail', cameraPos:'low angle, just above the water surface', angle:'profile', lens:'85mm — intimate close-ups when appropriate', composition:'her face and raised hands in the upper third, lamp flame at the top edge, water filling the bottom third', depth:'shallow depth of field, background river reduced to black bokeh with one distant light', fg:'rain streaks', bg:'black river, one distant moving light',
      light:'lamp flame from above as key light, cold blue ambient from below, rim light on wet skin, rain haze',
      color:'deep blue-black, one warm amber flame, cinematic contrast',
      params:'--ar 16:9 --v 6.0', image:'' },
  ], notes:'Shot 1 and shot 3 must keep the banyan on the left and the lamp in Meera\u2019s right hand.' };

  s.phase7 = { videos:[
    { id:'v1', shotId:'sh1', mode:'narration',
      charMove:'Meera\u2019s shoulders rise and fall with a single breath; her fingers tighten slightly around the lamp.',
      faceMove:'Her lips move as she counts; a slow blink; rainwater runs down her cheek.',
      bodyMove:'Almost still — only a small forward lean into the wind.',
      cameraMove:'Slow 10% push-in from wide to medium-wide, settling on the flame.',
      envMove:'Rain falls continuously; the river surface ripples and surges gently; reeds sway.',
      atmoMove:'Rain haze thickens; a distant lightning flicker on the far bank.',
      emotion:'Stubborn, contained grief; hope held under control.',
      timing:'8 seconds', ending:'The flame steadies; hold on the lamp.',
      image:'', prompt:'' },
    { id:'v2', shotId:'sh2', mode:'dialogue',
      charMove:'Haru lifts the lamp a few centimetres and turns it in his hand; Meera\u2019s hands come up to meet it.',
      faceMove:'Haru\u2019s small dry smile; Meera\u2019s half-laugh, then her eyes drop to the lamp.',
      bodyMove:'Haru shifts his weight to leave; Meera steps half a pace forward.',
      cameraMove:'Locked-off medium shot with a barely perceptible handheld drift.',
      envMove:'Dust motes drift through the light beam; the neem leaves stir.',
      atmoMove:'Light warms slightly as the sun clears the wall.',
      emotion:'Tenderness under a joke; the last ordinary morning.',
      timing:'10 seconds', ending:'Meera holding the lamp, Haru already turning toward the river.',
      image:'', prompt:'' },
    { id:'v3', shotId:'sh3', mode:'visual',
      charMove:'Meera\u2019s arms hold the lamp steady above the flood; her body sways once with the current and recovers.',
      faceMove:'Water runs off her face; her eyes stay fixed; one slow exhale.',
      bodyMove:'Minimal — she refuses to lower the lamp.',
      cameraMove:'Very slow push-in from close to extreme close-up on the flame and her eyes.',
      envMove:'The flood surges and recedes around her; rain intensifies.',
      atmoMove:'Haze thickens; the distant light drifts slowly left to right.',
      emotion:'Defiance; hope at the edge of collapse.',
      timing:'7 seconds', ending:'The distant light resolves into a boat.',
      image:'', prompt:'' },
  ], checks:{}, notes:'' };

  s.approvals[2] = { approved:true, stale:false, at:Date.now()-86400000, note:'' };
  s.approvals[3] = { approved:true, stale:false, at:Date.now()-72000000, note:'' };
  s.approvals[4] = { approved:true, stale:false, at:Date.now()-48000000, note:'' };
  s.approvals[5] = { approved:true, stale:false, at:Date.now()-24000000, note:'' };
  s.approvals[6] = { approved:true, stale:false, at:Date.now()-3600000, note:'' };
  return s;
}