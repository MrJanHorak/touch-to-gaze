Building Low-Cost, Voice-Cloned Communication Software for ALS: Clinical Realities, Existing Tools, and Unmet Needs
There is a clear, unmet need for an affordable communication app or web tool that stays visually consistent as a user transitions from direct touch to alternative inputs—and integrating a text-to-speech (TTS) voice modeled on the user's own recordings meaningfully preserves personal identity, dignity, and agency. At the same time, the assistive technology landscape shifted substantially between 2024 and late 2026: free open-source eye-gaze software such as OptiKey, built-in operating system tools like Apple Eye Tracking and Personal Voice, and nonprofit-sponsored ElevenLabs Pro voice cloning through Bridging Voice and global partner organizations now eliminate much of the baseline software cost. A new product adds real clinical value only if it targets the specific gaps left by existing ecosystems—namely early-to-late access transitions, insurance wait times, cross-platform portability, and AI-accelerated typing speed—while designing around the optical limits of consumer cameras.   

Your biological premise is also broadly right, though two clinical distinctions directly shape how your software should behave. It is extraocular eye movement (driven by cranial nerves III, IV, and VI), rather than pupil motion, that is typically preserved longest in amyotrophic lateral sclerosis (ALS), making voluntary gaze and blinking the final communication channels for most patients. Pupils themselves react involuntarily to ambient light, arousal, and medications, and infrared trackers depend on clear pupil geometry—meaning eyelid drooping (ptosis), drug-induced pupil dilation, dry eye, or long-term invasive ventilation can degrade or eventually eliminate eye-based access.   

Treating a low-cost app or site as an adaptive, AI-accelerated communication bridge—capable of supporting touch early on, switch or head-tracking next, and coarse camera gaze or external infrared eye trackers later—addresses urgent real-world gaps without asking a standard webcam to do the work of medical-grade infrared hardware.   

Eyes, Pupils, and Motor Decline in ALS
Clinical literature indicates that 80%–95% of people living with ALS/Motor Neurone Disease (MND) eventually become unable to meet daily communication needs through natural speech, and up to 90% rely on augmentative and alternative communication (AAC) systems. Even as limb, bulbar, and respiratory muscles weaken, the extraocular muscles (EOMs) remain remarkably preserved compared to limb musculature. Histological and molecular autopsy studies indicate this resilience is linked to evolutionary conservation and differential gene signaling: in one small postmortem comparison, Wnt1 was expressed in 38.19% (± 10.9%) of control EOM myofibers versus nearly 100% of ALS EOM myofibers, alongside resistant orbital-layer fibers and multiterminal motor endplates that help sustain neuromuscular junctions.   

Designing reliable gaze software requires separating eyeball rotation from pupil physics. Dedicated eye-gaze systems typically use the pupil-center/corneal-reflection (p-CR) technique, shining near-infrared light onto the eye and computing the vector between the pupil center and the corneal reflection. The user aims the cursor by rotating the eye via EOMs, not by flexing the pupil. In fact, pupillary changes introduce error: pupil dilation shifts with light and arousal, disturbing p-CR gaze mapping, and researchers have shown slight timing lags between pupil and corneal-reflection signals during rapid saccades.   

Several common ALS symptoms and side effects directly interfere with pupil-based tracking. Muscle relaxants such as baclofen frequently cause mydriasis (abnormal pupil dilation), preventing normal constriction against a bright screen. Conversely, pinpoint pupils reduce retinal reflection contrast, and ptosis (drooping eyelids) obscures the upper pupil edge so standard trackers lose the pupil center—specialized hardware like Eyegaze Edge explicitly requires software workarounds capable of tracking when slightly more than 50% of the pupil remains visible. Furthermore, prolonged gaze concentration reduces spontaneous blinking, compounding reduced tear production in ALS and anticholinergic or psychotropic medication effects to cause painful dry eye and erratic cursor fixation.   

Finally, eye control is not universally permanent among patients whose lives are extended by mechanical ventilation. In non-ventilated ALS, respiratory failure typically occurs before oculomotor nuclei fail. However, among patients receiving tracheostomy-invasive ventilation (TIV)—roughly 9.5% to under 10% in recent German and Norwegian cohorts, though utilization varies widely across countries and fell to 1.5% in a 2010 Canadian survey—neurodegeneration continues. Over time, long-term survivors can develop slowed saccades, impaired smooth pursuit, and executive gaze deficits; in a German cohort of 49 ventilated patients evaluated prior to withdrawal of ventilation, 41% (20 patients, all but one invasively ventilated) exhibited partial or complete ophthalmoplegia, moving toward a completely locked-in state (CLIS) where neither eye tracking nor switches remain usable.   

