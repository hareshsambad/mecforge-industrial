export type Piston = {
  slug: string;
  /** File name in public/models and public/pistons */
  model: string;
  ref: string;
  name: string;
  engine: "diesel" | "oil";
  /** Regular production sizes: shown first, and together in the hero */
  regular?: string;
  /** One line under the name in the range */
  short: string;
  about: string;
  specs: [label: string, value: string][];
  photos?: { src: string; alt: string; w: number; h: number }[];
};

const made = ["Made by", "Casting, then CNC machining"] as [string, string];
const alloy = ["Material", "Aluminium alloy"] as [string, string];
const photo = (id: string, mm: string) => [
  { src: `/photos/${id}-front.webp`, alt: `Finished ${mm} mm aluminium piston on our workshop bench, crown down, showing the pin bore`, w: 960, h: 1200 },
  { src: `/photos/${id}-crown.webp`, alt: `Crown of the ${mm} mm piston from above, with its round bowl`, w: 960, h: 1200 },
  { src: `/photos/${id}-angle.webp`, alt: `The ${mm} mm piston standing upright on the bench`, w: 960, h: 1200 },
];
const size = ["Size", "Made to your size"] as [string, string];

export const pistons: Piston[] = [
  {
    slug: "76mm-piston", model: "k76", ref: "K-76", name: "76 mm piston", engine: "diesel", regular: "76",
    short: "Conical bowl, fine-grooved top",
    about: "Our 76 mm piston, modelled here from the finished part. Fine grooves above the first ring, a lower groove on the skirt and a smooth conical bowl.",
    specs: [["Diameter", "76 mm"], ["Crown", "Conical bowl"], ["Ring grooves", "3, plus 1 lower groove"], ["Skirt", "Full, plain finish"], alloy, made],
    photos: [
      { src: "/photos/workshop-76-front.webp", alt: "Finished 76 mm aluminium piston in the workshop with a lathe behind it", w: 1100, h: 1375 },
      { src: "/photos/workshop-76-top.webp", alt: "The same 76 mm piston from above, showing the conical bowl in the crown", w: 1100, h: 1375 },
    ],
  },
  {
    slug: "80mm-piston", model: "k80", ref: "K-80", name: "80 mm piston", engine: "diesel", regular: "80",
    short: "Round bowl, two valve pockets",
    about: "A tall 80 mm piston with a deep round bowl and two valve pockets in the crown. Oil holes are drilled in two rows, under the rings and in the lower groove.",
    specs: [["Diameter", "80 mm"], ["Crown", "Round bowl with 2 valve pockets"], ["Ring grooves", "3, plus 1 lower groove"], ["Skirt", "Full, plain finish"], alloy, made],
    photos: photo("80", "80"),
  },
  {
    slug: "85mm-piston", model: "k85", ref: "K-85", name: "85 mm piston", engine: "diesel", regular: "85",
    short: "Round bowl, two valve pockets",
    about: "Our 85 mm piston, with a round bowl, two valve pockets and a full skirt. The lower groove carries oil back through drilled holes.",
    specs: [["Diameter", "85 mm"], ["Crown", "Round bowl with 2 valve pockets"], ["Ring grooves", "3, plus 1 lower groove"], ["Skirt", "Full, plain finish"], alloy, made],
    photos: photo("85", "85"),
  },
  {
    slug: "87-5mm-piston", model: "k87", ref: "K-87.5", name: "87.5 mm piston", engine: "diesel", regular: "87.5",
    short: "Round bowl, two valve pockets",
    about: "The 87.5 mm piston has a wide round bowl with two valve pockets beside it, three ring grooves and a deep oil groove near the bottom of the skirt.",
    specs: [["Diameter", "87.5 mm"], ["Crown", "Round bowl with 2 valve pockets"], ["Ring grooves", "3, plus 1 lower groove"], ["Skirt", "Full, plain finish"], alloy, made],
    photos: photo("87-5", "87.5"),
  },
  {
    slug: "95mm-piston", model: "k95", ref: "K-95", name: "95 mm piston", engine: "diesel", regular: "95",
    short: "Round bowl, four ring grooves",
    about: "A 95 mm piston with a clean, flat crown around a round bowl. Four ring grooves at the top and one lower groove, with drilled oil holes.",
    specs: [["Diameter", "95 mm"], ["Crown", "Round bowl, no valve pockets"], ["Ring grooves", "4, plus 1 lower groove"], ["Skirt", "Full, plain finish"], alloy, made],
  },
  {
    slug: "102mm-piston", model: "k102", ref: "K-102", name: "102 mm piston", engine: "diesel", regular: "102",
    short: "Round bowl, four ring grooves",
    about: "A strong 102 mm piston with four ring grooves above the pin and one below. The round bowl sits in a flat, fully machined crown.",
    specs: [["Diameter", "102 mm"], ["Crown", "Round bowl, no valve pockets"], ["Ring grooves", "4, plus 1 lower groove"], ["Skirt", "Full, plain finish"], alloy, made],
    photos: photo("102", "102"),
  },
  {
    slug: "144-3mm-di-piston", model: "k144", ref: "K-144", name: "144.3 mm DI piston", engine: "diesel", regular: "144.3",
    short: "Direct injection, four ring grooves",
    about: "The widest piston we make regularly, for direct injection engines. A round bowl, four ring grooves and a double row of oil holes.",
    specs: [["Diameter", "144.3 mm"], ["Crown", "Round bowl, direct injection"], ["Ring grooves", "4, plus 1 lower groove"], ["Skirt", "Full, plain finish"], alloy, made],
    photos: photo("144-3", "144.3"),
  },
  {
    slug: "graphite-skirt-piston", model: "graphite-skirt", ref: "K-301", name: "Graphite skirt piston", engine: "diesel",
    short: "Deep bowl, coated skirt",
    about: "A tall diesel piston with a deep combustion bowl. The dark graphite coating on the skirt helps it slide while the engine runs in.",
    specs: [size, ["Crown", "Deep bowl with centre cone"], ["Ring grooves", "3"], ["Skirt", "Graphite coated"], alloy, made],
  },
  {
    slug: "four-valve-piston", model: "four-valve", ref: "K-302", name: "Four-valve piston", engine: "diesel",
    short: "Short skirt, four valve pockets",
    about: "A short, light piston for four-valve diesel engines. Each valve has its own pocket in the crown, and the sides are cut away to save weight.",
    specs: [size, ["Crown", "Bowl with 4 valve pockets"], ["Ring grooves", "3"], ["Skirt", "Short, graphite coated"], alloy, made],
  },
  {
    slug: "deep-bowl-piston", model: "deep-bowl", ref: "K-303", name: "Deep bowl piston", engine: "diesel",
    short: "Round bowl, full skirt",
    about: "A tall piston with a round, deep bowl and a full skirt all the way around, for hard-working diesel engines.",
    specs: [size, ["Crown", "Round bowl with 1 valve pocket"], ["Ring grooves", "3"], ["Skirt", "Full, plain finish"], alloy, made],
  },
  {
    slug: "two-valve-piston", model: "two-valve", ref: "K-304", name: "Two-valve piston", engine: "diesel",
    short: "Two large pockets, coated skirt",
    about: "Two wide valve pockets cut across the crown and into the bowl, with a graphite coating around the full skirt.",
    specs: [size, ["Crown", "Round bowl with 2 valve pockets"], ["Ring grooves", "3"], ["Skirt", "Full, graphite coated"], alloy, made],
  },
  {
    slug: "wide-bowl-piston", model: "wide-bowl", ref: "K-305", name: "Wide bowl piston", engine: "diesel",
    short: "Large diameter, shallow bowl",
    about: "A large piston with a wide, shallow bowl with a raised centre, and flat faces beside the pin.",
    specs: [size, ["Crown", "Wide, shallow bowl"], ["Ring grooves", "3"], ["Skirt", "Open at the pin sides"], alloy, made],
  },
  {
    slug: "four-ring-piston", model: "four-ring", ref: "K-401", name: "Four-ring piston", engine: "oil",
    short: "Extra ring groove, long skirt",
    about: "Four ring grooves at the top and one at the bottom of a long skirt, for oil engines that run for hours at a time.",
    specs: [size, ["Crown", "Conical bowl"], ["Ring grooves", "4, plus 1 lower groove"], ["Skirt", "Long, plain finish"], alloy, made],
  },
  {
    slug: "flat-top-piston", model: "flat-top", ref: "K-402", name: "Flat top piston", engine: "oil",
    short: "Solid flat crown",
    about: "A simple, solid crown with wide ring grooves, for farm and workshop oil engines.",
    specs: [size, ["Crown", "Flat"], ["Ring grooves", "3"], ["Skirt", "Open at the pin sides"], alloy, made],
  },
];
export const regular = pistons.filter((p) => p.regular);
export const findPiston = (slug: string) => pistons.find((p) => p.slug === slug);
