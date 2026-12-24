/**
 * Everything you may want to change about the company lives in this file.
 * Leave a value as "" and the site hides it.
 */
export const site = {
  name: "Kriston",
  company: "Krishna Industries",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://mecforge-industrial.vercel.app",
  description:
    "Kriston makes aluminium pistons for diesel and oil engines. Cast and CNC machined in our own workshop in India. Order from our range, or send a drawing or sample.",

  contact: {
    person: "Jeet",
    phone: "+919978711541",
    phoneDisplay: "+91 99787 11541",
    whatsapp: "919978711541", // country code first, no + sign
    email: "",                // add once the domain and mailbox exist
    address: "",              // add the full factory address
  },

  years: "18+",
  /** Pistons per month. Used in the hero, on About and by the order-size slider. */
  capacity: { low: 18000, high: 20000 },
};

export const capacityText = `${site.capacity.low.toLocaleString("en-US")} to ${site.capacity.high.toLocaleString("en-US")}`;

export const whatsappLink = (text = `Hello ${site.contact.person}, I found ${site.name} online and I am looking for pistons.`) =>
  `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(text)}`;