Existing Communication Software, Hardware, and Voice Tools
Before building from scratch, it helps to evaluate both commercial speech-generating devices (SGDs) and the growing ecosystem of zero-cost open-source and operating-system accessibility tools.

AAC Software and Hardware Ecosystems
Commercial SGDs dominate insurance-reimbursed clinical care in North America and Europe, but their retail pricing places them out of reach for uninsured users or those awaiting reimbursement. A 2025 pricing summary by Little Words places dedicated Tobii Dynavox SGD list prices between roughly $3,500 and $9,000+ depending on display size and integrated eye tracking, with standalone PCEye accessories around $2,500–$3,500, while Tobii Dynavox's European storefront lists its touch-only TD I-110 at €3,995 and US healthcare reporting cites basic SGDs around $4,000. Adding eye gaze also requires physical infrastructure: vendor mounting guides note that eye trackers must sit dead still 50–75 cm from the eyes, ruling out cheap gooseneck holders and requiring rigid locking wheelchair arms (such as Rehadapt Monty 3D Plus assemblies listed around $1,128 USD). State assistive technology programs listed through the AT3 Center and nonprofits like the ALS Association offer short-term loan equipment to help patients trial systems.   

Tool / Platform	Cost / Licensing	Supported OS	Access Methods	Core Strengths & Limitations
Tobii Dynavox TD Snap / TD Talk	
App subscription (£9.99/mo + £4.99/mo per module per Pictalk, or $9.99–$40/mo reported by clinicians; ~$200–$400/yr estimated in third-party reviews); bundled on dedicated hardware (~$3,500–$9,000+)

Windows, iPadOS

Touch, switches, IR eye gaze

Industry-standard clinical support and hardware integration; high recurring software or hardware expense when paying out of pocket.

Smartbox Grid 3 / Grid for iPad	
~£550 excl. VAT (Windows Grid 3); £9.99/mo or £299.99 one-off (iPad) per Pictalk

Windows, iPadOS

Touch, switches, eye gaze, joystick, head, voice

Broadest multi-access support plus full Windows computer and environmental control; full Grid 3 feature set requires Windows.

Therapy Box Predictable 8	
€179.99 one-off (German iPad App Store; varies by store)

iOS, iPadOS, Android

Touch, switch, built-in iOS head tracking, external eye tracker (Hiru on iPad)

Built specifically for literate adults (ALS/MND); 54 languages, ChatGPT integration, and ElevenLabs, Acapela, and SpeakUnique support (SpeakUnique iOS only; online voices/prediction carry daily quotas).

AssistiveWare Proloquo2Go	
£249.99 (~$250) one-off (Mac £119.99)

iPhone, iPad, Mac, Apple Watch

Touch, switches, eye gaze

Durable one-time license with strong grammatical structure; symbol-focused rather than adult text-first communication.

Apple Eye Tracking (iOS / iPadOS)	
Free (built into supported devices)

iOS, iPadOS (referenced in iOS 26 guides)

Touch, switches, front-camera Eye Tracking

On-device processing with Dwell Control, Snap to Item, and Zoom on Keyboard Keys; no independent peer-reviewed benchmark exists for iOS 26 specifically, though earlier iPad/ARKit camera gaze averages ~3.18°–3.2° error.

Google Look to Speak	
Free, offline, no data collected

Android 9.0+

Touch, front-camera eye gestures (left/right/up)

Ultra-portable for urgent, bedside, or outdoor use; capped at 20 phrases (40 characters max), lacks gaze-controlled typing/prediction, and settings require touch.

OptiKey	
Free, open-source forever (GPLv3)

Windows

Mouse, IR eye trackers (Tobii, Eyegaze, etc.)

Full keyboard, predictive text, speech synthesis, and full Windows mouse emulation; Windows-only (no iPad, Android, or Mac build) and relies on external trackers for gaze.

Cboard	
Free, open-source (GPLv3)

Web browser, Android, Windows

Touch / standard pointer

Supports custom boards with recorded personal voice clips plus live TTS; symbol-grid design without built-in eye tracking.

Pictalk Buddy / LetMeTalk	
Pay-what-you-want (Buddy); Free (LetMeTalk)

Cross-platform (Buddy); iPhone/iPad (LetMeTalk)

Touch, switches (Buddy); Touch only (LetMeTalk)

