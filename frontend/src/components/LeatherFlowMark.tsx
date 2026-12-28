import React from "react";

export function LeatherFlowMark({
  className = "w-7 h-7",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2.5"
        y="2.5"
        width="31"
        height="31"
        rx="7"
        stroke="url(#lf_cognac)"
        strokeWidth="1.4"
      />
      <rect
        x="6.25"
        y="6.25"
        width="23.5"
        height="23.5"
        rx="4.2"
        stroke="rgba(224, 169, 109, 0.35)"
        strokeWidth="0.85"
        strokeDasharray="2.5 2.5"
      />
      <path
        d="M12.5 11.5V24.5H20"
        stroke="#F5F0EB"
        strokeWidth="2"
        strokeLinecap="square"
      />
      <path
        d="M18 11.5H24.5M18 17.5H23"
        stroke="url(#lf_cognac)"
        strokeWidth="2"
        strokeLinecap="square"
      />
      <circle cx="24" cy="23.5" r="1.4" fill="#E0A96D" />
      <defs>
        <linearGradient
          id="lf_cognac"
          x1="2"
          y1="2"
          x2="34"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#E0A96D" />
          <stop offset="1" stopColor="#9A6736" />
        </linearGradient>
      </defs>
    </svg>
  );
}
