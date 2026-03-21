import { useState, useRef } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { storage } from "@/lib/storage";
import { User, MapPin, Calendar, Mail, Shield, Upload } from "lucide-react";

const Profile = () => {
  const user = storage.getUser();
  const profile = storage.getProfile();
  const [editing, setEditing] = useState(false);
  const [profileImage, setProfileImage] = useState(storage.getProfileImage());
  const [bio, setBio] = useState(storage.getBio());
  const [form, setForm] = useState({
    fullName: profile?.fullName || "",
    location: profile?.location || "",
    about: profile?.about || "",
  });
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const url = reader.result as string;
      setProfileImage(url);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (profileImage) storage.setProfileImage(profileImage);
    storage.setBio(bio);
    storage.setProfile({
      fullName: form.fullName,
      username: user?.username || "",
      birthDate: profile?.birthDate || "",
      location: form.location,
      about: form.about,
    });
    if (user?.username) {
      storage.setUserProfile(user.username, {
        profileImage: profileImage || "",
        bio,
        fullName: form.fullName,
        about: form.about,
      });
    }
    setEditing(false);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container max-w-2xl flex-1 py-10">
        <h1 className="font-heading text-3xl font-bold mb-8">Profile</h1>

        {/* Avatar + basic info */}
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="relative">
            <div className="h-24 w-24 overflow-hidden rounded-full border bg-muted">
              {profileImage ? (
                <img src={profileImage} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <User className="h-8 w-8 text-muted-foreground" />
                </div>
              )}
            </div>
            {editing && (
              <>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border bg-background shadow-sm hover:bg-muted transition-colors"
                  aria-label="Upload photo"
                >
                  <Upload className="h-3.5 w-3.5" />
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </>
            )}
          </div>

          <div className="flex-1 text-center sm:text-left">
            <h2 className="font-heading text-xl font-semibold">{profile?.fullName || user?.username}</h2>
            <p className="text-sm text-muted-foreground">@{user?.username}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs text-muted-foreground sm:justify-start">
              <span className="flex items-center gap-1"><Shield className="h-3 w-3" />{user?.role}</span>
              <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{user?.email}</span>
              {profile?.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{profile.location}</span>}
              {profile?.birthDate && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{profile.birthDate}</span>}
            </div>
            {bio && <p className="mt-3 text-sm text-muted-foreground">{bio}</p>}
          </div>
        </div>

        {/* Edit section */}
        <div className="mt-8 border-t pt-8">
          {!editing ? (
            <Button variant="outline" onClick={() => setEditing(true)}>Edit Profile</Button>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-2">
                <Label>Username</Label>
                <Input value={user?.username || ""} disabled className="bg-muted" />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={user?.email || ""} disabled className="bg-muted" />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Input value={user?.role || ""} disabled className="bg-muted" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-fullName">Full Name</Label>
                <Input id="edit-fullName" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-bio">Bio</Label>
                <Textarea id="edit-bio" value={bio} onChange={(e) => setBio(e.target.value.slice(0, 160))} maxLength={160} rows={3} />
                <p className="text-right text-xs text-muted-foreground">{bio.length}/160</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-location">Location</Label>
                <Input id="edit-location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-about">About Me</Label>
                <Textarea id="edit-about" value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} rows={4} />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSave}>Save Changes</Button>
                <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
