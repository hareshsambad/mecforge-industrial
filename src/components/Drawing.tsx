import { useId } from "react";
export type Dim = "diameter" | "height" | "pinHeight" | "pin";
/** Half-section drawing used to explain which size is which. */
export function Drawing({ active }: { active?: Dim | null }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const c = (d: Dim) => (active === d ? "dim is-on" : "dim");
  const wall = "M160 92 L186 92 200 74 236 74 236 84 233 84 233 87 236 87 236 90 233 90 233 93 236 93 236 104 222 104 222 112 236 112 236 124 222 124 222 132 236 132 236 146 221 146 221 158 236 158 236 270 224 270 224 172 212 156 206 146 160 146Z";
  return (
    <svg className="drawing" viewBox="0 0 330 330" role="img" aria-label="Piston drawing showing diameter, height, pin height and pin bore">
      <defs>
        <pattern id={`h${id}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" /></pattern>
        <marker id="da" viewBox="0 0 10 10" refX="9.500" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 2 10 5 0 8z" /></marker>
      </defs>
      <path className="body" d="M160 74H84v30h14v8H84v12h14v8H84v14h15v12H84v112h76" />
      <path className="body" d="M84 104h76M84 112h76M84 124h76M84 132h76M84 146h76M84 158h76M84 84h76M84 90h76" opacity=".45" />
      <path className="cut" d={wall} fill={`url(#h${id})`} /><path className="cut-line" d={wall} />
      <path className="body" d="M160 270h64M160 74h40" />
      <path className="body" d="M160 178a34 34 0 0 0 0 68" /><path className="body" d="M160 178h76M160 246h76" />
      <path className="centre" d="M160 56v232M62 212h196" />
      <g className={c("diameter")}><path className="ext" d="M84 70V30M236 70V30" /><path className="arr" d="M84 38H236" /><text x="160" y="28" textAnchor="middle">Diameter</text></g>
      <g className={c("height")}><path className="ext" d="M240 74h42M240 270h42" /><path className="arr" d="M274 74V270" /><text x="282" y="150">Height</text></g>
      <g className={c("pinHeight")}><path className="ext" d="M80 74H34M58 212H34" /><path className="arr" d="M42 74V212" /><text transform="translate(33 143) rotate(-90)" textAnchor="middle">Pin height</text></g>
      <g className={c("pin")}><path className="arr" d="M112 178V246" /><path className="ext" d="M106 178h50M106 246h50" /><path className="ext" d="M112 246V300" /><text x="112" y="314" textAnchor="middle">Pin bore</text></g>
    </svg>
  );
}
