// Text, sources and presets for the site. Numbers used in calculations live in model.js.

export const REFS = {
  benjamin: { cite: 'Benjamin et al. 2014', full: 'Benjamin, Daniel J., Ori Heffetz, Miles S. Kimball, and Alex Rees-Jones. 2014. “Can Marginal Rates of Substitution Be Inferred from Happiness Data? Evidence from Residency Choices.” American Economic Review 104 (11): 3498–3528.', url: 'https://doi.org/10.1257/aer.104.11.3498' },
  bo: { cite: 'Blanchflower and Oswald 2004', full: 'Blanchflower, David G., and Andrew J. Oswald. 2004. “Well-Being over Time in Britain and the USA.” Journal of Public Economics 88 (7–8): 1359–1386.', url: 'https://doi.org/10.1016/S0047-2727(02)00168-8' },
  bryson: { cite: 'Bryson and MacKerron 2017', full: 'Bryson, Alex, and George MacKerron. 2017. “Are You Happy While You Work?” Economic Journal 127 (599): 106–125.', url: 'https://doi.org/10.1111/ecoj.12269' },
  clark08: { cite: 'Clark et al. 2008', full: 'Clark, Andrew E., Ed Diener, Yannis Georgellis, and Richard E. Lucas. 2008. “Lags and Leads in Life Satisfaction: A Test of the Baseline Hypothesis.” Economic Journal 118 (529): F222–F243. Pages cited from CEP Discussion Paper 836.', url: 'https://doi.org/10.1111/j.1468-0297.2008.02150.x' },
  clark17: { cite: 'Clark et al. 2017', full: 'Clark, Andrew E., Sarah Flèche, Richard Layard, Nattavudh Powdthavee, and George Ward. 2017. “The Key Determinants of Happiness and Misery.” CEP Discussion Paper 1485, London School of Economics.', url: 'https://researchonline.lse.ac.uk/id/eprint/83622/1/dp1485.pdf' },
  deneve: { cite: 'De Neve and Ward 2017', full: 'De Neve, Jan-Emmanuel, and George Ward. 2017. “Happiness at Work.” CEP Discussion Paper 1474, London School of Economics.', url: 'https://cep.lse.ac.uk/pubs/download/dp1474.pdf' },
  ditella: { cite: 'Di Tella et al. 2010', full: 'Di Tella, Rafael, John Haisken-De New, and Robert MacCulloch. 2010. “Happiness Adaptation to Income and to Status in an Individual Panel.” Journal of Economic Behavior & Organization 76 (3): 834–852.', url: 'https://doi.org/10.1016/j.jebo.2010.09.016' },
  glaeser: { cite: 'Glaeser et al. 2016', full: 'Glaeser, Edward L., Joshua D. Gottlieb, and Oren Ziv. 2016. “Unhappy Cities.” Journal of Labor Economics 34 (S2): S129–S182.', url: 'https://doi.org/10.1086/684044' },
  glass: { cite: 'Glass et al. 2016', full: 'Glass, Jennifer, Robin W. Simon, and Matthew A. Andersson. 2016. “Parenthood and Happiness: Effects of Work-Family Reconciliation Policies in 22 OECD Countries.” American Journal of Sociology 122 (3): 886–929.', url: 'https://doi.org/10.1086/688892' },
  goldin: { cite: 'Goldin 2014', full: 'Goldin, Claudia. 2014. “A Grand Gender Convergence: Its Last Chapter.” American Economic Review 104 (4): 1091–1119.', url: 'https://doi.org/10.1257/aer.104.4.1091' },
  grover: { cite: 'Grover and Helliwell 2014', full: 'Grover, Shawn, and John F. Helliwell. 2014. “How’s Life at Home? New Evidence on Marriage and the Set Point for Happiness.” NBER Working Paper 20794. Published in Journal of Happiness Studies 20 (2): 373–390 (2019).', url: 'https://www.nber.org/papers/w20794' },
  kd: { cite: 'Kahneman and Deaton 2010', full: 'Kahneman, Daniel, and Angus Deaton. 2010. “High Income Improves Evaluation of Life but Not Emotional Well-Being.” Proceedings of the National Academy of Sciences 107 (38): 16489–16493.', url: 'https://doi.org/10.1073/pnas.1011492107' },
  kg: { cite: 'Killingsworth and Gilbert 2010', full: 'Killingsworth, Matthew A., and Daniel T. Gilbert. 2010. “A Wandering Mind Is an Unhappy Mind.” Science 330 (6006): 932.', url: 'https://doi.org/10.1126/science.1192439' },
  kkm: { cite: 'Killingsworth, Kahneman and Mellers 2023', full: 'Killingsworth, Matthew A., Daniel Kahneman, and Barbara Mellers. 2023. “Income and Emotional Well-Being: A Conflict Resolved.” Proceedings of the National Academy of Sciences 120 (10): e2208661120.', url: 'https://doi.org/10.1073/pnas.2208661120' },
  ks: { cite: 'Krueger and Schkade 2008', full: 'Krueger, Alan B., and David Schkade. 2008. “Sorting in the Labor Market: Do Gregarious Workers Flock to Interactive Jobs?” Journal of Human Resources 43 (4): 859–883.', url: 'https://doi.org/10.3368/jhr.43.4.859' },
  lindqvist: { cite: 'Lindqvist et al. 2020', full: 'Lindqvist, Erik, Robert Östling, and David Cesarini. 2020. “Long-Run Effects of Lottery Wealth on Psychological Well-Being.” Review of Economic Studies 87 (6): 2703–2726.', url: 'https://doi.org/10.1093/restud/rdaa006' },
  mas: { cite: 'Mas and Pallais 2016', full: 'Mas, Alexandre, and Amanda Pallais. 2016. “Valuing Alternative Work Arrangements.” NBER Working Paper 22708. Published in American Economic Review 107 (12): 3722–3759 (2017).', url: 'https://doi.org/10.1257/aer.20161500' },
  myrskyla: { cite: 'Myrskylä and Margolis 2014', full: 'Myrskylä, Mikko, and Rachel Margolis. 2014. “Happiness: Before and After the Kids.” Demography 51 (5): 1843–1866. Pages cited from MPIDR Working Paper 2012-013.', url: 'https://doi.org/10.1007/s13524-014-0321-x' },
  ruberton: { cite: 'Ruberton et al. 2016', full: 'Ruberton, Peter M., Joe Gladstone, and Sonja Lyubomirsky. 2016. “How Your Bank Balance Buys Happiness: The Importance of ‘Cash on Hand’ to Life Satisfaction.” Emotion 16 (5): 575–580.', url: 'https://doi.org/10.1037/emo0000184' },
  sw: { cite: 'Stevenson and Wolfers 2013', full: 'Stevenson, Betsey, and Justin Wolfers. 2013. “Subjective Well-Being and Income: Is There Any Evidence of Satiation?” IZA Discussion Paper 7353. Published in American Economic Review: Papers & Proceedings 103 (3): 598–604.', url: 'https://doi.org/10.1257/aer.103.3.598' },
  sf06: { cite: 'Stutzer and Frey 2006', full: 'Stutzer, Alois, and Bruno S. Frey. 2006. “Does Marriage Make People Happy, or Do Happy People Get Married?” Journal of Socio-Economics 35 (2): 326–347. Pages cited from the 2004 working paper.', url: 'https://www.iza.org/publications/dp1811' },
  bls: { cite: 'U.S. Bureau of Labor Statistics 2025', full: 'U.S. Bureau of Labor Statistics. 2025. “American Time Use Survey — 2024 Results.” News Release USDL-25-1060, June 26, 2025.', url: 'https://www.bls.gov/news.release/archives/atus_06262025.pdf' },
  whillans: { cite: 'Whillans et al. 2017', full: 'Whillans, Ashley V., Elizabeth W. Dunn, Paul Smeets, Rene Bekkers, and Michael I. Norton. 2017. “Buying Time Promotes Happiness.” Proceedings of the National Academy of Sciences 114 (32): 8523–8527.', url: 'https://doi.org/10.1073/pnas.1706541114' },
  wooden: { cite: 'Wooden, Warren and Drago 2009', full: 'Wooden, Mark, Diana Warren, and Robert Drago. 2009. “Working Time Mismatch and Subjective Well-Being.” British Journal of Industrial Relations 47 (1): 147–179. Tables cited from Melbourne Institute Working Paper 29/07 (2007).', url: 'https://doi.org/10.1111/j.1467-8543.2008.00705.x' },
};

