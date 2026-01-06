export type PlaceCategory = "Most Viewed" | "Nearby" | "Latest";

export type Place = {
  id: string;
  title: string;
  location: string;
  rating: number;
  image: string;
  category: PlaceCategory;
  description: string;
  highlights: string[];
  price: number;
};

export const places: Place[] = [
  {
    id: "fuji",
    title: "Mount Fuji",
    location: "Tokyo, Japan",
    rating: 4.8,
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=800&q=80",
    category: "Most Viewed",
    description:
      "Japan's tallest peak, beloved for sunrise hikes and the sweeping views across the Fuji Five Lakes.",
    highlights: [
      "Best season: July to early September",
      "Perfect for overnight hut stays",
      "Easy access via Fujiyoshida",
    ],
    price: 240,
  },
  {
    id: "andes",
    title: "Andes",
    location: "Mendoza, Argentina",
    rating: 4.6,
    image:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=80",
    category: "Nearby",
    description:
      "Mountain passes through vineyards and high deserts. Trek, sip Malbec, and watch condors glide overhead.",
    highlights: [
      "Gateway to Aconcagua treks",
      "Wine country day trips",
      "4x4 tours over mountain passes",
    ],
    price: 180,
  },
  {
    id: "alps",
    title: "Alps",
    location: "Zermatt, Switzerland",
    rating: 4.9,
    image:
      "https://images.unsplash.com/photo-1500043202995-1c4e1a1c7259?auto=format&fit=crop&w=800&q=80",
    category: "Latest",
    description:
      "Snow-dusted ridgelines, cog railways, and glacier views with the Matterhorn towering above the village.",
    highlights: [
      "Glacier Express panoramas",
      "Year-round skiing at Klein Matterhorn",
      "Car-free alpine town charm",
    ],
    price: 320,
  },
  {
    id: "banff",
    title: "Banff National Park",
    location: "Alberta, Canada",
    rating: 4.7,
    image:
      "https://images.unsplash.com/photo-1508264165352-258859e62245?auto=format&fit=crop&w=800&q=80",
    category: "Nearby",
    description:
      "Glacial lakes in electric blues, easy wildlife spotting, and scenic drives along the Icefields Parkway.",
    highlights: [
      "Lake Louise sunrise canoe",
      "Johnston Canyon ice walk",
      "Peyto Lake lookout stops",
    ],
    price: 210,
  },
];

export function findPlaceById(id: string) {
  return places.find((place) => place.id === id);
}
