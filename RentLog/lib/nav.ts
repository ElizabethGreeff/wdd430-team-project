// Main navigation, shared by the Navbar fallback and NavLinks.
// Only routes that exist belong here: a link to a missing page is a 404 for the user.
// Add Expenses once #35 (the expense pages) is merged.
export const NAV_ITEMS = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/properties", label: "Properties" },
    { href: "/packages", label: "Evidence Package" },
] as const;
