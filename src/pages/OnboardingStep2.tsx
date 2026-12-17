import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { storage } from "@/lib/storage";

const OnboardingStep2 = () => {
  const navigate = useNavigate();
  const [bio, setBio] = useState(storage.getBio());

  const handleNext = () => {
    storage.setBio(bio);
    navigate("/onboarding/step-3");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="auth-stage flex flex-1 items-center justify-center px-4 py-12 md:py-20">
        <div className="auth-card w-full max-w-md">
          <OnboardingProgress currentStep={2} totalSteps={3} />
          <div className="mt-8 text-center">
            <h1 className="font-heading text-2xl font-bold">Write a short bio</h1>
            <p className="mt-2 text-sm text-muted-foreground">Tell readers a bit about yourself.</p>
          </div>
          <div className="mt-8 space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 160))}
              placeholder="Full-stack developer passionate about..."
              rows={4}
              maxLength={160}
            />
            <p className="text-right text-xs text-muted-foreground">{bio.length}/160</p>
          </div>
          <div className="mt-10 flex justify-between">
            <Button variant="ghost" onClick={() => navigate("/onboarding/step-1")}>Back</Button>
            <Button onClick={handleNext}>Next</Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingStep2;
