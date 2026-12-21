export type RegType =
  | 'pass'
  | 'dance'
  | 'band'
  | 'art'
  | 'mic'
  | 'fashion'
  | 'creator'
  | 'panja'
  | 'photography'
  | 'zumba'
  | 'stall'
  | 'brand'

export const BWC_LABELS: Record<RegType, string> = {
  pass: 'Family Pass',
  dance: 'Dance Competition',
  band: 'Battle of the Bands',
  art: 'Art Competition',
  mic: 'Open Mic',
  creator: 'City Mela Creator Challenge',
  panja: 'Brahmaputra Panja Championship',
  photography: 'Brahmaputra Sunset Photography',
  zumba: 'Zumba · The last workout of 2026',
  fashion: 'Fashion Show (designer / brand)',
  stall: 'Stall booking',
  brand: 'Brand partnership',
}

export const BWC_REG_SLUGS: Record<RegType, string> = {
  pass: 'family-pass',
  dance: 'dance',
  band: 'battle-of-the-bands',
  art: 'art',
  mic: 'open-mic',
  creator: 'creator-challenge',
  panja: 'panja-championship',
  photography: 'sunset-photography',
  zumba: 'zumba',
  fashion: 'fashion-show',
  stall: 'stall',
  brand: 'brand-partnership',
}

export const BWC_SLUG_TO_TYPE: Record<string, RegType> = Object.entries(
  BWC_REG_SLUGS
).reduce((acc, [type, slug]) => {
  acc[slug] = type as RegType
  return acc
}, {} as Record<string, RegType>)

export const BWC_EVENT_DESCRIPTIONS: Record<RegType, string> = {
  pass: 'Get your free Family Pass for Brahmaputra Winter Carnival (28 Dec – 3 Jan) at Uzan Bazar Riverfront, Guwahati.',
  dance: 'Register for the Dance Competition at Brahmaputra Winter Carnival, Guwahati.',
  band: 'Register your band for Battle of the Bands at Brahmaputra Winter Carnival, Guwahati.',
  art: 'Register for the Art Competition at Brahmaputra Winter Carnival, Guwahati.',
  mic: 'Register for Open Mic at Brahmaputra Winter Carnival, Guwahati.',
  creator: 'Register for the City Mela Creator Challenge at Brahmaputra Winter Carnival, Guwahati.',
  panja: 'Register for the Brahmaputra Panja Championship at Brahmaputra Winter Carnival, Guwahati.',
  photography: 'Register for Brahmaputra Sunset Photography at Brahmaputra Winter Carnival, Guwahati.',
  zumba: 'Join Zumba — The last workout of 2026 at Brahmaputra Winter Carnival, Uzan Bazar Riverfront, Guwahati.',
  fashion: 'Register as a designer or brand for the Fashion Show at Brahmaputra Winter Carnival, Guwahati.',
  stall: 'Book a food or shopping stall at Brahmaputra Winter Carnival, Guwahati.',
  brand: 'Enquire about brand partnerships and sponsorships for Brahmaputra Winter Carnival, Guwahati.',
}
