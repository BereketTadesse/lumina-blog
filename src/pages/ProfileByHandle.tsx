import { lazy, useCallback, useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { ProfilePageShell } from "@/components/profile/ProfilePageShell";
import { ProfileView } from "@/components/profile/ProfileView";
import { storage, type BackendUser } from "@/lib/storage";

const NotFound = lazy(() => import("./NotFound"));

/**
 * /@username — a public profile. React Router can't match "@:username" inside
 * a segment, so this sits on "/:handle" and only handles values starting with "@".
 */
const ProfileByHandle = () => {
  const { handle = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const username = handle.startsWith("@") ? handle.slice(1) : "";

  // /@Abebe -> /@abebe: use the backend's spelling as the canonical address.
  const onLoaded = useCallback(
    (user: BackendUser) => {
      const canonical = user.username?.trim();
      if (canonical && canonical !== username) {
        navigate(`/@${canonical}${location.search}`, { replace: true, state: location.state });
      }
      const name = user.profileDetail?.fullName?.trim() || canonical;
      if (name) document.title = `${name} (@${canonical}) · Weg Blog`;
    },
    [username, navigate, location.search, location.state],
  );

  useEffect(() => () => void (document.title = "Weg Blog"), []);

  if (!username) return <NotFound />;

  // key: reset all state when moving from one person's profile to another's.
  const view = <ProfileView key={username.toLowerCase()} username={username} onLoaded={onLoaded} />;

  if (storage.getIsLoggedIn()) return <ProfilePageShell>{view}</ProfilePageShell>;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container max-w-5xl flex-1 pb-16 pt-4">{view}</div>
    </div>
  );
};

export default ProfileByHandle;
