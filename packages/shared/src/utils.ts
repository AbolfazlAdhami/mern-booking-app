export type SearchQueryValue = string | string[] | undefined;

export type HotelSearchQuery = {
  destination?: SearchQueryValue;
  adultCount?: SearchQueryValue;
  childCount?: SearchQueryValue;
  facilities?: SearchQueryValue;
  types?: SearchQueryValue;
  stars?: SearchQueryValue;
  maxPrice?: SearchQueryValue;
};

const toArray = (value: SearchQueryValue): string[] => {
  if (Array.isArray(value)) return value;
  if (value === undefined || value === "") return [];
  return [value];
};

const toNumbers = (value: SearchQueryValue): number[] =>
  toArray(value)
    .map(Number)
    .filter((number) => !Number.isNaN(number));

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const constructSearchQuery = (queryParams: HotelSearchQuery) => {
  const constructedQuery: Record<string, unknown> = {};

  if (queryParams.destination) {
    const destination = escapeRegExp(toArray(queryParams.destination)[0] ?? "");
    if (destination) {
      constructedQuery.$or = [
        { city: new RegExp(destination, "i") },
        { country: new RegExp(destination, "i") },
      ];
    }
  }

  const adultCount = toNumbers(queryParams.adultCount)[0];
  if (adultCount !== undefined) {
    constructedQuery.adultCount = { $gte: adultCount };
  }

  const childCount = toNumbers(queryParams.childCount)[0];
  if (childCount !== undefined) {
    constructedQuery.childCount = { $gte: childCount };
  }

  const facilities = toArray(queryParams.facilities);
  if (facilities.length > 0) {
    constructedQuery.facilities = { $in: facilities };
  }

  const types = toArray(queryParams.types);
  if (types.length > 0) {
    constructedQuery.type = { $in: types };
  }

  const stars = toNumbers(queryParams.stars);
  if (stars.length > 0) {
    constructedQuery.starRating = { $in: stars };
  }

  const maxPrice = toNumbers(queryParams.maxPrice)[0];
  if (maxPrice !== undefined) {
    constructedQuery.pricePerNight = { $lte: maxPrice };
  }

  return constructedQuery;
};
