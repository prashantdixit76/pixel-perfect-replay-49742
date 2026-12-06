import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Field } from "../workspace/shared";
import { ownerService } from "./services";
export function JoinRequestForm({ onClose }: { onClose: () => void }) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    try {
      ownerService.submitRequest(
        String(f.get("name")),
        String(f.get("email")),
        String(f.get("notes") || ""),
      );
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to submit request.");
    }
  }
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>{done ? "Request submitted" : "Request access to NWP"}</DialogTitle>
        <DialogDescription>
          {done
            ? "Your demo request is pending owner approval. No account has been created and no email was sent."
            : "The platform owner reviews every application. This demo request is only stored on this device."}
        </DialogDescription>
        {done ? (
          <Button onClick={onClose}>Back to login</Button>
        ) : (
          <form onSubmit={submit}>
            <Field label="Full Name">
              <input className="field-input" name="name" required />
            </Field>
            <Field label="Email Address">
              <input className="field-input" name="email" type="email" required />
            </Field>
            <Field label="Additional Information">
              <textarea className="field-input" name="notes" rows={3} />
            </Field>
            {error && (
              <p className="error-text mt-3" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <Button type="submit">Submit request</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
