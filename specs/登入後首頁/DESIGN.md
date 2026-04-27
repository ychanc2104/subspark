# Design System Strategy: The Curated Canvas

This document outlines the visual and structural language for the platform. As a creator subscription service, the UI must never compete with the creator's content. Instead, it acts as a "Curated Canvas"—a warm, high-end editorial frame that uses soft transitions, tactile depth, and sophisticated typography to elevate the user experience from a mere "utility" to a premium destination.

---

## 1. Creative North Star: "The Human Gallery"
Traditional platforms feel like spreadsheets. This design system feels like a boutique gallery. We move away from rigid grids and heavy borders toward a layout that breathes. 

**The Strategy:** Use intentional asymmetry and generous white space to create an editorial flow. Overlap elements (e.g., a creator profile image breaking the boundary of a header) to create a sense of bespoke craftsmanship. Every interaction should feel soft, intentional, and expensive.

---

## 2. Color Architecture
Our palette balances the energy of **Warm Coral** with the tranquility of **Soft Aqua**, grounded by a sophisticated range of neutral surfaces.

### The "No-Line" Rule
To maintain a high-end aesthetic, **1px solid borders are strictly prohibited for sectioning.** 
*   Boundaries must be defined through background tonal shifts.
*   Use `surface_container_low` (#f3f4f6) for large section backgrounds against a `surface` (#f8f9fb) base. 
*   This creates a "seamless" look that feels more modern and less cluttered than boxed layouts.

### Surface Hierarchy & Nesting
Treat the UI as physical layers of fine paper.
*   **Base:** `surface` (#f8f9fb)
*   **Secondary Sections:** `surface_container_low` (#f3f4f6)
*   **Interactive Cards:** `surface_container_lowest` (#ffffff)
*   **Nesting:** When placing a card inside a section, the card should always be the "brightest" layer (`surface_container_lowest`) to draw the eye.

### The "Glass & Gradient" Rule
Standard flat colors are for utilities; we are building an experience.
*   **Signature Textures:** For primary CTAs and Hero sections, use a subtle linear gradient from `primary` (#ae2f34) to `primary_container` (#ff6b6b) at a 135-degree angle. This adds "soul" and dimension.
*   **Glassmorphism:** Navigation bars and floating overlays must use `surface_container_lowest` with an 80% opacity and a `backdrop-blur` of 20px to 40px. This ensures the UI feels integrated into the creator's content.

---

## 3. Typography: Be Vietnam Pro
The choice of **Be Vietnam Pro** is intentional. It provides a clean, humanist sans-serif look that maintains exceptional legibility across Traditional Chinese, English, Indonesian, and Vietnamese.

*   **Editorial Impact:** Use `display-lg` (3.5rem) for hero statements. Tighten the letter spacing (-0.02em) to give it a "locked-in" premium feel.
*   **The Narrative Voice:** `headline-md` (1.75rem) should be used for creator names and section titles, providing a clear, authoritative hierarchy.
*   **Multi-lingual Balance:** For CJK (Chinese, Japanese, Korean) characters, ensure `body-md` (0.875rem) utilizes a line-height of at least 1.6 to prevent visual "clutter" in dense scripts.

---

## 4. Elevation & Depth
We eschew "flat" design for a system of **Tonal Layering**.

### The Layering Principle
Depth is achieved by stacking surface tokens. A `surface_container_lowest` card placed on a `surface_container_low` background creates a natural lift. This is our primary method of hierarchy.

### Ambient Shadows
Shadows must mimic natural light.
*   **Formula:** Large blur (24px - 40px), low opacity (4% - 8%).
*   **Tinting:** Never use pure black for shadows. Use a tinted version of `on_surface` (#191c1e). This makes the shadow feel like it’s part of the environment rather than a "drop shadow" filter.

### The "Ghost Border" Fallback
If a border is required for accessibility (e.g., in a high-density form), use a **Ghost Border**:
*   Token: `outline_variant` (#e0bfbd)
*   Opacity: 20%
*   Width: 1px
*   *Note: Never use 100% opacity borders.*

---

## 5. Component Guidelines

### Buttons: The Tactile Touch
*   **Primary:** Gradient of `primary` to `primary_container`. Roundedness: `full` (pill-shaped). 
*   **Secondary:** `surface_container_lowest` with a `Ghost Border`. This ensures they don't compete with the primary action.
*   **Interaction:** On hover, apply a soft ambient shadow rather than a color change.

### Cards: Content Containers
*   **Styling:** Forbid dividers. Use `xl` (1.5rem) corner radius. 
*   **Spacing:** Use generous internal padding (at least 2rem) to allow creator imagery to breathe. 
*   **Grouping:** Separate card groups using vertical whitespace (4rem - 6rem) rather than lines.

### Inputs: Soft Confidence
*   **States:** Use `surface_container_low` for the default state. Upon focus, transition the background to `surface_container_lowest` and add a 2px "Ghost Border" using the `secondary` (Soft Aqua) token. This "glow" feels friendly and welcoming.

### Subscription Chips
*   **Visuals:** Use `secondary_container` (#95f2f4) with `on_secondary_container` text. These should feel like "gems" on the page—small, bright, and inviting.

---

## 6. Do’s and Don’ts

### Do
*   **Do** use asymmetrical margins (e.g., 8% left, 12% right) for editorial layouts to break the "template" feel.
*   **Do** prioritize imagery. The UI is the frame; the creator's work is the art.
*   **Do** use "Soft Aqua" (`secondary`) for success states and positive reinforcement to maintain the "warm/friendly" vibe.

### Don’t
*   **Don’t** use 1px solid gray borders. It makes the platform look cheap and "bootstrap-heavy."
*   **Don’t** use pure black (#000000) for text. Always use `on_surface` (#191c1e) to keep the contrast soft and readable.
*   **Don’t** crowd the components. If a screen feels full, increase the spacing tokens. In high-end design, "empty" space is a feature, not a bug.