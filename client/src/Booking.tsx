import { useState } from "react";
import type { FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { EventItem } from "./App";

const API = (import.meta.env.VITE_API_URL || "http://localhost:4000");
type Order = { status: string; total: number; tickets: { id: string; code: string }[] };

export default function Booking({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [isNew, setIsNew] = useState(true);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [quantity, setQuantity] = useState(1);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const type = event.ticketTypes[0];

  async function post(path: string, body: object) {
    const res = await fetch(API + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    if (res.status === 401 && path === "/bookings") {
      localStorage.removeItem("token");
      setToken(null);
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
    setBusy(false);
  }

  const signIn = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      const data = await post(isNew ? "/auth/register" : "/auth/login", form);
      localStorage.setItem("token", data.token);
      setToken(data.token);
    });
  };

  const book = () => run(async () => setOrder(await post("/bookings", { ticketTypeId: type.id, quantity })));

  return (
    <div className="overlay">
      <div className="modal">
        <button className="close" onClick={onClose}>✕</button>
        <h2>{event.title}</h2>
        <p>{event.venue}</p>

        {order ? (
          order.status === "PAID" ? (
            <>
              <p>🎉 You're in! Show this at the entrance.</p>
              {order.tickets.map((t) => (
                <div className="qr" key={t.id}>
                  <QRCodeSVG value={t.code} size={160} />
                </div>
              ))}
            </>
          ) : (
            <p>Seats reserved. Payment of ₦{(order.total / 100).toLocaleString()} is pending.</p>
          )
        ) : !token ? (
          <form onSubmit={signIn}>
            {isNew && (
              <input placeholder="Full name" required minLength={2} value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            )}
            <input type="email" placeholder="Email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input type="password" placeholder="Password (8+ characters)" required minLength={8} value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button className="primary" disabled={busy}>{isNew ? "Create account" : "Log in"}</button>
            <button type="button" className="link" onClick={() => setIsNew(!isNew)}>
              {isNew ? "I already have an account" : "Create a new account"}
            </button>
          </form>
        ) : (
          <>
            <label>
              Tickets:{" "}
              <select value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>
                {[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <h3>{type.price === 0 ? "Free" : `₦${((type.price * quantity) / 100).toLocaleString()}`}</h3>
            <button className="primary" disabled={busy} onClick={book}>
              {busy ? "Booking..." : "Book now"}
            </button>
          </>
        )}
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}