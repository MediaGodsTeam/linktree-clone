import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Placeholder content — edit these to match your real profile
// (title/subtitle/targetUrl for each button), or build a small admin UI
// later that writes to the same tables.
async function main() {
  const account = await prisma.account.upsert({
    where: { email: "andy@example.com" },
    update: {},
    create: {
      email: "andy@example.com",
      name: "Andy Azar"
    }
  });

  const profile = await prisma.profile.upsert({
    where: { slug: "andyazar" },
    update: {},
    create: {
      slug: "andyazar",
      accountId: account.id,
      displayName: "Andy Azar",
      bio: "Замените на своё описание",
      theme: {
        background: "#F7F7F3",
        accent: "#2B3A67",
        textColor: "#14140F",
        buttonStyle: "outline"
      },
      links: {
        create: [
          { title: "Telegram-канал", subtitle: "Новости и разборы", targetUrl: "https://t.me/example", position: 0 },
          { title: "Instagram", subtitle: "Личный аккаунт", targetUrl: "https://instagram.com/example", position: 1 },
          { title: "Сайт", subtitle: "andyazar.com", targetUrl: "https://example.com", position: 2 },
          { title: "WhatsApp", subtitle: "Написать напрямую", targetUrl: "https://wa.me/00000000000", position: 3 }
        ]
      }
    }
  });

  console.log(`Seeded profile: /${profile.slug} (account ${account.email})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