// type: e = estimated in the study (used as printed), c = converted to points, a = modelling assumption, p = your preference
// strength: how the study identifies the effect
export const PARAMS = [
  { name: 'Starting point', value: '7.16', type: 'c', ref: 'clark08', loc: 'Table 1', design: 'German panel (SOEP), n = 131,105 answers', strength: 'Descriptive',
    how: 'Mean of the 0–10 life-satisfaction distribution for ages 16–60, calculated from the table. Its standard deviation, 1.81, converts results reported in SD units into points.' },
  { name: 'Having a job', value: '+1.01', type: 'e', ref: 'sf06', loc: 'p. 7', design: 'German panel, pooled', strength: 'Association',
    how: 'Employed vs. unemployed. Clark et al. (2008) find people don’t adapt to unemployment; De Neve and Ward (2017, p. 9) find it leaves a scar.' },
  { name: 'Married / with a partner', value: '+0.30 / +0.20', type: 'e', ref: 'sf06', loc: 'p. 7, Table 1', design: 'German panel; also within-person (+0.31)', strength: 'Within-person',
    how: 'Compared with single. “Dating” uses the same 0.20 as living together (an assumption: the study’s group is couples living together).' },
  { name: 'Partner is your best friend', value: 'up to ×2', type: 'a', ref: 'grover', loc: 'Table 7; p. 14', design: 'British panels, controls for earlier satisfaction', strength: 'Within-person',
    how: '“Almost twice as much” (≈1.7×) extra satisfaction when the partner is the best friend. The study is yes/no; the model scales linearly from ×1 to ×2 with your 1–10 answer.' },
  { name: 'Separated / widowed', value: '−0.38 / −0.25', type: 'e', ref: 'clark08', loc: 'Table 3', design: 'Fixed effects (same people over time)', strength: 'Within-person',
    how: 'Separated: men −0.423, women −0.342. Widowed: men −0.257, women −0.245. Averages used. Divorce ≈ 0 after adaptation.' },
  { name: 'Money worries', value: '+0.15 to −1.21', type: 'c', ref: 'ruberton', loc: 'Table 2', design: 'Bank records + survey, n = 585', strength: 'Association',
    how: 'Financial well-being (2–10): b = 0.71 per step ÷ SD 4.44 × 1.81 = 0.29 points per step, relative to their mean 7.06. Your 1–10 stress answer is flipped onto the 2–10 scale.' },
  { name: 'Savings (careers tab)', value: '+0.12 per log of cash', type: 'c', ref: 'ruberton', loc: 'pp. 9–10', design: 'Bank records + survey', strength: 'Association',
    how: 'Going from £1 to £1,000 raised financial well-being by about 2 points on a 5–25 scale (SD 4.44): 2 ÷ ln(1000) ÷ 4.44 × 1.81 per log unit of cash, relative to the cash you hold now.' },
  { name: 'Investments', value: '+0.05 per log of $', type: 'c', ref: 'ruberton', loc: 'Table 2', design: 'Bank records + survey', strength: 'Association',
    how: 'b = 0.29 per log10 ÷ ln 10 ÷ 4.44 × 1.81. Excludes retirement accounts, as in the study.' },
  { name: 'Mental health', value: 'up to −0.91', type: 'c', ref: 'clark17', loc: 'Table 2; Appendix A', design: 'Cross-section, US/Australia/Britain', strength: 'Association',
    how: 'U.S. diagnosed depression or anxiety: −0.21 (standardized) ÷ 0.42 (its SD) × 1.81 = −0.91. Your three answers set how much of that applies (none = 0; worst = the full −0.91). It never exceeds the study’s number.' },
  { name: 'Long-term health condition', value: '0 / −0.04 / −0.14 / −0.41', type: 'e', ref: 'wooden', loc: 'Tables 4–5', design: 'Fixed effects, Australia', strength: 'Within-person',
    how: 'None / mild / moderate / severe; average of men and women, preferred model.' },
  { name: 'Pay', value: '0.323 × ln(pay ÷ $87,460)', type: 'e', ref: 'sf06', loc: 'Table 1', design: 'German panel, pooled; lottery evidence (Lindqvist et al. 2020) confirms money matters', strength: 'Association',
    how: 'Log income: doubling pay adds 0.323 × ln 2 = 0.22. The estimate is for household income. $87,460, U.S. median household income in 2025 (Census Bureau, Income in the United States: 2025), is the point where the pay term is zero; choosing it is an assumption.' },
  { name: 'Hours over what you want', value: '−0.13 / −0.16 / −0.21', type: 'e', ref: 'wooden', loc: 'Tables 4–5', design: 'Fixed effects, Australia', strength: 'Within-person',
    how: 'Working more than you want at 35–40, 41–49 or 50+ hours. Under 35 hours isn’t estimated, so it scores 0. Hours alone don’t matter (De Neve and Ward: 0.002 per hour, not significant).' },
  { name: 'Tired after work', value: 'up to −0.38', type: 'c', ref: 'deneve', loc: 'Table 9', design: 'Cross-section, Europe, n = 11,555', strength: 'Association', how: '−0.210 SD × 1.81.' },
  { name: 'Work takes time from partner, family, friends', value: 'up to −0.27', type: 'c', ref: 'deneve', loc: 'Table 9', design: 'Cross-section, Europe', strength: 'Association', how: '−0.150 SD × 1.81. The study asks about partner and family; including friends is an assumption.' },
  { name: 'Worrying about work when off', value: 'up to −0.19', type: 'c', ref: 'deneve', loc: 'Table 9', design: 'Cross-section, Europe', strength: 'Association', how: '−0.107 SD × 1.81.' },
  { name: 'Supportive coworkers', value: 'up to +0.19', type: 'c', ref: 'deneve', loc: 'Table 9', design: 'Cross-section, Europe', strength: 'Association', how: '+0.107 SD × 1.81. Krueger and Schkade (2008) find similar effects on job satisfaction.' },
  { name: 'Job security', value: 'up to +0.19', type: 'c', ref: 'deneve', loc: 'Table 9', design: 'Cross-section, Europe', strength: 'Association', how: '+0.103 SD × 1.81.' },
  { name: 'Variety and learning', value: 'up to +0.23', type: 'c', ref: 'deneve', loc: 'Table 9', design: 'Cross-section, Europe', strength: 'Association', how: 'High variety (+0.079) plus learning new things (+0.047), same model, × 1.81.' },
  { name: 'Room to be promoted', value: 'up to +0.19', type: 'c', ref: 'deneve', loc: 'Table 9', design: 'Cross-section, Europe', strength: 'Association', how: '+0.107 SD × 1.81.' },
  { name: 'Control over your work', value: 'up to +0.24', type: 'c', ref: 'deneve', loc: 'Table 9', design: 'Cross-section, Europe', strength: 'Association', how: 'Control over organization (+0.046) plus pace (+0.085), × 1.81.' },
  { name: 'Setting your own hours', value: 'up to −0.07', type: 'c', ref: 'deneve', loc: 'Table 9', design: 'Cross-section, Europe', strength: 'Association', how: '−0.040 SD × 1.81. Consistent with Mas and Pallais: most workers don’t value flexible scheduling.' },
  { name: 'Physical risk at work', value: 'up to −0.28', type: 'c', ref: 'deneve', loc: 'Table 9', design: 'Cross-section, Europe', strength: 'Association', how: '−0.155 SD × 1.81.' },
  { name: 'Last-minute schedule changes', value: 'up to −0.07', type: 'c', ref: 'mas', loc: 'Abstract; Section V', design: 'Field experiment', strength: 'Causal (experiment)', how: 'Workers give up 20% of pay to avoid employer-set schedules → 0.323 × ln(1 ÷ 0.8).' },
  { name: 'Working from home', value: 'up to +0.03', type: 'c', ref: 'mas', loc: 'Abstract; Section V', design: 'Field experiment', strength: 'Causal (experiment)', how: 'Worth about 8% of pay → 0.323 × ln(1 ÷ 0.92).' },
  { name: 'Commute', value: '−0.002 per minute a day', type: 'c', ref: 'lindqvist', loc: 'Section 5.3', design: 'Lottery (causal) compared with Stutzer and Frey 2008', strength: 'Causal (lottery) comparison', how: 'A $100,000 win (0.037 SD × 1.81 = 0.067) ≈ cutting 25–40 minutes a day; the midpoint, 32.5, gives 0.0021 per daily minute.' },
  { name: 'Buying back time', value: 'up to +0.43', type: 'c', ref: 'whillans', loc: 'p. 8523', design: 'Surveys, n = 6,271; experiment for mood', strength: 'Association (life satisfaction)', how: 'Buyers vs. non-buyers, d = 0.24 × 1.81.' },
  { name: 'First child', value: '+0.08, +0.30, +0.32, then +0.02–0.05', type: 'e', ref: 'myrskyla', loc: 'Table 2', design: 'Fixed effects, German panel', strength: 'Within-person', how: '2–3 years before, 1 year before, year of birth, then later years (not significant).' },
  { name: '1-to-10 answers', value: 'linear', type: 'a', ref: null, loc: '—', design: '—', strength: '—', how: '1 = none; 10 = the study’s “often/always” or “very true” group. A straight line in between.' },
  { name: 'Adding effects together', value: 'additive', type: 'a', ref: null, loc: '—', design: '—', strength: '—', how: 'Effects from different studies are added. Overlaps (e.g., long hours and tiredness; pay and money worries) can double-count part of an effect.' },
  { name: 'Your weights', value: 'your 0–10 ÷ 5', type: 'p', ref: null, loc: '—', design: '—', strength: '—', how: '0 = doesn’t matter to you (×0); 5 = research average (×1); 10 = counts double (×2). The floor (job, partner, money worries, mental health) and physical health are not weighted.' },
  { name: 'Discount factor β (lifetime)', value: '0.97 (class) or 0.91', type: 'p', ref: 'benjamin', loc: 'p. 16', design: 'Residency choices of 561 medical students', strength: '—', how: 'Lifetime = Σ βᵗ U(t) ÷ Σ βᵗ. β = 0.97 from class; Benjamin et al. estimate 0.91 from real choices.' },
  { name: 'Income adaptation (optional)', value: '1 → 0.35 over 4 years', type: 'a', ref: 'ditella', loc: 'pp. 834–835', design: 'German panel', strength: 'Within-person', how: 'About 65% of a raise’s effect is gone within four years. Off by default; applies only in the lifetime tab, to pay changes between stages.' },
  { name: 'Free-time mood (separate)', value: 'concert +9.29 … social media +0.56', type: 'e', ref: 'bryson', loc: 'Table 3', design: 'Smartphone pings, within-person, n ≈ 21,000', strength: 'Within-person', how: 'Happiness (0–100) while doing each activity × your weekly hours ÷ 104.7 waking hours (24 − 9.04 hours of sleep, BLS 2025, × 7). Mind wandering: −8.79 vs. the average 46.9% (Killingsworth and Gilbert 2010). Not added to life satisfaction.' },
];

