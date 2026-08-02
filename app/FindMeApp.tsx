"use client";

import {
  ArrowRight,
  BatteryMedium,
  Bell,
  ChevronRight,
  Compass,
  Droplets,
  Footprints,
  Heart,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Music2,
  Navigation,
  Play,
  Radio,
  Route,
  Search,
  Share2,
  Sparkles,
  Star,
  TicketCheck,
  Toilet,
  Users,
  Volume2,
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
};

const userPosition = { left: 42, top: 37 };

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
  },
  {
    artist: "GloRilla",
    time: "5:15 PM",
    stage: "Lands End",
    copy: "High-energy Memphis rap on the biggest field in the park.",
    video: "/videos/outdoor-audience.mp4",
    badge: "For you",
  },
  {
    artist: "Geese",
    time: "5:50 PM",
    stage: "Sutro",
    copy: "Restless art-rock in a meadow made for accidental discovery.",
    video: "/videos/festival-crowd.mp4",
    badge: "Hidden gem",
  },
];

const schedule = [
  { time: "3:55", artist: "Wet Leg", stage: "Lands End", status: "just ended" },
  { time: "4:45", artist: "Luke Alessi", stage: "Duboce Triangle", status: "live" },
  { time: "5:10", artist: "Tinashe", stage: "Twin Peaks", status: "saved" },
  { time: "5:15", artist: "GloRilla", stage: "Lands End", status: "match" },
  { time: "5:25", artist: "KI/KI", stage: "SOMA", status: "" },
  { time: "5:50", artist: "Geese", stage: "Sutro", status: "nearby" },
];

