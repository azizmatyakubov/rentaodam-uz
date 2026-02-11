// Content moderation for inappropriate/sexual content

// Blocklist of inappropriate terms (lowercase)
const BLOCKED_TERMS = [
  // Sexual content
  'suck my', 'blow job', 'blowjob', 'handjob', 'hand job',
  'sex', 'sexual', 'nude', 'naked', 'porn', 'xxx',
  'dick', 'cock', 'penis', 'pussy', 'vagina', 'boob', 'tits',
  'fuck', 'fucking', 'fucker', 'fck',
  'masturbat', 'orgasm', 'cum ', ' cum', 'cumshot',
  'escort', 'prostitut', 'hooker', 'whore', 'slut',
  'onlyfans', 'only fans', 'nsfw',
  'erotic', 'fetish', 'bdsm', 'kink',

  // Violence
  'kill ', 'murder', 'assassin', 'hitman', 'hit man',

  // Illegal activities
  'drug deal', 'cocaine', 'heroin', 'meth',
  'launder', 'money laundering',
  'hack ', 'hacking', 'ddos', 'malware',

  // Discrimination
  'nigger', 'nigga', 'faggot', 'fag ', 'retard',

  // Scams
  'send me crypto', 'send bitcoin', 'double your',
];

// Regex patterns for more complex matching
const BLOCKED_PATTERNS = [
  /\b(18|21)\+/i,  // Age-gated content indicators
  /\bsexy?\b/i,
  /\bn[u0][d0]e?s?\b/i,  // Variations of "nude"
  /\bp[o0]rn\b/i,  // Variations of "porn"
];

/**
 * Check if content contains inappropriate material
 * @returns Object with isClean boolean and reason if rejected
 */
export function moderateContent(text: string): { isClean: boolean; reason?: string } {
  const lowerText = text.toLowerCase();

  // Check blocklist
  for (const term of BLOCKED_TERMS) {
    if (lowerText.includes(term)) {
      return {
        isClean: false,
        reason: `Content contains inappropriate language`,
      };
    }
  }

  // Check patterns
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(text)) {
      return {
        isClean: false,
        reason: `Content contains inappropriate material`,
      };
    }
  }

  return { isClean: true };
}

/**
 * Moderate multiple fields at once
 */
export function moderateFields(fields: Record<string, string>): { isClean: boolean; reason?: string; field?: string } {
  for (const [fieldName, value] of Object.entries(fields)) {
    if (value) {
      const result = moderateContent(value);
      if (!result.isClean) {
        return {
          isClean: false,
          reason: result.reason,
          field: fieldName,
        };
      }
    }
  }
  return { isClean: true };
}
