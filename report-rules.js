// What a report about an element may hold (spec docs/specs/web-reports.md, WBL-R02, R03): one place for the page and the server.
export const TEXT_MOST = 500, PHOTOS_MOST = 3, PHOTO_SIDE = 1600, PHOTO_LETTERS = 700000; // PHOTO_LETTERS: of one photo as base64, about 500 KB of JPEG
/** The words as they are counted and kept: composed letters, lines kept, no other control characters. */
export const cleanText = (text) => String(text ?? '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
