import { useState } from "react";
import type { FormEvent } from "react";

export default function CreateEvent() {
  const token = localStorage.getItem("orgToken");
  const [message, setMessage] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const res = await fetch((import.meta.env.VITE_API_URL || "http://localhost:4000") + "/events", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: f.title,
        description: f.description,
        category: f.category,
        venue: f.venue,
        startsAt: new Date(f.date).toISOString(),
        imageUrl: f.image || undefined,
        ticketTypes: [{ name: "Regular", price: Number(f.price) * 100, capacity: Number(f.seats) }],
      }),
    });
    const data = await res.json();
    setMessage(res.ok ? "✅ Event published!" : data.error);
    if (res.ok) form.reset();
  }

  return (
    <div className="dash">
      <a className="link" href="/organizer">← Back to dashboard</a>
      {!token ? (
        <p>Please log in on the dashboard first.</p>
      ) : (
        <form className="modal" onSubmit={submit}>
          <h2>Create event</h2>
          <input name="title" placeholder="Event title" required minLength={3} />
          <input name="description" placeholder="Description (10+ characters)" required minLength={10} />
          <input name="category" placeholder="Category e.g. Tech" required minLength={2} />
          <input name="venue" placeholder="Venue" required minLength={2} />
          <input name="date" type="datetime-local" required />
          <input name="price" type="number" min={0} step={1} placeholder="Price in ₦ (0 = free)" required />
          <input name="seats" type="number" min={1} step={1} placeholder="Number of seats" required />
          <input name="image" type="url" placeholder="Image link (optional)" />
          <button className="primary">Publish event</button>
          {message && <p>{message}</p>}
        </form>
      )}
    </div>
  );
}
