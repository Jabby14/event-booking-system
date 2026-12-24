import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const events = [
  ["Tech Summit 2027", "Tech", "Main Auditorium, Ibadan", "2027-02-12T10:00:00+01:00", 5000, 300, "photo-1540575467063-178a50c2df87"],
  ["Afrobeats Night Live", "Music", "City Arena, Lagos", "2027-02-20T19:00:00+01:00", 10000, 500, "photo-1470229722913-7c0e2dbbafd3"],
  ["Startup Pitch Day", "Business", "Innovation Hub, Ibadan", "2027-03-05T09:00:00+01:00", 0, 100, "photo-1556761175-5973dc0f32e7"],
  ["Campus Sports Festival", "Sports", "University Sports Complex", "2027-03-19T08:00:00+01:00", 1000, 400, "photo-1461896836934-ffe607ba8211"],
  ["Food and Culture Fair", "Lifestyle", "Central Park, Abuja", "2027-04-02T12:00:00+01:00", 2500, 250, "photo-1555939594-58d7cb561ad1"],
  ["Design Masterclass", "Tech", "Online", "2027-04-16T14:00:00+01:00", 3000, 80, "photo-1531403009284-440f080d1e12"],
] as const;

async function main() {
  const organizer = await prisma.user.upsert({
    where: { email: "organizer@eventra.test" },
    update: {},
    create: {
      name: "Demo Organizer",
      email: "organizer@eventra.test",
      passwordHash: await bcrypt.hash("DemoPass123!", 10),
      role: "ORGANIZER",
    },
  });

  if ((await prisma.event.count()) > 0) return console.log("Events already exist");

  for (const [title, category, venue, date, naira, capacity, photo] of events) {
    await prisma.event.create({
      data: {
        title,
        category,
        venue,
        description: `Join us for ${title}. Book your seat early.`,
        startsAt: new Date(date),
        imageUrl: `https://images.unsplash.com/${photo}?w=800`,
        published: true,
        organizerId: organizer.id,
        ticketTypes: { create: { name: "Regular", price: naira * 100, capacity } },
      },
    });
  }
  console.log("Sample events added");
}

main().finally(() => prisma.$disconnect());