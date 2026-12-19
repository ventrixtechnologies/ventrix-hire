import { getStoredProfile } from "./profileUtils";

export default function ProfileInitials() {
  return getStoredProfile()?.initials || "VC";
}