Buddy uses open .obz board portability; neither provides native eye-gaze typing.

  
Voice Banking, Message Banking, and Voice Cloning
Clinical teams separate message banking—recording authentic personal phrases, laughter, or emotional expressions for literal playback—from voice banking or voice cloning, which generates a synthetic TTS model capable of speaking arbitrary new text in the user's vocal likeness. Traditional concatenative voice banking demanded 1,500 to 3,155 scripted sentences and 6 to 11 hours of recording, exhausting patients with early bulbar fatigue. Modern neural voice cloning cuts required audio to minutes or seconds, and organizations like VoiceKeeper also provide clinical voice-banking services (though current VoiceKeeper pricing and sample minimums were not detailed in the reviewed summaries).   

Voice Solution	Cost / ALS Funding	Sample Audio Needed	Key Capabilities & Trade-offs
ElevenLabs + Bridging Voice (Impact Program)	
Free Pro license ($99/mo or $1,200/yr value per Bridging Voice) for verified ALS/permanent speech loss via Impact Program partners; public plans $6/mo (Starter) to $22/mo (Creator) and $99/mo (Pro)

~30 sec (Instant Clone) or ~10 min (Pro Clone)

High naturalness across >90 languages; accepts conversational or archival audio (e.g., separated with AudioShake); Bridging Voice supplies an installer for major SGDs; requires internet access and clinical verification for free tiers.

Apple Personal Voice	
Free (built into iPhone 12+/iOS 17+, iPadOS 17+, macOS Sonoma 15+)

10 phrases (~1–2 min on Apple Intelligence devices in iOS 26) or 150 phrases (~15 min on older devices)

Fully on-device synthesis usable by third-party native AAC apps. User impressions of the iOS 26 10-phrase mode are mixed compared to the older 150-phrase build, with no independent clinical benchmark yet; Apple hardware only.

Acapela My-Own-Voice	
$99/yr (~£90/€99) or $999 (~£895/€999); free via Team Gleason, MND Assoc, or bundled for Tobii Dynavox users

~10 min / ~50 sentences (DNN mode)

Runs offline inside major dedicated SGDs (Tobii Dynavox, PRD, Predictable) across >20 languages; free to record and audition before paying.

ModelTalker (Nemours)	
$100 USD download fee (free to record/audition; waived via grants or for healthy voice donors)

Up to 3,155 sentences (~5.5 hr median in a donor study)

Nonprofit clinical pioneer; heavy recording workload risks vocal fatigue for symptomatic speakers.

SpeakUnique	
£175 (Voice Build), £250 (Voice Repair), £300 (Voice Design); free via MND Assoc, NHS Scotland, and partner charities

Exact sentence/minute targets not specified in reviewed summaries

Offers "Voice Repair" for mildly impaired speech; integrates with Predictable on iOS (not Android).

Open-Source Local Models (Developer Stack, 2026)	
Free open weights: Kyutai Pocket TTS (MIT/CC BY 4.0), Gradium Phonon 31M (Apache 2.0 English; CC BY-NC 4.0 multilingual), OmniVoice (Apache 2.0), CosyVoice 3 / IndexTTS2

5–30 sec clean audio (+ transcript recommended for CosyVoice 3)

Eliminates per-character cloud billing. Pocket TTS clones locally on CPU (~200 ms vendor latency on M4; 250–430 ms and ~600 MB RAM measured by Micdrop on M2); OmniVoice covers 600+ languages on consumer GPUs or Apple Silicon; Phonon runs in-browser via WebAssembly (30–100 ms vendor/Micdrop figures) but relies on Gradium's API to generate the custom voice file.

  
Where an Affordable Touch-to-Gaze App Still Fills a Real Gap
Even with free tools like OptiKey and Apple Eye Tracking, four systemic problems leave newly diagnosed and underserved patients stranded without fluid communication.

Insurance Wait Times and the "Severe Now" Rule
In the United States, Medicare covers 80% of an approved SGD under Durable Medical Equipment (DME) rules, leaving a 20% coinsurance balance unless covered by Medicaid or secondary insurance. Crucially, Medicare allows only one SGD every five years unless a documented change in medical status proves the existing device unusable, requires a face-to-face physician and speech-language pathologist (SLP) evaluation within six months, and—as Tobii Dynavox's Medicare clinical report guidelines explicitly emphasize—requires expressive speech impairment to be severe right now. A patient with mild or moderate dysarthria cannot obtain a future-proof eye-gaze SGD prophylactically. Across US healthcare broadly, a 2026 survey of insured adults who encountered prior authorization barriers found that 62% abandoned clinician-recommended care amid delays and paperwork. A low-cost app or website serves immediately from day one of diagnosis—and remains vital globally where DME insurance does not exist.   

