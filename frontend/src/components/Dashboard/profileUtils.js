function getName(profile) {
  const firstName = profile.firstName || profile.first_name;
  const lastName = profile.lastName || profile.last_name;
  const fullName = [profile.fullName, profile.full_name, profile.name].find(
    (name) => typeof name === "string" && name.trim(),
  );

  if (fullName) {
    return fullName.trim();
  }

  return [firstName, lastName]
    .filter((part) => typeof part === "string" && part.trim())
    .join(" ");
}

function getInitials(name) {
  const words = name.trim().split(/\s+/);
  const initials = words.length > 1 ? [words[0], words[words.length - 1]] : words;

  return initials
    .map((word) => Array.from(word)[0])
    .join("")
    .toLocaleUpperCase();
}

export function getStoredProfile() {
  if (typeof window === "undefined") {
    return null;
  }

  let savedUser;
  try {
    savedUser = JSON.parse(
      window.localStorage.getItem("ventrixcarrosUser") || "null",
    );
  } catch {
    return null;
  }

  if (!savedUser || typeof savedUser !== "object" || Array.isArray(savedUser)) {
    return null;
  }

  const profiles = [savedUser, savedUser.user, savedUser.profile].filter(
    (profile) => profile && typeof profile === "object",
  );
  const name = profiles.map(getName).find(Boolean) || "";
  const email =
    profiles
      .map((profile) => profile.email)
      .find((value) => typeof value === "string" && value.trim())
      ?.trim() || "";

  return {
    name,
    email,
    initials: name ? getInitials(name) : "VC",
  };
}