export const NAMES = { job: 'Having a job', partner: 'Relationship', cushion: 'Money worries', mental: 'Mental health', health: 'Physical health',
  income: 'Pay', hours: 'Working more than you’d like', tired: 'Worn out after work', worry: 'Thinking about work when off', family: 'Less time with your people',
  cowork: 'Coworkers', secure: 'Job security', boss: 'Last-minute schedules', wfh: 'Working from home', commute: 'Commute', buytime: 'Paying to save time',
  kids: 'First child', growth: 'Variety and learning', promo: 'Room to grow at work', control: 'Say in how you work', safety: 'Physical risk',
  flex: 'Choosing your hours', invest: 'Investments' };

export const WLABEL = { income: 'Pay', hours: 'Working more hours than you want', tired: 'Being tired after work', worry: 'Worrying about work',
  family: 'Work taking time from partner, family, friends', cowork: 'Supportive coworkers', secure: 'Job security', growth: 'Variety and learning',
  promo: 'Room to be promoted', control: 'Control over your work', flex: 'Setting your own hours', safety: 'Physical risk', boss: 'Last-minute schedules',
  wfh: 'Working from home', commute: 'Commute', buytime: 'Buying back time', invest: 'Investments', kids: 'Children' };

// [key, question, low label, high label]
export const JOBQ = [
  ['tired', 'How often are you worn out after work?', 'Never', 'Every day'],
  ['family', 'How often does work cut into time with the people you care about?', 'Never', 'Always'],
  ['worry', 'How often do you think about work when you’re off?', 'Never', 'Always'],
  ['cowork', 'How supportive are your coworkers?', 'Not at all', 'Very'],
  ['secure', 'How secure does your job feel?', 'Could go any day', 'Rock solid'],
  ['boss', 'How often does your schedule change at the last minute?', 'Never', 'All the time'],
  ['wfh', 'How much can you work from home?', 'Never', 'Whenever I want'],
  ['growth', 'How much variety and learning is there?', 'Same every day', 'Always new'],
  ['promo', 'How good are your chances of promotion?', 'None', 'Very good'],
  ['control', 'How much say do you have in how you work?', 'None', 'Full'],
  ['flex', 'Can you choose when you start and finish?', 'Never', 'Fully'],
  ['safety', 'How physically risky is the work?', 'Not at all', 'Very'],
];

