import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { authApi } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { storage, type BackendUser } from "@/lib/storage";

// Must match the backend's updateProfile rules (weg_Blog validationRules.js / validate.js).
export const BIO_MAX = 500;
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png"];

/** The backend stores birthDate as a full date; the date input and the API both want YYYY-MM-DD. */
export const toDateInput = (value?: string | null) => (value ? String(value).slice(0, 10) : "");

export interface EditableProfile {
  fullName: string;
  bio: string;
  location: string;
  about: string;
  birthDate: string;
  photo: string;
}

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: EditableProfile;
  username: string;
  /** Called with the user the backend saved. */
  onSaved: (user: BackendUser | null) => void;
}

const photoUrl = (value: unknown) => {
  const url =
    typeof value === "string"
      ? value
      : value && typeof value === "object"
        ? (value as { secure_url?: string; url?: string }).secure_url || (value as { url?: string }).url || ""
        : "";
  return url && url.trim().toLowerCase() !== "default-avatar.png" ? url : "";
};

export const EditProfileDialog = ({ open, onOpenChange, initial, username, onSaved }: EditProfileDialogProps) => {
  const [form, setForm] = useState(initial);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(initial.photo);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Start from the saved values each time the dialog opens; Cancel discards edits.
  useEffect(() => {
    if (open) {
      setForm(initial);
      setPreview(initial.photo);
      setPhotoFile(null);
    }
  }, [open, initial]);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // let the same file be picked again after an error
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      toast.error("Choose a JPG or PNG image.");
      return;
    }
    if (file.size > PHOTO_MAX_BYTES) {
      toast.error("That image is larger than 5 MB. Choose a smaller one.");
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const formData = new FormData();
    formData.append("fullName", form.fullName.trim());
    formData.append("bio", form.bio.trim());
    formData.append("location", form.location.trim());
    formData.append("aboutMe", form.about.trim());
    formData.append("birthDate", form.birthDate); // "" clears it
    if (photoFile) formData.append("profilePic", photoFile);

    setSaving(true);
    try {
      const response = await authApi.updateProfile(formData);
      const saved = (response.user ?? null) as BackendUser | null;
      const detail = saved?.profileDetail;

      // Keep the browser's copy in step with what the backend stored, including cleared fields.
      const fullName = detail?.fullName ?? form.fullName.trim();
      const bio = detail?.bio ?? form.bio.trim();
      const location = detail?.location ?? form.location.trim();
      const about = detail?.aboutMe ?? form.about.trim();
      const birthDate = toDateInput(detail?.birthDate ?? form.birthDate);
      const photo = photoUrl(detail?.profilePic) || (photoFile ? "" : initial.photo);

      storage.setBio(bio);
      if (photo) storage.setProfileImage(photo);
      storage.setProfile({ fullName, username, birthDate, location, about });
      if (username) storage.setUserProfile(username, { profileImage: photo, bio, fullName, about });

      toast.success("Profile saved.");
      onSaved(saved);
      onOpenChange(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Your profile wasn't saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  const initials = (form.fullName || username || "?").slice(0, 2).toUpperCase();

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-bold">Edit profile</DialogTitle>
          <DialogDescription>This is what readers see on your profile and next to your posts.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={preview || undefined} alt="" className="object-cover" />
              <AvatarFallback className="bg-accent font-heading text-xl font-bold text-accent-foreground">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Camera className="h-4 w-4" />
                Change photo
              </Button>
              <p className="mt-1.5 text-xs text-muted-foreground">JPG or PNG, up to 5 MB.</p>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={handleFile} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ep-name">Full name</Label>
            <Input id="ep-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ep-bio">Bio</Label>
            <Textarea
              id="ep-bio"
              rows={3}
              maxLength={BIO_MAX}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value.slice(0, BIO_MAX) })}
              placeholder="One or two lines about what you build or write about."
            />
            <p className="text-right text-xs text-muted-foreground">
              {form.bio.length}/{BIO_MAX}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ep-location">Location</Label>
              <Input id="ep-location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Addis Ababa" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ep-birth">Birth date</Label>
              <Input
                id="ep-birth"
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
              />
            </div>
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">Your birth date isn't shown on your public profile.</p>

          <div className="space-y-2">
            <Label htmlFor="ep-about">About</Label>
            <Textarea id="ep-about" rows={5} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
