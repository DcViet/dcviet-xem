// What the public pages say about reaching the owner and about the file to download: the one place to fill in. An empty value is not shown, and the page says that it is not there yet.
// This file is public. Put here only what anybody may read.
import { vi } from './lang.js';
export const CONTACT_INFO = { name: '', email: 'tranducviet.eng@gmail.com', phone: '', zalo: '', address: '' }; // zalo: the number or the https://zalo.me/... address
/** Who runs DCFrame and answers for the personal data its server keeps. Law 91/2025/QH15, article 9: a consent holds only when its giver knows who that is; no address is asked for, so the page names the city and the email alone. The name as its bearer typed it. */
export const OPERATOR = { name: 'Ho Thi My Duyen', place: vi('TP. Hồ Chí Minh'), email: CONTACT_INFO.email };
export const SIGN_IN_AT = 'https://dcviet-xem.tranducviet-eng.workers.dev/#/dang-nhap'; // the https address of the sign-in server (may-chu.mjs), when this page stands on a plain web host; empty: the sign-in page says that it is not open yet
export const APP_OUT = true; // the phone apps: true when they go to the stores for review; the pages then say what the apps keep and how an account is deleted in them (docs/specs/ios-app.md, IOS-R37)
export const DOWNLOAD = { version: '', date: '', url: '', size: '', sha256: '' }; // url: https only; date as it is to be read, for example 25/12/2026