const job = o => Object.assign({ pay: 100000, take: 6000, hours: 45, tired: 4, worry: 4, family: 3, cowork: 7, secure: 7, growth: 7, promo: 6,
  control: 5, flex: 3, safety: 1, boss: 2, wfh: 4, commute: 20, prestige: 5, rent: 1486, other: 1800,
  city: 'nyc', share: true, takeAuto: true, rentAuto: true, otherAuto: true }, o);

export const CAREER_PRESETS = {
  ib: job({ name: 'Investment banking', pay: 190000, city: 'nyc', hours: 80, tired: 9, worry: 8, family: 8, cowork: 7, secure: 5, boss: 9, wfh: 2, growth: 7, promo: 7, control: 2, flex: 1, prestige: 9 }),
  st: job({ name: 'Sales and trading', pay: 170000, city: 'nyc', hours: 55, tired: 6, worry: 5, family: 4, cowork: 8, secure: 5, boss: 2, wfh: 1, growth: 7, promo: 6, control: 5, flex: 1, prestige: 8 }),
  mc: job({ name: 'Management consulting', pay: 110000, city: 'bos', hours: 60, tired: 7, worry: 6, family: 6, cowork: 8, secure: 6, boss: 5, wfh: 3, growth: 8, promo: 7, control: 4, flex: 3, prestige: 7 }),
  tech: job({ name: 'Technology', pay: 150000, city: 'sf', hours: 48, tired: 5, worry: 4, family: 4, cowork: 7, secure: 5, boss: 2, wfh: 7, growth: 7, promo: 6, control: 6, flex: 6, prestige: 6 }),
  ent: job({ name: 'Entrepreneurship', pay: 60000, city: 'nyc', hours: 65, tired: 7, worry: 9, family: 6, cowork: 5, secure: 2, boss: 1, wfh: 7, growth: 10, promo: 3, control: 10, flex: 9, commute: 10, prestige: 6 }),
  custom: job({ name: 'Your own option' }),
};

