import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diffInMs = now - timestamp;
  const diffInSeconds = Math.floor(diffInMs / 1000);
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);
  const diffInMonths = Math.floor(diffInDays / 30);
  const diffInYears = Math.floor(diffInDays / 365);

  // If in the future, return "just now"
  if (diffInMs < 0) {
    return "just now";
  }

  // Less than 1 minute
  if (diffInSeconds < 60) {
    return diffInSeconds <= 1 ? "just now" : `${diffInSeconds}s `;
  }

  // Less than 1 hour
  if (diffInMinutes < 60) {
    const remainingSeconds = diffInSeconds % 60;
    if (diffInMinutes === 1 && remainingSeconds === 0) {
      return "1m ";
    } else if (remainingSeconds > 0) {
      return `${diffInMinutes}m ${remainingSeconds}s `;
    }
    return `${diffInMinutes}m `;
  }

  // Less than 1 day
  if (diffInHours < 24) {
    const remainingMinutes = diffInMinutes % 60;
    if (diffInHours === 1 && remainingMinutes === 0) {
      return "1h ";
    } else if (remainingMinutes > 0) {
      return `${diffInHours}h ${remainingMinutes}m `;
    }
    return `${diffInHours}h `;
  }

  // Less than 1 month
  if (diffInDays < 30) {
    const remainingHours = diffInHours % 24;
    const remainingMinutes = diffInMinutes % 60;

    if (diffInDays === 1) {
      if (remainingHours > 0) {
        return `1d ${remainingHours}h `;
      } else if (remainingMinutes > 0) {
        return `1d ${remainingMinutes}m `;
      }
      return "1d ";
    } else {
      if (remainingHours > 0) {
        return `${diffInDays}d ${remainingHours}h `;
      } else if (remainingMinutes > 0) {
        return `${diffInDays}d ${remainingMinutes}m `;
      }
      return `${diffInDays}d `;
    }
  }

  // Less than 1 year
  if (diffInDays < 365) {
    const remainingDays = diffInDays % 30;
    const remainingHours = diffInHours % 24;

    if (diffInMonths === 1) {
      if (remainingDays > 0) {
        return `1mo ${remainingDays}d `;
      } else if (remainingHours > 0) {
        return `1mo ${remainingHours}h `;
      }
      return "1mo ";
    } else if (diffInMonths < 12) {
      if (remainingDays > 0) {
        return `${diffInMonths}mo ${remainingDays}d `;
      } else if (remainingHours > 0) {
        return `${diffInMonths}mo ${remainingHours}h `;
      }
      return `${diffInMonths}mo `;
    } else {
      // Handle cases like "11 months 15 days "
      const remainingDaysInMonth = diffInDays - diffInMonths * 30;
      if (remainingDaysInMonth > 0) {
        return `${diffInMonths}mo ${remainingDaysInMonth}d `;
      }
      return `${diffInMonths}mo `;
    }
  }

  // 1 year or more
  if (diffInYears === 1) {
    const remainingDays = diffInDays - 365;
    const remainingMonths = Math.floor(remainingDays / 30);
    const finalRemainingDays = remainingDays % 30;

    if (remainingMonths > 0 && finalRemainingDays > 0) {
      return `1y ${remainingMonths}mo ${finalRemainingDays}d `;
    } else if (remainingMonths > 0) {
      return `1y ${remainingMonths}mo `;
    } else if (finalRemainingDays > 0) {
      return `1y ${finalRemainingDays}d `;
    }
    return "1y ";
  } else {
    const remainingDays = diffInDays - diffInYears * 365;
    const remainingMonths = Math.floor(remainingDays / 30);
    const finalRemainingDays = remainingDays % 30;

    if (remainingMonths > 0 && finalRemainingDays > 0) {
      return `${diffInYears}y ${remainingMonths}mo ${finalRemainingDays}d `;
    } else if (remainingMonths > 0) {
      return `${diffInYears}y ${remainingMonths}mo `;
    } else if (finalRemainingDays > 0) {
      return `${diffInYears}y ${finalRemainingDays}d `;
    }
    return `${diffInYears}y `;
  }
}
