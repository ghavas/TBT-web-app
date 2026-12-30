// Kurt's Pro Shop hours, copied by hand from the shop's own schedule (Dec 29, 2026 to Jan 23, 2027) that Greg sent on Dec 30.
// Each day lists Hudson Lanes, Hanover Lanes, Boonton Lanes; null means closed. To post new hours, add days here.
export const PRO_SHOP_LOCATIONS = ["Hudson Lanes", "Hanover Lanes", "Boonton Lanes"] as const;
type Day = [string, string | null, string | null, string | null];
const C = null;
// Contact details as printed on the shop's schedule; Greg asked for them on the site (Dec 30).
export const PRO_SHOP_PHONE = "201-978-6589";
export const PRO_SHOP_FACEBOOK = "https://www.facebook.com/bowlerschooseKPS";
export const PRO_SHOP_RANGE = "Dec 29 to Jan 23";
export const PRO_SHOP_HOURS: Day[] = [
  ["2026-12-29", C, "2 to 8 pm", "4 to 8 pm"],
  ["2026-12-30", "3 to 8 pm", "3 to 6 pm", "4 to 8 pm"],
  ["2026-12-31", C, C, C],
  ["2027-01-01", C, C, C],
  ["2027-01-02", "2 to 5 pm", "10 am to 1 pm", "1 to 4 pm"],
  ["2027-01-03", C, C, C],
  ["2027-01-04", C, "3 to 7 pm", C],
  ["2027-01-05", "8 to 10 pm", "3 to 7 pm", "4 to 8 pm"],
  ["2027-01-06", "3 to 8 pm", "3 to 6 pm", "4 to 8 pm"],
  ["2027-01-07", "2 to 8 pm", "3 to 8 pm", "4 to 8 pm"],
  ["2027-01-08", "3 to 7 pm", C, "4 to 8 pm"],
  ["2027-01-09", "2 to 5 pm", "10 am to 1 pm", "1 to 4 pm"],
  ["2027-01-10", C, C, C],
  ["2027-01-11", C, "3 to 7 pm", C],
  ["2027-01-12", C, "2 to 8 pm", "4 to 8 pm"],
  ["2027-01-13", "3 to 8 pm", "3 to 6 pm", "4 to 8 pm"],
  ["2027-01-14", "2 to 8 pm", "3 to 8 pm", "4 to 8 pm"],
  ["2027-01-15", "3 to 7 pm", C, "4 to 8 pm"],
  ["2027-01-16", "2 to 5 pm", "10 am to 1 pm", "1 to 4 pm"],
  ["2027-01-17", C, C, C],
  ["2027-01-18", C, "3 to 7 pm", C],
  ["2027-01-19", C, "2 to 8 pm", "4 to 8 pm"],
  ["2027-01-20", "3 to 8 pm", "3 to 6 pm", "4 to 8 pm"],
  ["2027-01-21", "2 to 8 pm", "3 to 8 pm", "4 to 8 pm"],
  ["2027-01-22", "3 to 7 pm", C, "4 to 8 pm"],
  ["2027-01-23", "2 to 5 pm", "10 am to 1 pm", "1 to 4 pm"],
];