export const DEFAULT_YOU = Object.assign(job({ pay: 110000, hours: 70, tired: 8, worry: 7, family: 5, cowork: 8, secure: 6, boss: 7, wfh: 2, commute: 25,
  growth: 7, promo: 6, control: 4, flex: 2, safety: 1 }), {
  unemp: false, want: 50, partner: 'dating', bf: 8, friends: 8, kids: 'none', cash: 4000, invest: 0, health: 'none', stress: 5, buytime: 3,
  anx: 3, sad: 2, interf: 2, wander: 5, lift: 6, acts: {} });

// [key, label, happiness while doing it (Bryson & MacKerron 2017, Table 3), starting hours/week]
export const ACTS = [
  ['show', 'Concert, show or dance', 9.29, 1], ['museum', 'Museum, gallery or library', 8.77, 1], ['exercise', 'Exercise or sports', 8.12, 2.2],
  ['garden', 'Gardening', 7.83, 2], ['sing', 'Singing or performing', 6.95, 1], ['social', 'Time with friends or family', 6.38, 4.1],
  ['nature', 'Nature or birdwatching', 6.28, 2], ['walk', 'Walking or hiking', 6.18, 2], ['fish', 'Fishing or hunting', 5.82, 3],
  ['hobby', 'Hobbies, arts or crafts', 5.53, 2], ['meditate', 'Meditation or religious activities', 4.95, 1.0], ['match', 'Going to a live game', 4.39, 3],
  ['kids', 'Playing with kids', 4.10, 3], ['pets', 'Time with pets', 3.63, 3], ['music', 'Listening to music', 3.56, 3],
  ['puzzle', 'Board games, cards or puzzles', 3.07, 2], ['tv', 'Watching TV or movies', 2.55, 18.2], ['games', 'Video or phone games', 2.39, 3],
  ['cook', 'Cooking', 2.14, 4], ['reading', 'Reading', 1.47, 2], ['podcast', 'Podcasts or audiobooks', 1.41, 3], ['rest', 'Resting or relaxing', 1.08, 5],
  ['phone', 'Texting and social media', 0.56, 5], ['other', 'Something else (you rate it)', null, 2],
].map(([key, label, effect, h]) => ({ key, label, effect, h }));
export const TOP_ACTS = ['exercise', 'social', 'walk', 'music', 'tv'];

