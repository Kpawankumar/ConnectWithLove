"use client";
import { Input } from "./ui/input";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { site } from "@/config/site";
const schema = z.object({
  name: z.string().trim().min(1, "Please enter a name.").max(40),
  message: z
    .string()
    .trim()
    .min(3, "Write at least three characters.")
    .max(300),
});
type Values = z.infer<typeof schema>;
export function Form({ subject }: { subject: string }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });
  const [values, set] = useState<Values>();
  return (
    <div id="customize" className="stack">
      <p>
        {"Prepare an email to " +
          site.email +
          ". You’ll review and send it in your own email app."}
      </p>
      <form
        hidden={!!values}
        onSubmit={handleSubmit((data) => {
          set(data);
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
            ? "Tell us about the occasion, date and design"
            : "How can we help?"}
          <textarea
            aria-invalid={!!errors.message}
            rows={4}
            maxLength={300}
            {...register("message")}
          />
        </label>
        <span role="alert">{errors.message?.message}</span>
        <button className="btn">Prepare email</button>
      </form>
      {values && (
        <>
          <a
            className="btn"
            href={
              "mailto:" +
              site.email +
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
