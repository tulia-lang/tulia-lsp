# Tulia Brand & Visual Identity Guide

Visual identity, color palette, and shape language for the **Tulia** programming language (`tulia-lang`).

## 1. Brand Personality

*Tulia* evokes **calm, settled poise paired with quiet precision**:

- **Relaxed & Warm**: Approachable, human, grounded — never harsh, neon, or aggressive.
- **Sharp & Confident**: Clean lines, deliberate geometry, effortless speed without visual clutter.
- **Unmistakably Distinct**: Stylized as an idealized gliding bird ("Calm Glider") rather than a literal bird of prey (too rugged/hardened) or a diving swift (avoids overlap with existing language emblems).

---

## 2. Color Palette

All primary tones are sampled directly from the finalized Tulia mark and sit on a matte warm-obsidian canvas rather than pure `#000000`.

| Role | Name | Hex | Usage |
| --- | --- | --- | --- |
| **Canvas (Dark)** | Warm Obsidian | `#17140F` | Org avatar background, dark hero cards, extension icon canvas |
| **Deep Shadow** | Deep Umber | `#6E2215` | Under-wing occlusion, deep tail underside, low-light anchor |
| **Secondary Shadow** | Burnt Sienna | `#85301B` | Far wing body, mid-shadow planes |
| **Primary Midtone** | Terracotta Core | `#984123` | Dominant matte body & wing surface |
| **Warm Midtone** | Warm Copper | `#A65538` | Lit torso planes & upper wing body |
| **Highlight** | Burnished Ochre | `#CE753D` | Sunlit chest swell, crown, subtle brow contour |
| **Edge Glow** | Sub-Surface Amber | `#E2935B` | Thin translucent warm rim along sunlit wing leading edges |
| **Canvas (Light)** | Warm Ivory | `#FAF7F2` | Recommended light-theme backing (use ~14% deeper sienna variant for small icons) |

### Shading Principles

- **Soft Matte Tonal Planes**: Use smooth, soft-edged matte copper/terracotta gradients rather than glossy 3D shading or hard metallic speculars.
- **Sub-Surface Scattering Edge Light**: Keep a gentle, warm translucent amber rim (`#E2935B`) along the sunlit outer edge of the wings — never a harsh white or knife-like metallic highlight.
- **Light-Theme Adaptation**: On light backgrounds (`#FFFFFF` / `#FAF7F2`), deepen the mark's brightness by ~12–15% (`tulia-light.svg`) so the warm silhouette maintains strong contrast at 16px–24px.

---

## 3. Shape Language

The Tulia mark balances **comforting organic roundness** with **clean, straight, precise edges**:

1. **Unified, Seamless Silhouette**
   - Wings, torso, short compact neck, rounded head, sharp beak, and notched tail flow out of a single cohesive form.
   - Never detach the beak, tail, or wings as floating or disjoint geometric pieces.
2. **Roundness + Straight Precision**
   - Soft, comforting rounded curves define the breast, crown, and broad wing bases (giving calm and approachability).
   - Clean, straight, decisive lines define the beak, upper wing leading edges, and tail taper (giving precision and speed).
3. **Sharp, Straight Beak**
   - Use a short, clean, straight pointed beak — never a rugged hooked raptor beak or a long seabird beak.
4. **Implied Eye via Face Shading (No Circle Eye)**
   - Never draw a literal round eye dot.
   - Hint at the eye's position solely through a subtle tonal shadow contour across the cheek/brow.
5. **Restrained, Balanced Wingtip Feathers**
   - Keep **equal, low feather counts** on both wings (**3 subtle primary tips** per wing).
   - Keep separation notches and inner lines **short and understated** — delicate hints of flight feathers rather than deep, overly sculpted cuts.
6. **Clean Proportions & Compact Pose**
   - Relaxed 3/4 upward-right glide, short neck, broad confident wing bases, gently notched kite-style tail, and no legs or extraneous anatomical detail.

---

## 4. Assets & Usage

| Asset | Location | Target Use |
| --- | --- | --- |
| **Extension / Marketplace Icon** | `editors/vscode/icons/tulia-icon.png` (256×256) | VS Code / Antigravity extension listing |
| **Dark File Icon** | `editors/vscode/icons/tulia-dark.svg` | `.tul` files in dark editor themes |
| **Light File Icon** | `editors/vscode/icons/tulia-light.svg` | `.tul` files in light editor themes |
| **GitHub Org Avatar** | [`docs/brand/tulia-avatar.png`](brand/tulia-avatar.png) (1024×1024, on `#17140F`) | `tulia-lang` organization profile |
| **Bird Without Background** | [`docs/brand/tulia-bird.png`](brand/tulia-bird.png) (740×740, transparent) | Documents, slides and pages with a background of their own |

### Clear Space & Sizing

- Maintain at least **15% padding** around the bird silhouette inside square/circular avatar frames so the wingtips and tail never clip in circular crops.
- At **16×16px** (file explorer / favicon), rely on the transparent cutout silhouette (`tulia-{dark,light}.svg`) rather than a dark square box.

---

## 5. Do's & Don'ts

- **Do** keep the matte copper/terracotta palette warm and grounded.
- **Do** preserve the equal 3-tip minimal wingtips and subtle face-contour eye hint.
- **Don't** add a literal round eye, legs, or heavy sculpted feather grooves.
- **Don't** add bright metallic/blade-edge rim highlights or neon orange gradients.
- **Don't** separate the beak, tail, or wings into disjoint polygons.
