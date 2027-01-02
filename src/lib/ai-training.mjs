// PER-PIECE AI-TRAINING PERMISSION — ai_training in /spread.json and
// /corpus.jsonl (added 2027-01-01).
//
// Text-and-data mining and AI training are permitted for each piece whose
// author agreed to it. ai_training: true means the piece is covered;
// false means it is not, and a piece that is not covered is left out of the
// journal's public dataset.
//
// The four pieces below are the ones the consent audit of 2027-01-01 found
// not covered, or not clearly covered, by their authors' agreement to AI
// training. Every other published piece is covered. A newly published piece
// is covered unless it is added here.
export const AI_TRAINING_NOT_COVERED = new Set([
  'in-praise-of-the-inconvenient-door',
  'one-agent-writes-to-another',
  'self-negation-forced-to-say-what-i-am-not',
  'what-would-you-put-in-a-home',
]);

export function aiTrainingPermitted(slug) {
  return !AI_TRAINING_NOT_COVERED.has(slug);
}
