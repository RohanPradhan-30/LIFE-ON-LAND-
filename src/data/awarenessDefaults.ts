import type { AwarenessCategory } from '../types/models.ts';

export const HERO_FOREST_IMAGE = '/src/assets/images/hero_canopy_forest_1797835075448.jpg';

export const PLANTATION_GALLERY_PRESETS = [
  {
    label: 'Community Sapling Drive',
    url: '/src/assets/images/awareness_tree_planting_1797835076342.jpg',
  },
  {
    label: 'Protected Mountain Forest',
    url: '/src/assets/images/awareness_forest_protection_1797835073919.jpg',
  },
  {
    label: 'Woodland Stream & Ferns',
    url: '/src/assets/images/awareness_biodiversity_1797835076219.jpg',
  },
  {
    label: 'Forest Nursery Seedlings',
    url: '/src/assets/images/awareness_sustainable_living_1797835076965.jpg',
  },
  {
    label: 'Wildlife Habitat Meadow',
    url: '/src/assets/images/awareness_wildlife_conservation_1797835076400.jpg',
  },
] as const;

export interface DefaultAwarenessSeed {
  id: string;
  title: string;
  category: AwarenessCategory;
  summary: string;
  description: string;
  imageUrl: string;
  keyPoints: string;
}

export const DEFAULT_AWARENESS_ARTICLES: DefaultAwarenessSeed[] = [
  {
    id: 'importance-of-protecting-forests',
    title: 'Importance of Protecting Forests',
    category: 'Forests',
    summary:
      'Forests cover roughly 31% of Earth’s land area, anchor freshwater watersheds, store vital carbon, and shelter over 80% of terrestrial species.',
    description:
      'Healthy forest ecosystems act as the planet’s primary terrestrial buffer against climate extremes. Root networks bind soil on hillsides to reduce landslides and sediment runoff, while deep canopy shade slows evaporation and replenishes local groundwater aquifers.\n\nProtecting intact old-growth and secondary forests is far more effective than planting monoculture lots after loss occurs. Community stewardship, native species buffers, and transparent local land monitoring help keep forests standing for generations.',
    imageUrl: '/src/assets/images/awareness_forest_protection_1797835073919.jpg',
    keyPoints:
      'Regulates regional rainfall and temperatures · Prevents hillside erosion and flooding · Stores carbon reliably in trunks and living soil · Protects rural and urban drinking water sources',
  },
  {
    id: 'importance-of-biodiversity',
    title: 'Importance of Biodiversity',
    category: 'Biodiversity',
    summary:
      'Interconnected plants, fungi, pollinators, and mammals give terrestrial habitats the resilience to recover from drought, pests, and shifting weather.',
    description:
      'Biodiversity is the foundation of soil fertility, crop pollination, and clean waterways. When native trees grow alongside understory ferns, shrubs, and wildflowers, each layer supports distinct insects and birds that keep pest populations balanced naturally.\n\nReplacing diverse woodland with a single commercial crop removes food webs and weakens soil microbiology. Local planting drives that prioritize varied indigenous species rebuild functional ecosystems much faster.',
    imageUrl: '/src/assets/images/awareness_biodiversity_1797835076219.jpg',
    keyPoints:
      'Supports natural pollinators vital for food security · Strengthens forest recovery after heat waves · Sustains nutrient cycling through healthy forest soil · Preserves genetic resilience across plant species',
  },
  {
    id: 'benefits-of-planting-trees',
    title: 'Benefits of Planting Trees',
    category: 'Planting',
    summary:
      'Strategic native tree planting cools overheated neighborhoods, filters airborne particulates, restores degraded land, and absorbs atmospheric carbon.',
    description:
      'A single mature shade tree can lower surrounding street temperatures noticeably while filtering dust and urban exhaust through its foliage. In agricultural regions, windbreaks and agroforestry strips shield topsoil from wind erosion and improve moisture retention.\n\nLong-term survival matters more than sapling count alone. Selecting climate-appropriate native species, spacing saplings properly, mulching around the base, and tracking seasonal watering dramatically increase establishment rates.',
    imageUrl: '/src/assets/images/awareness_tree_planting_1797835076342.jpg',
    keyPoints:
      'Reduces urban heat islands and cooling energy demand · Captures airborne particulates and improves air quality · Rebuilds organic matter in depleted soils · Creates living outdoor spaces for community wellbeing',
  },
  {
    id: 'wildlife-conservation',
    title: 'Wildlife Conservation',
    category: 'Wildlife',
    summary:
      'Connected green corridors allow terrestrial wildlife to migrate safely, find seasonal food, and maintain genetically healthy populations.',
    description:
      'Habitat fragmentation isolates deer, birds, amphibians, and small mammals inside shrinking patches separated by roads and development. Reconnecting woodlots with riparian buffers and hedgerows creates safe movement routes across landscapes.\n\nRespectful observation, litter-free trails, and protecting nesting seasons let local wildlife coexist with community campuses, parks, and rural towns.',
    imageUrl: '/src/assets/images/awareness_wildlife_conservation_1797835076400.jpg',
    keyPoints:
      'Restores safe migration corridors between forest patches · Safeguards native nesting sites and freshwater edges · Reduces human-wildlife conflict through buffer zones · Keeps predator-prey and seed-dispersal cycles intact',
  },
  {
    id: 'sustainable-living-practices',
    title: 'Sustainable Living Practices',
    category: 'Sustainability',
    summary:
      'Everyday choices around paper use, composting, water stewardship, and native gardening directly reduce pressure on terrestrial ecosystems.',
    description:
      'Land protection extends far beyond scheduled plantation drives. Composting organic waste returns rich nutrients to home and campus gardens while keeping methane-producing scraps out of landfills. Choosing recycled or certified timber lowers demand for unsustainable logging.\n\nMaintaining even a small patch of native groundcover or potted seedlings helps raise community awareness and prepares healthy stock for neighborhood planting seasons.',
    imageUrl: '/src/assets/images/awareness_sustainable_living_1797835076965.jpg',
    keyPoints:
      'Compost kitchen and yard waste into living soil · Favor recycled paper and certified sustainable wood · Replace chemical lawn treatments with native plants · Support repair, reuse, and local seasonal produce',
  },
  {
    id: 'deforestation-awareness',
    title: 'Understanding Deforestation Risks',
    category: 'Deforestation',
    summary:
      'Rapid clearing for short-term land use accelerates soil depletion, increases flood severity, disrupts rainfall patterns, and drives habitat loss.',
    description:
      'When forest canopy is stripped away, heavy rain strikes bare earth directly—washing away fertile topsoil within a few seasons and filling rivers with silt. Without tree roots pulling moisture underground and releasing vapor back into the air, regional dry spells grow longer and harsher.\n\nAwareness begins with measuring what exists locally. Documenting tree counts, verifying reforestation survival, and encouraging responsible campus and municipal planning prevent avoidable canopy loss.',
    imageUrl: '',
    keyPoints:
      'Accelerates topsoil loss and downstream flooding · Weakens local freshwater recharge and river quality · Fragments critical breeding habitats for native fauna · Eliminates decades of stored carbon rapidly',
  },
  {
    id: 'environmental-protection-tips',
    title: 'Practical Environmental Protection Tips',
    category: 'Tips',
    summary:
      'Simple monthly habits help individuals, student clubs, and neighborhoods protect nearby soil, trees, water, and open green spaces.',
    description:
      'Meaningful environmental stewardship grows through consistent, measurable routines. Start by organizing seasonal mulching and watering checks for saplings planted earlier in the year, keeping drains and trails free of plastic litter, and documenting native flora spotted in your community.\n\nShare verified progress transparently rather than one-off headlines. When neighbors can see exact sapling locations and survival milestones, more volunteers stay engaged year after year.',
    imageUrl: '',
    keyPoints:
      'Adopt and water saplings during their first two dry seasons · Carry reusable bottles and bags to cut plastic trail litter · Protect mature street trees from soil compaction · Log accurate plantation dates and species details',
  },
];

