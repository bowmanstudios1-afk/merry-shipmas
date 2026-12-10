export default function Home() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        padding: "1.5rem",
        textAlign: "center",
      }}
    >
      <h1 style={{ fontSize: "clamp(1.75rem, 6vw, 3rem)", margin: 0 }}>
        Cold-call an AI. Get roasted. Get better.
      </h1>
      <p style={{ margin: 0, fontSize: "1.125rem" }}>Opening Sat 12 Dec.</p>
      <p style={{ margin: 0, fontSize: "0.95rem", opacity: 0.75 }}>
        You are talking to an AI. This is practice.
      </p>
    </main>
  );
}
