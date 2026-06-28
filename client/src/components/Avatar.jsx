// src/components/Avatar.jsx
// Shows a user's profile picture, or a colored circle with their initials
// as a fallback when no avatar image is set.

import { getInitials, getAvatarColor } from "../utils/helpers";

export default function Avatar({ name, src, size = "md" }) {
  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-16 w-16 text-lg",
    xl: "h-24 w-24 text-2xl",
  };

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClasses[size]} rounded-full object-cover ring-2 ring-white dark:ring-gray-800`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses[size]} ${getAvatarColor(
        name
      )} flex items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-gray-800`}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}