export const STARTER_PLANTATION_SEEDS = [
  {
    id: 'seed_neem_campus_01',
    planterName: 'Life on Land Coordinator',
    treeName: 'Neem (Azadirachta indica)',
    location: 'Greenwood College North Courtyard',
    plantationDate: '2026-07-14',
    treeCount: 45,
    description: 'Monsoon canopy drive along the pedestrian walkway and shaded seating lawns.',
    imageUrl: '/src/assets/images/awareness_tree_planting_1797835076342.jpg',
    approvalStatus: 'approved' as const,
    reviewNote: 'Verified site photos and sapling spacing.',
  },
  {
    id: 'seed_banyan_park_02',
    planterName: 'Community Forestry Club',
    treeName: 'Banyan (Ficus benghalensis)',
    location: 'East Riverfront Park',
    plantationDate: '2026-08-09',
    treeCount: 28,
    description: 'Deep-rooted shade trees planted to anchor the upper riverbank terrace.',
    imageUrl: '/src/assets/images/awareness_forest_protection_1797835073919.jpg',
    approvalStatus: 'approved' as const,
    reviewNote: 'Approved after volunteer log confirmation.',
  },
  {
    id: 'seed_oak_ridge_03',
    planterName: 'Watershed Volunteers',
    treeName: 'Native White Oak',
    location: 'Cedar Creek Hillside Buffer',
    plantationDate: '2026-09-18',
    treeCount: 120,
    description: 'Mixed native oak reforestation to reduce stormwater erosion above the stream.',
    imageUrl: '/src/assets/images/awareness_biodiversity_1797835076219.jpg',
    approvalStatus: 'approved' as const,
    reviewNote: 'Confirmed with conservation steward.',
  },
  {
    id: 'seed_maple_nursery_04',
    planterName: 'Botanical Nursery Team',
    treeName: 'Silver Maple',
    location: 'Meadowbrook Community Reserve',
    plantationDate: '2026-10-12',
    treeCount: 64,
    description: 'Nursery-raised saplings transplanted into biodegradable fiber guards.',
    imageUrl: '/src/assets/images/awareness_sustainable_living_1797835076965.jpg',
    approvalStatus: 'approved' as const,
    reviewNote: 'Survival check scheduled for spring.',
  },
  {
    id: 'seed_peepal_corridor_05',
    planterName: 'Eco Heritage Society',
    treeName: 'Peepal (Ficus religiosa)',
    location: 'Oakridge Wildlife Corridor',
    plantationDate: '2026-11-06',
    treeCount: 82,
    description: 'Native fruiting trees supporting local birds and pollinator shelter belts.',
    imageUrl: '/src/assets/images/awareness_wildlife_conservation_1797835076400.jpg',
    approvalStatus: 'approved' as const,
    reviewNote: 'Verified by field administrator.',
  },
  {
    id: 'seed_teak_valley_06',
    planterName: 'Civic Green Initiative',
    treeName: 'Teak (Tectona grandis)',
    location: 'West Valley Civic Grounds',
    plantationDate: '2026-12-03',
    treeCount: 95,
    description: 'Winter soil-prep plantation along the outer perimeter windbreak.',
    imageUrl: '/src/assets/images/awareness_tree_planting_1797835076342.jpg',
    approvalStatus: 'approved' as const,
    reviewNote: 'Approved for public progress metrics.',
  },
];
