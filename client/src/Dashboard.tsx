import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";

const API = (import.meta.env.VITE_API_URL || "http://localhost:4000");
type Stat = { id: string; title: string; sold: number; capacity: number; checkedIn: number; revenue: number };

export default function Dashboard() {
  const [token, setToken] = useState(localStorage.getItem("orgToken"));
  const [email, setEmail] = useState("organizer@eventra.test");
  const [password, setPassword] = useState("");
  const [stats, setStats] = useState<Stat[]>([]);
  const [message, setMessage] = useState("");
  const lastCode = useRef("");

  const call = useCallback(
    async (path: string, body?: object) => {
      const res = await fetch(API + path, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    [token]
  );

  const load = useCallback(() => {
    call("/dashboard").then(setStats).catch((e) => setMessage(e.message));
  }, [call]);

  useEffect(() => {
    if (!token) return;
    load();
    const timer = setInterval(load, 5000);
    const scanner = new Html5QrcodeScanner("reader", { fps: 10, qrbox: 220 }, false);
    scanner.render(
      (code) => {
        if (code === lastCode.current) return;
        lastCode.current = code;
        setTimeout(() => (lastCode.current = ""), 4000);
        call("/checkin", { code })
          .then((d) => setMessage(d.message))
          .catch((e) => setMessage(e.message))
          .finally(load);
      },
      () => {}
    );
    return () => {
      clearInterval(timer);
      scanner.clear().catch(() => {});
    };
  }, [token, call, load]);

  const login = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const data = await call("/auth/login", { email, password });
      localStorage.setItem("orgToken", data.token);
      setMessage("");
      setToken(data.token);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Login failed");
    }
  };

  const total = (key: "sold" | "checkedIn" | "revenue") => stats.reduce((n, s) => n + s[key], 0);

  const download = () => {
    const rows = [["Event", "Sold", "Capacity", "Checked in", "Revenue"],
      ...stats.map((s) => [s.title, s.sold, s.capacity, s.checkedIn, s.revenue])];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }));
    link.download = "event-report.csv";
    link.click();
  };

  if (!token)
    return (
      <div className="dash">
        <form className="modal" onSubmit={login}>
          <h2>Organizer login</h2>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className="primary">Log in</button>
          {message && <p className="error">{message}</p>}
        </form>
      </div>
    );

  return (
    <div className="dash">
      <h2>Organizer dashboard</h2>
      <div className="stats">
        <div><small>Tickets sold</small><h2>{total("sold")}</h2></div>
        <div><small>Checked in</small><h2>{total("checkedIn")}</h2></div>
        <div><small>Revenue</small><h2>₦{total("revenue").toLocaleString()}</h2></div>
      </div>

      <h3>Scan tickets</h3>
      <div id="reader" />
      {message && <h3>{message}</h3>}

      <table>
        <thead><tr><th>Event</th><th>Sold</th><th>Checked in</th><th>Revenue</th></tr></thead>
        <tbody>
          {stats.map((s) => (
            <tr key={s.id}>
              <td>{s.title}</td><td>{s.sold}/{s.capacity}</td><td>{s.checkedIn}</td><td>₦{s.revenue.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="primary" onClick={download}>Download report (CSV)</button>
    </div>
  );
}