The Access Transition Cliff and Cognitive Load
General assistive technology research places device abandonment rates between 8% and 30%, driven heavily by poor usability fit, interface complexity, and insufficient training. In ALS, motor decline forces sequential access changes: direct touch gives way to single or dual switches, head tracking, and eventually eye gaze. Today, switching from a mobile touch tablet to a Windows eye-gaze SGD forces patients to abandon familiar layouts and relearn navigation under peak fatigue. That cognitive tax is compounded by neurology: clinical studies indicate 30%–75% of ALS patients develop some degree of cognitive decline (including 10%–50% with mild executive dysfunction, 40%–60% with caregiver-reported apathy in clinical cohorts, and 5%–15% meeting criteria for frontotemporal dementia). Preserving identical button positions and muscle memory while swapping the underlying input driver from touch to switch/head tracking to gaze directly lowers abandonment risk.   

Bridging Typing Speed with AI
Even experienced eye-gaze users communicate painfully slowly, averaging 6.97–9.89 words per minute (WPM) in experimental benchmarks and 8.1 (± 3.9) WPM in long-term field logging—an order of magnitude slower than natural English speech at up to 190 WPM. Conversational pauses lasting more than a few seconds provoke partner interruption, misunderstandings, and social withdrawal. Recent prototypes show language models can narrow this gap: in Google Research's SpeakFaster trials, allowing users to type abbreviated letter sequences expanded by an LLM cut offline motor actions by 57% and boosted field text-entry speed by 29%–60% to 20–30 WPM in testing with two ALS eye-gaze users. Similarly, Stanford's SceneTalk prototype used environmental camera object detection to inject context-relevant word suggestions alongside linguistic predictions in a formative study with six people with ALS. Bringing lightweight abbreviation expansion and contextual quick-replies into low-cost AAC remains largely unexploited.   

App vs. Website and the Optical Limits of Consumer Cameras
Your question asks whether to build an app or a website that shifts seamlessly from touchscreen to an eye-controlled cursor. That architectural choice carries concrete trade-offs. A browser-based web app works across Android, Windows, iPad, and Linux without App Store friction, supports touch and pointer inputs instantly (as Cboard demonstrates), and can run WebAssembly TTS like Phonon. However, browsers cannot easily connect directly to medical-grade external infrared eye trackers without desktop bridge utilities, cannot call Apple's native Personal Voice API (which is scoped to native Apple apps), and require Progressive Web App (PWA) caching to remain reliable offline.   

Even more critical is the physical difference between a built-in RGB webcam and dedicated near-infrared hardware. Infrared eye trackers achieve spatial accuracy under 0.5° to ~1.0° of visual angle. Standard RGB webcams and smartphone cameras lack active infrared illumination, degrade in dim rooms, and drift when head posture shifts. At a typical 60 cm screen distance, computing the on-screen error radius via 60 cm × tan(error angle) exposes why a raw webcam cannot drive a dense QWERTY cursor:   

Tracking Modality	Typical Angular Accuracy	Estimated Error Radius at 60 cm	Minimum Usable Target Diameter (~2× Radius)	Practical AAC Interaction Design
Dedicated NIR Screen Tracker (e.g., Tobii / EyeLink 1000)	
<0.5° (vendor spec) to 0.91° (published EyeLink benchmark)

~0.52–0.95 cm	~1.0–1.9 cm	
Full direct QWERTY typing and standard OS cursor control.

Commercial CNN Webcam Engine (e.g., Pagegazer / Kaduk et al. 2023)	
~1.4° (1.3° central; vendor-cited study)

~1.47 cm	~2.9 cm	
Large phrase tiles, wide keyboard clusters, or coarse UI controls.

iPad / ARKit Front Camera (published benchmarks)	
3.18° median (ARKit 2) to 3.2° ± 2.0° MAE (iPad study)

~3.33–3.35 cm	~6.7 cm	
Requires Snap-to-Item snapping or 2-stage Keyboard Zoom (as iOS Eye Tracking uses).

Open-Source JS Webcam (WebGazer)	
4.17° mean (~1.6 in; drifts 5–10 cm over 20 min)

