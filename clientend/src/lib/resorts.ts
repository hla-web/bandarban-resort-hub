export type Resort = {
  id: string; name: string; location: string; area: string; price: number; rating: number;
  reviews: number; image: string; tag: string; category: string; amenities: string[];
  description: string; capacity: number; room: string; roomImages?: string[]; facilityPhotos?: Record<string,string[]>; latitude?: number | null; longitude?: number | null;
};
// Fictional properties and sample rates. No live inventory or commercial claims.
export const resorts: Resort[] = [
  { id: "meghla", name: "SAIRU Hill Resorts Limited", location: "Chimbuk Road, Bandarban", area: "Chimbuk", price: 6500, rating: 4.9, reviews: 128, image: "/images/sairu-resort-cover.jpeg", tag: "Guest favorite", category: "Luxury escapes", amenities: ["Pool", "Wi-Fi", "Restaurant", "Mountain view", "Parking"], description: "Slow mornings, a hillside pool, and room to breathe. Settle into a light-filled suite with a private balcony overlooking the green valley.", capacity: 4, room: "Valley View Suite", roomImages: ["/images/sairu-room-1.jpeg", "/images/sairu-room-2.jpeg", "/images/sairu-room-3.jpeg", "/images/sairu-room-4.jpeg", "/images/sairu-room-5.jpeg"], facilityPhotos: {Pool: ["/images/sairu-pool.jpeg"], Restaurant: ["/images/sairu-restaurant-1.jpeg", "/images/sairu-restaurant-2.jpeg"], "Mountain view": ["/images/sairu-mountain-1.jpeg", "/images/sairu-mountain-2.jpeg", "/images/sairu-mountain-3.jpeg"]} },
  { id: "sangu", name: "Ecosense Resort", location: "Nilachal Road, Bandarban", area: "Nilachal", price: 4200, rating: 4.8, reviews: 96, image: "/images/ecosense-resort-cover.jpeg", tag: "Surrounded by nature", category: "Nature retreats", amenities: ["Wi-Fi", "Restaurant", "Mountain view", "Parking"], description: "Tucked into a canopy of trees, this quiet retreat is made for long conversations, slow cups of tea, and days without an itinerary.", capacity: 3, room: "Forest View Cottage" },
  { id: "cloud-nine", name: "Nilachol Nilambori Resort", location: "Porjoton Complex, Nilachal Road, Bandarban", area: "Nilachal", price: 2800, rating: 4.7, reviews: 74, image: "/images/nilachol-nilambori-cover.jpeg", tag: "A cozy little escape", category: "Cozy cottages", amenities: ["Restaurant", "Mountain view", "Parking"], description: "A simple, comfortable cottage with a view worth waking up for. Bring a book, find your favorite spot on the veranda, and stay a little longer.", capacity: 2, room: "Hillside Double Cottage" },
  { id: "aranya", name: "Cloudy Inn Resort", location: "Golden Buddha Temple Area, Bandarban", area: "Bandarban Sadar", price: 3500, rating: 4.8, reviews: 61, image: "/images/cloudy-inn-resort-cover.jpeg", tag: "Leave the city behind", category: "Nature retreats", amenities: ["Wi-Fi", "Restaurant", "Parking"], description: "Natural textures, leafy paths, and warm hospitality. A thoughtful hideaway for travelers who like their holidays a little closer to the earth.", capacity: 4, room: "Garden Family Lodge" },
  { id: "nilachal", name: "Venus Resort Bandarban", location: "Meghla, Bandarban", area: "Meghla", price: 8500, rating: 4.9, reviews: 112, image: "/images/venus-resort-cover.jpeg", tag: "Room for a little luxury", category: "Luxury escapes", amenities: ["Pool", "Wi-Fi", "Restaurant", "Mountain view", "Parking", "Air conditioning"], description: "Wide-open valley views meet thoughtful comforts. Enjoy a spacious suite, a refreshing pool, and beautiful golden-hour evenings.", capacity: 4, room: "Panorama Premium Suite" },
  { id: "bamboo", name: "Bamboo Grove Hideaway", location: "Lama, Bandarban", area: "Lama", price: 1800, rating: 4.6, reviews: 43, image: "/images/hill-cottage.jpg", tag: "Big views, little budget", category: "Budget friendly", amenities: ["Restaurant", "Mountain view", "Parking"], description: "A welcoming hillside base for your next adventure. Simple rooms and peaceful surroundings make it easy to focus on the moments that matter.", capacity: 2, room: "Bamboo Double Room" },
];
export const money = (value: number) => `৳${value.toLocaleString("en-BD")}`;
export function nightsBetween(checkIn: string, checkOut: string) {
  const duration = (Date.parse(checkOut) - Date.parse(checkIn)) / 86400000;
  return Number.isFinite(duration) && duration > 0 ? Math.floor(duration) : 0;
}
export function bookingPrice(price: number, nights: number, rooms = 1) {
  const subtotal = price * nights * rooms;
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + serviceFee;
  const advance = Math.round(total * 0.3);
  return { subtotal, serviceFee, total, advance, dueAtResort: total - advance };
}
export function refundAmount(advance: number) {
  const cancellationFee = Math.round(advance * 0.2);
  return { cancellationFee, refund: advance - cancellationFee };
}
export type Booking = {
  id: string; resortId: string; room: string; checkIn: string; checkOut: string; guests: number;
  rooms: number; name: string; total: number; advance: number; paymentMethod?: string; status: "Reserved" | "Requested" | "Confirmed" | "Declined" | "Cancelled";
  createdAt: string;
};
