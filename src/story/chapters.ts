import { type Pose } from "../scene/view";
export const chapters: {
  short: string;
  title: string;
  body: string;
  view: Pose;
}[] = [
  {
    short: "Hillside",
    title: "The basalt hill",
    body: "Successive lava flows formed the layers of Deccan basalt. At Ellora the slope gave carvers access to the rock from above as well as from the cliff face.",
    view: { angle: 0.31, alt: 0.56, range: 139, look: [0, 18, 2] },
  },
  {
    short: "Trenches",
    title: "Three deep cuts",
    body: "Two long trenches ran into the slope. A third joined them at the back. Together they traced a court roughly 82 metres long and 46 metres wide.",
    view: { angle: 0.26, alt: 1.07, range: 149, look: [0, 20, -3] },
  },
  {
    short: "Monolith",
    title: "A single mass",
    body: "As quarry workers deepened the cuts, they left a core of rock attached to the ground. Every future tower, bridge and pillar had to fit inside that reserve.",
    view: { angle: 0.73, alt: 0.67, range: 133, look: [0, 18, -2] },
  },
  {
    short: "Shaping",
    title: "From the top down",
    body: "The high point became the crown above Shiva’s sanctuary. Working downwards, carvers reserved broad masses for the hall, the Nandi pavilion and the western gate.",
    view: { angle: 1.01, alt: 0.615, range: 111, look: [0, 13, 1] },
  },
  {
    short: "Carving",
    title: "Stone into sculpture",
    body: "Carvers opened passages beneath the bridges and shaped the colonnades. Along the base, rows of elephants appear to carry the weight of the temple.",
    view: { angle: 0.64, alt: 0.336, range: 99, look: [0, 13, -3] },
  },
  {
    short: "Colour",
    title: "Traces of colour",
    body: "Fragments of painted plaster survive at Kailasa. The colour study here imagines how lime plaster and mineral pigments could have transformed the stone. The original palette is uncertain.",
    view: { angle: -0.45, alt: 0.5, range: 111, look: [0, 12, -2] },
  },
  {
    short: "Present day",
    title: "What survives",
    body: "Weathering, water seepage and loss of plaster have changed the surfaces. The temple still stands. UNESCO inscribed the Ellora Caves on the World Heritage List in 1983.",
    view: { angle: 0.59, alt: 0.467, range: 116, look: [0, 10.5, 6] },
  },
];
export const details: {
  name: string;
  point: [number, number, number];
  body: string;
  view: Pose;
}[] = [
  {
    name: "Vimana",
    point: [0, 24.2, -15.4],
    body: "This tiered tower marks the sanctuary of Shiva. Look for the small shrine forms repeated along each level and the octagonal crown above them.",
    view: { angle: 0.805, alt: 0.34, range: 34, look: [0, 20.5, -15.4] },
  },
  {
    name: "Great hall",
    point: [0, 16.7, 1],
    body: "A great lotus spreads across the roof of the mandapa, the assembly hall. Beneath it, sixteen carved supports divide the interior into bays.",
    view: { angle: 1.08, alt: 0.745, range: 38, look: [0, 13.5, 1] },
  },
  {
    name: "Nandi pavilion",
    point: [0, 13.5, 22.4],
    body: "The pavilion is dedicated to Nandi, Shiva’s bull. The bridges on either side connect it to the gateway and the porch of the main temple.",
    view: { angle: 1.16, alt: 0.325, range: 33, look: [0, 8.25, 22.4] },
  },
  {
    name: "Victory pillar",
    point: [10.44, 16.8, 20.79],
    body: "Two freestanding pillars flank the Nandi pavilion. Follow the square shaft up from its stepped base to the layered mouldings of the capital.",
    view: { angle: 0.505, alt: 0.184, range: 33.3, look: [10.44, 9.1, 20.79] },
  },
  {
    name: "Elephant frieze",
    point: [12.8, 2.7, -12],
    body: "Elephants project from the base of the sanctuary terrace. Their bodies remain joined to the same rock as the architecture above. Individual figures here are simplified.",
    view: { angle: 1.02, alt: 0.187, range: 16, look: [12.1, 4.46, -14.63] },
  },
  {
    name: "Western gateway",
    point: [0, 8.4, 41],
    body: "The gopura frames the entrance to the court. Look through the upper opening towards the Nandi pavilion, then follow the two wings out towards the gardens.",
    view: { angle: 0.018, alt: 0.134, range: 38, look: [0, 7.96, 40] },
  },
];
