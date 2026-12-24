import { useEffect, useState } from "react";
import Booking from "./Booking";

type TicketType = { id: string; price: number; capacity: number; sold: number };
export type EventItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  venue: string;
  startsAt: string;
  imageUrl: string | null;
  ticketTypes: TicketType[];
};

const API = (import.meta.env.VITE_API_URL || "http://localhost:4000");

export default function App() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<EventItem | null>(null);

  useEffect(() => {
    fetch(`${API}/events`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        setEvents(data);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  const categories = ["All", ...new Set(events.map((e) => e.category))];
  const shown = events.filter(
    (e) =>
      (category === "All" || e.category === category) &&
      `${e.title} ${e.venue}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <nav>
        <span className="logo">Eventra</span>
        <a href="#events">Browse events</a>
      </nav>

      <header>
        <h1>
          Your next great <span>experience</span> starts here
        </h1>
        <p>Discover events, book in seconds and walk in with your ticket.</p>
        <input
          placeholder="Search events or venues..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </header>

      <main id="events">
        <div className="chips">
          {categories.map((c) => (
            <button key={c} className={c === category ? "active" : ""} onClick={() => setCategory(c)}>
              {c}
            </button>
          ))}
        </div>

        {status === "loading" && <p className="note">Loading events...</p>}
        {status === "error" && <p className="note">Could not reach the server.</p>}
        {status === "ready" && shown.length === 0 && <p className="note">No events yet.</p>}

        <div className="grid">
          {shown.map((e) => {
            const left = e.ticketTypes.reduce((n, t) => n + t.capacity - t.sold, 0);
            const from = Math.min(...e.ticketTypes.map((t) => t.price)) / 100;
            return (
              <article key={e.id} onClick={() => setSelected(e)}>
                <div
                  className="cover"
                  style={e.imageUrl ? { backgroundImage: `url(${e.imageUrl})` } : undefined}
                >
                  <span>{e.category}</span>
                </div>
                <div className="body">
                  <small>
                    {new Date(e.startsAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
                  </small>
                  <h3>{e.title}</h3>
                  <p>{e.venue}</p>
                  <div className="row">
                    <strong>{from === 0 ? "Free" : `From ₦${from.toLocaleString()}`}</strong>
                    <small>{left > 0 ? `${left} seats left` : "Sold out"}</small>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>

      {selected && <Booking event={selected} onClose={() => window.location.reload()} />}
    </>
  );
}