const fs = require("fs");
const url = '(import.meta.env.VITE_API_URL || "http://localhost:4000")';

function edit(file, from, to) {
  const text = fs.readFileSync(file, "utf8");
  if (text.includes(to)) return console.log("Already done:", file);
  if (!text.includes(from)) return console.log("NOT FOUND in", file);
  fs.writeFileSync(file, text.replace(from, to));
  console.log("Updated:", file);
}

for (const name of ["App", "Booking", "Dashboard"]) {
  edit(`client/src/${name}.tsx`, 'const API = "http://localhost:4000";', `const API = ${url};`);
}
edit("client/src/CreateEvent.tsx", '"http://localhost:4000/events"', `${url} + "/events"`);
edit("server/src/index.ts", "app.listen(4000,", "app.listen(Number(process.env.PORT) || 4000,");

const pkg = JSON.parse(fs.readFileSync("server/package.json", "utf8"));
pkg.scripts.start = "tsx src/index.ts";
fs.writeFileSync("server/package.json", JSON.stringify(pkg, null, 2));

fs.writeFileSync("client/vercel.json", JSON.stringify({ rewrites: [{ source: "/(.*)", destination: "/index.html" }] }, null, 2));
fs.writeFileSync(".gitignore", "node_modules\n.env\ndist\n");
console.log("Finished");