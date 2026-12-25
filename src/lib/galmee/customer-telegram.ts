/** A customer of the business (a student, a car owner, a renter) connects Telegram: the words and the message with the link. */
export type CustomerTelegramStrings = {
  title: string; why: string; notConnected: string; since: (date: string) => string; invite: string; again: string; scan: string; code: string; expires: string; disconnect: string;
  errors: { too_many: string; not_ready: string; generic: string };
};

const STRINGS: Record<"am" | "om" | "en", CustomerTelegramStrings> = {
  en: {
    title: "Telegram", why: "Once connected, this person can ask the bot /balance at any time, for free.", notConnected: "Not connected", since: (d) => `Connected on ${d}`,
    invite: "Invite to Telegram", again: "Make a new link", scan: "Let the person scan this with the phone's camera and press Start in Telegram.", code: "Telegram link for this person",
    expires: "The link works once, for 10 minutes.", disconnect: "Disconnect",
    errors: { too_many: "Too many open links. Wait 10 minutes and try again.", not_ready: "Telegram is not set up for Galmee yet.", generic: "The link was not made. Check the connection and try again." },
  },
  am: {
    title: "ቴሌግራም", why: "ከተገናኘ በኋላ ይህ ሰው ቦቱን በማንኛውም ጊዜ በነፃ /balance ብሎ መጠየቅ ይችላል።", notConnected: "አልተገናኘም", since: (d) => `${d} ተገናኝቷል`,
    invite: "ወደ ቴሌግራም ጋብዝ", again: "አዲስ ሊንክ ፍጠር", scan: "ሰውየው ይህን በስልኩ ካሜራ አንብቦ በቴሌግራም Start ይጫን።", code: "የዚህ ሰው የቴሌግራም ሊንክ",
    expires: "ሊንኩ አንድ ጊዜ፣ ለ10 ደቂቃ ይሠራል።", disconnect: "አቋርጥ",
    errors: { too_many: "ብዙ ክፍት ሊንኮች አሉ። 10 ደቂቃ ጠብቀው እንደገና ይሞክሩ።", not_ready: "ቴሌግራም ለገልሜ ገና አልተዘጋጀም።", generic: "ሊንኩ አልተፈጠረም። ግንኙነቱን አይተው እንደገና ይሞክሩ።" },
  },
  om: {
    title: "Telegiraamii", why: "Erga walqabatee booda namni kun yeroo kamiyyuu bootii /balance bilisaan gaafachuu danda'a.", notConnected: "Hin walqabanne", since: (d) => `${d} walqabate`,
    invite: "Gara Telegiraamiitti afeeri", again: "Liinkii haaraa uumi", scan: "Namni kun kaameraa bilbilaatiin kana dubbisee Telegiraamii keessatti Start haa tuqu.", code: "Liinkii Telegiraamii nama kanaa",
    expires: "Liinkiin al tokko, daqiiqaa 10f hojjeta.", disconnect: "Addaan kuti",
    errors: { too_many: "Liinkiiwwan banaa baay'eetu jira. Daqiiqaa 10 eegii irra deebi'ii yaali.", not_ready: "Telegiraamiin Galmeef ammaaf hin qophoofne.", generic: "Liinkiin hin uumamne. Walqunnamtii ilaaliitii irra deebi'ii yaali." },
  },
};

export function customerTelegramStrings(lang: string): CustomerTelegramStrings {
  return STRINGS[lang === "om" || lang === "en" ? lang : "am"];
}

const INVITE: Record<"am" | "om" | "en", (business: string, url: string) => string> = {
  en: (b, url) => `${b}: to see what you owe on Telegram, open this now and press START: ${url} It works once, for 10 minutes.`,
  am: (b, url) => `${b}፦ ያለብዎትን ዕዳ በቴሌግራም ለማየት ይህን አሁን ይክፈቱና START ይጫኑ፦ ${url} አንድ ጊዜ፣ ለ10 ደቂቃ ይሠራል።`,
  om: (b, url) => `${b}: liqii keessan Telegiraamii irratti ilaaluuf amma kana banaatii START tuqaa: ${url} Al tokko, daqiiqaa 10f hojjeta.`,
};

/** The invitation as a text from the business's own phone. */
export function customerInvite(lang: string, business: string, url: string): string {
  return INVITE[lang === "om" || lang === "en" ? lang : "am"](business.trim().slice(0, 60), url);
}
