export default function HomePage() {
  return (
    <main className="flex h-screen items-center justify-center">
      <div className="rounded-lg border border-white/10 bg-white/5 p-10 text-center text-white">
        <p className="text-lg font-semibold">Welcome to Foundation Admin</p>
        <p className="mt-2 text-sm text-white/70">
          The dashboard will be available after authentication setup.
        </p>
      </div>
    </main>
  );
}
