"use client";

import { type ChangeEvent, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { FormError } from "@/components/ui/field";
import { useAction } from "@/lib/use-action";
import { saveAvatar } from "./actions";

const SIZE = 256;

/** Crops to a square and shrinks to 256×256, which also drops location data stored in the photo. */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const side = Math.min(bitmap.width, bitmap.height);
  canvas.getContext("2d")?.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function AvatarForm({ name, image }: { name: string; image: string | null }) {
  const { run, pending, error } = useAction();
  const [unreadable, setUnreadable] = useState(false);

  async function onUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUnreadable(false);
    try {
      const small = await shrink(file);
      run(() => saveAvatar(small));
    } catch {
      setUnreadable(true);
    }
    input.value = ""; // So choosing the same file again still counts as a change.
  }

  return (
    <Card className="flex flex-wrap items-center gap-[18px] px-[22px] py-5">
      <Avatar name={name} image={image} size={64} />
      <div className="min-w-40 flex-1">
        <CardTitle title="Profile photo" hint="PNG or JPG, at least 256×256." />
        <FormError>{unreadable ? "That file is not an image we can read." : error}</FormError>
      </div>
      <div className="flex gap-2">
        <label className={buttonClass("ghost", `has-focus-visible:outline-2 has-focus-visible:outline-accent ${pending ? "opacity-50" : ""}`)}>
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={pending} onChange={onUpload} />
          {pending ? "Saving…" : "Upload"}
        </label>
        {image && <Button disabled={pending} onClick={() => run(() => saveAvatar(null))}>Remove</Button>}
      </div>
    </Card>
  );
}