~4.37 cm	~8.7 cm	
Unusable for QWERTY keys; suitable only for 4-to-8 zone directional menus (similar to Look to Speak).

  
Newer open-source models like WebEyeTrack (2025) improve temporal stability by incorporating head pose, achieving 2.32 cm error on the GazeCapture dataset at 2.4 ms inference on an iPhone 14. Even so, software must change target geometry dynamically: a touch keyboard can use standard compact keys, whereas a webcam-gaze mode must automatically pivot to 4–8 oversized predictive zones or a two-step quadrant zoom keyboard, reserving single-dwell QWERTY typing for dedicated IR hardware or OS-level assisted pointers.   

Own-Voice TTS as an Extension of Autonomy and Humanity
Qualitative research and patient narratives show overwhelmingly that speaking in one's own voice is far more than cosmetic customization—it is a core defense of personhood, autonomy, and social belonging.   

Identity, Agency, and Emotional Connection
Clinicians and ethicists describe voice as an "acoustical fingerprint" deeply bound to self-concept and relational identity. In the first dedicated qualitative study of MND voice-banking decisions by Cave and Bloch, participants who chose to bank their voices viewed it as a way of "fighting back" against progressive loss, gaining measurable psychological reassurance even as generic robotic synthesizers exacerbated social withdrawal and stigma. Real-world accounts echo that effect: a podcaster living with ALS who reconstructed his voice from archival audio through Bridging Voice and ElevenLabs reported that his family wept upon hearing his own voice again, while another user described restored speech as allowing him to converse authentically with his granddaughters rather than hiding behind an impersonal machine. At the same time, ethical care honors informed refusal: Cave and Bloch noted that some patients deliberately decline voice banking because they feel a synthetic replica cannot replace their true voice or fear confronting impending speech loss.   

Timing Risks, Biometric Privacy, and Post-Mortem Governance
Delivering own-voice TTS responsibly in an ALS app requires anticipating three distinct hazards:

First, recording timing and vocal quality create an acute emotional trap. Because clinical referrals often lag behind symptom onset, patients who record scripted banks after dysarthria appears can end up listening to a synthetic copy of their decline; as Ian Barry reflected in a 2025 Healthcare perspective paper, his delayed recording "embodied the very disability I was trying to outrun". Meanwhile, research on cloning impaired speech reveals mixed performance: in one study using ElevenLabs on the TORGO dysarthric dataset, a speech-language pathologist detected dysarthria in 100% of cloned samples and mistook 30% for real recordings, whereas an Acoustical Society of America study found AI models smoothed over dysphonic voice roughness, making synthetic outputs easier to spot. Supporting archival voice harvesting—extracting clean pre-illness speech from home videos, voicemails, or voice notes using AI audio separation tools such as AudioShake—helps patients reclaim their healthy voice even after natural speech is lost.   

Second, biometric privacy laws regulate voice cloning far more strictly than ordinary audio playback. Once software extracts a speaker embedding or voiceprint, it triggers biometric privacy statutes. Illinois's Biometric Information Privacy Act (BIPA) carries statutory damages of $1,000–$5,000 per violation unless prior written notice, specific purpose, retention/deletion terms, and explicit written consent are documented. Under GDPR Article 9, voice data processed to uniquely identify an individual qualifies as special-category biometric data requiring explicit, revocable consent (with fines up to €20 million or 4% of global annual revenue), and EU AI Act Article 50 synthetic-audio transparency/marking obligations took effect across August–December 2026. Running zero-shot synthesis locally on-device (using Apple Personal Voice or open-weight CPU models like Pocket TTS) minimizes third-party server exposure and avoids permanent subscription lock-in.   

Third, post-mortem ownership and caregiver grief demand explicit consent rules at setup. Families hold competing desires after a patient dies: some find comfort in memorial recordings, while others—and many voice owners themselves—wish to restrict or terminate synthetic speech generation after death. Apple explicitly prevents Legacy Contacts from accessing Personal Voice, whereas medical ethics scholarship recommends letting users specify clear, revocable legacy or deletion instructions up front so families are not left navigating legal or emotional ambiguity.   

Actionable Design Checklist for Developers
If you build this application, focusing on transition continuity, realistic camera geometry, and open voice portability will make it genuinely useful alongside clinical care:

Maintain one persistent layout across all access stages: Store communication boards in the open Open Board Format (.obz) and keep tile positions identical while letting users switch seamlessly among Direct Touch → Switch Scanning → Head Tracking → Coarse Camera Gaze or External IR Eye Tracker / OS Accessibility Cursor.   

