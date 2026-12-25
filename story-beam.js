// The numbers of the story on the introduction page (tale.js, spec docs/specs/web-style.md WST-R42): the beam T7-D001 of the made-up house, the middle of its span.
// The beam and its forces are made up. The results are not: they are what the design engine of dcviet gives for them; dcvietTests/SiteStoryBeamTests.cs fails when the two part. Never typed in by hand.
// Units: kN.m, kN, mm. before: 3Ø22 below; after: with 2Ø20 as the second layer. Mu, Qu: capacities; x: height of the compression zone; crack: short-term width.
export const NEED = { M: 274, Q: 126, crackLimit: 0.4 };
export const BEFORE = { Mu: 258.43, Qu: 231.48, x: 43.68, crack: 0.4226 };
export const AFTER = { Mu: 378.01, Qu: 224.52, x: 97.27, crack: 0.2851 };
