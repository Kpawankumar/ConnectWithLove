"use client";
import { useRouter } from "next/navigation";
import { updateSaved } from "@/components/Market";
import { useState } from "react";
import { api, explain } from "@/lib/api";
const titles = {
  login: "Sign in",
  register: "Create account",
  verify: "Verify email",
  forgot: "Forgot password",
  reset: "Reset password",
};
export default function Auth() {
  const router = useRouter();
  const [op, change] = useState<keyof typeof titles>("login"),
    [email, address] = useState(""),
    [tip, show] = useState(""),
    [pending, busy] = useState(false);
  function move(next: keyof typeof titles) {
    change(next);
    show("");
  }
  return (
    <div className="wrap">
      <div className="record stack authbox">
        <small>ConnectWithLove</small>
        <h1>{titles[op]}</h1>
        <form
          key={op}
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            busy(true);
            try {
              const body = Object.fromEntries(new FormData(e.currentTarget));
              const result = await api<{ localCode?: string }>(op, body);
              if (op === "register" || op === "forgot") {
                change(op === "register" ? "verify" : "reset");
                show(
                  result.localCode
                    ? "Local demo email · code " + result.localCode
                    : "Check your inbox for a one-time code.",
                );
              } else {
                updateSaved([]);
                router.replace("/account");
              }
            } catch (e) {
              show(explain(e));
            } finally {
              busy(false);
            }
          }}
        >
          <label>
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => address(e.target.value)}
              required
            />
          </label>
          {(op === "reset" || op === "verify") && (
            <label>
              Email code
              <input
                name="code"
                autoComplete="one-time-code"
                inputMode="numeric"
                required
              />
            </label>
          )}
          {op !== "verify" && op !== "forgot" && (
            <label>
              {op === "reset" ? "New password" : "Password"} · 10+ characters
              <input
                type="password"
                autoComplete={
                  op === "login" ? "current-password" : "new-password"
                }
                name="pass"
                required
                minLength={10}
                maxLength={128}
              />
            </label>
          )}
          <p role="status">{tip}</p>
          <button className="btn" disabled={pending}>
            {titles[op]}
          </button>
        </form>
        <button onClick={() => move(op === "login" ? "register" : "login")}>
          {op === "login" ? "Create account" : "Sign in"}
        </button>
        {op === "login" && (
          <button onClick={() => move("forgot")}>Forgot password?</button>
        )}
      </div>
    </div>
  );
}
