"use client";
import { Input } from "./ui/input";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { api, explain } from "@/lib/api";
const schema = z.object({
  name: z.string().trim().min(1, "Please enter a name.").max(40),
  message: z
    .string()
    .trim()
    .min(3, "Write at least three characters.")
    .max(300),
});
type Values = z.infer<typeof schema>;
export function Form({ subject, email }: { subject: string; email: string }) {
  const custom = subject === "Custom request";
  const [notice, show] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<Values>({ resolver: zodResolver(schema) });
  const [values, set] = useState<Values>();
  return (
    <div id="customize" className="stack">
      <p role="status">
        {notice || "Submit here or prepare an email to " + email + "."}
      </p>
      <form
        hidden={!!values}
        onSubmit={handleSubmit(async (data, e) => {
          const form = e!.target as HTMLFormElement;
          const values = new FormData(form);
          try {
            await api("support", {
              ...Object.fromEntries(values),
              ...data,
              budget: Number(values.get("budget")),
              custom,
            });
            reset();
            form.reset();
            show("Thank you. Your request has been received.");
          } catch (err) {
            show(explain(err));
          }
        })}
      >
        <label>
          Your name
          <Input
            aria-invalid={!!errors.name}
            {...register("name")}
            maxLength={40}
          />
        </label>
        <span role="alert">{errors.name?.message}</span>
        <label>
          {subject === "Custom request"
            ? "Website requirements"
            : "How can we help?"}
          <textarea
            aria-invalid={!!errors.message}
            rows={4}
            maxLength={300}
            {...register("message")}
          />
        </label>
        <span role="alert">{errors.message?.message}</span>
        <label>
          Contact email
          <input type="email" name="email" required maxLength={254} />
        </label>
        {custom && (
          <>
            <label>
              Occasion
              <input name="occasion" required maxLength={100} />
            </label>
            <label>
              Preferred delivery date
              <input name="delivery" type="date" required />
            </label>
            <label>
              Budget in rupees
              <input
                name="budget"
                type="number"
                min={1}
                max={1000000}
                required
              />
            </label>
            <label>
              Additional notes
              <input name="notes" maxLength={1000} />
            </label>
          </>
        )}
        <button className="btn" disabled={isSubmitting}>
          {isSubmitting ? "Sending…" : "Submit request"}
        </button>
        <button
          className="pink"
          type="button"
          disabled={isSubmitting}
          onClick={handleSubmit((data, event) => {
            const form = new FormData(
              (event!.target as HTMLElement).closest("form")!,
            );
            const extra = Array.from(form.entries())
              .filter(
                ([key, value]) => value && !["message", "name"].includes(key),
              )
              .map(([key, value]) => key + " — " + value);
            set({ ...data, message: [data.message, ...extra].join("\n") });
          })}
        >
          Prepare email
        </button>
      </form>
      {values && (
        <>
          <a
            className="btn"
            href={
              "mailto:" +
              email +
              "?subject=" +
              encodeURIComponent(subject || "Contact") +
              "&body=" +
              encodeURIComponent(values.message + "\n" + values.name)
            }
          >
            Open email app
          </a>
          <button className="pink" onClick={() => set(undefined)}>
            Edit
          </button>
        </>
      )}
    </div>
  );
}
