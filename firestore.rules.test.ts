/**
 * Security test specification verifying the Dirty Dozen attack vectors against firestore.rules.
 * Run with @firebase/rules-unit-testing against the local Firestore emulator.
 */
export const DIRTY_DOZEN_CASES = [
  { name: 'Self-approval on listing create', path: 'listings/bad1', payload: { status: 'approved' }, expected: 'PERMISSION_DENIED' },
  { name: 'Self-VIP escalation on listing create', path: 'listings/bad2', payload: { isVip: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Self-verified escalation on listing create', path: 'listings/bad3', payload: { isVerified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection on create', path: 'listings/bad4', payload: { extraField: 'hack' }, expected: 'PERMISSION_DENIED' },
  { name: 'Unverified admin email spoof', path: 'stats/summary', expected: 'PERMISSION_DENIED' },
  { name: 'Invalid wilayaCode 99', path: 'listings/bad6', payload: { wilayaCode: '99' }, expected: 'PERMISSION_DENIED' },
  { name: 'JavaScript URI scheme in images[0..5]', path: 'listings/bad7', payload: { images: ['https://example.com/a.jpg', 'javascript:alert(1)'] }, expected: 'PERMISSION_DENIED' },
  { name: 'Poisoned listing ID over 128 chars', path: `listings/${'a'.repeat(130)}`, expected: 'PERMISSION_DENIED' },
  { name: 'Unfiltered list scraping pending listings', path: 'listings', expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin read on analyticsEvents', path: 'analyticsEvents', expected: 'PERMISSION_DENIED' },
  { name: 'Review submitted on pending listing', path: 'listings/pendingId/reviews/r1', expected: 'PERMISSION_DENIED' },
  { name: 'Forged createdAt timestamp on analyticsEvent', path: 'analyticsEvents/e1', payload: { type: 'visit', createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
] as const;
