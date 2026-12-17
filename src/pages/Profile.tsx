import { ProfilePageShell } from "@/components/profile/ProfilePageShell";
import { ProfileView } from "@/components/profile/ProfileView";
import { storage } from "@/lib/storage";

/** Your own profile: the same view others see, plus editing your details and posts. */
const Profile = () => {
  const userId = storage.getUser()?.id || "";

  return (
    <ProfilePageShell showBack={false}>
      <ProfileView userId={userId} />
    </ProfilePageShell>
  );
};

export default Profile;