Adapt button geometry automatically to sensor precision: Use compact keyboards and dense grids for touch and sub-1° IR trackers, but automatically switch RGB webcam modes to 4–8 oversized predictive zones or a two-step quadrant zoom keyboard sized for 3°–4° gaze error margins.   

Embed SpeakFaster-style AI abbreviation expansion and audio feedback: Use lightweight LLM sentence prediction and abbreviated-letter expansion to push gaze communication beyond the ~7–10 WPM baseline toward 20–30 WPM, and offer click or spoken-letter feedback—shown in eye-typing trials to cut how often users look away to verify typed text by more than half.   

Support Bring-Your-Own-Voice (BYOV) plus message banking: Let users connect native OS voices (including Apple Personal Voice on native iOS/Mac builds), nonprofit-funded ElevenLabs API keys from Bridging Voice / the Impact Program, fully offline CPU models like Kyutai Pocket TTS, and uploaded raw audio clips for laughter and personal catchphrases—accompanied by plain-language biometric consent and post-mortem deletion controls.   

Build in eye-comfort, Midas Touch safeguards, and offline survival: Default to glare-reducing dark themes (easing light-induced pupil constriction and visual fatigue), include a one-look Snooze/Pause toggle to prevent accidental "Midas Touch" selections during conversations or dry-eye breaks, and ensure core phrases and local TTS run 100% offline in hospitals or transit.   

Co-design with SLPs and ALS nonprofits early: Partnering with speech-language pathologists, Bridging Voice, Team Gleason, or regional MND/ALS associations ensures safe clinical onboarding, connects users to free voice-cloning grants and hardware loan libraries, and keeps mounting and positioning practical.   


researchgate.net
Banking on My Voice: Life with Motor Neurone Disease
Opens in a new window

health.qld.gov.au
Voice Cloning and Message/Voice Banking for Communication Aids
Opens in a new window

researchgate.net
(PDF) Voice banking for people living with motor neurone disease
Opens in a new window

consortworld.com
ALS and MND: Communication and Eye Gaze - Consort World
Opens in a new window

optikey.org
Frequently asked questions - Optikey
Opens in a new window

optikey.org
What is Optikey?
Opens in a new window

support.apple.com
Control iPhone with the movement of your eyes - Apple Support
Opens in a new window

support.apple.com
Create a Personal Voice on iPhone, iPad, or Mac - Apple Support
Opens in a new window

9to5mac.com
iOS 26 made one of iPhone's wildest, most unique features a lot better
Opens in a new window

bridgingvoice.org
ElevenLabs - Bridging Voice
Opens in a new window

elevenlabs.io
Apply For Free Impact Voices Directly On ElevenLabs
Opens in a new window

littlewords.ai
AAC device abandonment: why it happens and how to prevent it
Opens in a new window

arxiv.org
WebEyeTrack: Scalable Eye-Tracking for the Browser via On-Device
Opens in a new window

research.google
SpeakFaster: Revolutionizing communication for people with severe
Opens in a new window

forbesaac.zendesk.com
How do I document a change in medical status for a speech
Opens in a new window

download.mytobiidynavox.com
AAC Report Structure for Funding of Speech Generating Devices
Opens in a new window

pmc.ncbi.nlm.nih.gov
Wnt and Extraocular Muscle Sparing in Amyotrophic Lateral Sclerosis
Opens in a new window

theophthalmologist.com
The Extraocular Muscles in ALS: A Research Riddle
Opens in a new window

intechopen.com
The Extraocular Muscles Are Selectively Spared in ALS - IntechOpen
Opens in a new window

michiganspeechhearing.org
What Eyegaze Edge® Communicators Have Taught us about Eye
Opens in a new window

research-portal.uu.nl
The pupil is faster than the corneal reflection (CR)
Opens in a new window

pmc.ncbi.nlm.nih.gov
Ethical challenges in treatment-goal transitions in invasively ... - PMC
Opens in a new window

pagegazer.com
Webcam Eye Tracking for Consumer Research | Pagegazer.com
Opens in a new window

als.org
Augmentative and Alternative Communication | The ALS Association
Opens in a new window

elevenlabs.io
ElevenLabs Impact Program Aims To Empower 1 Million Voices
Opens in a new window

researchgate.net
Human Extraocular Muscles in ALS - ResearchGate
Opens in a new window

iovs.arvojournals.org
Myofiber Type Shift in Extraocular Muscles in Amyotrophic Lateral
Opens in a new window

