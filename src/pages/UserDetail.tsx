import { useParams } from "react-router-dom";
import { ProfilePageShell } from "@/components/profile/ProfilePageShell";
import { ProfileView } from "@/components/profile/ProfileView";

/** Someone's public profile. Opening your own ID shows your editable profile. */
const UserDetail = () => {
  const { userId = "" } = useParams();

  return (
    <ProfilePageShell>
      {/* key: reset all state when moving from one person's profile to another's */}
      <ProfileView key={userId} userId={userId} />
    </ProfilePageShell>
  );
};

export default UserDetail;
