export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="font-mono text-[11px] uppercase tracking-wider opacity-50">
        Link in bio
      </div>
      <h1 className="mt-2 max-w-md font-display text-[32px] leading-tight">
        Один шаблон. Глубокая аналитика каждого перехода.
      </h1>
      <p className="mt-3 max-w-sm text-[14px] opacity-70">
        Опубликуйте страницу вида <code>/andyazar</code>, разошлите её по соцсетям —
        и смотрите, кто пришёл, откуда и куда перешёл дальше, в{" "}
        <a href="/dashboard" className="text-signal underline underline-offset-2">
          дашборде
        </a>
        .
      </p>
    </main>
  );
}
