"use client";
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui",
          textAlign: "center",
          padding: "12vh 1rem",
          color: "#301e29",
        }}
      >
        <h1>ConnectWithLove</h1>
        <p>We couldn’t reach the store. Please try again in a moment.</p>
        <button onClick={reset}>Try again</button>
      </body>
    </html>
  );
}
