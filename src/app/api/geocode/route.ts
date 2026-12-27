import { NextRequest, NextResponse } from "next/server";

interface NominatimItem {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "6");
    url.searchParams.set("accept-language", "id,en");
    url.searchParams.set("q", query);

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "TripWiseWebApp/1.0 (https://github.com/aniqhariz/TripWise)",
      },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) {
      return NextResponse.json({ results: [], fallback: true });
    }

    const data = (await res.json()) as NominatimItem[];
    const results = data.map((item) => {
      const addr = item.address ?? {};
      const shortName =
        item.name?.trim() ||
        addr.city ||
        addr.town ||
        addr.county ||
        addr.village ||
        item.display_name.split(",")[0]?.trim() ||
        query;
      const province =
        addr.state ||
        addr.county ||
        addr.country ||
        item.display_name.split(",")[1]?.trim() ||
        "Indonesia";

      return {
        id: `osm-${item.place_id}`,
        name: shortName,
        displayName: item.display_name,
        province,
        country: addr.country || "Indonesia",
        lat: Number(item.lat),
        lng: Number(item.lon),
        type: item.type || item.class || "place",
      };
    });

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [], fallback: true });
  }
}
