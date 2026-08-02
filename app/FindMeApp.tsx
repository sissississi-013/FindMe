"use client";

import {
  ArrowRight,
  BatteryMedium,
  Bell,
  ChevronRight,
  Compass,
  Droplets,
  Footprints,
  GripHorizontal,
  Heart,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Music2,
  Navigation,
  Minus,
  Play,
  Radio,
  Route,
  Search,
  Share2,
  Film,
  ExternalLink,
  Eye,
  Save,
  Send,
  Sparkles,
  Star,
  TicketCheck,
  Toilet,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Tab = "map" | "pulse" | "crew" | "you";
type MapMode = "discover" | "crew";

type Friend = {
  name: string;
  initials: string;
  place: string;
  detail: string;
  color: string;
  left: number;
  top: number;
};

type VideoPin = {
  id: string;
  title: string;
  place: string;
  detail: string;
  source: string;
  left: number;
  top: number;
  walk: string;
  color: string;
};

type RouteTarget = {
  label: string;
  place: string;
  left: number;
  top: number;
  walk: string;
  note: string;
  latitude?: number;
  longitude?: number;
};

type MapPoint = { left: number; top: number };

type BackendRemix = {
  id: string;
  ownerId: string;
  title: string;
  dayLabel: string;
  primaryArtist: string;
  clipIds: string[];
  videoUrl: string;
  createdAt: string;
};

type FeedPost = {
  id: string;
  channel: string;
  caption: string;
  createdAt: string;
  remix: BackendRemix;
};

type FeedChannel = "festival" | "mine" | `artist:${string}`;

type LiveLocation = {
  latitude: number;
  longitude: number;
  accuracy: number;
  insideFestival: boolean;
};

type FestivalArtist = {
  id: string;
  name: string;
  image?: string;
  performanceDate?: string;
  isHeadliner: boolean;
  genres: string[];
};

type SearchItem = {
  id: string;
  label: string;
  meta: string;
  kind: "friend" | "video" | "artist" | "essential";
  ref: string;
};

const defaultUserPosition = { left: 42, top: 37 };

// Affine calibration from three real Golden Gate Park anchors on the patron map:
// Polo Field, Lindley Meadow, and Hellman Hollow. It converts WGS84 GPS into
// percentages on the illustrated festival map while preserving the festival art.
const mapCalibration = {
  x: [4706.804186409485, -1313.7776548927657, 626202.4162150084],
  y: [-1679.9381014797966, -12848.886504802937, 279566.9032010277],
};

function projectGeoToFestivalMap(latitude: number, longitude: number): MapPoint & { insideFestival: boolean } {
  const left = mapCalibration.x[0] * longitude + mapCalibration.x[1] * latitude + mapCalibration.x[2];
  const top = mapCalibration.y[0] * longitude + mapCalibration.y[1] * latitude + mapCalibration.y[2];
  const insideFestival = latitude >= 37.7658 && latitude <= 37.7729 && longitude >= -122.4958 && longitude <= -122.4824;
  return {
    left: Math.min(76, Math.max(26, left)),
    top: Math.min(90, Math.max(12, top)),
    insideFestival,
  };
}

function projectFestivalMapToGeo(left: number, top: number) {
  const [a, b, c] = mapCalibration.x;
  const [d, e, f] = mapCalibration.y;
  const determinant = a * e - b * d;
  return {
    longitude: ((left - c) * e - b * (top - f)) / determinant,
    latitude: (a * (top - f) - (left - c) * d) / determinant,
  };
}

const walkwayNodes: MapPoint[] = [
  { left: 34, top: 68 }, { left: 38, top: 57 }, { left: 42, top: 48 },
  { left: 42, top: 37 }, { left: 48, top: 43 }, { left: 54, top: 44 },
  { left: 60, top: 48 }, { left: 66, top: 43 }, { left: 61, top: 32 },
  { left: 67, top: 23 }, { left: 41, top: 84 }, { left: 48, top: 60 },
];

const walkwayEdges = [
  [0, 1], [0, 10], [1, 2], [1, 11], [2, 3], [2, 4], [2, 11],
  [3, 4], [4, 5], [4, 11], [5, 6], [5, 8], [6, 7], [6, 11],
  [7, 8], [8, 9], [10, 11],
] as const;

function distanceBetween(a: MapPoint, b: MapPoint) {
  return Math.hypot(a.left - b.left, a.top - b.top);
}

function nearestWalkwayNode(point: MapPoint) {
  return walkwayNodes.reduce((best, node, index) =>
    distanceBetween(point, node) < distanceBetween(point, walkwayNodes[best]) ? index : best, 0);
}

function buildWalkwayRoute(start: MapPoint, destination: MapPoint) {
  const startNode = nearestWalkwayNode(start);
  const endNode = nearestWalkwayNode(destination);
  const distances = walkwayNodes.map(() => Number.POSITIVE_INFINITY);
  const previous = walkwayNodes.map(() => -1);
  const unvisited = new Set(walkwayNodes.map((_, index) => index));
  distances[startNode] = 0;

  while (unvisited.size) {
    const current = [...unvisited].reduce((best, node) => distances[node] < distances[best] ? node : best);
    unvisited.delete(current);
    if (current === endNode) break;
    for (const [a, b] of walkwayEdges) {
      const neighbor = a === current ? b : b === current ? a : -1;
      if (neighbor < 0 || !unvisited.has(neighbor)) continue;
      const candidate = distances[current] + distanceBetween(walkwayNodes[current], walkwayNodes[neighbor]);
      if (candidate < distances[neighbor]) {
        distances[neighbor] = candidate;
        previous[neighbor] = current;
      }
    }
  }

  const route: MapPoint[] = [];
  for (let node = endNode; node >= 0; node = previous[node]) {
    route.unshift(walkwayNodes[node]);
    if (node === startNode) break;
  }
  return [start, ...route, destination];
}

const friends: Friend[] = [
  {
    name: "Maya",
    initials: "M",
    place: "Twin Peaks",
    detail: "heading to Tinashe · now",
    color: "#f074a6",
    left: 70,
    top: 50,
  },
  {
    name: "Luis",
    initials: "L",
    place: "McLaren Pass",
    detail: "walking east · 2m ago",
    color: "#f1793b",
    left: 54,
    top: 45,
  },
  {
    name: "Nia",
    initials: "N",
    place: "Polo Field",
    detail: "near Beer Lands · 4m ago",
    color: "#d7ed55",
    left: 35,
    top: 68,
  },
];

const recommendations = [
  {
    artist: "Tinashe",
    meta: "5:10 PM · Twin Peaks",
    walk: "11 min walk",
    why: "Maya is heading there",
    color: "#f074a6",
    score: "96%",
    icon: Users,
  },
  {
    artist: "GloRilla",
    meta: "5:15 PM · Lands End",
    walk: "8 min walk",
    why: "Your strongest match",
    color: "#d7ed55",
    score: "92%",
    icon: Sparkles,
  },
  {
    artist: "Geese",
    meta: "5:50 PM · Sutro",
    walk: "You’re already here",
    why: "A no-rush hidden gem",
    color: "#69c5eb",
    score: "87%",
    icon: Star,
  },
];

const videoPins: VideoPin[] = [
  {
    id: "twin-peaks-now",
    title: "Twin Peaks is waking up",
    place: "Twin Peaks",
    detail: "DJ soundcheck · posted 2m ago",
    source: "/videos/dj-stage.mp4",
    left: 71,
    top: 58,
    walk: "11 min",
    color: "#f074a6",
  },
  {
    id: "lands-end-crowd",
    title: "Front-left has room",
    place: "Lands End",
    detail: "Crowd pulse · posted 4m ago",
    source: "/videos/outdoor-audience.mp4",
    left: 28,
    top: 61,
    walk: "8 min",
    color: "#d7ed55",
  },
  {
    id: "mclaren-flow",
    title: "Easy route through McLaren",
    place: "McLaren Pass",
    detail: "Path report · posted 1m ago",
    source: "/videos/festival-walk.mp4",
    left: 56,
    top: 51,
    walk: "5 min",
    color: "#f1793b",
  },
  {
    id: "sutro-energy",
    title: "Sutro crowd is moving",
    place: "Sutro",
    detail: "Live crowd · posted now",
    source: "/videos/festival-crowd.mp4",
    left: 44,
    top: 47,
    walk: "2 min",
    color: "#69c5eb",
  },
];

const pulseCards = [
  {
    artist: "Tinashe",
    time: "5:10 PM",
    stage: "Twin Peaks",
    copy: "Silky R&B, sharp choreography, a crowd that moves together.",
    video: "/videos/dj-stage.mp4",
    badge: "Crew pick",
    handle: "@maya.mov",
    likes: "1.2k",
    comments: "84",
  },
  {
    artist: "GloRilla",
    time: "5:15 PM",
    stage: "Lands End",
    copy: "High-energy Memphis rap on the biggest field in the park.",
    video: "/videos/outdoor-audience.mp4",
    badge: "For you",
    handle: "@frontleft",
    likes: "2.8k",
    comments: "126",
  },
  {
    artist: "Geese",
    time: "5:50 PM",
    stage: "Sutro",
    copy: "Restless art-rock in a meadow made for accidental discovery.",
    video: "/videos/festival-crowd.mp4",
    badge: "Hidden gem",
    handle: "@fogfriends",
    likes: "948",
    comments: "47",
  },
];

const schedule = [
  { time: "3:55", artist: "Wet Leg", stage: "Lands End", status: "just ended", video: "/videos/outdoor-audience.mp4", note: "Your clip · front-left lawn", videoId: "lands-end-crowd" },
  { time: "4:45", artist: "Luke Alessi", stage: "Duboce Triangle", status: "live", video: "/videos/festival-walk.mp4", note: "You passed by · 220 ft away", videoId: "mclaren-flow" },
  { time: "5:10", artist: "Tinashe", stage: "Twin Peaks", status: "saved", video: "/videos/dj-stage.mp4", note: "Maya's clip · stage right", videoId: "twin-peaks-now" },
  { time: "5:15", artist: "GloRilla", stage: "Lands End", status: "match", video: "/videos/festival-crowd.mp4", note: "Crowd clip · 8 min away", videoId: "lands-end-crowd" },
  { time: "5:25", artist: "KI/KI", stage: "SOMA", status: "", video: "/videos/dj-stage.mp4", note: "Saved from the crowd", videoId: "twin-peaks-now" },
  { time: "5:50", artist: "Geese", stage: "Sutro", status: "nearby", video: "/videos/festival-crowd.mp4", note: "Your clip · near the trees", videoId: "sutro-energy" },
];

export function FindMeApp() {
  const [tab, setTab] = useState<Tab>("map");
  const [mapMode, setMapMode] = useState<MapMode>("discover");
  const [sharing, setSharing] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<VideoPin | null>(null);
  const [videoMinimized, setVideoMinimized] = useState(false);
  const [videoPosition, setVideoPosition] = useState({ x: 0, y: 0 });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [remixOpen, setRemixOpen] = useState(false);
  const [remixCreated, setRemixCreated] = useState(false);
  const [remixClips, setRemixClips] = useState<string[]>(schedule.slice(0, 4).map((item) => `${item.time}-${item.artist}`));
  const [ownerId, setOwnerId] = useState("");
  const [myRemixes, setMyRemixes] = useState<BackendRemix[]>([]);
  const [currentRemixId, setCurrentRemixId] = useState<string | null>(null);
  const [viewingRemix, setViewingRemix] = useState<BackendRemix | null>(null);
  const [viewerClipIndex, setViewerClipIndex] = useState(0);
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>([]);
  const [feedChannel, setFeedChannel] = useState<FeedChannel>("festival");
  const [festivalArtists, setFestivalArtists] = useState<FestivalArtist[]>([]);
  const [backendBusy, setBackendBusy] = useState(false);
  const [activeRoute, setActiveRoute] = useState<RouteTarget | null>(null);
  const [rally, setRally] = useState(false);
  const [saved, setSaved] = useState<string[]>(["Tinashe"]);
  const [likedClips, setLikedClips] = useState<string[]>([]);
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState("");
  const [userPosition, setUserPosition] = useState<MapPoint>(defaultUserPosition);
  const [liveLocation, setLiveLocation] = useState<LiveLocation | null>(null);
  const [locationState, setLocationState] = useState<"idle" | "locating" | "live" | "denied">("idle");
  const dragStart = useRef<{ pointerX: number; pointerY: number; panX: number; panY: number } | null>(null);
  const videoDragStart = useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null);
  const locationWatchId = useRef<number | null>(null);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    fetch("/api/jambase")
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("JamBase unavailable")))
      .then((data: {
        events?: Array<{
          name?: string;
          performer?: Array<{
            identifier?: string;
            name?: string;
            image?: string;
            genre?: string[];
            "x-performanceDate"?: string;
            "x-isHeadliner"?: boolean;
          }>;
          "x-isUpcoming"?: boolean;
        }>;
      }) => {
        const edition = data.events?.find((event) => event["x-isUpcoming"] || event.name?.includes("2026"));
        const artists = (edition?.performer ?? [])
          .filter((artist) => artist.name)
          .map((artist) => ({
            id: artist.identifier ?? artist.name!,
            name: artist.name!,
            image: artist.image,
            performanceDate: artist["x-performanceDate"],
            isHeadliner: Boolean(artist["x-isHeadliner"]),
            genres: artist.genre ?? [],
          }));
        setFestivalArtists(artists);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const existing = window.localStorage.getItem("findme-owner-id");
    const id = existing || crypto.randomUUID();
    if (!existing) window.localStorage.setItem("findme-owner-id", id);
    setOwnerId(id);
  }, []);

  useEffect(() => {
    if (!ownerId) return;
    fetch(`/api/remixes?ownerId=${encodeURIComponent(ownerId)}`)
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Remix backend unavailable")))
      .then((data: { remixes: BackendRemix[] }) => {
        setMyRemixes(data.remixes);
        setRemixCreated(data.remixes.length > 0);
        setCurrentRemixId(data.remixes[0]?.id ?? null);
      })
      .catch(() => undefined);
  }, [ownerId]);

  useEffect(() => {
    if (!ownerId) return;
    const query = new URLSearchParams({ channel: feedChannel, ownerId });
    fetch(`/api/feed?${query}`)
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Feed backend unavailable")))
      .then((data: { posts: FeedPost[] }) => setFeedPosts(data.posts))
      .catch(() => setFeedPosts([]));
  }, [feedChannel, ownerId]);

  useEffect(() => () => {
    if (locationWatchId.current !== null) navigator.geolocation.clearWatch(locationWatchId.current);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSearchOpen(false);
      setRemixOpen(false);
      if (selectedVideo) setVideoMinimized(true);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedVideo]);

  const savedCount = useMemo(() => saved.length, [saved]);
  const routePoints = useMemo(() => activeRoute ? buildWalkwayRoute(userPosition, activeRoute) : [], [activeRoute, userPosition]);
  const routePath = useMemo(() => routePoints.map((point) => `${point.left},${point.top}`).join(" "), [routePoints]);
  const viewerMoments = useMemo(() => {
    if (!viewingRemix) return [];
    return viewingRemix.clipIds
      .map((id) => schedule.find((item) => `${item.time}-${item.artist}` === id))
      .filter((item): item is (typeof schedule)[number] => Boolean(item));
  }, [viewingRemix]);

  const searchItems = useMemo<SearchItem[]>(() => {
    const items: SearchItem[] = [
      ...friends.map((friend) => ({ id: `friend-${friend.name}`, label: friend.name, meta: `${friend.place} · crew`, kind: "friend" as const, ref: friend.name })),
      ...videoPins.map((video) => ({ id: `video-${video.id}`, label: video.title, meta: `${video.place} · ${video.walk} away`, kind: "video" as const, ref: video.id })),
      ...recommendations.map((item) => ({ id: `artist-${item.artist}`, label: item.artist, meta: item.meta, kind: "artist" as const, ref: item.artist })),
      ...festivalArtists
        .filter((artist) => !recommendations.some((item) => item.artist === artist.name))
        .map((artist) => ({ id: `artist-${artist.id}`, label: artist.name, meta: `${artist.performanceDate ?? "2026"} · ${artist.isHeadliner ? "headliner" : "official lineup"}`, kind: "artist" as const, ref: artist.name })),
      { id: "essential-water", label: "Water station", meta: "Nearest · 3 min", kind: "essential", ref: "water" },
      { id: "essential-restroom", label: "Restroom", meta: "Nearest · 2 min", kind: "essential", ref: "restroom" },
      { id: "essential-gate", label: "South Gate", meta: "Exit · 12 min", kind: "essential", ref: "gate" },
    ];
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) return items.slice(0, 8);
    return items.filter((item) => `${item.label} ${item.meta}`.toLowerCase().includes(normalized)).slice(0, 10);
  }, [festivalArtists, searchQuery]);

  function toggleSaved(artist: string) {
    setSaved((current) =>
      current.includes(artist)
        ? current.filter((item) => item !== artist)
        : [...current, artist],
    );
  }

  function createRally() {
    setTab("map");
    setMapMode("crew");
    setRally(true);
    setToast("Rally point shared with Maya, Luis & Nia");
    setSelectedFriend(null);
    startRoute({
      label: "Crew rally",
      place: "McLaren Pass arch",
      left: 60,
      top: 48,
      walk: "6 min walk",
      note: "Recommended meeting point for all four of you",
    });
  }

  function startRoute(target: RouteTarget) {
    const geo = projectFestivalMapToGeo(target.left, target.top);
    setActiveRoute({
      ...target,
      latitude: target.latitude ?? geo.latitude,
      longitude: target.longitude ?? geo.longitude,
    });
    setSelectedFriend(null);
    setSelectedVideo(null);
    setZoom((current) => Math.max(current, 1.45));
    setToast(`Route ready · ${target.walk} to ${target.place}`);
  }

  function routeToFriend(friend: Friend) {
    setMapMode("crew");
    startRoute({
      label: `Meet ${friend.name}`,
      place: friend.place,
      left: friend.left,
      top: friend.top,
      walk: friend.name === "Maya" ? "11 min walk" : friend.name === "Luis" ? "5 min walk" : "8 min walk",
      note: `${friend.name}'s location was updated recently`,
    });
  }

  function meetHalfway(friend: Friend) {
    setMapMode("crew");
    const midpoint = {
      left: (userPosition.left + friend.left) / 2,
      top: (userPosition.top + friend.top) / 2,
    };
    setRally(true);
    startRoute({
      label: `Meet ${friend.name} halfway`,
      place: "McLaren Pass landmark",
      left: midpoint.left,
      top: midpoint.top,
      walk: "4 min each",
      note: "Balanced route with a visible, low-crowd landmark",
    });
  }

  function routeToVideo(video: VideoPin) {
    setMapMode("discover");
    startRoute({
      label: video.title,
      place: video.place,
      left: video.left,
      top: video.top,
      walk: `${video.walk} walk`,
      note: "Routing to the exact place shown in this clip",
    });
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button")) return;
    dragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragStart.current) return;
    setPan({
      x: dragStart.current.panX + event.clientX - dragStart.current.pointerX,
      y: dragStart.current.panY + event.clientY - dragStart.current.pointerY,
    });
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    dragStart.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  }

  function handleWheel(event: ReactWheelEvent<HTMLDivElement>) {
    event.preventDefault();
    const direction = event.deltaY > 0 ? -0.18 : 0.18;
    setZoom((current) => Math.min(4, Math.max(0.9, current + direction)));
  }

  function resetMap() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    if (locationState === "idle" || locationState === "denied") locateMe();
    else setToast("Map recentered on your live position");
  }

  function applyBrowserLocation(position: GeolocationPosition) {
    const { latitude, longitude, accuracy } = position.coords;
    const projected = projectGeoToFestivalMap(latitude, longitude);
    setUserPosition({ left: projected.left, top: projected.top });
    setLiveLocation({ latitude, longitude, accuracy, insideFestival: projected.insideFestival });
    setLocationState("live");
    setToast(projected.insideFestival
      ? `Live location paired to the festival map · ±${Math.round(accuracy)}m`
      : "You’re outside the festival footprint · routing will start from your real GPS position");
  }

  function locateMe() {
    if (!("geolocation" in navigator)) {
      setToast("Location is not available in this browser");
      return;
    }
    setLocationState("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        applyBrowserLocation(position);
        if (locationWatchId.current !== null) navigator.geolocation.clearWatch(locationWatchId.current);
        locationWatchId.current = navigator.geolocation.watchPosition(
          applyBrowserLocation,
          () => setLocationState("denied"),
          { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
        );
      },
      () => {
        setLocationState("denied");
        setToast("Location permission is off · enable it to place yourself on the map");
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
  }

  function openGoogleRoute(target: RouteTarget) {
    const fallbackOrigin = projectFestivalMapToGeo(userPosition.left, userPosition.top);
    const origin = liveLocation ?? fallbackOrigin;
    const destination = target.latitude !== undefined && target.longitude !== undefined
      ? { latitude: target.latitude, longitude: target.longitude }
      : projectFestivalMapToGeo(target.left, target.top);
    const url = new URL("https://www.google.com/maps/dir/");
    url.searchParams.set("api", "1");
    url.searchParams.set("origin", `${origin.latitude},${origin.longitude}`);
    url.searchParams.set("destination", `${destination.latitude},${destination.longitude}`);
    url.searchParams.set("travelmode", "walking");
    window.open(url.toString(), "_blank", "noopener,noreferrer");
  }

  function openVideo(video: VideoPin) {
    setSelectedVideo(video);
    setVideoMinimized(false);
    setVideoPosition({ x: 0, y: 0 });
  }

  function switchMapMode(mode: MapMode) {
    setMapMode(mode);
    setSelectedFriend(null);
    setActiveRoute(null);
    if (mode === "crew") {
      setSelectedVideo(null);
      setVideoMinimized(false);
    }
    setToast(mode === "crew" ? "Crew map · friends and rally points only" : "Discover map · live clips and places");
  }

  function handleVideoDragStart(event: ReactPointerEvent<HTMLDivElement>) {
    videoDragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      x: videoPosition.x,
      y: videoPosition.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleVideoDragMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!videoDragStart.current) return;
    setVideoPosition({
      x: videoDragStart.current.x + event.clientX - videoDragStart.current.pointerX,
      y: videoDragStart.current.y + event.clientY - videoDragStart.current.pointerY,
    });
  }

  function handleVideoDragEnd(event: ReactPointerEvent<HTMLDivElement>) {
    videoDragStart.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function selectSearchItem(item: SearchItem) {
    setSearchOpen(false);
    setSearchQuery("");
    setTab("map");

    if (item.kind === "friend") {
      setMapMode("crew");
      const friend = friends.find((candidate) => candidate.name === item.ref);
      if (friend) setSelectedFriend(friend);
      return;
    }

    if (item.kind === "video") {
      setMapMode("discover");
      const video = videoPins.find((candidate) => candidate.id === item.ref);
      if (video) openVideo(video);
      return;
    }

    if (item.kind === "artist") {
      const recommendation = recommendations.find((candidate) => candidate.artist === item.ref);
      if (!recommendation) {
        setFeedChannel(`artist:${item.ref}`);
        setTab("pulse");
        setToast(`${item.ref} · official 2026 artist channel`);
        return;
      }
      const stage = recommendation?.meta.split(" · ")[1];
      const video = videoPins.find((candidate) => candidate.place === stage) ?? videoPins[0];
      routeToVideo(video);
      return;
    }

    const essentials: Record<string, RouteTarget> = {
      water: { label: "Nearest water station", place: "Eco Lands refill", left: 48, top: 43, walk: "3 min walk", note: "Low-traffic refill point" },
      restroom: { label: "Nearest restroom", place: "Sutro east path", left: 46, top: 41, walk: "2 min walk", note: "Shortest accessible route" },
      gate: { label: "South Gate exit", place: "South Gate", left: 61, top: 76, walk: "12 min walk", note: "Recommended exit route from your location" },
    };
    startRoute(essentials[item.ref]);
  }

  function toggleRemixClip(id: string) {
    setRemixClips((current) => current.includes(id) ? current.filter((clip) => clip !== id) : [...current, id]);
    setCurrentRemixId(null);
  }

  async function saveRemix() {
    if (!ownerId || remixClips.length === 0) {
      setToast(remixClips.length === 0 ? "Choose at least one moment" : "Your festival profile is still loading");
      return null;
    }
    if (currentRemixId) return myRemixes.find((remix) => remix.id === currentRemixId) ?? null;

    setBackendBusy(true);
    try {
      const firstMoment = schedule.find((item) => `${item.time}-${item.artist}` === remixClips[0]);
      const response = await fetch("/api/remixes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerId,
          title: "Friday, in motion",
          dayLabel: "Friday · Outside Lands",
          primaryArtist: firstMoment?.artist ?? "Wet Leg",
          clipIds: remixClips,
          videoUrl: firstMoment?.video ?? "/videos/festival-walk.mp4",
        }),
      });
      if (!response.ok) throw new Error("save failed");
      const data = (await response.json()) as { remix: BackendRemix };
      setMyRemixes((current) => [data.remix, ...current]);
      setCurrentRemixId(data.remix.id);
      setRemixCreated(true);
      setRemixOpen(false);
      setToast("Remix saved to Your day");
      return data.remix;
    } catch {
      setToast("The remix couldn’t be saved yet · try again");
      return null;
    } finally {
      setBackendBusy(false);
    }
  }

  async function publishRemix(destination: "crowd" | "artist", providedRemix?: BackendRemix) {
    const remix = providedRemix ?? await saveRemix();
    if (!remix) return;
    const channel: FeedChannel = destination === "artist" ? `artist:${remix.primaryArtist}` : "festival";
    setBackendBusy(true);
    try {
      const response = await fetch("/api/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          remixId: remix.id,
          ownerId,
          channel,
          caption: destination === "artist"
            ? `${remix.primaryArtist}, this is how your set felt from the crowd.`
            : "My Outside Lands day, remixed from the places I was actually there.",
        }),
      });
      if (!response.ok) throw new Error("publish failed");
      setFeedChannel(channel);
      setTab("pulse");
      setRemixOpen(false);
      setToast(destination === "artist"
        ? `Sent to ${remix.primaryArtist}’s fan channel`
        : "Posted to the festival feed");
      const query = new URLSearchParams({ channel, ownerId });
      const refreshed = await fetch(`/api/feed?${query}`).then((result) => result.json()) as { posts: FeedPost[] };
      setFeedPosts(refreshed.posts);
    } catch {
      setToast("Saved privately, but posting didn’t finish · try again");
    } finally {
      setBackendBusy(false);
    }
  }

  async function openShareSheet(label: string) {
    const shareData = {
      title: `${label} · FindMe`,
      text: `Watch ${label} from my Outside Lands day on FindMe.`,
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
        setToast("Share link copied");
      }
    } catch {
      setToast("Sharing was closed · your remix is still saved");
    }
  }

  function toggleClipLike(id: string) {
    setLikedClips((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  return (
    <main className="app-shell">
      <div className="festival-ribbon">
        <span>OUTSIDE LANDS</span>
        <span className="ribbon-detail">FRI · AUG 7 · GOLDEN GATE PARK</span>
        <span className={`signal-state ${online ? "online" : "offline"}`}>
          <span className="signal-dot" /> {online ? "LIVE" : "OFFLINE MAP"}
        </span>
      </div>

      <header className="topbar">
        <button className="wordmark" onClick={() => setTab("map")} aria-label="Open map">
          FIND<span>ME</span><sup>↗</sup>
        </button>
        <div className="top-actions">
          <button
            className={`share-pill ${sharing ? "active" : ""}`}
            onClick={() => {
              setSharing((value) => !value);
              setToast(sharing ? "Location sharing paused" : "Sharing with your crew");
            }}
            aria-pressed={sharing}
          >
            <Radio size={14} /> {sharing ? "Sharing" : "Hidden"}
          </button>
          <button className="icon-button" aria-label="Notifications">
            <Bell size={19} />
            <span className="notification-dot" />
          </button>
          <button className="avatar-button" aria-label="Open profile">SK</button>
        </div>
      </header>

      <section className={`view ${tab === "map" ? "active" : ""}`} aria-hidden={tab !== "map"}>
        <div className="map-layout">
          <div className="map-column">
            <div className="map-toolbar">
              <div>
                <span className="eyebrow">{mapMode === "discover" ? "LIVE DISCOVERY · 4:42 PM" : "CREW COORDINATION · 4 PEOPLE"}</span>
                <h1>{mapMode === "discover" ? "See what’s happening." : "Get everyone there."}</h1>
              </div>
              <div className="map-toolbar-actions">
                <div className="map-mode-switch" aria-label="Choose map mode">
                  <button className={mapMode === "discover" ? "active" : ""} onClick={() => switchMapMode("discover")}><Play size={14} fill="currentColor" /> Discover</button>
                  <button className={mapMode === "crew" ? "active" : ""} onClick={() => switchMapMode("crew")}><Users size={14} /> Crew + Rally</button>
                </div>
                <button className="search-button" onClick={() => setSearchOpen(true)} aria-label="Search places and artists">
                  <Search size={18} /> <span>Find anything</span>
                </button>
              </div>
            </div>

            <div
              className="map-viewport"
              onWheel={handleWheel}
              tabIndex={0}
              aria-label="Interactive festival map. Drag to pan and use the controls to zoom."
            >
              <div
                className={`map-canvas ${dragging ? "dragging" : ""}`}
                style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              >
                {/* The official 2026 patron map is used as the navigational base. */}
                <img src="/osl-map.jpg" alt="Outside Lands 2026 festival map" draggable={false} />

                <button
                  className={`you-marker ${liveLocation?.insideFestival ? "gps-live" : ""}`}
                  style={{ left: `${userPosition.left}%`, top: `${userPosition.top}%` }}
                  onClick={locateMe}
                  aria-label={liveLocation ? "Your live GPS location" : "Use your location"}
                >
                  <span className="you-pulse" />
                  <span className="you-core"><Navigation size={15} fill="currentColor" /></span>
                  <span className="marker-label">
                    {locationState === "locating" ? "LOCATING…" : liveLocation?.insideFestival ? "YOU · GPS LIVE" : liveLocation ? "YOU · OFF-SITE" : "YOU · TAP FOR GPS"}
                  </span>
                </button>

                {mapMode === "crew" && friends.map((friend) => (
                  <button
                    key={friend.name}
                    className="friend-marker"
                    style={{ left: `${friend.left}%`, top: `${friend.top}%`, background: friend.color }}
                    onClick={() => setSelectedFriend(friend)}
                    aria-label={`${friend.name} at ${friend.place}`}
                  >
                    {friend.initials}
                    <span>{friend.name}</span>
                  </button>
                ))}

                {mapMode === "discover" && videoPins.map((video) => (
                  <button
                    key={video.id}
                    className="video-pin"
                    style={{ left: `${video.left}%`, top: `${video.top}%`, borderColor: video.color }}
                    onClick={() => openVideo(video)}
                    aria-label={`Play video: ${video.title} at ${video.place}`}
                  >
                    <video src={video.source} autoPlay muted loop playsInline preload="metadata" />
                    <span className="video-pin-play"><Play size={12} fill="currentColor" /></span>
                    <strong>{video.place}</strong>
                  </button>
                ))}

                {activeRoute && (
                  <>
                    <svg className="route-path-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                      <polyline className="route-path-halo" points={routePath} />
                      <polyline className="route-path" points={routePath} />
                    </svg>
                    <div className="route-destination" style={{ left: `${activeRoute.left}%`, top: `${activeRoute.top}%` }}>
                      <MapPin size={18} fill="currentColor" />
                    </div>
                  </>
                )}

                {mapMode === "crew" && rally && (
                  <button
                    className="rally-marker"
                    style={{ left: "60%", top: "48%" }}
                    onClick={() => setToast("Rally: McLaren Pass arch · 5:00 PM")}
                    aria-label="Crew rally point at McLaren Pass"
                  >
                    <Users size={17} />
                    <span>RALLY · 5:00</span>
                  </button>
                )}
              </div>

              <div className={`map-live-legend ${mapMode}`}>
                {locationState === "live"
                  ? <><LocateFixed size={11} /> GPS PAIRED · {Math.round(liveLocation?.accuracy ?? 0)}M</>
                  : mapMode === "discover" ? <><Play size={11} fill="currentColor" /> 4 LIVE CLIPS · TAP TO WATCH</> : <><Users size={12} /> CREW MAP · NO VIDEO OVERLAYS</>}
              </div>

              <div className="map-controls">
                <button onClick={() => setZoom((z) => Math.min(4, z + 0.3))} aria-label="Zoom in"><ZoomIn size={18} /></button>
                <span>{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom((z) => Math.max(0.9, z - 0.3))} aria-label="Zoom out"><ZoomOut size={18} /></button>
                <button onClick={resetMap} aria-label={locationState === "live" ? "Center live location" : "Use my location"}><LocateFixed size={18} /></button>
              </div>

              {activeRoute && (
                <div className="route-summary">
                  <div className="route-summary-icon"><Navigation size={18} fill="currentColor" /></div>
                  <div><span>ROUTE ACTIVE · {activeRoute.walk}</span><strong>{activeRoute.label}</strong><small>{activeRoute.note}</small></div>
                  <button className="google-route-button" onClick={() => openGoogleRoute(activeRoute)} aria-label="Open walking route in Google Maps"><ExternalLink size={15} /><span>Google Maps</span></button>
                  <button onClick={() => setActiveRoute(null)} aria-label="End route"><X size={17} /></button>
                </div>
              )}

              <div className="essentials-row">
                <button><Droplets size={15} /> Water <strong>3m</strong></button>
                <button><Toilet size={15} /> Restroom <strong>2m</strong></button>
                <button><Route size={15} /> South Gate <strong>12m</strong></button>
              </div>
            </div>
          </div>

          <aside className={`next-panel ${sheetOpen ? "open" : "closed"}`}>
            <button className="panel-handle" onClick={() => setSheetOpen((value) => !value)} aria-label="Toggle recommendations">
              <span />
            </button>
            {mapMode === "discover" ? <>
              <div className="panel-heading">
              <div>
                <span className="eyebrow lime">RIGHT NOW</span>
                <h2>What’s next?</h2>
              </div>
              <div className="time-window"><BatteryMedium size={16} /> 62%</div>
            </div>
            <p className="panel-intro">Three good choices you can actually reach.</p>

            <div className="recommendation-stack">
              {recommendations.map((item, index) => {
                const Icon = item.icon;
                const isSaved = saved.includes(item.artist);
                return (
                  <article className={`recommendation ${index === 0 ? "featured" : ""}`} key={item.artist}>
                    <div className="rec-color" style={{ background: item.color }}><Icon size={18} /></div>
                    <div className="rec-copy">
                      <div className="rec-title-row">
                        <h3>{item.artist}</h3>
                        <span>{item.score}</span>
                      </div>
                      <p>{item.meta}</p>
                      <div className="rec-reasons"><span><Footprints size={13} /> {item.walk}</span><span>· {item.why}</span></div>
                    </div>
                    <button className={`save-button ${isSaved ? "saved" : ""}`} onClick={() => toggleSaved(item.artist)} aria-label={`${isSaved ? "Remove" : "Save"} ${item.artist}`}>
                      <Heart size={17} fill={isSaved ? "currentColor" : "none"} />
                    </button>
                    {index === 0 && (
                      <button className="route-button" onClick={() => routeToVideo(videoPins[0])}>
                        Take me there <ArrowRight size={16} />
                      </button>
                    )}
                  </article>
                );
              })}
            </div>

            <button className="schedule-link" onClick={() => setTab("you")}>
              <span><TicketCheck size={17} /> My Friday plan · {savedCount} saved</span>
              <ChevronRight size={17} />
            </button>
            </> : (
              <div className="crew-map-panel">
                <span className="eyebrow lime">PRIVATE CREW MAP</span>
                <h2>{rally ? "Rally locked in." : "Pick one clear landmark."}</h2>
                <p>{rally ? "Everyone sees the same exact map pin, landmark description, and arrival time—even if service drops." : "Video pins are hidden here so the route and your people stay readable."}</p>

                {rally ? (
                  <article className="rally-location-card">
                    <div className="rally-location-top"><span><MapPin size={17} fill="currentColor" /></span><div><strong>McLaren Pass arch</strong><small>North side · beside Cocktail Magic</small></div><b>5:00</b></div>
                    <div className="rally-steps">
                      <span><i>1</i> Leave Sutro on the east path</span>
                      <span><i>2</i> Follow signs for McLaren Pass</span>
                      <span><i>3</i> Meet under the north-side arch</span>
                    </div>
                    <button onClick={() => startRoute({ label: "Crew rally", place: "McLaren Pass arch", left: 60, top: 48, walk: "6 min walk", note: "North-side arch beside Cocktail Magic" })}><Navigation size={16} /> Start route to exact pin</button>
                    <small className="offline-note">Saved offline · pin remains visible without service</small>
                  </article>
                ) : (
                  <button className="create-rally-map" onClick={createRally}><Users size={18} /> Create rally at McLaren Pass <ArrowRight size={16} /></button>
                )}

                <div className="crew-eta-list">
                  <span className="eyebrow">CREW ETA</span>
                  {friends.map((friend) => (
                    <button key={friend.name} onClick={() => routeToFriend(friend)}>
                      <span className="mini-avatar" style={{ background: friend.color }}>{friend.initials}</span>
                      <span><strong>{friend.name}</strong><small>{friend.place}</small></span>
                      <b>{friend.name === "Maya" ? "11m" : friend.name === "Luis" ? "5m" : "8m"}</b>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>

      <section className={`view pulse-view ${tab === "pulse" ? "active" : ""}`} aria-hidden={tab !== "pulse"}>
        <div className="feed-heading">
          <div><span className="eyebrow">{feedChannel.startsWith("artist:") ? "ARTIST FAN CHANNEL" : feedChannel === "mine" ? "YOUR POSTS" : "LIVE FESTIVAL FEED"}</span><h1>{feedChannel.startsWith("artist:") ? feedChannel.replace("artist:", "") : feedChannel === "mine" ? "Your remixes." : "Right here, right now."}</h1></div>
          <div className="feed-tabs">
            <button className={feedChannel === "festival" ? "active" : ""} onClick={() => setFeedChannel("festival")}>Festival</button>
            <button className={feedChannel === "mine" ? "active" : ""} onClick={() => setFeedChannel("mine")}>Mine</button>
          </div>
        </div>
        <div className="artist-channel-strip" aria-label="Artist channels">
          <span>{festivalArtists.length ? `${festivalArtists.length} official artists` : "Artist channels"}</span>
          {(festivalArtists.length ? festivalArtists.slice(0, 18).map((artist) => artist.name) : ["Wet Leg", "Tinashe", "GloRilla", "Geese", "KI/KI"]).map((artist) => (
            <button key={artist} className={feedChannel === `artist:${artist}` ? "active" : ""} onClick={() => setFeedChannel(`artist:${artist}`)}>{artist}</button>
          ))}
          <a href="https://www.jambase.com/festival/outside-lands-2026" target="_blank" rel="nofollow noopener noreferrer">2026 lineup via JamBase ↗</a>
        </div>
        <div className="pulse-grid" aria-label="Festival video feed">
          {feedPosts.map((post) => (
            <article className="pulse-card remix-feed-card" key={post.id}>
              <video className="pulse-video" src={post.remix.videoUrl} autoPlay muted loop playsInline preload="metadata" />
              <div className="pulse-video-shade" />
              <div className="pulse-author"><span className="feed-avatar self">SK</span><div><strong>@you · {post.remix.title}</strong><small>{post.remix.clipIds.length} moments · {post.channel.startsWith("artist:") ? `${post.remix.primaryArtist} channel` : "festival feed"}</small></div><span className="posted-badge">POSTED</span></div>
              <div className="pulse-action-rail">
                <button className={likedClips.includes(post.id) ? "liked" : ""} onClick={() => toggleClipLike(post.id)}><Heart size={22} fill={likedClips.includes(post.id) ? "currentColor" : "none"} /><span>{likedClips.includes(post.id) ? "1" : "0"}</span></button>
                <button onClick={() => setToast("No comments yet—your crew is first") }><MessageCircle size={22} /><span>0</span></button>
                <button onClick={() => openShareSheet(post.remix.title)}><Share2 size={22} /><span>Share</span></button>
              </div>
              <div className="pulse-content">
                <span className="eyebrow lime">{post.channel.startsWith("artist:") ? `${post.remix.primaryArtist} FAN REMIX` : "YOUR AUTOCUT"}</span>
                <h2>{post.remix.title}</h2>
                <p className="pulse-description">{post.caption}</p>
                <div className="pulse-actions"><button onClick={() => { setViewingRemix(post.remix); setViewerClipIndex(0); }}><Eye size={17} /> Watch remix</button><button onClick={() => openShareSheet(post.remix.title)}><Share2 size={17} /> Share</button></div>
              </div>
            </article>
          ))}
          {pulseCards.filter((card) => feedChannel === "festival" || feedChannel === `artist:${card.artist}`).map((card) => (
            <article className="pulse-card" key={card.artist}>
              <video className="pulse-video" src={card.video} autoPlay muted loop playsInline preload="metadata" />
              <div className="pulse-video-shade" />
              <div className="pulse-author"><span className="feed-avatar">{card.handle.slice(1, 3).toUpperCase()}</span><div><strong>{card.handle}</strong><small>{card.time} · {card.stage}</small></div><button onClick={() => setToast(`Following ${card.handle}`)}>Follow</button></div>
              <div className="pulse-action-rail">
                <button className={likedClips.includes(card.artist) ? "liked" : ""} onClick={() => toggleClipLike(card.artist)}><Heart size={22} fill={likedClips.includes(card.artist) ? "currentColor" : "none"} /><span>{card.likes}</span></button>
                <button onClick={() => setToast(`${card.comments} people are talking about this set`)}><MessageCircle size={22} /><span>{card.comments}</span></button>
                <button onClick={() => openShareSheet(`${card.artist} at ${card.stage}`)}><Share2 size={22} /><span>Share</span></button>
                <button onClick={() => {
                  const video = videoPins.find((item) => item.place === card.stage) ?? videoPins[0];
                  setTab("map"); routeToVideo(video);
                }}><MapPin size={22} /><span>Map</span></button>
              </div>
              <div className="pulse-content">
                <span className="eyebrow lime">{card.badge}</span>
                <h2>{card.artist}</h2>
                <p className="pulse-description">{card.copy}</p>
                <button className="pulse-details" onClick={() => {
                  const video = videoPins.find((item) => item.place === card.stage) ?? videoPins[0];
                  openVideo(video);
                }}><MapPin size={15} /> View artist + location</button>
                <div className="pulse-actions">
                  <button onClick={() => toggleSaved(card.artist)}><Heart size={17} fill={saved.includes(card.artist) ? "currentColor" : "none"} /> {saved.includes(card.artist) ? "Saved" : "Save"}</button>
                  <button onClick={() => {
                    const video = videoPins.find((item) => item.place === card.stage) ?? videoPins[0];
                    setTab("map");
                    routeToVideo(video);
                  }}><Navigation size={17} /> Take me</button>
                </div>
              </div>
            </article>
          ))}
          {feedPosts.length === 0 && (feedChannel === "mine" || feedChannel.startsWith("artist:")) && (
            <div className="empty-channel">
              <Film size={34} />
              <h2>{feedChannel === "mine" ? "Nothing posted yet." : `Be first in ${feedChannel.replace("artist:", "")}’s channel.`}</h2>
              <p>Your saved remixes stay private until you choose a channel.</p>
              <button onClick={() => { setTab("you"); setRemixOpen(true); }}>Build a remix</button>
            </div>
          )}
        </div>
      </section>

      <section className={`view crew-view ${tab === "crew" ? "active" : ""}`} aria-hidden={tab !== "crew"}>
        <div className="section-heading">
          <div><span className="eyebrow">THE FOG FRIENDS · 4 PEOPLE</span><h1>Never lose the crew.</h1></div>
          <button className="invite-button" onClick={() => setToast("Invite link copied")}>Invite <Share2 size={15} /></button>
        </div>
        <div className="crew-grid">
          {friends.map((friend) => (
            <article className="crew-card" key={friend.name}>
              <div className="large-avatar" style={{ background: friend.color }}>{friend.initials}</div>
              <div><h2>{friend.name}</h2><p><MapPin size={14} /> {friend.place}</p><span>{friend.detail}</span></div>
              <button onClick={() => { setTab("map"); setMapMode("crew"); setSelectedVideo(null); setSelectedFriend(friend); }}><Navigation size={17} /></button>
            </article>
          ))}
          <article className="crew-card self-card">
            <div className="large-avatar self">SK</div>
            <div><h2>You</h2><p><MapPin size={14} /> Sutro</p><span>sharing approximate location</span></div>
            <span className="live-badge">LIVE</span>
          </article>
        </div>
        <div className="rally-card">
          <div className="rally-visual"><Compass size={36} /><span className="orbit-one" /><span className="orbit-two" /></div>
          <div><span className="eyebrow lime">ONE TAP, ONE LANDMARK</span><h2>Meet without the message storm.</h2><p>Create a visible rally point that stays available when service drops.</p></div>
          <button onClick={createRally}>{rally ? "Rally shared" : "Create rally"} <ArrowRight size={16} /></button>
        </div>
      </section>

      <section className={`view plan-view ${tab === "you" ? "active" : ""}`} aria-hidden={tab !== "you"}>
        <div className="section-heading">
          <div><span className="eyebrow">YOUR FRIDAY · 6 MOMENTS</span><h1>Your day, as it felt.</h1></div>
          <div className="plan-weather">57° <span>fog later</span></div>
        </div>
        <div className="plan-layout">
          <div className="timeline">
            {schedule.map((item) => (
              <article className={`timeline-item ${item.status === "live" ? "is-live" : ""}`} key={`${item.time}-${item.artist}`}>
                <time>{item.time}</time>
                <span className="timeline-dot" />
                <button className="moment-video" onClick={() => {
                  const video = videoPins.find((candidate) => candidate.id === item.videoId) ?? videoPins[0];
                  openVideo({ ...video, title: `${item.artist} · ${item.stage}`, detail: item.note });
                }} aria-label={`Play your ${item.artist} moment`}>
                  <video src={item.video} autoPlay muted loop playsInline preload="metadata" />
                  <span><Play size={11} fill="currentColor" /></span>
                </button>
                <div className="moment-copy"><h2>{item.artist}</h2><p><MapPin size={11} /> {item.stage}</p><small>{item.note}</small></div>
                {item.status && <span className={`status-tag ${item.status}`}>{item.status}</span>}
                <button className="moment-save" onClick={() => toggleSaved(item.artist)} aria-label={`Save ${item.artist}`}><Heart size={17} fill={saved.includes(item.artist) ? "currentColor" : "none"} /></button>
              </article>
            ))}
          </div>
          <div className="plan-side">
            <article className="remix-card">
              <div className="remix-preview">
                {schedule.slice(0, 4).map((item) => <video key={item.time} src={item.video} autoPlay muted loop playsInline preload="metadata" />)}
                <span><Film size={26} /> 0:24</span>
              </div>
              <span className="eyebrow lime">{remixCreated ? "REMIX LIVE" : "AUTOCUT READY"}</span>
              <h2>{remixCreated ? "Your Friday is saved." : "Remix your Friday."}</h2>
              <p>Save it privately first. Post or share only when you decide it is ready.</p>
              {remixCreated && myRemixes[0]
                ? <div className="remix-card-actions"><button onClick={() => { setViewingRemix(myRemixes[0]); setViewerClipIndex(0); }}><Play size={16} /> Watch saved</button><button onClick={() => setRemixOpen(true)}><Sparkles size={16} /> New remix</button></div>
                : <button onClick={() => setRemixOpen(true)}>Build day remix <Sparkles size={16} /></button>}
            </article>
            {myRemixes.length > 0 && (
              <article className="saved-remix-library">
                <div className="saved-remix-head"><div><span className="eyebrow">MY REMIXES</span><h2>Saved for you.</h2></div><b>{myRemixes.length}</b></div>
                {myRemixes.slice(0, 4).map((remix) => (
                  <div className="saved-remix-row" key={remix.id}>
                    <button className="saved-remix-thumb" onClick={() => { setViewingRemix(remix); setViewerClipIndex(0); }}><video src={remix.videoUrl} muted playsInline preload="metadata" /><Play size={13} fill="currentColor" /></button>
                    <button className="saved-remix-copy" onClick={() => { setViewingRemix(remix); setViewerClipIndex(0); }}><strong>{remix.title}</strong><small>{remix.clipIds.length} clips · {new Date(remix.createdAt).toLocaleDateString()}</small></button>
                    <button onClick={() => openShareSheet(remix.title)} aria-label={`Share ${remix.title}`}><Share2 size={15} /></button>
                  </div>
                ))}
              </article>
            )}
            <article className="afterglow-card compact">
              <span className="eyebrow lime">ARTIST CONNECTION</span>
              <p>You were there</p>
              <h2>Wet Leg<br />at Lands End</h2>
              <p className="afterglow-copy">Bundle fan perspectives into one remix and send it to the artist’s channel.</p>
              <button onClick={() => { setFeedChannel("artist:Wet Leg"); setTab("pulse"); }}>Open Wet Leg channel <Send size={16} /></button>
            </article>
          </div>
        </div>
      </section>

      <nav className="bottom-nav" aria-label="Primary navigation">
        <button className={tab === "map" ? "active" : ""} onClick={() => setTab("map")}><MapIcon size={20} /><span>Map</span></button>
        <button className={tab === "pulse" ? "active" : ""} onClick={() => setTab("pulse")}><Music2 size={20} /><span>Pulse</span></button>
        <button className={tab === "crew" ? "active" : ""} onClick={() => setTab("crew")}><Users size={20} /><span>Crew</span><i>3</i></button>
        <button className={tab === "you" ? "active" : ""} onClick={() => setTab("you")}><TicketCheck size={20} /><span>Your day</span></button>
      </nav>

      {selectedFriend && (
        <div className="friend-popover" role="dialog" aria-label={`${selectedFriend.name} location`}>
          <button className="popover-close" onClick={() => setSelectedFriend(null)} aria-label="Close"><X size={17} /></button>
          <div className="large-avatar" style={{ background: selectedFriend.color }}>{selectedFriend.initials}</div>
          <div><span className="eyebrow">CREW LOCATION</span><h2>{selectedFriend.name} is at {selectedFriend.place}</h2><p>{selectedFriend.detail}</p></div>
          <div className="popover-actions">
            <button onClick={() => routeToFriend(selectedFriend)}><Navigation size={16} /> Route to {selectedFriend.name}</button>
            <button onClick={() => meetHalfway(selectedFriend)}><Users size={16} /> Meet halfway</button>
          </div>
        </div>
      )}

      {searchOpen && (
        <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Find anything">
          <button className="search-backdrop" onClick={() => setSearchOpen(false)} aria-label="Close search" />
          <section className="search-panel">
            <div className="search-input-row">
              <Search size={21} />
              <input autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Artist, friend, stage, video, water…" aria-label="Search the festival" />
              <button onClick={() => setSearchOpen(false)} aria-label="Close"><X size={19} /></button>
            </div>
            <div className="search-context"><span>{searchQuery ? `${searchItems.length} matches` : "Nearby and useful"}</span><span>Search includes live video</span></div>
            <div className="search-results">
              {searchItems.map((item) => (
                <button key={item.id} onClick={() => selectSearchItem(item)}>
                  <span className={`search-result-icon ${item.kind}`}>
                    {item.kind === "friend" ? <Users size={17} /> : item.kind === "video" ? <Play size={17} fill="currentColor" /> : item.kind === "artist" ? <Music2 size={17} /> : <MapPin size={17} />}
                  </span>
                  <span><strong>{item.label}</strong><small>{item.meta}</small></span>
                  <ChevronRight size={17} />
                </button>
              ))}
              {searchItems.length === 0 && <div className="search-empty"><Search size={26} /><strong>Nothing here yet</strong><span>Try an artist, crew member, stage, or essential.</span></div>}
            </div>
          </section>
        </div>
      )}

      {selectedVideo && !videoMinimized && (
        <div className="video-dock" style={{ transform: `translate(${videoPosition.x}px, ${videoPosition.y}px)` }} role="dialog" aria-label={`${selectedVideo.title} video`}>
          <article className="video-story">
            <video src={selectedVideo.source} autoPlay muted loop playsInline controls />
            <div className="video-story-gradient" />
            <div
              className="video-drag-handle"
              onPointerDown={handleVideoDragStart}
              onPointerMove={handleVideoDragMove}
              onPointerUp={handleVideoDragEnd}
              onPointerCancel={handleVideoDragEnd}
            >
              <GripHorizontal size={17} /><span>DRAG VIDEO</span>
              <div>
                <button onPointerDown={(event) => event.stopPropagation()} onClick={() => setVideoMinimized(true)} aria-label="Minimize video"><Minus size={18} /></button>
                <button onPointerDown={(event) => event.stopPropagation()} onClick={() => setSelectedVideo(null)} aria-label="Close video"><X size={18} /></button>
              </div>
            </div>
            <div className="video-story-top"><span>LIVE NEAR YOU</span><span>{selectedVideo.walk} away</span></div>
            <div className="video-story-copy">
              <span className="eyebrow lime">{selectedVideo.place}</span>
              <h2>{selectedVideo.title}</h2>
              <p>{selectedVideo.detail}</p>
              <button onClick={() => routeToVideo(selectedVideo)}><Navigation size={18} fill="currentColor" /> Take me to this exact spot <ArrowRight size={18} /></button>
            </div>
          </article>
        </div>
      )}

      {selectedVideo && videoMinimized && (
        <div className="video-bubble">
          <button className="video-bubble-open" onClick={() => setVideoMinimized(false)} aria-label={`Restore ${selectedVideo.title} video`}>
            <video src={selectedVideo.source} autoPlay muted loop playsInline preload="metadata" />
            <span><Play size={14} fill="currentColor" /></span>
          </button>
          <button className="video-bubble-close" onClick={() => setSelectedVideo(null)} aria-label="Close minimized video"><X size={13} /></button>
        </div>
      )}

      {remixOpen && (
        <div className="remix-overlay" role="dialog" aria-modal="true" aria-label="Build your day remix">
          <button className="search-backdrop" onClick={() => setRemixOpen(false)} aria-label="Close remix builder" />
          <section className="remix-builder">
            <div className="remix-builder-head"><div><span className="eyebrow">YOUR FRIDAY AUTOCUT</span><h2>Choose the moments.</h2></div><button onClick={() => setRemixOpen(false)} aria-label="Close"><X size={20} /></button></div>
            <p>FindMe keeps the time, artist, and place attached—so the finished remix tells a real story.</p>
            <div className="remix-strip">
              {schedule.map((item) => {
                const id = `${item.time}-${item.artist}`;
                const included = remixClips.includes(id);
                return (
                  <button className={included ? "included" : ""} key={id} onClick={() => toggleRemixClip(id)} aria-pressed={included}>
                    <video src={item.video} muted playsInline preload="metadata" />
                    <span>{included ? "✓" : "+"}</span>
                    <strong>{item.artist}</strong><small>{item.time} · {item.stage}</small>
                  </button>
                );
              })}
            </div>
            <div className="remix-summary"><Film size={19} /><span><strong>{remixClips.length} clips · {remixClips.length * 6}s</strong><small>Auto-cut with place cards and artist credits</small></span></div>
            <div className="remix-actions">
              <button disabled={backendBusy} onClick={saveRemix}><Save size={17} /> {backendBusy ? "Saving…" : "Save to My Remixes"}</button>
              <button disabled={backendBusy} onClick={() => publishRemix("crowd")}><Film size={17} /> Post to festival feed</button>
              <button disabled={backendBusy} onClick={() => publishRemix("artist")}><Send size={17} /> Send to artist channel</button>
              <button onClick={() => openShareSheet("My Friday remix")}><Share2 size={17} /> Share link</button>
            </div>
          </section>
        </div>
      )}

      {viewingRemix && (
        <div className="remix-overlay remix-viewer-overlay" role="dialog" aria-modal="true" aria-label={`Watch ${viewingRemix.title}`}>
          <button className="search-backdrop" onClick={() => setViewingRemix(null)} aria-label="Close remix player" />
          <section className="remix-viewer">
            <div className="remix-viewer-video">
              <video
                key={`${viewingRemix.id}-${viewerClipIndex}`}
                src={viewerMoments[viewerClipIndex]?.video ?? viewingRemix.videoUrl}
                autoPlay
                muted
                controls
                playsInline
                onTimeUpdate={(event) => {
                  if (event.currentTarget.currentTime >= 6 && viewerMoments.length > 1) {
                    setViewerClipIndex((current) => (current + 1) % viewerMoments.length);
                  }
                }}
                onEnded={() => viewerMoments.length > 1 && setViewerClipIndex((current) => (current + 1) % viewerMoments.length)}
              />
              <div className="remix-viewer-label"><span>{viewerMoments[viewerClipIndex]?.time ?? "FRI"}</span><strong>{viewerMoments[viewerClipIndex]?.artist ?? viewingRemix.primaryArtist}</strong><small>{viewerMoments[viewerClipIndex]?.stage ?? "Outside Lands"}</small></div>
            </div>
            <div className="remix-viewer-copy">
              <button className="viewer-close" onClick={() => setViewingRemix(null)} aria-label="Close remix"><X size={19} /></button>
              <span className="eyebrow lime">SAVED REMIX · PRIVATE UNTIL YOU POST</span>
              <h2>{viewingRemix.title}</h2>
              <p>{viewingRemix.dayLabel} · {viewingRemix.clipIds.length} moments</p>
              <div className="viewer-timeline">
                {viewerMoments.map((moment, index) => (
                  <button className={index === viewerClipIndex ? "active" : ""} key={`${moment.time}-${moment.artist}`} onClick={() => setViewerClipIndex(index)}><span /><strong>{moment.artist}</strong><small>{moment.time}</small></button>
                ))}
              </div>
              <div className="viewer-actions"><button onClick={() => openShareSheet(viewingRemix.title)}><Share2 size={16} /> Share</button><button onClick={() => { publishRemix("crowd", viewingRemix); setViewingRemix(null); }}><Film size={16} /> Post to festival</button></div>
            </div>
          </section>
        </div>
      )}

      {toast && <div className="toast" role="status"><Sparkles size={16} /> {toast}</div>}
    </main>
  );
}