smw.ch
Is tracheostomy still an option in amyotrophic lateral sclerosis?
Opens in a new window

cts-sct.ca
Home mechanical ventilation for patients with amyotrophic lateral
Opens in a new window

als-charite.de
Non‐invasive and tracheostomy invasive ventilation in amyotrophic
Opens in a new window

tidsskriftet.no
Ventilation of patients with amyotrophic lateral sclerosis
Opens in a new window

researchgate.net
(PDF) Ethical challenges in treatment-goal transitions in invasively
Opens in a new window

tandfonline.com
Full article: Clinical characteristics and course of dying in patients
Opens in a new window

ohsu.edu
Decision-Making-for-Access-to-AAC-Technologies-in-Late-Stage
Opens in a new window

littlewords.ai
Tobii Dynavox AAC devices: what parents actually need to know
Opens in a new window

ie.tobiidynavox.com
Multi Access Devices – Tobii Dynavox Ireland
Opens in a new window

youralsguide.com
ALS Speech-Generating Devices - Your ALS Guide
Opens in a new window

beckerspayer.com
ALS patients with Medicare could lose access to speech-generation
Opens in a new window

csmounts.com
Best Wheelchair Communication Device Mounts Compared
Opens in a new window

staptx.com
Rehadapt 11.3312 Monty 3D Plus + Frame Clamp SGD Mount for
Opens in a new window

als.org
Navigating Insurance Denials: A Major Hurdle for People Living with
Opens in a new window

pictalk.org
AAC apps in 2026: a comparison - Pictalk
Opens in a new window

reddit.com
TD Snap subscription update : r/slp - Reddit
Opens in a new window

de.tobiidynavox.com
TD Snap - Tobii Dynavox DE
Opens in a new window

de.tobiidynavox.com
TD Snap Kommunikationssoftware - UK App Software - Tobii Dynavox
Opens in a new window

tobiidynavox.com
AAC for autism - Tobii Dynavox Global
Opens in a new window

apps.apple.com
Predictable Deutsch - App Store - Apple
Opens in a new window

therapybox.co.uk
Predictable - Therapy Box
Opens in a new window

nwacs.info
Therapy Box - NWACS
Opens in a new window

youtube.com
Predictable via eyetracking! - YouTube
Opens in a new window

therapybox.co.uk
Predictable Deutsch - Innovative Predictive Text Technology
Opens in a new window

speakunique.co.uk
Predictable - SpeakUnique
Opens in a new window

acapela-group.com
'My-Own-Voice' available for people with communication disabilities
Opens in a new window

api.abilitynet.org.uk
How to control your device using eye tracking in iOS 26 ... - AbilityNet
Opens in a new window

researchgate.net
Accuracy Assessment of ARKit 2 Based Gaze Estimation
Opens in a new window

pmc.ncbi.nlm.nih.gov
(The limits of) eye-tracking with iPads - PMC
Opens in a new window

blog.google
Look to Speak helps people communicate with their eyes
Opens in a new window

atandme.com
Look to Speak App for Android – controlled by eye movements
Opens in a new window

play.google.com
Look to Speak - Apps on Google Play
Opens in a new window

orientatech.es
Look to Speak - Orientatech | Your social technology advisor
Opens in a new window

libhunt.com
cboard vs OptiKey - compare differences and reviews? - LibHunt
Opens in a new window

reddit.com
Eye tracking software for sufferers of ALS/MND can cost ... - Reddit
Opens in a new window

disabled-world.com
OptiKey: Free Eye-Tracking Keyboard and AAC for Windows
Opens in a new window

acapela-group.com
Team Gleason Adds “My-Own-Voice” by the Acapela Group to
Opens in a new window

mndresearch.auckland.ac.nz
Voice Banking to Support People Who Use Speech-Generating
Opens in a new window

eatspeakthink.com
Voice banking tutorial: Acapela and ModelTalker - EatSpeakThink.com
Opens in a new window

profsatwinder.com
Can Zero-Shot Voice Cloning Reduce the Data Burden for
Opens in a new window

soniqo.audio
Voice Cloning — Zero-shot for content creation - Soniqo
Opens in a new window

emergent.sh
AI Voice Banking Preserves Speech for ALS Patients - Emergent
Opens in a new window

rcslt.org
Voice banking – Clinical information for SLTs - RCSLT
Opens in a new window

als.org
Voice Preservation Handout 2025
Opens in a new window

felloai.com
ElevenLabs Pricing 2026: Plans, Credits, API & Real Cost Per Minute
Opens in a new window

