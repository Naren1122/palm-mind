"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createRoomFormSchema,
  type CreateRoomFormValues,
} from "../room_schema";
import { useRoomMutations } from "../use_rooms";

interface CreateRoomDialogProps {
  triggerLabel?: string;
}

export function CreateRoomDialog({
  triggerLabel = "New Room",
}: CreateRoomDialogProps) {
  const [open, setOpen] = useState(false);
  const { createRoomMutation } = useRoomMutations();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateRoomFormValues>({
    resolver: zodResolver(createRoomFormSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const isPending = isSubmitting || createRoomMutation.isPending;

  const onSubmit = async (values: CreateRoomFormValues) => {
    try {
      await createRoomMutation.mutateAsync({
        name: values.name,
        description: values.description ?? "",
      });
      reset();
      setOpen(false);
    } catch {
      // Error toast already handled in mutation
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            size="sm"
            className="h-9 rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover font-medium"
          />
        }
      >
        <Plus className="mr-1.5 h-4 w-4" />
        {triggerLabel}
      </DialogTrigger>

      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>Create a new room</DialogTitle>
          <DialogDescription>
            A URL-friendly slug will be generated automatically from the room
            name.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="room-name">Room name</Label>
            <Input
              id="room-name"
              placeholder="e.g. Product Design"
              className="h-10 rounded-[9px] bg-surface-secondary"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs font-medium text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="room-description">Description (optional)</Label>
            <Textarea
              id="room-description"
              placeholder="What is this channel for?"
              rows={3}
              className="rounded-[9px] bg-surface-secondary resize-none"
              aria-invalid={Boolean(errors.description)}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs font-medium text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="rounded-[9px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="rounded-[9px] bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Room
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
