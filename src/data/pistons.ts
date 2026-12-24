export type Piston = {
  slug: string;
  /** File name in public/models and public/pistons */
  model: string;
  ref: string;
  name: string;
  engine: "diesel" | "oil";
  /** One line under the name in the range */
  short: string;
  about: string;
  specs: [label: string, value: string][];
  photos?: { src: string; alt: string; w: number; h: number }[];
};

const made = ["Made by", "Casting, then CNC machining"] as [string, string];
const alloy = ["Material", "Aluminium alloy"] as [string, string];
const size = ["Size", "Made to your size"] as [string, string];

export const pistons: Piston[] = [
  {
    slug: "76mm-piston", model: "k76", ref: "K-76", name: "76 mm piston", engine: "diesel",
    short: "Conical bowl, fine-grooved top",
    about: "Our 76 mm piston, modelled here from the finished part. Fine grooves above the first ring, a lower groove on the skirt and a smooth conical bowl.",
    specs: [["Diameter", "76 mm"], ["Crown", "Conical bowl"], ["Ring grooves", "3, plus 1 lower groove"], ["Skirt", "Full, plain finish"], alloy, made],
    photos: [
      { src: "/photos/workshop-76-front.webp", alt: "Finished 76 mm aluminium piston in the workshop with a lathe behind it", w: 1100, h: 1375 },
      { src: "/photos/workshop-76-top.webp", alt: "The same 76 mm piston from above, showing the conical bowl in the crown", w: 1100, h: 1375 },
    ],
  },
  {
    slug: "graphite-skirt-piston", model: "graphite-skirt", ref: "K-101", name: "Graphite skirt piston", engine: "diesel",
    short: "Deep bowl, coated skirt",
    about: "A tall diesel piston with a deep combustion bowl. The dark graphite coating on the skirt helps it slide while the engine runs in.",
    specs: [size, ["Crown", "Deep bowl with centre cone"], ["Ring grooves", "3"], ["Skirt", "Graphite coated"], alloy, made],
  },
  {
    slug: "four-valve-piston", model: "four-valve", ref: "K-102", name: "Four-valve piston", engine: "diesel",
    short: "Short skirt, four valve pockets",
    about: "A short, light piston for four-valve diesel engines. Each valve has its own pocket in the crown, and the sides are cut away to save weight.",
    specs: [size, ["Crown", "Bowl with 4 valve pockets"], ["Ring grooves", "3"], ["Skirt", "Short, graphite coated"], alloy, made],
  },
  {
    slug: "deep-bowl-piston", model: "deep-bowl", ref: "K-103", name: "Deep bowl piston", engine: "diesel",
    short: "Round bowl, full skirt",
    about: "A tall piston with a round, deep bowl and a full skirt all the way around, for hard-working diesel engines.",
    specs: [size, ["Crown", "Round bowl with 1 valve pocket"], ["Ring grooves", "3"], ["Skirt", "Full, plain finish"], alloy, made],
  },
  {
    slug: "two-valve-piston", model: "two-valve", ref: "K-104", name: "Two-valve piston", engine: "diesel",
    short: "Two large pockets, coated skirt",
    about: "Two wide valve pockets cut across the crown and into the bowl, with a graphite coating around the full skirt.",
    specs: [size, ["Crown", "Round bowl with 2 valve pockets"], ["Ring grooves", "3"], ["Skirt", "Full, graphite coated"], alloy, made],
  },
  {
    slug: "wide-bowl-piston", model: "wide-bowl", ref: "K-105", name: "Wide bowl piston", engine: "diesel",
    short: "Large diameter, shallow bowl",
    about: "The largest piston in the range. A wide, shallow bowl with a raised centre, and flat faces beside the pin.",
    specs: [size, ["Crown", "Wide, shallow bowl"], ["Ring grooves", "3"], ["Skirt", "Open at the pin sides"], alloy, made],
  },
  {
    slug: "four-ring-piston", model: "four-ring", ref: "K-201", name: "Four-ring piston", engine: "oil",
    short: "Extra ring groove, long skirt",
    about: "Four ring grooves at the top and one at the bottom of a long skirt, for oil engines that run for hours at a time.",
    specs: [size, ["Crown", "Conical bowl"], ["Ring grooves", "4, plus 1 lower groove"], ["Skirt", "Long, plain finish"], alloy, made],
  },
  {
    slug: "flat-top-piston", model: "flat-top", ref: "K-202", name: "Flat top piston", engine: "oil",
    short: "Solid flat crown",
    about: "A simple, solid crown with wide ring grooves, for farm and workshop oil engines.",
    specs: [size, ["Crown", "Flat"], ["Ring grooves", "3"], ["Skirt", "Open at the pin sides"], alloy, made],
  },
];
export const findPiston = (slug: string) => pistons.find((p) => p.slug === slug);