elevenlabs.io
ElevenLabs Pricing For Creators & Businesses Of All Sizes
Opens in a new window

mndassociation.org
Voice banking services – comparison chart - MND Association
Opens in a new window

audioshake.ai
How AI Is Restoring Voices for ALS Patients - AudioShake
Opens in a new window

assistiveware.com
Set up and use Apple's Personal Voice - AssistiveWare
Opens in a new window

reddit.com
[iOS 26 DB1] Improved Personal Voice Creation and Output - Reddit
Opens in a new window

mov.acapela-group.com
Team Gleason - My-Own-Voice - Acapela Group
Opens in a new window

mov.acapela-group.com
My-Own-Voice | | Create a digital copy of your voice ... - Acapela Group
Opens in a new window

prentke-romich.de
Eigene Stimme als Computerstimme - Acapela My Own Voice
Opens in a new window

modeltalker.org
FAQ – Fee Policy - ModelTalker
Opens in a new window

speakunique.co.uk
Prices & Funding - SpeakUnique
Opens in a new window

nevercodealone.de
OmniVoice 2026: Zero Shot TTS für 600 Sprachen - Never Code Alone
Opens in a new window

micdrop.dev
Best Open Source Text to Speech Models in 2026: 10 Ranked
Opens in a new window

cms.gov
Medicare Coverage Document - Speech Generating Devices - CMS
Opens in a new window

chpw.org
Speech Generating Devices (Augmentative Communication Devices
Opens in a new window

beinsure.com
Medicare & Medicaid: 62% of US patients facing insurance
Opens in a new window

pmc.ncbi.nlm.nih.gov
Methodological Recommendations for Studies on the Daily Life
Opens in a new window

researchgate.net
The combined use of Brain Computer Interface and Eye-Tracking
Opens in a new window

pub.dzne.de
Communication Matters—Pitfalls and Promise of Hightech
Opens in a new window

frontiersin.org
Clinical evaluation of communication brain computer interfaces in
Opens in a new window

researchgate.net
Using large language models to accelerate communication for eye
Opens in a new window

yorku.ca
Effects of feedback and dwell time on eye typing speed and accuracy
Opens in a new window

research.google
Long-Term Instrumentation of Eye-Gaze Typing for Measuring AAC
Opens in a new window

artefacts-discovery.researcher.life
Effects of Feedback on Eye Typing with a Short Dwell Time
Opens in a new window

cs.stanford.edu
Let's Talk About X: Combining Image Recognition and Eye Gaze to
Opens in a new window

cix.cs.uni-saarland.de
Eye Gaze Estimation and Its Applications
Opens in a new window

gazeintelligence.com
Which eye tracker: screen, glasses or VR? | Gaze Intelligence
Opens in a new window

spectratech.gr
Specification of Gaze Accuracy and Gaze Precision, Tobii X2-60 Eye
Opens in a new window

imotions.com
Webcam Eye Tracking vs. an Eye Tracker [Pros & Cons] - iMotions
Opens in a new window

ijcai.org
WebGazer: Scalable Webcam Eye Tracking Using User Interactions
Opens in a new window

taylorfrancis.com
ALS/MND and Voice Preservation Through Voice Banking, the BCH
Opens in a new window

pmc.ncbi.nlm.nih.gov
Banking on My Voice: Life with Motor Neurone Disease - PMC
Opens in a new window

arxiv.org
Voice Cloning for Dysarthric Speech Synthesis - arXiv
Opens in a new window

researchgate.net
Voice Cloning for Dysarthric Speech Synthesis: Addressing Data
Opens in a new window

acoustics.org
Can Artificial Intelligence Accurately Clone Dysphonic Voices?
Opens in a new window

amyandpals.com
Voice Cloning: Information and Instructions - Amy and Pals
Opens in a new window

flona.ai
How to Handle Privacy and Consent for Voice/Face Cloning - Flona AI
Opens in a new window

aixblock.io
Voice Cloning Consent: Rights in Voice AI Training Data - AIxBlock
Opens in a new window

resemble.ai
AI Voice Cloning Regulation: Legal Updates and Concerns
Opens in a new window

journal.thebritishacademy.ac.uk
Voice conversion and cloning: psychological and ethical
Opens in a new window

arxiv.org
Ethical and Societal Implications of Pre-Mortem AI Clones - arXiv
Opens in a new window

arxiv.org
MIDAS: Deep learning human action intention prediction from ... - arXiv
Opens in a new window
