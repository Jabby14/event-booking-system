import { createRoot } from "react-dom/client";
import App from "./App";
import Dashboard from "./Dashboard";
import CreateEvent from "./CreateEvent";
import "./index.css";

const page =
  location.pathname === "/create" ? <CreateEvent /> :
  location.pathname === "/organizer" ? (
    <>
      <Dashboard />
      <a className="primary fab" href="/create">+ New event</a>
    </>
  ) : <App />;

createRoot(document.getElementById("root")!).render(page);