export function FindMeApp() {
  const [tab, setTab] = useState<Tab>("map");
  const [sharing, setSharing] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<VideoPin | null>(null);
  const [activeRoute, setActiveRoute] = useState<RouteTarget | null>(null);
  const [rally, setRally] = useState(false);
  const [saved, setSaved] = useState<string[]>(["Tinashe"]);
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState("");
  const dragStart = useRef<{ pointerX: number; pointerY: number; panX: number; panY: number } | null>(null);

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
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const savedCount = useMemo(() => saved.length, [saved]);

  function toggleSaved(artist: string) {
    setSaved((current) =>
      current.includes(artist)
        ? current.filter((item) => item !== artist)
        : [...current, artist],
    );
  }

  function createRally() {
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
    setActiveRoute(target);
    setSelectedFriend(null);
    setSelectedVideo(null);
    setZoom((current) => Math.max(current, 1.45));
    setToast(`Route ready · ${target.walk} to ${target.place}`);
  }

  function routeToFriend(friend: Friend) {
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
    startRoute({
      label: video.title,
      place: video.place,
      left: video.left,
      top: video.top,
      walk: `${video.walk} walk`,
      note: "Routing to the exact place shown in this clip",
    });
  }

  function routeLineStyle(target: RouteTarget) {
    const deltaX = target.left - userPosition.left;
    const deltaY = target.top - userPosition.top;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);
    return {
      left: `${userPosition.left}%`,
      top: `${userPosition.top}%`,
      width: `${distance}%`,
      transform: `rotate(${angle}deg)`,
    };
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
    setToast("Map recentered on you");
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
                <span className="eyebrow">FRIDAY · 4:42 PM</span>
                <h1>Your festival, in motion.</h1>
              </div>
              <button className="search-button" aria-label="Search places and artists">
                <Search size={18} /> <span>Find anything</span>
              </button>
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
                  className="you-marker"
                  style={{ left: "42%", top: "37%" }}
                  onClick={() => setToast("You’re near Sutro · location updated now")}
                  aria-label="Your location near Sutro"
                >
                  <span className="you-pulse" />
                  <span className="you-core"><Navigation size={15} fill="currentColor" /></span>
                  <span className="marker-label">YOU · SUTRO</span>
                </button>

                {friends.map((friend) => (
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

                {videoPins.map((video) => (
                  <button
                    key={video.id}
                    className="video-pin"
                    style={{ left: `${video.left}%`, top: `${video.top}%`, borderColor: video.color }}
                    onClick={() => setSelectedVideo(video)}
                    aria-label={`Play video: ${video.title} at ${video.place}`}
                  >
                    <video src={video.source} autoPlay muted loop playsInline preload="metadata" />
                    <span className="video-pin-play"><Play size={12} fill="currentColor" /></span>
                    <strong>{video.place}</strong>
                  </button>
                ))}

                {activeRoute && (
                  <>
                    <div className="route-line" style={routeLineStyle(activeRoute)}><span /></div>
                    <div className="route-destination" style={{ left: `${activeRoute.left}%`, top: `${activeRoute.top}%` }}>
                      <MapPin size={18} fill="currentColor" />
                    </div>
                  </>
                )}

                {rally && (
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

              <div className="map-live-legend"><Play size={11} fill="currentColor" /> 4 LIVE CLIPS · TAP TO WATCH</div>

              <div className="map-controls">
                <button onClick={() => setZoom((z) => Math.min(4, z + 0.3))} aria-label="Zoom in"><ZoomIn size={18} /></button>
                <span>{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom((z) => Math.max(0.9, z - 0.3))} aria-label="Zoom out"><ZoomOut size={18} /></button>
                <button onClick={resetMap} aria-label="Center location"><LocateFixed size={18} /></button>
              </div>

              {activeRoute && (
                <div className="route-summary">
                  <div className="route-summary-icon"><Navigation size={18} fill="currentColor" /></div>
                  <div><span>ROUTE ACTIVE · {activeRoute.walk}</span><strong>{activeRoute.label}</strong><small>{activeRoute.note}</small></div>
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
                      <button className="route-button" onClick={createRally}>
                        Rally & go <ArrowRight size={16} />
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
          </aside>
        </div>
      </section>

      <section className={`view pulse-view ${tab === "pulse" ? "active" : ""}`} aria-hidden={tab !== "pulse"}>
        <div className="section-heading">
          <div><span className="eyebrow">DISCOVER NEARBY</span><h1>Feel the next set.</h1></div>
          <button className="icon-button" aria-label="Sound settings"><Volume2 size={19} /></button>
        </div>
        <div className="pulse-grid">
          {pulseCards.map((card) => (
            <article className="pulse-card" key={card.artist}>
              <video className="pulse-video" src={card.video} autoPlay muted loop playsInline preload="metadata" />
              <div className="pulse-video-shade" />
              <div className="pulse-topline"><span>{card.badge}</span><button aria-label={`Share ${card.artist}`}><Share2 size={18} /></button></div>
              <div className="sound-orbit"><Music2 size={28} /><span /><span /></div>
              <div className="pulse-content">
                <p>{card.time} · {card.stage}</p>
                <h2>{card.artist}</h2>
                <div className="waveform" aria-hidden="true">▂▄▆▃▇▅▂▆▃▅▇▄▂▅</div>
                <p className="pulse-description">{card.copy}</p>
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
              <button onClick={() => { setTab("map"); setSelectedFriend(friend); }}><Navigation size={17} /></button>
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
          <div><span className="eyebrow">YOUR FRIDAY</span><h1>Make room for magic.</h1></div>
          <div className="plan-weather">57° <span>fog later</span></div>
        </div>
        <div className="plan-layout">
          <div className="timeline">
            {schedule.map((item) => (
              <article className={`timeline-item ${item.status === "live" ? "is-live" : ""}`} key={`${item.time}-${item.artist}`}>
                <time>{item.time}</time>
                <span className="timeline-dot" />
                <div><h2>{item.artist}</h2><p>{item.stage}</p></div>
                {item.status && <span className={`status-tag ${item.status}`}>{item.status}</span>}
                <button onClick={() => toggleSaved(item.artist)} aria-label={`Save ${item.artist}`}><Heart size={17} fill={saved.includes(item.artist) ? "currentColor" : "none"} /></button>
              </article>
            ))}
          </div>
          <article className="afterglow-card">
            <span className="eyebrow lime">AFTERGLOW UNLOCKED</span>
            <div className="stamp"><span>OL</span><strong>2026</strong></div>
            <p>You were there</p>
            <h2>Wet Leg<br />at Lands End</h2>
            <p className="afterglow-copy">Save the memory, follow their next show, and hear a note from the artist.</p>
            <button onClick={() => setToast("Wet Leg Afterglow saved to your passport")}>Open your drop <Sparkles size={16} /></button>
          </article>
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

      {selectedVideo && (
        <div className="video-modal" role="dialog" aria-modal="true" aria-label={`${selectedVideo.title} video`}>
          <div className="video-modal-backdrop" onClick={() => setSelectedVideo(null)} />
          <article className="video-story">
            <video src={selectedVideo.source} autoPlay muted loop playsInline controls />
            <div className="video-story-gradient" />
            <button className="video-close" onClick={() => setSelectedVideo(null)} aria-label="Close video"><X size={20} /></button>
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

      {toast && <div className="toast" role="status"><Sparkles size={16} /> {toast}</div>}
    </main>
  );
}
