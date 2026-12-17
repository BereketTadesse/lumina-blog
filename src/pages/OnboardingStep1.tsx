import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { Button } from "@/components/ui/button";
import { storage } from "@/lib/storage";
import { Upload, User } from "lucide-react";

const OnboardingStep1 = () => {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(storage.getProfileImage());

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      setPreview(dataUrl);
      storage.setProfileImage(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="auth-stage flex flex-1 items-center justify-center px-4 py-12 md:py-20">
        <div className="auth-card w-full max-w-md">
          <OnboardingProgress currentStep={1} totalSteps={3} />
          <div className="mt-8 text-center">
            <h1 className="font-heading text-2xl font-bold">Add a profile photo</h1>
            <p className="mt-2 text-sm text-muted-foreground">Help others recognize you.</p>
          </div>
          <div className="mt-8 flex flex-col items-center gap-4">
            <div
              className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-border bg-muted cursor-pointer hover:border-primary transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              {preview ? (
                <img src={preview} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <User className="h-10 w-10 text-muted-foreground" />
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" /> Upload Photo
            </Button>
          </div>
          <div className="mt-10 flex justify-end">
            <Button onClick={() => navigate("/onboarding/step-2")}>Next</Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingStep1;
