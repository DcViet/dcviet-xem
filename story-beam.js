// The numbers of the story on the introduction page (tale.js, spec docs/specs/web-style.md WST-R42): the beam T7-D001 of the made-up house, the middle of its span.
// The beam and its forces are made up. The results are not: they are what the design engine of dcviet gives for them; dcvietTests/SiteStoryBeamTests.cs fails when the two part. Never typed in by hand.
// Units: kN.m, kN, mm. before: 3Ø20 below; after: with 2Ø20 as the second layer. Mu, Qu: capacities; x: height of the compression zone, 0 when the bars above balance those below; crack: short-term width.
export const NEED = { M: 274, Q: 126, crackLimit: 0.4 };
export const BEFORE = { Mu: 208.27, Qu: 280.41, x: 0, crack: 0.5058 };
export const AFTER = { Mu: 339.79, Qu: 271.09, x: 53.59, crack: 0.3183 };