export const PARTNER_OPTS = [['single', 'Single'], ['dating', 'Dating'], ['together', 'Living together'], ['married', 'Married'], ['separated', 'Separated or going through a divorce'], ['widowed', 'Widowed']];
export const KID_OPTS = [['none', 'No kids'], ['exp', 'Expecting our first'], ['born', 'First child born this year'], ['1-2', 'Oldest is 1–2'], ['3-4', 'Oldest is 3–4'],
  ['5-9', 'Oldest is 5–9'], ['10-18', 'Oldest is 10–18'], ['adult', 'Kids are grown up']];
export const HEALTH_OPTS = [['none', 'No'], ['mild', 'Yes, mild'], ['moderate', 'Yes, moderate'], ['severe', 'Yes, severe']];

// Data behind the money layer (taxes, rent, prices). Shown on the Method page.
// url only where the page was opened while building the site; others are named so they can be looked up.
export const MONEY_SOURCES = [
  { what: 'U.S. federal brackets and standard deduction, 2026 (single)', src: 'IRS, Revenue Procedure 2025-32', url: '' },
  { what: 'Social Security wage base ($184,500) and Medicare rates, 2026', src: 'Social Security Administration; IRS', url: '' },
  { what: 'New York State brackets, $8,000 standard deduction and benefit recapture; New York City rates, 2026', src: 'New York State Department of Taxation and Finance, 2026 rate schedules', url: '' },
  { what: 'California brackets, $5,900 standard deduction, $158 exemption credit, 1% over $1M, 2026', src: 'California Franchise Tax Board, 2026 tax rate schedules', url: '' },
  { what: 'Massachusetts 5% and 4% surtax, $4,400 exemption; Illinois 4.95%, $2,925 exemption; D.C. brackets, 2026', src: 'Massachusetts DOR; Illinois DOR; D.C. Office of Tax and Revenue', url: '' },
  { what: 'WA Cares payroll premium, 0.58% of wages', src: 'Washington State, WA Cares Fund', url: '' },
  { what: 'Canada federal brackets, basic personal amount ($16,452, falling to $14,829), Canada employment amount ($1,501), 2026', src: 'Canada Revenue Agency, indexation of personal income tax amounts', url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html' },
  { what: 'Alberta brackets and $22,769 personal amount, 2026', src: 'Government of Alberta, Personal income tax', url: 'https://www.alberta.ca/personal-income-tax' },
  { what: 'Ontario and B.C. brackets, credits, Ontario surtax and Health Premium, 2026', src: 'KPMG, 2026 federal and provincial tax credit tables; Ontario Ministry of Finance; B.C. Ministry of Finance', url: '' },
  { what: 'CPP (5.95% to $74,600), CPP2 (4% to $85,000) and EI (1.63% to $68,900), 2026', src: 'Canada Revenue Agency', url: '' },
  { what: 'U.S. rents: 2-bedroom Fair Market Rents, FY2027 (40th-percentile gross rent for recent movers)', src: 'HUD, Fair Market Rents. Figures taken from HUD FY2027 tables as compiled by LendingTree and StartBusinessByState (the two agree on every 1-bedroom figure checked)', url: 'https://www.huduser.gov/portal/datasets/fmr.html' },
  { what: 'Canadian rents: average asking rent, 2-bedroom apartment, Q2 2026 (Calgary $1,890, Toronto $2,650, Vancouver $3,030)', src: 'Statistics Canada and CMHC, Quarterly Rent Statistics, The Daily, Sept. 9, 2026', url: 'https://www150.statcan.gc.ca/n1/daily-quotidien/260909/dq260909c-eng.htm' },
  { what: 'Regional Price Parities, all items, 2024 (U.S. = 100). Metro values are the last BEA published.', src: 'U.S. Bureau of Economic Analysis, via FRED for Boston, Chicago, Washington, Houston and Dallas', url: 'https://www.bea.gov/data/prices-inflation/regional-price-parities-state-and-metro-area' },
  { what: 'Canadian dollars per U.S. dollar, 2025: 1.398 at market rates, 1.1667 at purchasing power parity', src: 'OECD, Consumption Tax Trends 2026, exchange-rate table (from the OECD Data Explorer)', url: 'https://www.oecd.org/en/publications/consumption-tax-trends-2026_1597a636-en/full-report/exchange-rates_f6359dd8.html' },
];
