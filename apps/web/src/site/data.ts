/**
 * Static content for the MetroGym consumer site, modelled on metrogym.co.za.
 * (The live SHOP reads real products from Firestore — see useSiteProducts.)
 */

export const WHATSAPP_BRANCHES = ['East London', 'PE CBD', 'Westbourne', 'Kabega', 'Uitenhage', 'Durban']

export const HOURS = [
  { days: 'Monday – Thursday', time: '5am – 9pm' },
  { days: 'Friday', time: '5am – 8pm' },
  { days: 'Saturday / Public Holiday', time: '6am – 2pm' },
  { days: 'Sunday', time: '7am – 12pm' },
]

export interface GymRegion {
  region: string
  gyms: { name: string; phone: string; email: string }[]
}

export const REGIONS: GymRegion[] = [
  {
    region: 'East London',
    gyms: [
      { name: 'Mdantsane', phone: '087 265 3283', email: 'mdantsane@metrogym.co.za' },
      { name: 'Oxford', phone: '087 265 3994', email: 'oxford@metrogym.co.za' },
      { name: 'Amalinda', phone: '087 265 4150', email: 'amalinda@metrogym.co.za' },
    ],
  },
  {
    region: 'Nelson Mandela Bay',
    gyms: [
      { name: 'PE CBD', phone: '087 265 3300', email: 'pecbd@metrogym.co.za' },
      { name: 'Westbourne', phone: '087 265 3400', email: 'westbourne@metrogym.co.za' },
      { name: 'Kabega', phone: '087 265 3500', email: 'kabega@metrogym.co.za' },
      { name: 'Uitenhage', phone: '087 265 3600', email: 'uitenhage@metrogym.co.za' },
    ],
  },
  {
    region: 'Durban',
    gyms: [{ name: 'Durban', phone: '087 265 3700', email: 'durban@metrogym.co.za' }],
  },
]

export interface GymClass {
  name: string
  group: string
  blurb: string
}

export const CLASSES: GymClass[] = [
  { name: 'Body Conditioning', group: 'Strength & Conditioning', blurb: 'A full-body workout that tones, strengthens and sculpts with resistance training, bodyweight moves and light cardio. Targets every major muscle group to build endurance and definition.' },
  { name: 'Functional', group: 'Strength & Conditioning', blurb: 'Everyday strength and mobility through movements that mimic real life — improving balance, flexibility and coordination with bodyweight, resistance tools and dynamic drills.' },
  { name: 'HIIT Grid', group: 'Strength & Conditioning', blurb: 'High-intensity interval training on the grid: short, fierce bursts of effort with active recovery to torch calories and build power fast.' },
  { name: 'Taebo', group: 'Cardio & Endurance', blurb: 'Punch, kick and sweat your way to fitness — a high-energy class blending martial arts, boxing and dance for a full-body, fat-burning workout.' },
  { name: 'Spinning (Indoor Cycling)', group: 'Cardio & Endurance', blurb: 'Ride to the rhythm of motivating music as you climb, sprint and power through intervals on stationary bikes. Big calorie burn, strong legs.' },
  { name: 'Hi-Lo Aerobics', group: 'Cardio & Endurance', blurb: 'The best of both worlds — high-impact cardio bursts blended with low-impact movements, set to upbeat music, with modifications for every level.' },
  { name: 'Step Aerobics', group: 'Rhythm & Movement', blurb: 'Step up your fitness with a raised platform and easy-to-follow choreography for a full-body cardio workout that tones the legs and boosts endurance.' },
  { name: 'Pilates', group: 'Rhythm & Movement', blurb: 'Improve core strength, posture and flexibility with controlled movements, breathwork and alignment. Low-impact, for every level.' },
]

export interface MembershipTier {
  name: string
  featured?: boolean
  benefits: string[]
  fee: string
  feeNote?: string
  locations?: { name: string; price: string }[]
}

export const MEMBERSHIPS: MembershipTier[] = [
  {
    name: 'Family Value Membership',
    featured: true,
    benefits: [
      'Access to all branches',
      'No time restrictions',
      'Free monthly body assessments',
      'Free meal & training plan',
      '5 free personal training sessions per person (worth R500 each)',
      'No maintenance levies',
      '5 free 7-day vouchers to share with friends & family',
    ],
    fee: 'R999',
    feeNote: '10% discount on all gym events & activations',
  },
  {
    name: 'VIP Membership',
    benefits: [
      'Access to all branches',
      'No time restrictions',
      'Free monthly body assessments',
      'Free meal & training plan',
      '5 free personal training sessions (worth R250)',
      'No maintenance levies',
      '5 free 7-day vouchers to share with friends & family',
    ],
    fee: 'From R299',
    feeNote: 'VIP fee varies by location',
    locations: [
      { name: 'Mdantsane', price: 'R349' },
      { name: 'Oxford', price: 'R349' },
      { name: 'Amalinda', price: 'R349' },
      { name: 'PE CBD', price: 'R299' },
      { name: 'Westbourne', price: 'R349' },
      { name: 'Kabega', price: 'R349' },
      { name: 'Uitenhage', price: 'R349' },
      { name: 'Durban', price: 'R299' },
    ],
  },
]

export const PROMOS = [
  { tag: 'Promotion', title: 'R100 once-off joining fee', blurb: 'A single once-off joining fee applies to all membership packages — no hidden extras.' },
  { tag: 'Promotion', title: '10% off events & activations', blurb: 'Family Value and VIP members get 10% off all MetroGym events and activations, all year.' },
  { tag: 'Event', title: 'Summer Shred Challenge', blurb: 'An 8-week branch-wide transformation challenge with prizes, body assessments and group training.' },
  { tag: 'Event', title: 'Bring-a-Friend Weekends', blurb: 'Members train a guest free on selected weekends — show them what MetroGym is about.' },
]
