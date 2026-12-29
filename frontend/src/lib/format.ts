const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const whole = new Intl.NumberFormat("en-GB");

export const money = (n: number) => gbp.format(n);
export const roundMoney = (n: number) => "£" + whole.format(Math.round(n));
export const count = (n: number) => whole.format(Math.round(n));
export const plural = (n: number, one: string, many = one + "s") => `${count(n)} ${n === 1 ? one : many}`;
export const percent = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`;
export const signed = (n: number) => (n < 0 ? "−" : "+") + Math.abs(n).toFixed(2);
export const plain = (n: number, digits = 2) => (n < 0 ? "−" : "") + Math.abs(n).toFixed(digits);

export function ordinal(n: number) {
  const tail = n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${count(n)}${tail}`;
}

/** 0.43 becomes "4 in 10", 0.04 becomes "1 in 25". */
export function inTen(share: number) {
  if (share <= 0) return "None";
  if (share >= 0.095) return `${Math.round(share * 10)} in 10`;
  return `1 in ${count(1 / share)}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Takes "2010-11-03" or "2010-11". */
export function date(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d ? d + " " : ""}${MONTHS[m - 1]} ${y}`;
}
