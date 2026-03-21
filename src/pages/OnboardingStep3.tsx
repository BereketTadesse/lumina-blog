import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { storage } from "@/lib/storage";

const dataUrlToFile = (dataUrl: string, filename: string) => {
  const [meta, base64] = dataUrl.split(",");

  if (!meta || !base64) {
    return null;
  }

  const mimeMatch = meta.match(/data:(.*?);base64/);
  const mimeType = mimeMatch?.[1] || "application/octet-stream";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new File([bytes], filename, { type: mimeType });
};

const OnboardingStep3 = () => {
  const navigate = useNavigate();
  const user = storage.getUser();
  const existing = storage.getProfile();
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [form, setForm] = useState({
    fullName: existing?.fullName || "",
    birthDate: existing?.birthDate || "",
    location: existing?.location || "",
    about: existing?.about || "",
  });

  const handleFinish = async () => {
    setServerError("");
    const profilePic = storage.getProfileImage() || "";
    const bio = storage.getBio() || "";
    const formData = new FormData();

    formData.append("fullName", form.fullName);
    formData.append("bio", bio);
    formData.append("birthDate", form.birthDate);
    formData.append("location", form.location);
    formData.append("aboutMe", form.about);

    if (profilePic.startsWith("data:")) {
      const profilePicFile = dataUrlToFile(profilePic, "profile-image");

      if (profilePicFile) {
        formData.append("profilePic", profilePicFile);
      }
    }

    try {
      setLoading(true);
      const res = await fetch("https://weg-blog.onrender.com/api/users/updateProfile", {
        method: "PUT",
        credentials: "include",
        body: formData,
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.message || "Failed to update profile. Please try again.");
      }

      // Save locally to keep the UI in sync
      storage.setProfile({
        fullName: form.fullName,
        username: user?.username || "",
        birthDate: form.birthDate,
        location: form.location,
        about: form.about,
      });
      if (user?.username) {
        storage.setUserProfile(user.username, {
          profileImage: profilePic,
          bio,
          fullName: form.fullName,
          about: form.about,
        });
      }
      storage.setOnboardingCompleted(true);
      navigate("/dashboard");
    } catch (err: any) {
      setServerError(err.message || "An error occurred during profile update.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md animate-fade-in">
          <OnboardingProgress currentStep={3} totalSteps={3} />
          <div className="mt-8 text-center">
            <h1 className="font-heading text-2xl font-bold">Personal details</h1>
            <p className="mt-2 text-sm text-muted-foreground">Complete your profile information.</p>
          </div>
          <div className="mt-8 space-y-4">
            {serverError && <p className="text-sm text-destructive text-center">{serverError}</p>}
            <div className="space-y-2">
              <Label>Username</Label>
              <Input value={user?.username || ""} disabled className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input id="fullName" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="John Doe" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="birthDate">Birth Date</Label>
              <Input id="birthDate" type="date" value={form.birthDate} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Location (optional)</Label>
              <Input id="location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="San Francisco, CA" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="about">About Me</Label>
              <Textarea id="about" value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} placeholder="Tell us more about yourself..." rows={4} />
            </div>
          </div>
          <div className="mt-10 flex justify-between">
            <Button variant="ghost" onClick={() => navigate("/onboarding/step-2")} disabled={loading}>Back</Button>
            <Button onClick={handleFinish} disabled={loading}>
              {loading ? "Saving..." : "Finish Setup"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingStep3;
