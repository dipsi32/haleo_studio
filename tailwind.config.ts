import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1280px",
      },
    },
    extend: {
      // The type scale (docs/design-values.md): almost everything between 12px
      // and 26px; hierarchy from weight (400/600) and colour, not size jumps.
      fontSize: {
        xs: ["0.75rem", { lineHeight: "1.33" }], // 12 micro-labels
        sm: ["0.875rem", { lineHeight: "1.35" }], // 14 metadata
        base: ["0.9375rem", { lineHeight: "1.45" }], // 15 body
        lg: ["1rem", { lineHeight: "1.25" }], // 16 card titles
        xl: ["1.375rem", { lineHeight: "1.2", letterSpacing: "-0.015em" }], // 22 sections
        "2xl": ["1.375rem", { lineHeight: "1.2", letterSpacing: "-0.015em" }],
        "3xl": ["1.625rem", { lineHeight: "1.15", letterSpacing: "-0.02em" }], // 26 page titles
        "4xl": ["1.625rem", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        "5xl": ["1.625rem", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        "6xl": ["1.625rem", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        "7xl": ["1.625rem", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif', '"Figtree"', 'ui-sans-serif', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Helvetica', 'Arial', 'sans-serif'],
        serif: ['"Figtree"', 'ui-sans-serif', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Helvetica', 'Arial', 'sans-serif'],
        sans: ['"Figtree"', 'ui-sans-serif', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Helvetica', 'Arial', 'sans-serif'],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
          soft: "hsl(var(--accent-soft))",
          "soft-foreground": "hsl(var(--accent-soft-foreground))",
        },
        sage: {
          DEFAULT: "hsl(var(--sage))",
          foreground: "hsl(var(--sage-foreground))",
          soft: "hsl(var(--sage-soft))",
        },
        gold: {
          DEFAULT: "hsl(var(--gold))",
        },
        cream: "hsl(var(--cream))",
        success: {
          DEFAULT: "hsl(var(--success))",
          bg: "hsl(var(--success-bg))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          bg: "hsl(var(--warning-bg))",
          foreground: "hsl(var(--warning-foreground))",
        },
        danger: {
          DEFAULT: "hsl(var(--danger))",
          bg: "hsl(var(--danger-bg))",
          foreground: "hsl(var(--danger-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 4px)",
        sm: "calc(var(--radius) - 8px)",
        // 12px for cards and photos, 16px for the big panels. Nothing rounder but pills.
        "2xl": "12px",
        "3xl": "16px",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-up": "fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
        "fade-in": "fade-in 0.6s ease-out",
        "fade-in-up": "fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
      },
      boxShadow: {
        warm: "var(--shadow-warm)",
        soft: "var(--shadow-soft)",
        lift: "var(--shadow-lift)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
