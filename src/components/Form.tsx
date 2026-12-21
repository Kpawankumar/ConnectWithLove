"use client";
import { Input } from "./ui/input";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { site } from "@/config/site";
import { type Product } from "@/data/products";
import { GiftPreview } from "./Gift";
const schema = z.object({
  name: z.string().trim().min(1, "Please enter a name.").max(40),
  message: z
    .string()
    .trim()
    .min(3, "Write at least three characters.")
    .max(300),
});
type Values = z.infer<typeof schema>;
export function Form({
  product,
  subject,
}: {
  product?: Product;
  subject?: string;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });
  const [values, set] = useState<Values>();
  const [photos, setPhotos] = useState<string[]>([]);
  const [error, setError] = useState("");
  useEffect(
    () => () => photos.forEach((url) => URL.revokeObjectURL(url)),
    [photos],
  );
  return (
    <div id="customize" className="stack">
      <p>
        {product
          ? "Local demo only. Your photos and note disappear when you leave."
          : "Prepare an email to " +
            site.email +
            ". You’ll review and send it in your own email app."}
      </p>
      <form
        hidden={!!values}
        onSubmit={handleSubmit((data) => {
          if (!error) set(data);
        })}
      >
        <label>
          {product ? "Recipient’s name" : "Your name"}
          <Input
            aria-invalid={!!errors.name}
            {...register("name")}
            maxLength={40}
          />
        </label>
        <span role="alert">{errors.name?.message}</span>
        <label>
          {product
            ? "Your message"
            : subject === "Custom request"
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
        {product && (
          <label>
            Photos (optional, up to {product.maximumPhotos})
            <Input
              type="file"
              multiple={product.maximumPhotos > 1}
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                const invalid =
                  files.length > product.maximumPhotos ||
                  files.some(
                    (f) =>
                      !["image/png", "image/jpeg", "image/webp"].includes(
                        f.type,
                      ),
                  );
                setError(
                  invalid ? "Check photo count and use JPG, PNG or WebP." : "",
                );
                setPhotos(
                  invalid ? [] : files.map((f) => URL.createObjectURL(f)),
                );
              }}
            />
            <span role="alert">{error}</span>
          </label>
        )}
        <button className="btn">
          {product ? "Preview gift" : "Prepare email"}
        </button>
      </form>
      {values && (
        <>
          {product ? (
            <GiftPreview product={product} {...values} photos={photos} />
          ) : (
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
          )}
          <button className="pink" onClick={() => set(undefined)}>
            Edit
          </button>
        </>
      )}
    </div>
  );
}
