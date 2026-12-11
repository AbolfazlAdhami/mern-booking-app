import type { HotelType, RoomType } from "./types";
export function hotelRoomTypes(hotel: Pick<HotelType, "roomTypes" | "roomCount" | "pricePerNight" | "adultCount" | "childCount">): RoomType[] {
  return hotel.roomTypes?.length ? hotel.roomTypes : [{ id: "standard", name: "Standard room", roomCount: hotel.roomCount ?? 1, pricePerNight: hotel.pricePerNight, adultCount: hotel.adultCount, childCount: hotel.childCount }];
}
