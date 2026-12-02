import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createDeck } from "@/db/decks";
import { useIsDesktop } from "@/hooks/use-media-query";

const TITLE = "Yangi deck";
const DESCRIPTION = "Kartalar decklarga yig'iladi. Nomini keyin o'zgartirish mumkin.";

interface NewDeckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** A dialog on desktop, a bottom sheet on phones. */
export function NewDeckDialog({ open, onOpenChange }: NewDeckDialogProps) {
  const isDesktop = useIsDesktop();
  const form = <NewDeckForm onDone={() => onOpenChange(false)} />;

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{TITLE}</DialogTitle>
            <DialogDescription>{DESCRIPTION}</DialogDescription>
          </DialogHeader>
          {form}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{TITLE}</DrawerTitle>
          <DrawerDescription>{DESCRIPTION}</DrawerDescription>
        </DrawerHeader>
        <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{form}</div>
      </DrawerContent>
    </Drawer>
  );
}

function NewDeckForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const trimmed = name.trim();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await createDeck({ name: trimmed });
      onDone();
    } catch {
      toast.error("Deck saqlanmadi. Qayta urinib ko'ring.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="deck-name">Nomi</Label>
        <Input
          id="deck-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Masalan: Ingliz tili B2"
          maxLength={120}
          autoComplete="off"
          autoFocus
          className="h-11 text-base"
        />
      </div>
      <Button type="submit" disabled={!trimmed || saving} className="h-11 text-base">
        Yaratish
      </Button>
    </form>
  );
}
