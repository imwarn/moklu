---
id: format-locale
number: 10
title: Format × Locale editing
group: ADAPT
---

This is how Moklu lets you fine-tune a design for one specific platform, one specific language, or both — without affecting anything else.

- The top editing bar has two scopes: **amber = Format**, **teal = Locale**. A floating alert appears over the canvas whenever you're not on the fully shared Base + Default view, telling you exactly what's currently scoped.

<div class="my-5 rounded-xl border border-accent/25 bg-accent-soft px-4 py-3.5 text-[12px] leading-6 text-ink-secondary">
  <div class="mb-1 text-[9px] font-bold uppercase tracking-[0.14em] text-accent-text">Example</div>
  You switch to <strong class="font-semibold text-ink">Android</strong> format and <strong class="font-semibold text-ink">German</strong> locale, then move a text layer. That change applies <strong class="font-semibold text-ink">only to German on Android</strong> — it does not affect English on Android, German on iPhone, or the shared Base layout.
  <div class="mt-3 flex flex-wrap items-center gap-2 text-[10px]">
    <span class="rounded-md border border-warning/30 bg-warning/10 px-2 py-1 text-warning">Android · Format</span>
    <span class="text-muted">×</span>
    <span class="rounded-md border border-[#0f766e]/30 bg-[#0f766e]/10 px-2 py-1 text-[#0f766e] dark:border-[#22d3c5]/30 dark:bg-[#22d3c5]/10 dark:text-[#22d3c5]">German · Locale</span>
    <span class="text-muted">→</span>
    <span class="rounded-md border border-accent/30 bg-panel px-2 py-1 text-accent-text">German on Android only</span>
  </div>
</div>

- **Important**: layout changes don't apply while you're on Base with a non-default locale selected — switch to an actual platform format tab first to adjust position/size for that language.
- **Format-scope actions**: Reset format layout, Reset format visibility, Make format layers shared, Use format layout as shared (see **Formats & Families** for details).
- **Locale+Format-scope action**: Reset pairing layout — clears position/size adjustments for that exact locale+format combination only (e.g. just German-on-Android), leaving everything else untouched.
